import { MAX_TRACKED_SESSIONS } from './constants.js'
import { extractAssistantPlainText, hashMessages, hashText } from './prompt.js'

/**
 * Per-DSH-session continuity store (Hybrid Scheme B).
 *
 * Tracks the last vendor/model that answered each DSH session plus per-vendor
 * native session bindings (`acpSession` for pooled ACP CLIs, or `nativeSessionId`
 * for `claude --resume` / `codex exec resume` / `agy --resume`).
 *
 * Strict prefix & assistant-text hashing guarantees native sessions are only
 * reused on strict appends with unchanged cwd, WSL distro, permission mode, and
 * system prompt. Any edit, retry, branch, `/compact`, or environment change
 * invalidates the binding and falls back to an enhanced stateless rebuild.
 */
export function createSessionContinuityStore({ acpPool, maxSessions = MAX_TRACKED_SESSIONS } = {}) {
  const sessions = new Map()

  const vendorKeyOf = (providerId, wslDistro = null) => `${providerId}:${wslDistro ?? 'local'}`

  function releaseEntry(entry) {
    if (entry?.acpSession !== null && entry?.acpSession !== undefined) {
      acpPool?.release?.(entry.acpSession)
      entry.acpSession = null
    }
  }

  function evictOldSessions(keepId = null) {
    while (sessions.size > maxSessions) {
      let oldestId = null
      let oldestAt = Infinity
      for (const [id, rec] of sessions) {
        if (id === keepId) continue
        if (rec.updatedAt < oldestAt) {
          oldestAt = rec.updatedAt
          oldestId = id
        }
      }
      if (oldestId === null) break
      const evicted = sessions.get(oldestId)
      sessions.delete(oldestId)
      if (evicted !== undefined) {
        for (const entry of evicted.byVendor.values()) releaseEntry(entry)
        evicted.byVendor.clear()
      }
    }
  }

  function invalidateVendor(dshSessionId, vendorKey) {
    if (!dshSessionId) return
    const record = sessions.get(dshSessionId)
    if (record === undefined) return
    const existing = record.byVendor.get(vendorKey)
    if (existing !== undefined) {
      releaseEntry(existing)
      record.byVendor.delete(vendorKey)
    }
  }

  function planTurn({
    dshSessionId,
    provider,
    model,
    wslDistro = null,
    cwd,
    permissionMode = null,
    systemHash = '',
    messages = [],
    allowNative = true,
  }) {
    const list = Array.isArray(messages) ? messages : []
    const record = typeof dshSessionId === 'string' && dshSessionId !== '' ? sessions.get(dshSessionId) : undefined
    const vendorKey = vendorKeyOf(provider.id, wslDistro)
    const lastTurn = record?.lastTurn ?? null

    if (allowNative && record !== undefined && record.byVendor.has(vendorKey)) {
      const entry = record.byVendor.get(vendorKey)
      const transportAlive = entry.transport === 'acp'
        ? (entry.acpSession !== null && entry.acpSession.isAlive())
        : (typeof entry.nativeSessionId === 'string' && entry.nativeSessionId !== '')
      const envMatches = entry.cwd === cwd
        && entry.wslDistro === wslDistro
        && entry.permissionMode === permissionMode
        && entry.systemHash === systemHash
      const strictAppend = list.length > entry.syncedTotalLen
        && hashMessages(list.slice(0, entry.syncedInputLen)) === entry.syncedInputHash
        && list[entry.syncedInputLen]?.role === 'assistant'
        && hashText(extractAssistantPlainText(list[entry.syncedInputLen])) === entry.assistantTextHash

      if (transportAlive && envMatches && strictAppend) {
        const deltaMessages = list.slice(entry.syncedTotalLen)
        const hasInterveningAssistant = deltaMessages.some((m) => m?.role === 'assistant' || m?.role === 'tool')
        const returnedFromOtherVendor = hasInterveningAssistant
          || (lastTurn !== null && (lastTurn.vendor !== provider.id || lastTurn.wslDistro !== wslDistro))
        const handoff = returnedFromOtherVendor
          ? {
            kind: 'cross-vendor-return',
            fromProviderName: lastTurn?.providerName ?? 'another model',
            fromModel: lastTurn?.model ?? null,
            toProviderName: provider.name,
            toModel: model ?? null,
          }
          : null
        return { mode: 'delta', resumeEntry: entry, deltaMessages, handoff }
      }
      invalidateVendor(dshSessionId, vendorKey)
    }

    const hasPriorAssistant = list.some((m) => m?.role === 'assistant')
    let handoff = null
    if (hasPriorAssistant) {
      if (lastTurn !== null && (lastTurn.vendor !== provider.id || lastTurn.wslDistro !== wslDistro)) {
        handoff = {
          kind: 'cross-vendor',
          fromProviderName: lastTurn.providerName,
          fromModel: lastTurn.model,
          toProviderName: provider.name,
          toModel: model ?? null,
        }
      } else if (lastTurn === null) {
        handoff = {
          kind: 'external-history',
          fromProviderName: null,
          fromModel: null,
          toProviderName: provider.name,
          toModel: model ?? null,
        }
      }
    }
    return { mode: 'full', resumeEntry: null, deltaMessages: null, handoff }
  }

  function recordSuccess({
    dshSessionId,
    provider,
    model,
    wslDistro = null,
    cwd,
    permissionMode = null,
    systemHash = '',
    messages = [],
    assistantText = '',
    transport,
    nativeSessionId = null,
    commands,
    acpSession = null,
  }) {
    if (typeof dshSessionId !== 'string' || dshSessionId === '') {
      if (acpSession !== null) acpPool?.release?.(acpSession)
      return
    }
    const now = Date.now()
    let record = sessions.get(dshSessionId)
    if (record === undefined) {
      record = { lastTurn: null, byVendor: new Map(), updatedAt: now }
      sessions.set(dshSessionId, record)
    }
    record.updatedAt = now
    record.lastTurn = {
      vendor: provider.id,
      providerName: provider.name,
      model: model ?? null,
      wslDistro,
      updatedAt: now,
    }

    const vendorKey = vendorKeyOf(provider.id, wslDistro)
    const previous = record.byVendor.get(vendorKey)
    if (previous?.acpSession !== null && previous?.acpSession !== undefined && previous.acpSession !== acpSession) {
      acpPool?.release?.(previous.acpSession)
    }

    const list = Array.isArray(messages) ? messages : []
    const canKeepAcp = transport === 'acp' && acpSession !== null && acpSession.isAlive()
    const canKeepCli = transport === 'cli' && typeof nativeSessionId === 'string' && nativeSessionId !== ''

    if (canKeepAcp || canKeepCli) {
      const entry = {
        vendor: provider.id,
        wslDistro,
        transport,
        nativeSessionId: canKeepAcp ? (acpSession.conversationId ?? nativeSessionId ?? null) : nativeSessionId,
        commands,
        acpSession: canKeepAcp ? acpSession : null,
        cwd,
        permissionMode,
        systemHash,
        lastModel: model ?? null,
        syncedInputLen: list.length,
        syncedInputHash: hashMessages(list),
        assistantTextHash: hashText(assistantText),
        syncedTotalLen: list.length + 1,
        updatedAt: now,
      }
      record.byVendor.set(vendorKey, entry)
      if (canKeepAcp) {
        acpPool?.touchIdle?.(acpSession, () => {
          const current = record.byVendor.get(vendorKey)
          if (current?.acpSession === acpSession) {
            current.acpSession = null
            record.byVendor.delete(vendorKey)
          }
        })
      }
    } else {
      if (acpSession !== null) acpPool?.release?.(acpSession)
      record.byVendor.delete(vendorKey)
    }
    evictOldSessions(dshSessionId)
  }

  function invalidateAllForVendor(providerId, wslDistro = null) {
    const key = vendorKeyOf(providerId, wslDistro)
    for (const [id] of sessions) {
      invalidateVendor(id, key)
    }
  }

  function clear() {
    for (const record of sessions.values()) {
      for (const entry of record.byVendor.values()) releaseEntry(entry)
      record.byVendor.clear()
    }
    sessions.clear()
    acpPool?.destroyAll?.()
  }

  return {
    get size() { return sessions.size },
    vendorKeyOf,
    planTurn,
    recordSuccess,
    invalidateVendor,
    invalidateAllForVendor,
    clear,
  }
}
