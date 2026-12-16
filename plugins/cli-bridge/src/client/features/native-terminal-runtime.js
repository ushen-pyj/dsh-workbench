/**
 * Independent center-pane terminal runtime backed directly by DSH's
 * `remote` + `remote.terminal` Cordis services.
 *
 * Unlike `webTerminals`, this runtime maintains its own `retain` window holds
 * so it never collides with `sidebarRight.openTabs` reconciliation and never
 * creates ghost tabs in the right sidebar.
 */

const SHELL_PREF_KEY = 'dsh.terminal.shell.v1'

function randomId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
  } catch { /* fallback */ }
  return 'clib-' + Math.random().toString(36).slice(2, 10) + '-' + Date.now().toString(36)
}

function readPreferredShell() {
  if (typeof localStorage === 'undefined') return undefined
  try {
    const raw = localStorage.getItem(SHELL_PREF_KEY)
    if (raw === null) return undefined
    const parsed = JSON.parse(raw)
    return typeof parsed === 'string' && parsed.trim() !== '' ? parsed : undefined
  } catch {
    return undefined
  }
}

function valueOf(result) {
  if (result && result.ok === true) return result.value
  const err = result?.error
  if (err instanceof Error) throw err
  const message = typeof err?.message === 'string' ? err.message : String(err ?? 'Terminal request failed')
  const wrapped = new Error(message)
  if (typeof err?.code === 'string') wrapped.code = err.code
  throw wrapped
}

function isCarrierFailure(error) {
  const code = error?.code ?? error?.cause?.code
  if (typeof code === 'string' && /disconnect|transport|carrier|closed|network/i.test(code)) return true
  const msg = String(error?.message ?? '')
  return /disconnect|transport|websocket|connection/i.test(msg)
}

function createHold(gateway, terminalRemote, sessionId, id) {
  let generation = null
  let failure = null
  const waiters = new Set()

  const rejectAll = (error) => {
    failure = error instanceof Error ? error : new Error(String(error ?? 'Terminal hold failed'))
    generation = null
    for (const w of waiters) w.reject(failure)
    waiters.clear()
  }

  const stream = gateway.$stream({
    name: 'CLI Bridge terminal window hold',
    open: (signal) => terminalRemote.retain(sessionId, id, signal),
    ended: () => {
      const err = new Error('Terminal hold ended')
      err.code = 'terminal/unavailable'
      return err
    },
  })

  void (async () => {
    try {
      for await (const item of stream) {
        item.accept()
        generation = item.signal
        for (const w of waiters) w.resolve()
        waiters.clear()
      }
    } catch (error) {
      rejectAll(error)
    }
  })()

  return {
    get failed() { return failure !== null },
    async ready(signal) {
      if (signal?.aborted) throw signal.reason ?? new Error('Aborted')
      if (failure !== null) throw failure
      if (generation !== null && !generation.aborted) return
      await new Promise((resolve, reject) => {
        const entry = { resolve, reject }
        const onAbort = () => {
          waiters.delete(entry)
          reject(signal.reason ?? new Error('Aborted'))
        }
        waiters.add(entry)
        signal?.addEventListener('abort', onAbort, { once: true })
        const origResolve = entry.resolve
        const origReject = entry.reject
        entry.resolve = () => {
          signal?.removeEventListener('abort', onAbort)
          origResolve()
        }
        entry.reject = (err) => {
          signal?.removeEventListener('abort', onAbort)
          origReject(err)
        }
      })
    },
    dispose() {
      rejectAll(new Error('Terminal hold released'))
      return stream.dispose().catch(() => {})
    },
  }
}

class CenterTerminalSession {
  constructor({ sessionId, terminalId, gateway, terminalRemote, ensureHold, resolveAutoCommand }) {
    this.sessionId = sessionId
    this.id = terminalId
    this.gateway = gateway
    this.remote = terminalRemote
    this.ensureHold = ensureHold
    this.resolveAutoCommand = resolveAutoCommand

    this.state = {
      phase: 'idle',
      environment: undefined,
      info: undefined,
      title: undefined,
      writable: false,
      render: undefined,
      error: undefined,
      newlyCreated: false,
      launchedCommand: null,
    }
    this.listeners = new Set()
    this.lifetime = new AbortController()
    this.mounted = false
    this.stream = null
    this.attachment = null
    this.pendingRender = null
    this.revision = 0
    this.loading = null
    this.closing = null
    this.detaching = new Set()
    this.autoSent = false
    this.autoTimer = null
    this.autoCommandPromise = null
  }

  subscribe = (listener) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  getSnapshot = () => this.state

  patch(partial) {
    if (this.lifetime.signal.aborted) return
    this.state = { ...this.state, ...partial }
    for (const fn of this.listeners) {
      try { fn() } catch { /* ignore */ }
    }
  }

  stopped() {
    return this.lifetime.signal.aborted || this.closing !== null
  }

  mount() {
    this.mounted = true
    if (this.state.phase === 'idle') {
      void this.refresh()
    } else if (this.state.info !== undefined && this.state.phase !== 'failed' && this.state.phase !== 'closed') {
      this.connect()
    }
    return () => {
      this.mounted = false
      this.clearAutoTimer()
      this.detach()
    }
  }

  clearAutoTimer() {
    if (this.autoTimer !== null) {
      clearTimeout(this.autoTimer)
      this.autoTimer = null
    }
  }

  async refresh() {
    if (this.loading !== null) return this.loading
    if (this.stopped()) return
    this.patch({ phase: 'loading', error: undefined })
    this.loading = (async () => {
      const [envRes, listRes] = await Promise.all([
        this.remote.environment(this.sessionId, this.lifetime.signal),
        this.remote.list(this.sessionId),
      ])
      if (this.stopped()) return
      const environment = valueOf(envRes)
      this.patch({ environment })
      const listed = listRes?.ok === true && Array.isArray(listRes.value) ? listRes.value : []
      const existing = listed.find((item) => item.id === this.id)
      if (existing !== undefined) {
        this.adopt(existing, false)
        return
      }
      // Allocate a fresh PTY with the user's preferred/default shell.
      this.patch({ phase: 'creating', error: undefined })
      let shellPath
      try {
        const shells = valueOf(await this.remote.shells(this.sessionId, this.lifetime.signal))
        const preferred = readPreferredShell()
        shellPath = shells.find((s) => s.path === preferred)?.path ?? shells[0]?.path
      } catch {
        shellPath = undefined
      }
      if (this.stopped()) return
      if (typeof this.resolveAutoCommand === 'function' && this.autoCommandPromise === null) {
        this.autoCommandPromise = Promise.resolve(this.resolveAutoCommand({ shellPath, environment })).catch(() => null)
      }
      const created = valueOf(await this.remote.create(this.sessionId, {
        id: this.id,
        ...(shellPath ? { shellPath } : {}),
        cols: Math.min(100, environment.maxCols),
        rows: Math.min(30, environment.maxRows),
      }, this.lifetime.signal))
      if (this.stopped()) return
      this.adopt(created, true)
    })().catch((error) => {
      this.fail(error)
    }).finally(() => {
      this.loading = null
    })
    return this.loading
  }

  adopt(info, newlyCreated) {
    this.patch({ info, title: info.title, newlyCreated })
    const hold = this.ensureHold(this.sessionId, this.id)
    void hold.ready(this.lifetime.signal).then(() => {
      if (this.mounted && !this.stopped()) this.connect()
    }).catch((error) => {
      if (!this.stopped()) this.fail(error)
    })
  }

  connect() {
    const info = this.state.info
    if (info === undefined || !this.mounted || this.stopped()) return
    this.detach()
    const hold = this.ensureHold(this.sessionId, this.id)
    const self = this
    const stream = this.gateway.$stream({
      name: 'CLI Bridge terminal output',
      open: async function* (signal) {
        await hold.ready(signal)
        if (signal.aborted) throw signal.reason ?? new Error('Aborted')
        const handle = self.remote.attach(self.sessionId, info.id, signal)
        const attachment = {
          handle,
          signal,
          sequence: 0,
          acknowledged: 0,
          pending: new Map(),
          queued: [],
          window: undefined,
          bytes: 0,
          bufferedBytes: 0,
          inFlightBytes: 0,
        }
        self.attachment = attachment
        try {
          for await (const frame of handle) {
            if (frame.type === 'snapshot') attachment.window = frame.inputWindow
            yield frame
          }
        } finally {
          if (self.attachment === attachment) self.attachment = null
        }
      },
      ended: () => new Error('Terminal attachment ended'),
      carrierFailed: () => {
        if (this.stream === stream) this.patch({ phase: 'disconnected', writable: false })
      },
    })
    this.stream = stream
    this.patch({ phase: 'connecting', writable: false, error: undefined, render: undefined })
    void this.consume(stream)
  }

  scheduleAutoLaunch(delayMs) {
    if (!this.state.newlyCreated || this.autoSent || this.autoCommandPromise === null) return
    if (this.autoTimer !== null) return
    this.autoTimer = setTimeout(() => {
      this.autoTimer = null
      void this.flushAutoLaunch()
    }, delayMs)
  }

  async flushAutoLaunch() {
    if (this.autoSent || this.stopped() || !this.state.writable) return
    const resolved = await this.autoCommandPromise
    if (this.autoSent || this.stopped() || !this.state.writable) return
    const cmd = typeof resolved === 'string' ? resolved : resolved?.command
    if (typeof cmd !== 'string' || cmd.trim() === '') {
      this.autoSent = true
      return
    }
    this.autoSent = true
    this.patch({ launchedCommand: resolved?.display ?? cmd })
    this.write(cmd + '\r', true)
  }

  async consume(stream) {
    let generation = 0
    let sequence = 0
    let sawOutputAfterSnapshot = false
    try {
      for await (const item of stream) {
        if (this.stream !== stream) return
        const frame = item.value
        if (generation !== item.generation) {
          if (frame.type !== 'snapshot') throw new Error('Terminal stream missing screen snapshot')
          generation = item.generation
          sequence = frame.sequence
          item.accept()
        } else if (frame.type === 'output') {
          if (frame.sequence !== sequence + 1) throw new Error('Terminal output sequence gap')
          sequence = frame.sequence
        } else if (frame.type === 'snapshot') {
          throw new Error('Unexpected terminal snapshot')
        }

        if (frame.type === 'ack') {
          const attachment = this.attachment
          if (attachment === null) throw new Error('Terminal ack without attachment')
          const pending = attachment.pending.get(frame.sequence)
          if (frame.sequence !== attachment.acknowledged + 1 || pending === undefined) {
            throw new Error('Terminal ack out of order')
          }
          attachment.acknowledged = frame.sequence
          attachment.bytes -= pending.inputBytes
          attachment.bufferedBytes -= pending.frameBytes
          attachment.inFlightBytes -= pending.frameBytes
          attachment.pending.delete(frame.sequence)
          if (frame.refusal !== undefined) this.patch({ writable: false })
          this.flushInput(attachment)
          continue
        }

        if (frame.type !== 'output') {
          const writable = frame.info.state === 'running' && frame.writable
          this.patch({
            info: frame.info,
            title: frame.info.title,
            phase: 'connected',
            writable,
          })
          if (writable && this.state.newlyCreated && !this.autoSent) {
            // Fallback timer in case the shell prompt was already inside snapshot or silent.
            this.scheduleAutoLaunch(950)
          }
        } else if (!sawOutputAfterSnapshot && this.state.newlyCreated && !this.autoSent && this.state.writable) {
          sawOutputAfterSnapshot = true
          // Shell just printed its prompt; send CLI command shortly after so PSReadLine/shell is ready.
          this.clearAutoTimer()
          this.scheduleAutoLaunch(180)
        }

        if (frame.type !== 'state') {
          const revision = ++this.revision
          await new Promise((resolve) => {
            this.pendingRender = { revision, resolve }
            const aborted = () => { this.acknowledge(revision) }
            item.signal.addEventListener('abort', aborted, { once: true })
            this.pendingRender.resolve = () => {
              item.signal.removeEventListener('abort', aborted)
              resolve()
            }
            this.patch({ render: { revision, frame } })
            if (item.signal.aborted) aborted()
          })
        }
      }
    } catch (error) {
      if (this.stream === stream) {
        if (this.state.info?.state === 'exited') {
          this.patch({ phase: 'closed', writable: false })
        } else {
          this.fail(error)
        }
      }
    }
  }

  acknowledge(revision) {
    if (this.pendingRender?.revision !== revision) return
    const resolve = this.pendingRender.resolve
    this.pendingRender = null
    resolve()
  }

  write(data, typed = false) {
    const attachment = this.attachment
    if (!this.state.writable || this.state.info === undefined || attachment === null || attachment.signal.aborted) return
    if (typeof data !== 'string' || data.length === 0) return
    const bytes = new TextEncoder().encode(data).byteLength
    const maxInput = this.state.environment?.maxInputBytes ?? 65536
    if (attachment.bytes + bytes > maxInput) {
      this.failInput(new Error('Terminal input buffer full'))
      return
    }
    this.send(attachment, {
      type: 'write',
      sequence: attachment.sequence + 1,
      data,
      ...(typed ? { typed: true } : {}),
    }, bytes)
  }

  resize(cols, rows) {
    const attachment = this.attachment
    if (!this.state.writable || this.state.info === undefined || attachment === null || attachment.signal.aborted) return
    const clampedCols = Math.max(2, Math.min(cols, this.state.environment?.maxCols ?? cols))
    const clampedRows = Math.max(1, Math.min(rows, this.state.environment?.maxRows ?? rows))
    if (this.state.info.cols === clampedCols && this.state.info.rows === clampedRows) return
    this.send(attachment, {
      type: 'resize',
      sequence: attachment.sequence + 1,
      cols: clampedCols,
      rows: clampedRows,
    }, 0)
  }

  send(attachment, command, inputBytes) {
    const frameBytes = new TextEncoder().encode(JSON.stringify(command)).byteLength + (attachment.window?.frameOverheadBytes ?? 0)
    const maxBuffered = this.state.environment?.maxBufferedBytes ?? 2 * 1024 * 1024
    if (attachment.bufferedBytes + frameBytes > maxBuffered ||
        (attachment.window !== undefined && frameBytes > attachment.window.maxBytes)) {
      this.failInput(new Error('Terminal input buffer full'))
      return
    }
    attachment.queued.push({ command, inputBytes, frameBytes })
    attachment.sequence = command.sequence
    attachment.bytes += inputBytes
    attachment.bufferedBytes += frameBytes
    this.flushInput(attachment)
  }

  flushInput(attachment) {
    while (this.attachment === attachment && !attachment.signal.aborted && this.state.writable) {
      const next = attachment.queued[0]
      if (next === undefined) return
      if (attachment.window !== undefined && attachment.inFlightBytes + next.frameBytes > attachment.window.maxBytes) {
        return
      }
      attachment.queued.shift()
      try {
        attachment.handle.send(next.command)
      } catch (error) {
        this.failInput(error)
        return
      }
      attachment.pending.set(next.command.sequence, { inputBytes: next.inputBytes, frameBytes: next.frameBytes })
      attachment.inFlightBytes += next.frameBytes
    }
  }

  failInput(error) {
    this.fail(error)
    this.detach()
  }

  detach() {
    const previous = this.stream
    this.stream = null
    this.attachment = null
    if (this.pendingRender !== null) {
      const resolve = this.pendingRender.resolve
      this.pendingRender = null
      resolve()
    }
    if (this.state.render !== undefined) {
      this.patch({ render: undefined })
    }
    if (previous !== null) {
      const cleanup = previous.dispose().catch(() => {}).finally(() => { this.detaching.delete(cleanup) })
      this.detaching.add(cleanup)
    }
  }

  fail(error) {
    this.patch({
      phase: isCarrierFailure(error) ? 'disconnected' : 'failed',
      writable: false,
      error: error instanceof Error ? error.message : String(error ?? 'Unknown error'),
    })
  }

  async close() {
    if (this.closing !== null) return this.closing
    this.clearAutoTimer()
    this.patch({ phase: 'closing', writable: false })
    this.closing = (async () => {
      try {
        await this.loading
      } catch { /* ignore */ }
      try {
        await this.remote.close(this.sessionId, this.id)
      } catch { /* ignore */ }
      this.detach()
      this.patch({ phase: 'closed', writable: false })
    })()
    return this.closing
  }

  async dispose() {
    this.mounted = false
    this.clearAutoTimer()
    this.lifetime.abort()
    this.detach()
    await Promise.allSettled([...this.detaching])
  }
}

export function createCenterTerminalRuntime() {
  let gateway = null
  let terminalRemote = null
  const sessions = new Map() // key `${sessionId}:${terminalId}` -> CenterTerminalSession
  const holds = new Map() // key `${sessionId}:${terminalId}` -> Hold
  const readyListeners = new Set()

  const keyOf = (sessionId, terminalId) => `${sessionId}:${terminalId}`

  const notifyReady = () => {
    for (const fn of readyListeners) {
      try { fn() } catch { /* ignore */ }
    }
  }

  const ensureHold = (sessionId, terminalId) => {
    const key = keyOf(sessionId, terminalId)
    let hold = holds.get(key)
    if (hold === undefined || hold.failed) {
      if (hold !== undefined) void hold.dispose()
      hold = createHold(gateway, terminalRemote, sessionId, terminalId)
      holds.set(key, hold)
    }
    return hold
  }

  return {
    attachServices(nextGateway, nextTerminalRemote) {
      gateway = nextGateway ?? null
      terminalRemote = nextTerminalRemote ?? null
      notifyReady()
    },

    detachServices() {
      gateway = null
      terminalRemote = null
      for (const s of sessions.values()) void s.dispose()
      sessions.clear()
      for (const h of holds.values()) void h.dispose()
      holds.clear()
      notifyReady()
    },

    isAvailable() {
      return gateway !== null && terminalRemote !== null && typeof gateway.$stream === 'function'
    },

    subscribeAvailability(listener) {
      readyListeners.add(listener)
      return () => { readyListeners.delete(listener) }
    },

    newTerminalId() {
      return randomId()
    },

    getOrCreate(sessionId, terminalId, { resolveAutoCommand } = {}) {
      if (!this.isAvailable()) return null
      const key = keyOf(sessionId, terminalId)
      let model = sessions.get(key)
      if (model === undefined) {
        model = new CenterTerminalSession({
          sessionId,
          terminalId,
          gateway,
          terminalRemote,
          ensureHold,
          resolveAutoCommand,
        })
        sessions.set(key, model)
      }
      return model
    },

    async closeTerminal(sessionId, terminalId) {
      const key = keyOf(sessionId, terminalId)
      const model = sessions.get(key)
      sessions.delete(key)
      const hold = holds.get(key)
      holds.delete(key)
      if (model !== undefined) {
        await model.close()
        await model.dispose()
      } else if (terminalRemote !== null) {
        try { await terminalRemote.close(sessionId, terminalId) } catch { /* ignore */ }
      }
      if (hold !== undefined) await hold.dispose()
    },
  }
}
