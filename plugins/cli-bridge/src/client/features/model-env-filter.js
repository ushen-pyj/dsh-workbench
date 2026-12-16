import { envFilterEnabled, registerStateSync } from '../api.js'

/** Normalize a WSL distro name to the route slug used by the Host half. */
export function wslDistroSlug(distro) {
  return String(distro ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'wsl'
}

/**
 * Which environment a Session's workspace belongs to.
 *
 * A Windows DSH opens both Windows folders and WSL folders: a WSL folder is
 * addressed through `\\wsl.localhost\<distro>\...`. A Linux absolute path
 * means the page itself runs inside a WSL Host, where there is nothing to
 * filter (all routes there are that distro's own). An empty/missing cwd
 * returns `unknown` instead of assuming Windows so a blank Session whose
 * metadata has not landed yet never hides WSL models.
 */
export function workspaceEnvironmentOf(cwd) {
  const raw = String(cwd ?? '').trim()
  if (raw === '') return { kind: 'unknown' }
  const normalized = raw.replace(/\//g, '\\')
  const wsl = /^\\\\wsl(?:\.localhost|\$)\\([^\\]+)/i.exec(normalized)
  if (wsl !== null) return { kind: 'wsl', distro: wsl[1].trim().toLowerCase() }
  if (raw.startsWith('/')) return { kind: 'guest' }
  return { kind: 'windows' }
}

/** Whether a CLI provider group belongs to the Session's workspace environment. */
export function groupMatchesEnvironment(group, env) {
  const label = typeof group?.name === 'string' ? group.name : ''
  const labelMatch = /\(WSL:\s*([^)]+)\)\s*$/i.exec(label)
  const id = typeof group?.id === 'string' ? group.id : ''
  const isWslId = id.startsWith('dsh-workbench-wsl-')
  if (env.kind === 'wsl') {
    if (labelMatch !== null) {
      return labelMatch[1].trim().toLowerCase() === env.distro
    }
    if (isWslId) {
      return id.startsWith(`dsh-workbench-wsl-${wslDistroSlug(env.distro)}-`)
    }
    return false
  }
  return labelMatch === null && !isWslId
}

/**
 * Keep only the CLI providers of the Session's own environment.
 *
 * The model catalog is Host-wide, so without this a Windows workspace also
 * offers WSL models (and vice versa); sending one is rejected later by the
 * workspace-isolation check. The group that carries a cross-environment
 * current selection is narrowed to just that single model and placed after
 * the environment's own CLI groups so the trigger keeps its label without
 * burying the workspace's usable models.
 */
export function filterModelStateForSession(state, cwd) {
  if (state === null || typeof state !== 'object') return state
  const groups = Array.isArray(state.groups) ? state.groups : []
  if (groups.length === 0) return state
  const env = workspaceEnvironmentOf(cwd)
  if (env.kind === 'guest' || env.kind === 'unknown') return state
  const current = state.current ?? null
  const keptMatching = []
  const keptRetained = []
  let changed = false
  for (const group of groups) {
    const isCli = typeof group?.id === 'string' && group.id.startsWith('dsh-workbench-')
    if (!isCli) {
      keptMatching.push(group)
      continue
    }
    if (groupMatchesEnvironment(group, env)) {
      keptMatching.push(group)
      continue
    }
    changed = true
    if (current !== null && current.provider === group.id) {
      const allModels = Array.isArray(group.models) ? group.models : []
      const models = allModels.filter((model) => model.id === current.model)
      if (models.length > 0) {
        keptRetained.push(models.length === allModels.length ? group : { ...group, models })
      }
    }
  }
  if (!changed) return state
  return { ...state, groups: [...keptMatching, ...keptRetained] }
}

/**
 * Resolve a Session's workspace path across all available client stores.
 *
 * A newly created blank Session (`sessions.create({ workspaceId })`) first
 * appears in `sessions.list` as a placeholder without `cwd`, while
 * `workspaces.list` already records the workspace path and `sessionIds`,
 * and the live binding's `workingDirectory` projection also carries it.
 */
function resolveSessionCwd(sessionId, sessions, workspaces) {
  try {
    const list = sessions?.list?.getSnapshot?.()
    const fromList = list?.byId?.[sessionId]?.cwd
    if (typeof fromList === 'string' && fromList.trim() !== '') return fromList.trim()
  } catch {
    /* ignore */
  }
  try {
    const items = workspaces?.list?.getSnapshot?.()?.items
    if (Array.isArray(items)) {
      const ws = items.find((item) => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId))
      if (typeof ws?.path === 'string' && ws.path.trim() !== '') return ws.path.trim()
    }
  } catch {
    /* ignore */
  }
  try {
    const binding = sessions?.binding?.(sessionId)
    const wd = binding?.session?.projections?.faceOf?.('workingDirectory')?.getSnapshot?.()
    if (typeof wd === 'string' && wd.trim() !== '') return wd.trim()
  } catch {
    /* ignore */
  }
  return null
}

// --------------------------------- Per-workspace / per-env model auto-sync

const WORKSPACE_MODELS_STORAGE_KEY = 'dsh-workbench-cli-workspace-models-v1'

function normalizeWorkspaceKey(cwd) {
  const raw = String(cwd ?? '').trim()
  if (raw === '') return null
  if (raw.startsWith('/') && !raw.startsWith('//')) {
    return raw.replace(/\/+$/, '') || '/'
  }
  return raw.replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase()
}

function envKeyOf(env) {
  if (env === null || env === undefined) return null
  if (env.kind === 'windows') return 'windows'
  if (env.kind === 'wsl' && typeof env.distro === 'string' && env.distro !== '') return `wsl:${env.distro}`
  if (env.kind === 'guest') return 'guest'
  return null
}

function vendorIdOfProvider(providerId) {
  const id = String(providerId ?? '')
  if (!id.startsWith('dsh-workbench-')) return null
  if (id.startsWith('dsh-workbench-wsl-')) {
    const match = /-(claude|codex|antigravity|grok)$/.exec(id)
    return match !== null ? match[1] : null
  }
  const rest = id.slice('dsh-workbench-'.length)
  return rest === '' ? null : rest
}

function sanitizeSelection(sel) {
  if (sel === null || typeof sel !== 'object') return null
  if (typeof sel.provider !== 'string' || sel.provider === '') return null
  if (typeof sel.model !== 'string' || sel.model === '') return null
  return {
    provider: sel.provider,
    model: sel.model,
    ...(typeof sel.reasoningEffort === 'string' && sel.reasoningEffort !== ''
      ? { reasoningEffort: sel.reasoningEffort }
      : {}),
  }
}

function sameSelection(a, b) {
  if (a === null || a === undefined || b === null || b === undefined) return false
  return a.provider === b.provider
    && a.model === b.model
    && (a.reasoningEffort ?? undefined) === (b.reasoningEffort ?? undefined)
}

function modelKey(selection) {
  return JSON.stringify([selection.provider, selection.model])
}

function loadWorkspaceModelPrefs() {
  const empty = { byWorkspace: {}, byEnv: {}, effortByModel: Object.create(null) }
  try {
    const raw = globalThis.localStorage?.getItem(WORKSPACE_MODELS_STORAGE_KEY)
    if (!raw) return empty
    const parsed = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object') return empty
    const byWorkspace = {}
    const byEnv = {}
    if (parsed.byWorkspace !== null && typeof parsed.byWorkspace === 'object') {
      for (const [k, v] of Object.entries(parsed.byWorkspace)) {
        const clean = sanitizeSelection(v)
        if (clean !== null) byWorkspace[k] = clean
      }
    }
    if (parsed.byEnv !== null && typeof parsed.byEnv === 'object') {
      for (const [k, v] of Object.entries(parsed.byEnv)) {
        const clean = sanitizeSelection(v)
        if (clean !== null) byEnv[k] = clean
      }
    }
    const effortByModel = Object.create(null)
    if (parsed.effortByModel && typeof parsed.effortByModel === 'object') {
      for (const [key, effort] of Object.entries(parsed.effortByModel)) {
        if (effort === null || (typeof effort === 'string' && effort !== '')) effortByModel[key] = effort
      }
    } else {
      // Older installations only stored the last selection for each workspace/environment.
      for (const selection of [...Object.values(byWorkspace), ...Object.values(byEnv)]) {
        effortByModel[modelKey(selection)] = selection.reasoningEffort ?? null
      }
    }
    return { byWorkspace, byEnv, effortByModel }
  } catch {
    return empty
  }
}

const workspaceModelPrefs = loadWorkspaceModelPrefs()

function persistWorkspaceModelPrefs() {
  try {
    globalThis.localStorage?.setItem(WORKSPACE_MODELS_STORAGE_KEY, JSON.stringify(workspaceModelPrefs))
  } catch {
    /* ignore storage quota / private mode */
  }
}

function restoreModelEffort(selection, current, groups) {
  // On the current model, an omitted effort is an explicit reset to Default.
  if (current && current.provider === selection.provider && current.model === selection.model) return selection
  const effort = workspaceModelPrefs.effortByModel[modelKey(selection)]
  if (!effort) return selection
  const group = groups?.find((g) => g.id === selection.provider)
  const reasoning = group?.models?.find((m) => m.id === selection.model)?.reasoning
  // The composer sends just the model. /model also sends its catalog default.
  if (selection.reasoningEffort !== undefined && selection.reasoningEffort !== reasoning?.defaultEffort) return selection
  return reasoning?.efforts?.some((level) => level.id === effort)
    ? { ...selection, reasoningEffort: effort }
    : selection
}

function rememberModelEffort(selection, previous) {
  const { effortByModel } = workspaceModelPrefs
  // Capture a session opened before the upgrade without reviving a cleared preference.
  if (previous?.reasoningEffort && effortByModel[modelKey(previous)] === undefined) {
    effortByModel[modelKey(previous)] = previous.reasoningEffort
  }
  effortByModel[modelKey(selection)] = selection.reasoningEffort ?? null
  persistWorkspaceModelPrefs()
}

function selectionMatchesEnv(selection, env, groups = null) {
  if (selection === null || selection === undefined) return false
  const providerId = typeof selection.provider === 'string' ? selection.provider : ''
  if (!providerId.startsWith('dsh-workbench-')) return true
  if (env.kind === 'guest' || env.kind === 'unknown') return true
  const group = Array.isArray(groups) ? groups.find((g) => g?.id === providerId) : null
  return groupMatchesEnvironment(group ?? { id: providerId, name: '' }, env)
}

function recordWorkspacePreference(cwd, selection, groups, { onlyIfEmpty = false } = {}) {
  const clean = sanitizeSelection(selection)
  if (clean === null) return
  const wsKey = normalizeWorkspaceKey(cwd)
  const env = workspaceEnvironmentOf(cwd)
  const envKey = envKeyOf(env)
  if (!selectionMatchesEnv(clean, env, groups)) return
  let changed = false
  if (wsKey !== null && (!onlyIfEmpty || workspaceModelPrefs.byWorkspace[wsKey] === undefined)) {
    if (!sameSelection(workspaceModelPrefs.byWorkspace[wsKey], clean)) {
      workspaceModelPrefs.byWorkspace[wsKey] = clean
      changed = true
    }
  }
  if (envKey !== null && (!onlyIfEmpty || workspaceModelPrefs.byEnv[envKey] === undefined)) {
    if (!sameSelection(workspaceModelPrefs.byEnv[envKey], clean)) {
      workspaceModelPrefs.byEnv[envKey] = clean
      changed = true
    }
  }
  if (changed) persistWorkspaceModelPrefs()
}

function seedPrefsFromSessionList(sessions) {
  try {
    const byId = sessions?.list?.getSnapshot?.()?.byId
    if (byId === null || typeof byId !== 'object') return
    const entries = Object.values(byId)
      .filter((item) => item !== null && typeof item === 'object' && typeof item.cwd === 'string' && item.cwd.trim() !== '')
      .sort((a, b) => Number(b.updatedAt ?? b.createdAt ?? 0) - Number(a.updatedAt ?? a.createdAt ?? 0))
    for (const item of entries) {
      const pv = item.projectionValues?.modelSelection
      const sel = pv?.next ?? pv?.pending ?? pv?.lastUsed ?? null
      if (sel !== null) recordWorkspacePreference(item.cwd, sel, null, { onlyIfEmpty: true })
    }
  } catch {
    /* ignore */
  }
}

function buildSelectionForModel(group, model, preferredEffort) {
  const efforts = Array.isArray(model?.reasoning?.efforts) ? model.reasoning.efforts : []
  let effort
  if (typeof preferredEffort === 'string' && preferredEffort !== '' && efforts.some((e) => e?.id === preferredEffort)) {
    effort = preferredEffort
  } else if (typeof model?.reasoning?.defaultEffort === 'string' && model.reasoning.defaultEffort !== '') {
    effort = model.reasoning.defaultEffort
  }
  return {
    provider: group.id,
    model: model.id,
    ...(effort !== undefined ? { reasoningEffort: effort } : {}),
  }
}

const LEGACY_EFFORT_SUFFIX_RE = /^(.+)-(none|minimal|low|medium|high|xhigh|max)$/i

function findModelWithLegacyEffortFallback(models, modelId, preferredEffort) {
  if (!Array.isArray(models) || typeof modelId !== 'string' || modelId === '') return null
  const exact = models.find((m) => m?.id === modelId)
  if (exact !== undefined) return { model: exact, effort: preferredEffort }
  const legacy = LEGACY_EFFORT_SUFFIX_RE.exec(modelId)
  if (legacy !== null) {
    const baseModel = models.find((m) => m?.id === legacy[1])
    if (baseModel !== undefined) {
      return { model: baseModel, effort: preferredEffort || legacy[2].toLowerCase() }
    }
  }
  return null
}

function resolveRoutableSelection(candidate, groups, { allowProviderFallback = false } = {}) {
  if (candidate === null || candidate === undefined || !Array.isArray(groups)) return null
  const group = groups.find((g) => g?.id === candidate.provider)
  if (group === undefined || !Array.isArray(group.models) || group.models.length === 0) return null
  const matched = findModelWithLegacyEffortFallback(group.models, candidate.model, candidate.reasoningEffort)
  if (matched !== null) {
    // An omitted effort is itself a preference to follow the provider default.
    return matched.effort === undefined
      ? { provider: group.id, model: matched.model.id }
      : buildSelectionForModel(group, matched.model, matched.effort)
  }
  if (allowProviderFallback) return buildSelectionForModel(group, group.models[0], candidate.reasoningEffort)
  return null
}

function matchingGroupsForEnv(groups, env) {
  if (!Array.isArray(groups)) return []
  if (env.kind === 'guest' || env.kind === 'unknown') return groups
  return groups.filter((group) => {
    const isCli = typeof group?.id === 'string' && group.id.startsWith('dsh-workbench-')
    return !isCli || groupMatchesEnvironment(group, env)
  })
}

function pickFallbackSelectionForEnv(rawCurrent, matchingGroups, cwd, env) {
  const wsKey = normalizeWorkspaceKey(cwd)
  const envKey = envKeyOf(env)
  const byWs = wsKey !== null ? resolveRoutableSelection(workspaceModelPrefs.byWorkspace[wsKey], matchingGroups, { allowProviderFallback: true }) : null
  if (byWs !== null) return byWs
  const byEnv = envKey !== null ? resolveRoutableSelection(workspaceModelPrefs.byEnv[envKey], matchingGroups, { allowProviderFallback: true }) : null
  if (byEnv !== null) return byEnv
  // Map the same vendor CLI across environments (e.g. Windows Antigravity <-> WSL Antigravity).
  const currentVendor = vendorIdOfProvider(rawCurrent?.provider)
  if (currentVendor !== null) {
    const sameVendorGroup = matchingGroups.find((g) => vendorIdOfProvider(g?.id) === currentVendor && Array.isArray(g?.models) && g.models.length > 0)
    if (sameVendorGroup !== undefined) {
      const matched = findModelWithLegacyEffortFallback(sameVendorGroup.models, rawCurrent?.model, rawCurrent?.reasoningEffort)
      return buildSelectionForModel(
        sameVendorGroup,
        matched?.model ?? sameVendorGroup.models[0],
        matched?.effort ?? rawCurrent?.reasoningEffort,
      )
    }
  }
  // Otherwise prefer the first available CLI group in this environment, then any group.
  const firstCli = matchingGroups.find((g) => typeof g?.id === 'string' && g.id.startsWith('dsh-workbench-') && Array.isArray(g?.models) && g.models.length > 0)
  if (firstCli !== undefined) return buildSelectionForModel(firstCli, firstCli.models[0], undefined)
  const firstAny = matchingGroups.find((g) => Array.isArray(g?.models) && g.models.length > 0)
  if (firstAny !== undefined) return buildSelectionForModel(firstAny, firstAny.models[0], undefined)
  return null
}

/** Wrap one Session directory's snapshot source & select verb (idempotent per directory). */
function wrapDirectory(directory, sessionId, sessions, getWorkspaces, metaWatchers) {
  const store = directory?.store
  if (store === null || typeof store !== 'object' || typeof store.getSnapshot !== 'function') return
  if (store.__dshWorkbenchEnvFilter === true) return
  if (!envFilterEnabled && directory.__dshWorkbenchSelectWrapped === true) return
  const originalGetSnapshot = store.getSnapshot.bind(store)
  const originalSubscribe = typeof store.subscribe === 'function' ? store.subscribe.bind(store) : null
  const originalSelect = typeof directory.select === 'function' ? directory.select.bind(directory) : null
  // `useSyncExternalStore` requires an unchanged reference while neither the
  // underlying directory snapshot nor the Session's resolved cwd changed.
  let cachedRaw = null
  let cachedCwd
  let cachedValue = null
  let activeSubscribers = 0
  let syncQueued = false
  let autoSelecting = false
  let lastAutoAttempt = null
  let manualSelectionsInFlight = 0
  let manualSelectionVersion = 0
  let acceptedManualChoice = null
  const currentCwd = () => resolveSessionCwd(sessionId, sessions, getWorkspaces())

  const runWorkspaceModelSync = async () => {
    if (originalSelect === null) return
    const cwd = currentCwd()
    if (cwd === null) return
    const raw = originalGetSnapshot()
    if (raw === null || typeof raw !== 'object') return
    if (acceptedManualChoice !== null && !acceptedManualChoice.remembered) {
      recordWorkspacePreference(cwd, acceptedManualChoice.selection, raw.groups)
      acceptedManualChoice.remembered = true
    }
    if (activeSubscribers <= 0 || manualSelectionsInFlight > 0 || autoSelecting) return
    if (raw.status !== 'ready' || raw.pending !== null || raw.current === null) return
    if (!Array.isArray(raw.groups) || raw.groups.length === 0) return
    try {
      if (sessions?.subagentAddress?.(sessionId) !== undefined) return
    } catch {
      /* ignore */
    }
    const env = workspaceEnvironmentOf(cwd)
    if (env.kind === 'unknown') return
    const matchingGroups = matchingGroupsForEnv(raw.groups, env)
    if (matchingGroups.length === 0) return

    let isBlank = false
    let recorded = null
    try {
      const session = sessions?.binding?.(sessionId)?.session
      const listed = sessions?.list?.getSnapshot?.()?.byId?.[sessionId]
      isBlank = (session?.getSnapshot?.()?.blank ?? listed?.blank) === true
      const projected = session?.projections?.faceOf?.('modelSelection')?.getSnapshot?.()
        ?? listed?.projectionValues?.modelSelection
      recorded = sanitizeSelection(projected?.next ?? projected?.pending ?? projected?.lastUsed)
    } catch {
      /* ignore */
    }
    // The selection RPC can settle before its projection reaches this client.
    if (acceptedManualChoice !== null && !acceptedManualChoice.projected) {
      if (sameSelection(recorded, acceptedManualChoice.selection)) {
        acceptedManualChoice.projected = true
      } else if (selectionMatchesEnv(acceptedManualChoice.selection, env, raw.groups)) {
        return
      }
    }

    const current = recorded ?? raw.current
    const isCurrentCli = typeof current.provider === 'string' && current.provider.startsWith('dsh-workbench-')
    const currentGroup = raw.groups.find((g) => g?.id === current.provider)
    const isCrossEnvMismatch = (env.kind === 'windows' || env.kind === 'wsl')
      && isCurrentCli
      && !groupMatchesEnvironment(currentGroup ?? { id: current.provider, name: '' }, env)

    // Seed remembered preference from sessions that already have a valid explicit model.
    if (recorded !== null && !isCrossEnvMismatch) {
      recordWorkspacePreference(cwd, recorded, raw.groups, { onlyIfEmpty: true })
      return
    }

    let target = null
    if (isCrossEnvMismatch) {
      seedPrefsFromSessionList(sessions)
      target = pickFallbackSelectionForEnv(current, matchingGroups, cwd, env)
    } else if (isBlank) {
      seedPrefsFromSessionList(sessions)
      const wsKey = normalizeWorkspaceKey(cwd)
      const envKey = envKeyOf(env)
      target = (wsKey !== null ? resolveRoutableSelection(workspaceModelPrefs.byWorkspace[wsKey], matchingGroups) : null)
        ?? (envKey !== null ? resolveRoutableSelection(workspaceModelPrefs.byEnv[envKey], matchingGroups) : null)
    }

    if (target === null || sameSelection(target, current)) return
    const attemptKey = JSON.stringify([normalizeWorkspaceKey(cwd), current, target])
    if (lastAutoAttempt === attemptKey) return
    lastAutoAttempt = attemptKey
    autoSelecting = true
    try {
      await originalSelect(target)
    } finally {
      autoSelecting = false
    }
  }

  const scheduleWorkspaceModelSync = () => {
    if (syncQueued) return
    syncQueued = true
    queueMicrotask(() => {
      syncQueued = false
      void runWorkspaceModelSync().catch(() => {})
    })
  }

  if (originalSelect !== null && directory.__dshWorkbenchSelectWrapped !== true) {
    directory.select = async function wrappedSelect(selection) {
      const version = ++manualSelectionVersion
      manualSelectionsInFlight += 1
      try {
        const raw = originalGetSnapshot()
        const previous = envFilterEnabled && acceptedManualChoice && !acceptedManualChoice.projected
          ? acceptedManualChoice.selection
          : raw.current
        const target = restoreModelEffort(selection, previous, raw.groups)
        const result = await originalSelect(target)
        const clean = sanitizeSelection(target)
        if (clean !== null && result?.ok !== false && version > (acceptedManualChoice?.version ?? 0)) {
          rememberModelEffort(clean, previous)
          acceptedManualChoice = { version, selection: clean, remembered: false, projected: false }
        }
        return result
      } finally {
        manualSelectionsInFlight -= 1
        if (envFilterEnabled) scheduleWorkspaceModelSync()
      }
    }
    try {
      Object.defineProperty(directory, '__dshWorkbenchSelectWrapped', { value: true, enumerable: false })
    } catch {
      /* ignore */
    }
  }

  // Model effort memory is independent of workspace filtering and auto-sync.
  if (!envFilterEnabled) return
  store.getSnapshot = () => {
    const raw = originalGetSnapshot()
    try {
      const cwd = currentCwd()
      if (raw === cachedRaw && cwd === cachedCwd && cachedValue !== null) return cachedValue
      const next = filterModelStateForSession(raw, cwd)
      cachedRaw = raw
      cachedCwd = cwd
      cachedValue = next
      return next
    } catch {
      return raw
    }
  }

  if (originalSubscribe !== null) {
    store.subscribe = (listener) => {
      activeSubscribers += 1
      const unsubs = []
      const onStoreChange = () => {
        scheduleWorkspaceModelSync()
        listener()
      }
      const unsubStore = originalSubscribe(onStoreChange)
      if (typeof unsubStore === 'function') unsubs.push(unsubStore)
      let lastCwd = currentCwd()
      const onMetaChange = () => {
        scheduleWorkspaceModelSync()
        const nextCwd = currentCwd()
        if (nextCwd === lastCwd) return
        lastCwd = nextCwd
        listener()
      }
      const addSub = (observable) => {
        try {
          const off = observable?.subscribe?.(onMetaChange)
          if (typeof off === 'function') unsubs.push(off)
        } catch {
          /* ignore */
        }
      }
      addSub(sessions?.list)
      addSub(getWorkspaces()?.list)
      try {
        addSub(sessions?.binding?.(sessionId)?.session?.projections?.faceOf?.('workingDirectory'))
      } catch {
        /* ignore */
      }
      if (metaWatchers !== undefined) metaWatchers.add(onMetaChange)
      // Check immediately on mount (e.g. switching to another workspace's blank session).
      scheduleWorkspaceModelSync()
      return () => {
        activeSubscribers = Math.max(0, activeSubscribers - 1)
        if (metaWatchers !== undefined) metaWatchers.delete(onMetaChange)
        for (const off of unsubs) {
          try { off() } catch { /* ignore */ }
        }
      }
    }
  }

  try {
    Object.defineProperty(store, '__dshWorkbenchEnvFilter', { value: true, enumerable: false })
  } catch {
    /* a frozen store simply stays unfiltered */
  }
}

function hiddenModelsFingerprint(bridgeState) {
  if (bridgeState === null || typeof bridgeState !== 'object') return null
  const entries = []
  const collect = (list) => {
    if (!Array.isArray(list)) return
    for (const provider of list) {
      if (typeof provider?.route !== 'string') continue
      const hidden = Array.isArray(provider.hiddenModels)
        ? [...provider.hiddenModels].filter((id) => typeof id === 'string').sort()
        : []
      entries.push(`${provider.route}:${hidden.join(',')}`)
    }
  }
  collect(bridgeState.providers)
  if (bridgeState.wslProviders !== null && typeof bridgeState.wslProviders === 'object') {
    for (const list of Object.values(bridgeState.wslProviders)) collect(list)
  }
  entries.sort()
  return entries.join('|')
}

/**
 * Install the per-Session filter once the model-directory service exists.
 * Both services are optional here: a composition without model selection
 * simply never calls the patch.
 */
export function installModelEnvironmentFilter(context) {
  try {
    let workspacesService
    const metaWatchers = new Set()
    const notifyMetaWatchers = () => {
      for (const watcher of metaWatchers) {
        try { watcher() } catch { /* ignore */ }
      }
    }
    if (envFilterEnabled) {
      try {
        context.inject(['workspaces'], (wsScope) => {
          const ws = wsScope.get('workspaces')
          workspacesService = ws
          notifyMetaWatchers()
          let unsubWs
          try {
            unsubWs = ws?.list?.subscribe?.(notifyMetaWatchers)
          } catch {
            unsubWs = undefined
          }
          wsScope.effect(() => () => {
            if (typeof unsubWs === 'function') {
              try { unsubWs() } catch { /* ignore */ }
            }
            if (workspacesService === ws) workspacesService = undefined
          })
        })
      } catch {
        /* workspaces service is optional */
      }
    }

    context.inject(['modelDirectories', 'sessions'], (scope) => {
      try {
        const resolver = scope.get('modelDirectories')
        const sessions = scope.get('sessions')
        if (resolver === undefined || typeof resolver.directoryFor !== 'function') return
        const rawResolver = resolver[Symbol.for('cordis.original')] ?? resolver
        const trackedRefs = new Set()
        const trackDirectory = (directory) => {
          if (directory === null || directory === undefined) return
          if (typeof WeakRef === 'function') {
            for (const ref of trackedRefs) {
              const value = ref.deref()
              if (value === undefined) trackedRefs.delete(ref)
              else if (value === directory) return
            }
            trackedRefs.add(new WeakRef(directory))
          } else {
            trackedRefs.add(directory)
          }
        }
        const collectLiveDirectories = () => {
          const dirs = new Set()
          for (const entry of trackedRefs) {
            if (typeof WeakRef === 'function' && entry instanceof WeakRef) {
              const value = entry.deref()
              if (value === undefined) trackedRefs.delete(entry)
              else dirs.add(value)
            } else if (entry !== null && entry !== undefined) {
              dirs.add(entry)
            }
          }
          try {
            const liveDirs = rawResolver?.live?.directories?.values
            if (liveDirs !== undefined && typeof liveDirs[Symbol.iterator] === 'function') {
              for (const dir of liveDirs) {
                if (dir !== null && dir !== undefined) dirs.add(dir)
              }
            }
          } catch {
            /* private field layout changed */
          }
          try {
            const byId = sessions?.list?.getSnapshot?.()?.byId ?? {}
            for (const id of Object.keys(byId)) {
              if (sessions?.scope?.(id) === undefined || sessions?.binding?.(id) === undefined) continue
              try {
                const dir = resolver.directoryFor(id)
                if (dir !== null && dir !== undefined) dirs.add(dir)
              } catch { /* ignore */ }
            }
          } catch {
            /* ignore */
          }
          return dirs
        }
        let lastHiddenFp = null
        const unsubVisibilitySync = registerStateSync((bridgeState) => {
          const nextFp = hiddenModelsFingerprint(bridgeState)
          if (nextFp === null) return
          if (lastHiddenFp === null) {
            lastHiddenFp = nextFp
            return
          }
          if (nextFp === lastHiddenFp) return
          lastHiddenFp = nextFp
          for (const dir of collectLiveDirectories()) {
            try { void dir.load?.().catch?.(() => {}) } catch { /* ignore */ }
          }
        })

        if (envFilterEnabled) seedPrefsFromSessionList(sessions)
        const getWorkspaces = () => workspacesService ?? scope.get('workspaces')
        const original = rawResolver.directoryFor
        const hasOwnOriginal = Object.prototype.hasOwnProperty.call(rawResolver, 'directoryFor')
        const wrapExisting = () => {
          // Wrap directories already materialized before this plugin loaded
          // (for example, a restored WSL session on desktop startup).
          const wrapped = new Set()
          const wrapOne = (directory, id) => {
            if (directory === undefined || directory === null || typeof id !== 'string' || id === '') return
            if (wrapped.has(directory)) return
            wrapped.add(directory)
            trackDirectory(directory)
            const already = directory.store?.__dshWorkbenchEnvFilter === true
            wrapDirectory(directory, id, sessions, getWorkspaces, metaWatchers)
            if (envFilterEnabled && !already) {
              try { void directory.load?.().catch?.(() => {}) } catch { /* subagent or cold session */ }
            }
          }
          try {
            const liveDirs = rawResolver?.live?.directories?.values
            if (liveDirs !== undefined && typeof liveDirs[Symbol.iterator] === 'function') {
              for (const dir of liveDirs) {
                if (typeof dir?.sessionId === 'string') wrapOne(dir, dir.sessionId)
              }
            }
          } catch {
            /* private field layout changed */
          }
          try {
            const byId = sessions?.list?.getSnapshot?.()?.byId ?? {}
            for (const id of Object.keys(byId)) {
              if (sessions?.scope?.(id) === undefined || sessions?.binding?.(id) === undefined) continue
              try { wrapOne(resolver.directoryFor(id), id) } catch { /* ignore */ }
            }
          } catch {
            /* ignore */
          }
        }
        const patched = function directoryFor(sessionId) {
          const directory = original.call(this, sessionId)
          try {
            trackDirectory(directory)
            wrapDirectory(directory, sessionId, sessions, getWorkspaces, metaWatchers)
          } catch {
            /* leave that directory unfiltered */
          }
          return directory
        }
        scope.effect(() => {
          rawResolver.directoryFor = patched
          wrapExisting()
          return () => {
            unsubVisibilitySync()
            trackedRefs.clear()
            if (rawResolver.directoryFor === patched) {
              if (hasOwnOriginal) rawResolver.directoryFor = original
              else delete rawResolver.directoryFor
            }
          }
        })
      } catch {
        /* model selection is unavailable in this composition */
      }
    })
  } catch {
    /* context.inject is unavailable; the picker simply stays unfiltered */
  }
}
