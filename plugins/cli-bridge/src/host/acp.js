import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DEFAULT_ACP_IDLE_TTL_MS, DEFAULT_MAX_ACP_POOL_SIZE } from './constants.js'
import { describeAcpToolCall, describeToolOutput } from './tool-summary.js'
import { isDefaultModel, spawnDescriptor } from './process.js'
import { acpContent } from './native-input.js'

/**
 * Where the Antigravity CLI keeps its per-conversation brain directory. It is
 * the only place the model's thought summary is written: neither
 * `--output-format stream-json` nor ACP carries the thought text, only a token
 * count.
 */
export const DEFAULT_THOUGHT_ROOT = join(
  process.env.ANTIGRAVITY_GEMINI_DIR ?? join(homedir(), '.gemini'),
  'antigravity-cli',
  'brain',
)

/**
 * Follow one conversation's transcript and return the thought summaries that
 * appeared since the previous call.
 *
 * The CLI appends a JSON line per step while the turn runs, and each planner
 * step carries a `thinking` string. This is best effort over an internal file:
 * when a CLI version moves or drops it, `read()` reports `null` once and the
 * caller stops asking, so a turn simply shows no thoughts.
 */
export function createThoughtTailer(conversationId, root) {
  if (typeof conversationId !== 'string' || conversationId === '' || typeof root !== 'string') return null
  const file = join(root, conversationId, '.system_generated', 'logs', 'transcript.jsonl')
  let processed = 0
  let misses = 0
  return {
    file,
    read() {
      let text
      try {
        text = readFileSync(file, 'utf8')
      } catch {
        misses += 1
        // A brain directory can appear a second or two after the session does.
        return misses > 90 ? null : []
      }
      const lines = text.split('\n')
      if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop()
      if (lines.length <= processed) return []
      const thoughts = []
      for (let index = processed; index < lines.length; index += 1) {
        const raw = lines[index].trim()
        if (raw === '') continue
        let entry
        try {
          entry = JSON.parse(raw)
        } catch {
          continue
        }
        if (typeof entry.thinking === 'string' && entry.thinking.trim() !== '') {
          thoughts.push(entry.thinking.trim())
        }
      }
      processed = lines.length
      return thoughts
    },
  }
}

/** Map one `agy acp` usage object: its `inputTokens` already excludes cached reads. */
export function mapAcpUsage(raw) {
  if (raw === null || typeof raw !== 'object') return undefined
  const input = Number(raw.inputTokens ?? 0)
  const output = Number(raw.outputTokens ?? 0)
  const cacheRead = Number(raw.cachedReadTokens ?? 0)
  const cacheWrite = Number(raw.cachedWriteTokens ?? 0)
  const thought = Number(raw.thoughtTokens ?? 0)
  const total = Number(raw.totalTokens ?? (input + output + cacheRead + cacheWrite))
  if (!Number.isFinite(input) && !Number.isFinite(output)) return undefined
  const round = (value) => Math.max(0, Math.round(Number.isFinite(value) ? value : 0))
  const usage = {
    inputTokens: round(input),
    outputTokens: round(output),
    totalTokens: round(total),
  }
  if (round(cacheRead) > 0) usage.cacheReadTokens = round(cacheRead)
  if (round(cacheWrite) > 0) usage.cacheWriteTokens = round(cacheWrite)
  if (round(thought) > 0) usage.reasoningTokens = round(thought)
  return usage
}

/**
 * Usage for one Harness assistant message.
 *
 * A vendor CLI is an agent: one Harness request can run dozens of internal model
 * calls, and the CLI's own counters sum every one of them. The Harness reads one
 * assistant message as one model call — it divides the prompt side by the
 * advertised context window to show occupancy — so a summed turn reported 1.8M
 * tokens for a turn whose Harness request was about 24k. This maps the CLI's
 * counters onto the request the Harness made:
 *
 * - prompt side: the request this plugin sent (the same four-characters-per-token
 *   figure the estimate fallback uses);
 * - cache read: the CLI's observed cache-hit share applied to that prompt, so the
 *   footer keeps showing how much of the turn ran from cache;
 * - output: the whole turn's output, because that is what this request produced.
 *
 * @param cumulative - the CLI's summed usage for the turn, when it reports one.
 * @param promptTokens - estimated tokens of the prompt this route sent.
 * @returns usage with disjoint buckets, or undefined when nothing is known.
 */
export function messageUsageFor(cumulative, promptTokens) {
  if (cumulative === undefined) return undefined
  const prompt = Math.max(1, Math.round(promptTokens))
  const cached = Math.max(0, Math.round(cumulative.cacheReadTokens ?? 0))
  const written = Math.max(0, Math.round(cumulative.cacheWriteTokens ?? 0))
  const uncached = Math.max(0, Math.round(cumulative.inputTokens ?? 0))
  const served = uncached + cached + written
  const hit = served > 0 ? Math.min(1, cached / served) : 0
  const cacheReadTokens = Math.round(prompt * hit)
  const output = Math.max(0, Math.round(cumulative.outputTokens ?? 0))
  const usage = {
    inputTokens: prompt - cacheReadTokens,
    outputTokens: output,
    totalTokens: prompt + output,
  }
  if (cacheReadTokens > 0) usage.cacheReadTokens = cacheReadTokens
  if (Number.isFinite(cumulative.reasoningTokens) && cumulative.reasoningTokens > 0) {
    usage.reasoningTokens = cumulative.reasoningTokens
  }
  return usage
}

/** Read one tool-call payload out of an ACP `session/update`. */
export function acpToolLine(update) {
  return describeAcpToolCall(update)
}

/** Collapse an ACP tool result into one short line. */
export function acpToolOutput(rawOutput) {
  if (rawOutput === undefined || rawOutput === null) return ''
  const text = typeof rawOutput === 'string'
    ? rawOutput
    : typeof rawOutput.output === 'string' ? rawOutput.output : ''
  return describeToolOutput(text)
}

/**
 * Persistent ACP session (`agy acp`, `grok agent stdio`, etc.) over
 * newline-delimited JSON-RPC 2.0. Works both locally and inside a WSL distro.
 *
 * One `AcpSession` owns a single ACP child process and `sessionId` so same-vendor
 * turns (including same-vendor model switches via `session/set_model`) can run
 * incrementally without respawning or replaying the whole transcript. If a turn
 * aborts, times out, fails, or the consumer stops early, the child is destroyed
 * immediately so a dirty protocol state is never reused.
 */
export function createAcpSession({
  binPath,
  acpArgv = ['acp'],
  acpAuth = false,
  wslDistro = null,
  cwd,
  env,
  thoughtRoot = undefined,
  onClosed = null,
}) {
  let child = null
  let spawnError = null
  try {
    if (wslDistro !== null) {
      const wslArgv = [
        '-d',
        wslDistro,
        ...(cwd && cwd !== '~' ? ['--cd', cwd] : []),
        '--',
        binPath,
        ...acpArgv,
      ]
      child = spawn('wsl.exe', wslArgv, {
        cwd: process.cwd(),
        env: { ...env, WSL_UTF8: '1' },
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      })
    } else {
      const descriptor = spawnDescriptor(binPath, acpArgv)
      child = descriptor.shell
        ? spawn(descriptor.command, { cwd, env, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, shell: true })
        : spawn(descriptor.file, descriptor.args, { cwd, env, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true })
    }
  } catch (error) {
    spawnError = error
  }

  const inbox = []
  let waiter = null
  let closed = spawnError !== null ? { error: spawnError } : null
  let destroyed = spawnError !== null
  let stderr = ''
  let buffer = ''
  let nextId = 1
  let sessionReady = false
  let promptCapabilities = {}
  let conversationId = null
  let commands = []
  let inspector
  const children = new Map()
  function childUpdate(parent, update) {
    const id = update.sessionId
    if (!id || typeof id !== 'string' || id === conversationId || id === parent) return
    const prior = children.get(id)
    if (prior ? prior.parent !== parent : children.size >= 128) return
    const info = { ...prior, ...update, parent }
    children.set(id, info)
    inspector?.record('agent:' + id, info.title || id, info, info.state?.state ?? 'unknown')
  }
  function publishCommands(update) {
    commands = (Array.isArray(update.availableCommands) ? update.availableCommands : [])
      .filter(c => typeof c?.name === 'string' && /^[\w.:-]{1,100}$/.test(c.name))
      .slice(0, 512).map(c => ({ name: c.name, description: String(c.description ?? '').slice(0, 500),
        hint: String(c.input?.hint ?? '').slice(0, 200) }))
    inspector?.update({ commands })
  }
  let currentModelId = null
  let currentModeId = null
  let availableModes = []
  let tailer = null
  let busy = false
  let lastUsedAt = Date.now()
  let idleTimer
  let closedNotified = false

  const wake = () => {
    const resume = waiter
    waiter = null
    if (resume !== null) resume()
  }

  const clearIdleTimer = () => {
    if (idleTimer !== undefined) {
      clearTimeout(idleTimer)
      idleTimer = undefined
    }
  }

  const notifyClosed = () => {
    if (closedNotified) return
    closedNotified = true
    inspector?.update({ commands: [] })
    inspector = undefined
    if (typeof onClosed === 'function') {
      try { onClosed(session) } catch { /* ignore */ }
    }
  }

  const killChild = () => {
    if (child === null) return
    try {
      child.kill()
    } catch {
      /* the child already exited */
    }
  }

  const destroy = () => {
    clearIdleTimer()
    if (destroyed) return
    destroyed = true
    killChild()
    wake()
    notifyClosed()
  }

  if (child !== null) {
    if (child.stdin !== null) {
      child.stdin.on('error', () => {})
    }
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (chunk) => {
      buffer += chunk
      let index
      while ((index = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, index).trim()
        buffer = buffer.slice(index + 1)
        if (line === '') continue
        try {
          const msg = JSON.parse(line)
          if (msg?.method === 'session/update' && msg.params?.update?.sessionUpdate === 'available_commands_update' &&
              conversationId && msg.params.sessionId === conversationId) {
            publishCommands(msg.params.update)
          } else inbox.push(msg)
        } catch {
          /* a non-JSON line on the protocol stream is not fatal */
        }
      }
      wake()
    })
    child.stderr.setEncoding('utf8')
    child.stderr.on('data', (chunk) => {
      stderr = (stderr + chunk).slice(-8000)
    })
    child.on('error', (error) => {
      closed = { error }
      clearIdleTimer()
      wake()
      notifyClosed()
    })
    child.on('close', (code, signalName) => {
      closed = { code, signalName }
      clearIdleTimer()
      wake()
      notifyClosed()
    })
  }

  const write = (value) => {
    if (child === null || child.stdin === null) return
    try {
      child.stdin.write(`${JSON.stringify(value)}\n`)
    } catch {
      /* the pipe is gone */
    }
  }
  const request = (method, params) => {
    const id = nextId++
    write({ jsonrpc: '2.0', id, method, params })
    return id
  }

  const waitForInput = (ms) => new Promise((resolve) => {
    if (inbox.length > 0 || closed !== null || destroyed) {
      resolve()
      return
    }
    let waitTimer
    const finish = () => {
      if (waitTimer !== undefined) clearTimeout(waitTimer)
      if (waiter === finish) waiter = null
      resolve()
    }
    waiter = finish
    if (ms > 0) waitTimer = setTimeout(finish, ms)
  })

  const targetAcpModeFor = (permissionMode) => {
    if (permissionMode === 'read-only') return 'plan'
    if (permissionMode === 'workspace-write') return 'accept-edits'
    if (permissionMode === 'danger-full-access') return 'auto'
    return null
  }

  const session = {
    get commands() { return commands },
    get conversationId() { return conversationId },
    get currentModelId() { return currentModelId },
    get busy() { return busy },
    get lastUsedAt() { return lastUsedAt },
    isAlive() {
      return !destroyed && closed === null && sessionReady && !busy
    },
    armIdle(ttlMs, onExpire) {
      clearIdleTimer()
      if (!(ttlMs > 0) || destroyed || closed !== null || busy) return
      idleTimer = setTimeout(() => {
        idleTimer = undefined
        destroy()
        if (typeof onExpire === 'function') {
          try { onExpire(session) } catch { /* ignore */ }
        }
      }, ttlMs)
      if (typeof idleTimer.unref === 'function') idleTimer.unref()
    },
    destroy,
    async *runTurn({
      prompt,
      native,
      approve,
      activity,
      ask,
      nativeCommand,
      onSubmitted,
      model = null,
      timeoutMs,
      signal,
      idleMs = 15_000,
      permissionMode = null,
      keepAlive = true,
    }) {
      if (spawnError !== null) {
        yield { kind: 'error', error: spawnError }
        return
      }
      if (destroyed || closed !== null || busy) {
        yield {
          kind: 'exit',
          code: closed?.code ?? 1,
          signalName: closed?.signalName ?? null,
          stderr,
          failure: { message: `${binPath} ACP session is not available.`, code: 'ACP_SESSION_DEAD' },
        }
        return
      }

      clearIdleTimer()
      busy = true
      const startedAlreadyReady = sessionReady
      const startedAt = Date.now()
      let lastActivity = startedAt
      let initId = null
      let authId = null
      let newId = null
      let setupId = null
      let activeSetup = null
      let setupQueue = []
      let promptId = null
      let usage
      const permissionScope = new AbortController()
      let done = false
      let failure
      let timedOut = false
      let aborted = false
      let turnCompletedCleanly = false

      // Discard any stray notifications that arrived while idle between turns.
      if (startedAlreadyReady && inbox.length > 0) {
        inbox.length = 0
      }

      const queueModelAndMode = () => {
        setupQueue = []
        if (!isDefaultModel(model) && model !== currentModelId) {
          setupQueue.push({
            kind: 'set_model',
            targetModel: model,
            method: 'session/set_model',
            params: { sessionId: conversationId, modelId: model },
          })
        }
        const targetMode = targetAcpModeFor(permissionMode)
        if (targetMode !== null && availableModes.includes(targetMode) && currentModeId !== targetMode) {
          setupQueue.push({
            kind: 'set_mode',
            targetMode,
            method: 'session/set_mode',
            params: { sessionId: conversationId, modeId: targetMode },
          })
        }
      }

      const advanceSetupOrPrompt = () => {
        if (setupQueue.length > 0) {
          activeSetup = setupQueue.shift()
          setupId = request(activeSetup.method, activeSetup.params)
          return
        }
        activeSetup = null
        if (nativeCommand && !commands.some(c => '/' + c.name === nativeCommand.split(' ')[0])) {
          failure = { message: 'CLI command no longer available', code: 'CLI_COMMAND' }
          done = true
          return
        }
        const content = native ? acpContent(prompt, native, cwd, promptCapabilities) : [{ type: 'text', text: prompt }]
        onSubmitted?.()
        promptId = request('session/prompt', { sessionId: conversationId, prompt: content })
      }

      const onAbort = () => {
        aborted = true
        destroy()
      }
      if (signal !== undefined) {
        if (signal.aborted) onAbort()
        else signal.addEventListener('abort', onAbort, { once: true })
      }
      let timer
      if (timeoutMs > 0 && !aborted) {
        timer = setTimeout(() => {
          timedOut = true
          destroy()
        }, timeoutMs)
        if (typeof timer.unref === 'function') timer.unref()
      }

      inspector = activity
      activity?.update({ commands })
      for (const info of children.values()) childUpdate(info.parent, info)
      activity?.bindCancel(id => {
        const child = children.get(id)
        if (done || destroyed || !child?.capabilities?.cancel || !['running', 'requires_action'].includes(child.state?.state)) {
          throw Error('Cannot cancel this agent')
        }
        write({ jsonrpc: '2.0', method: 'session/cancel', params: { sessionId: id } })
      })
      if (!aborted) {
        if (startedAlreadyReady) {
          queueModelAndMode()
          advanceSetupOrPrompt()
        } else {
          initId = request('initialize', {
            protocolVersion: 1,
            clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false,
              ...(activity ? { subagents: {} } : {}) },
          })
        }
      }

      try {
        while (!done && !aborted && !timedOut) {
          if ((closed !== null || destroyed) && inbox.length === 0) break
          const out = []
          while (inbox.length > 0) {
            const message = inbox.shift()
            if (message.method === 'session/request_permission') {
              const child = children.get(message.params?.sessionId)
              const related = promptId !== null && (!message.params?.sessionId || message.params.sessionId === conversationId || !!child)
              const choices = (Array.isArray(message.params?.options) ? message.params.options : [])
                .filter(c => typeof c?.optionId === 'string' && ['allow_once', 'reject_once', 'allow_always', 'reject_always'].includes(c.kind))
              const allow = choices.find((choice) => choice.kind === 'allow_once')
              const reject = choices.find((choice) => choice.kind === 'reject_once')
              const tool = message.params?.toolCall ?? {}
              if (related) activity?.record('approval:' + message.id, tool.title ?? 'ACP',
                { options: choices.map(c => ({ name: c.name, kind: c.kind })), input: tool.rawInput ?? tool.locations }, 'DSH')
              const select = chosen => {
                if (permissionScope.signal.aborted || destroyed || done) return
                const outcome = chosen?.optionId ? { outcome: 'selected', optionId: chosen.optionId } : { outcome: 'cancelled' }
                write({ jsonrpc: '2.0', id: message.id, result: { outcome } })
              }
              const respond = granted => select(granted === true ? allow : reject)
              if (!related || permissionMode === 'read-only' || !approve) respond(false)
              else if (permissionMode === 'danger-full-access' && ask && choices.some(c => c.kind.endsWith('_always'))) {
                // Never translate an allowed-once DSH grant into a saved rule.
                // In unrestricted sessions the user can explicitly choose a vendor scope.
                const options = choices.map((c, i) => ({ label: (i + 1) + ' · ' + c.kind, description: String(c.name ?? '') }))
                const question = [tool.title ?? tool.kind, JSON.stringify(tool.rawInput ?? tool.locations)].join('\n')
                Promise.resolve().then(() => ask([{ header: 'ACP · '+ (child?.title ?? conversationId),
                  question, isOther: false, options }], permissionScope.signal)).then(values => {
                  select(choices[options.findIndex(o => o.label === values?.[0]?.[0])] ?? reject)
                }).catch(() => respond(false))
              }
              else if (!allow) respond(false)
              else {
                const input = tool.rawInput ?? tool.locations
                const details = child ? { agent: child.sessionId, cwd: child.cwd, input } : input
                Promise.resolve().then(() => approve(tool.title || tool.kind || 'tool', details, permissionScope.signal))
                  .then(respond, () => respond(false))
              }
              continue
            }
            if (message.method === 'session/update') {
              const owner = message.params?.sessionId ?? conversationId
              if (owner !== conversationId && !children.has(owner)) continue
              const update = message.params?.update ?? {}
              if (update.sessionUpdate === 'subagent_update') {
                childUpdate(owner, update)
                continue
              }
              if (owner !== conversationId || ['session_message', 'session_message_chunk'].includes(update.sessionUpdate)) {
                const label = children.get(owner)?.title || owner
                const body = update.content?.text ?? JSON.stringify(update) + '\n'
                activity?.record('child-output:' + owner, label, body, update.sessionUpdate, true)
                lastActivity = Date.now()
                continue
              }
              if (update.sessionUpdate === 'available_commands_update') publishCommands(update)
              if (update.sessionUpdate === 'plan') activity?.update({ plan: update.entries })
              if (update.sessionUpdate === 'tool_call' || update.sessionUpdate === 'tool_call_update') {
                const detail = { input: update.rawInput, output: update.rawOutput, content: update.content, locations: update.locations }
                const value = Object.values(detail).some(v => v != null) ? JSON.stringify(detail) + '\n' : undefined
                activity?.record(update.toolCallId, update.title ?? update.kind, value, update.status, true)
              }
              if (update.sessionUpdate === 'agent_message_chunk' && update.content?.type !== 'text' && update.content?.type) {
                activity?.record('media:' + update.content.type, update.content.type, JSON.stringify(update.content) + '\n', null, true)
              }
              if (['config_option_update', 'current_mode_update', 'session_info_update'].includes(update.sessionUpdate)) {
                activity?.record(update.sessionUpdate, update.sessionUpdate, update)
              }
              if (update.sessionUpdate === 'agent_message_chunk') {
                const text = typeof update.content?.text === 'string' ? update.content.text : ''
                if (text !== '') {
                  lastActivity = Date.now()
                  out.push({ kind: 'acp-text', text })
                }
                continue
              }
              if (update.sessionUpdate === 'agent_thought_chunk') {
                const thought = typeof update.content?.text === 'string' ? update.content.text.trim() : ''
                if (thought !== '') {
                  lastActivity = Date.now()
                  out.push({ kind: 'acp-note', text: `✻ ${thought}` })
                }
                continue
              }
              if (update.sessionUpdate === 'tool_call') {
                lastActivity = Date.now()
                out.push({ kind: 'acp-tool-start', id: update.toolCallId, text: acpToolLine(update) })
                continue
              }
              if (update.sessionUpdate === 'tool_call_update') {
                lastActivity = Date.now()
                if (update.status === 'completed') {
                  const detail = acpToolOutput(update.rawOutput)
                  out.push({ kind: 'acp-tool-end', id: update.toolCallId, text: detail === '' ? '\n✓' : `\n✓ · ${detail}` })
                } else if (update.status === 'failed') {
                  const detail = acpToolOutput(update.rawOutput)
                  out.push({ kind: 'acp-tool-end', id: update.toolCallId, text: detail === '' ? '\n✗' : `\n✗ · ${detail}` })
                }
                continue
              }
              if (update.sessionUpdate === 'usage_update') {
                usage = mapAcpUsage(update.usage ?? update) ?? usage
                continue
              }
              continue
            }
            if (message.id !== undefined && message.method === undefined) {
              if (message.id === setupId) {
                const finishedStep = activeSetup
                setupId = null
                activeSetup = null
                if (message.error !== undefined) {
                  // On a reused session, a rejected `session/set_model` fails before
                  // prompt dispatch so the caller can respawn cleanly with the new model.
                  if (finishedStep?.kind === 'set_mode' || finishedStep?.kind === 'set_model') {
                    failure = {
                      message: `${binPath} ACP rejected ${finishedStep.method}: ${message.error.message ?? JSON.stringify(message.error)}`,
                      code: startedAlreadyReady ? 'ACP_MODEL_SWITCH_FAILED' : 'ACP_FAILED',
                    }
                    done = true
                    continue
                  }
                } else {
                  if (finishedStep?.kind === 'set_model') currentModelId = finishedStep.targetModel
                  if (finishedStep?.kind === 'set_mode') currentModeId = finishedStep.targetMode
                }
                advanceSetupOrPrompt()
                continue
              }
              if (message.error !== undefined) {
                failure = {
                  message: `${binPath} ACP error: ${message.error.message ?? JSON.stringify(message.error)}`,
                  code: 'ACP_FAILED',
                }
                done = true
                continue
              }
              if (message.id === initId) {
                initId = null
                promptCapabilities = message.result?.agentCapabilities?.promptCapabilities ?? {}
                if (acpAuth === true) {
                  const methods = new Set((message.result?.authMethods ?? []).map((m) => m?.id).filter(Boolean))
                  const methodId = env?.XAI_API_KEY && methods.has('xai.api_key')
                    ? 'xai.api_key'
                    : methods.has('cached_token')
                      ? 'cached_token'
                      : null
                  if (methodId !== null) {
                    authId = request('authenticate', { methodId, _meta: { headless: true } })
                    continue
                  }
                  if (methods.size > 0) {
                    failure = {
                      message: `${binPath} ACP is not authenticated. Run login first or set XAI_API_KEY.`,
                      code: 'CLI_NOT_SIGNED_IN',
                    }
                    done = true
                    continue
                  }
                }
                newId = request('session/new', { cwd, mcpServers: [] })
                continue
              }
              if (message.id === authId) {
                authId = null
                newId = request('session/new', { cwd, mcpServers: [] })
                continue
              }
              if (message.id === newId) {
                newId = null
                const sessionId = message.result?.sessionId
                if (typeof sessionId !== 'string' || sessionId === '') {
                  failure = { message: `${binPath} ACP returned no session id.`, code: 'ACP_FAILED' }
                  done = true
                  continue
                }
                sessionReady = true
                conversationId = sessionId
                currentModelId = message.result?.models?.currentModelId ?? null
                currentModeId = message.result?.modes?.currentModeId ?? null
                availableModes = Array.isArray(message.result?.modes?.availableModes)
                  ? message.result.modes.availableModes.map((m) => m?.id).filter(Boolean)
                  : []
                out.push({ kind: 'acp-session', sessionId })
                queueModelAndMode()
                advanceSetupOrPrompt()
                continue
              }
              if (message.id === promptId) {
                promptId = null
                usage = mapAcpUsage(message.result?.usage) ?? usage
                const stopReason = message.result?.stopReason
                if (typeof stopReason === 'string' && stopReason !== 'end_turn' && stopReason !== 'max_tokens' && stopReason !== 'completed') {
                  failure = {
                    message: `${binPath} ended the turn early (${stopReason}).`,
                    code: 'CLI_FAILED',
                  }
                } else {
                  turnCompletedCleanly = true
                }
                done = true
                continue
              }
            }
          }
          for (const event of out) yield event

          // The thought summary reaches disk just after a step starts; the protocol
          // itself never carries it. Also drain once when the turn completes so
          // trailing thoughts do not bleed into the next reused turn.
          if (tailer === null && conversationId !== null && typeof thoughtRoot === 'string') {
            tailer = createThoughtTailer(conversationId, thoughtRoot)
          }
          if (tailer !== null) {
            const thoughts = tailer.read()
            if (thoughts === null) {
              tailer = null
            } else if (thoughts.length > 0) {
              lastActivity = Date.now()
              for (const thought of thoughts) {
                yield { kind: 'acp-note', text: `✻ ${thought}` }
              }
            }
          }

          if (done) break

          // Poll faster than the heartbeat while a transcript is being followed.
          await waitForInput(tailer !== null ? Math.min(idleMs, 1000) : idleMs)
          if (!done && closed === null && !destroyed && inbox.length === 0 && Date.now() - lastActivity >= idleMs && promptId !== null) {
            yield { kind: 'idle', elapsedMs: Date.now() - startedAt }
            lastActivity = Date.now()
          }
        }
      } finally {
        activity?.bindCancel(undefined)
        permissionScope.abort()
        if (timer !== undefined) clearTimeout(timer)
        if (signal !== undefined) signal.removeEventListener('abort', onAbort)
        busy = false
        lastUsedAt = Date.now()
        if (!keepAlive || !turnCompletedCleanly || aborted || timedOut || closed !== null || failure !== undefined) {
          destroy()
        }
      }

      if (usage !== undefined) yield { kind: 'acp-usage', usage }
      if (aborted) {
        yield { kind: 'abort' }
        return
      }
      if (timedOut) {
        yield { kind: 'timeout' }
        return
      }
      if (closed?.error !== undefined) {
        yield { kind: 'error', error: closed.error }
        return
      }
      if (closed !== null && !sessionReady && !done) {
        // The process died before any ACP session existed: this CLI has no working
        // `acp` subcommand, so the caller may retry on the legacy transport.
        yield {
          kind: 'exit',
          code: closed.code ?? 1,
          signalName: closed.signalName,
          stderr,
          failure: { message: `${binPath} did not start an ACP session.`, code: 'ACP_FAILED' },
        }
        return
      }
      if (closed !== null && !done) {
        const stderrText = stderr.trim()
        const exitDetail = closed.signalName
          ? `signal ${closed.signalName}`
          : (typeof closed.code === 'number' ? `code ${closed.code}` : 'unexpected EOF')
        yield {
          kind: 'exit',
          code: closed.code ?? 1,
          signalName: closed.signalName,
          stderr,
          failure: {
            message: `${binPath} ACP session closed before completing the turn (${exitDetail}).${stderrText === '' ? '' : `\n${stderrText.slice(-1500)}`}`,
            code: 'ACP_SESSION_DEAD',
          },
        }
        return
      }
      if (failure !== undefined) {
        yield { kind: 'exit', code: 0, signalName: null, stderr: '', failure }
        return
      }
      if (closed !== null && closed.code !== 0) {
        yield { kind: 'exit', code: closed.code, signalName: closed.signalName, stderr }
      } else {
        yield { kind: 'exit', code: 0, signalName: null, stderr, sessionId: conversationId }
      }
    },
  }

  return session
}

/** Idle-TTL bounded pool of live ACP subprocesses owned by this plugin instance. */
export function createAcpSessionPool({ idleTtlMs = DEFAULT_ACP_IDLE_TTL_MS, maxSize = DEFAULT_MAX_ACP_POOL_SIZE } = {}) {
  const sessions = new Set()

  function evictIfOverCapacity(exclude = null) {
    while (sessions.size > maxSize) {
      let oldest = null
      for (const candidate of sessions) {
        if (candidate === exclude || candidate.busy) continue
        if (oldest === null || candidate.lastUsedAt < oldest.lastUsedAt) oldest = candidate
      }
      if (oldest === null) break
      sessions.delete(oldest)
      oldest.destroy()
    }
  }

  return {
    get size() { return sessions.size },
    register(session) {
      if (session === null || session === undefined) return
      sessions.add(session)
      evictIfOverCapacity(session)
    },
    touchIdle(session, onExpire = null) {
      if (session === null || session === undefined || !sessions.has(session)) return
      session.armIdle(idleTtlMs, () => {
        sessions.delete(session)
        if (typeof onExpire === 'function') onExpire(session)
      })
      evictIfOverCapacity(session)
    },
    release(session) {
      if (session === null || session === undefined) return
      sessions.delete(session)
      session.destroy()
    },
    destroyAll() {
      const copy = [...sessions]
      sessions.clear()
      for (const session of copy) session.destroy()
    },
  }
}

/** One-shot ACP helper for callers that do not keep sessions alive. */
export async function* runAcp(params) {
  const session = createAcpSession(params)
  for await (const event of session.runTurn({ ...params, keepAlive: false })) {
    yield event
  }
}
