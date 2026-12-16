import { existsSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { readJson, toWslUncPath, wslDistroSlug } from '../../../../shared/wsl.js'
import { createAcpSessionPool, DEFAULT_THOUGHT_ROOT } from './acp.js'
import {
  DEFAULT_ACP_IDLE_TTL_MS,
  DEFAULT_CONTEXT_WINDOW,
  DEFAULT_MAX_ACP_POOL_SIZE,
  DEFAULT_MAX_PROMPT_CHARS,
  DEFAULT_MAX_TOKENS,
  DEFAULT_TIMEOUT_MS,
  effectiveSandboxMode,
  MAX_TRACKED_SESSIONS,
  MODELS_CACHE_FILE,
  ROUTE_PREFIX,
  STATE_FILE,
} from './constants.js'
import {
  collapseEffortVariantModels,
  formatReasoningEffortName,
  parseCodexModelsCache,
  parseEffortVariantId,
  pickClosestEffortVariant,
  readCodexConfigFastMode,
} from './parsers.js'
import { envWithDiscoveredPath, isDefaultModel, pathDirs } from './process.js'
import { buildProviders, claudeFastModel, quickDetect } from './providers.js'
import { createSessionContinuityStore } from './session-continuity.js'
import { createTerminalBindings } from './terminal-session.js'
import {
  readModelCache,
  readState,
  sameCachedModels,
  sanitizeCachedModels,
  sanitizeHiddenModelsList,
  writeModelCache,
  writeState,
} from './state.js'

export function createRuntimeContext(ctx, config) {
  const cfg = config !== null && typeof config === 'object' ? config : {}
  const providers = buildProviders(cfg)
  const byRoute = new Map(providers.map((provider) => [provider.route, provider]))
  const stateFile = cfg.stateFile === null
    ? null
    : (typeof cfg.stateFile === 'string' && cfg.stateFile.trim() !== ''
      ? cfg.stateFile
      : STATE_FILE)
  const state = stateFile !== null
    ? readState(stateFile)
    : { connected: {}, wslConnected: {}, fastMode: {}, hiddenModels: {} }
  const saveState = () => (stateFile !== null ? writeState(state, stateFile) : true)
  const modelCacheFile = cfg.modelCacheFile === null
    ? null
    : (typeof cfg.modelCacheFile === 'string' && cfg.modelCacheFile.trim() !== ''
      ? cfg.modelCacheFile
      : MODELS_CACHE_FILE)
  const modelCache = modelCacheFile !== null
    ? readModelCache(modelCacheFile)
    : { version: 1, local: {}, wsl: {} }

  function getCachedModels(providerId, distro = null) {
    const entry = distro !== null
      ? modelCache.wsl?.[distro]?.[providerId]
      : modelCache.local?.[providerId]
    return Array.isArray(entry?.models) ? entry.models : []
  }

  function setCachedModels(providerId, distro, models) {
    const clean = sanitizeCachedModels(models)
    if (clean.length === 0) return false
    const prev = getCachedModels(providerId, distro)
    if (prev.length > 0 && sameCachedModels(prev, clean)) return false
    const nextEntry = { updatedAt: Date.now(), models: clean }
    if (distro !== null) {
      modelCache.wsl[distro] = modelCache.wsl[distro] ?? {}
      modelCache.wsl[distro][providerId] = nextEntry
    } else {
      modelCache.local[providerId] = nextEntry
    }
    if (modelCacheFile !== null) writeModelCache(modelCache, modelCacheFile)
    return true
  }

  function clearCachedModels(providerId, distro = null) {
    if (distro !== null) {
      if (modelCache.wsl?.[distro]?.[providerId] === undefined) return false
      delete modelCache.wsl[distro][providerId]
      if (Object.keys(modelCache.wsl[distro]).length === 0) delete modelCache.wsl[distro]
      if (modelCacheFile !== null) writeModelCache(modelCache, modelCacheFile)
      return true
    }
    if (modelCache.local?.[providerId] === undefined) return false
    delete modelCache.local[providerId]
    if (modelCacheFile !== null) writeModelCache(modelCache, modelCacheFile)
    return true
  }

  const includeSystemPrompt = cfg.includeSystemPrompt === true
  const strictWorkspaceIsolation = cfg.strictWorkspaceIsolation !== false
  const nativeSessionsEnabled = cfg.nativeSessions !== false
  const preserveToolLedger = cfg.preserveToolLedger !== false
  const acpIdleTtlMs = Number.isFinite(cfg.acpIdleTtlMs) && cfg.acpIdleTtlMs >= 0 ? cfg.acpIdleTtlMs : DEFAULT_ACP_IDLE_TTL_MS
  const maxAcpPoolSize = Number.isFinite(cfg.maxAcpPoolSize) && cfg.maxAcpPoolSize >= 1 ? Math.floor(cfg.maxAcpPoolSize) : DEFAULT_MAX_ACP_POOL_SIZE
  const timeoutMs = Number.isFinite(cfg.timeoutMs) && cfg.timeoutMs > 0 ? cfg.timeoutMs : DEFAULT_TIMEOUT_MS
  const maxPromptChars = Number.isFinite(cfg.maxPromptChars) ? cfg.maxPromptChars : DEFAULT_MAX_PROMPT_CHARS
  const contextWindow = Number.isFinite(cfg.contextWindow) ? cfg.contextWindow : DEFAULT_CONTEXT_WINDOW
  const maxTokens = Number.isFinite(cfg.maxOutputTokens) ? cfg.maxOutputTokens : DEFAULT_MAX_TOKENS
  const estimateUsage = cfg.estimateUsage !== false
  /**
   * Where to look for a conversation's on-disk transcript, which is the only
   * source of the model's thought summary. `false` disables thought reading.
   */
  const thoughtRoot = cfg.thoughts === false
    ? null
    : (typeof cfg.thoughtDir === 'string' && cfg.thoughtDir !== '' ? cfg.thoughtDir : DEFAULT_THOUGHT_ROOT)

  const acpPool = createAcpSessionPool({ idleTtlMs: acpIdleTtlMs, maxSize: maxAcpPoolSize })
  const sessionStore = createSessionContinuityStore({ acpPool, maxSessions: MAX_TRACKED_SESSIONS })

  /** Expensive detection results (version, discovered models), refreshed by an explicit probe. */
  const probeCache = new Map()

  /**
   * Model ids each connected route has advertised recently.
   *
   * The model menu is built from one catalog snapshot, while the Host re-reads
   * `listModels` when the user clicks a row. A probe that lands in between can
   * update the discovered list, and the click would then be rejected as "model
   * unavailable" even though the row is still on screen. Keeping recently
   * advertised concrete ids selectable closes that window; entries expire so a
   * model the CLI dropped upstream does not linger, and a disconnect clears the
   * route.
   */
  const advertisedCache = new Map()
  const ADVERTISED_TTL_MS = 10 * 60 * 1000

  function rememberModels(route, models) {
    const now = Date.now()
    const remembered = advertisedCache.get(route) ?? new Map()
    for (const model of models) {
      if (isDefaultModel(model?.id)) continue
      remembered.set(model.id, {
        name: model.name || model.id,
        reasoningEfforts: Array.isArray(model.reasoningEfforts) && model.reasoningEfforts.length > 0 ? model.reasoningEfforts : undefined,
        defaultReasoningEffort: typeof model.defaultReasoningEffort === 'string' && model.defaultReasoningEffort !== ''
          ? model.defaultReasoningEffort
          : undefined,
        effortModelIds: model.effortModelIds !== null && typeof model.effortModelIds === 'object'
          ? { ...model.effortModelIds }
          : undefined,
        contextWindow: Number.isFinite(model.contextWindow) && model.contextWindow > 0 ? model.contextWindow : undefined,
        fastTier: model.fastTier !== undefined ? model.fastTier : undefined,
        seenAt: now,
      })
    }
    for (const [id, entry] of remembered) {
      if (isDefaultModel(id) || now - entry.seenAt > ADVERTISED_TTL_MS) remembered.delete(id)
    }
    advertisedCache.set(route, remembered)
    return [...remembered].map(([id, entry]) => {
      const item = { id, name: entry.name }
      if (entry.reasoningEfforts !== undefined) item.reasoningEfforts = entry.reasoningEfforts
      if (entry.defaultReasoningEffort !== undefined) item.defaultReasoningEffort = entry.defaultReasoningEffort
      if (entry.effortModelIds !== undefined) item.effortModelIds = entry.effortModelIds
      if (entry.contextWindow !== undefined) item.contextWindow = entry.contextWindow
      if (entry.fastTier !== undefined) item.fastTier = entry.fastTier
      return item
    })
  }

  function forgetModels(route) {
    advertisedCache.delete(route)
  }

  /** Guards against overlapping install/update runs for the same provider. */
  const inFlightActions = new Map()

  const isConnected = (route) => state.connected[route] === true

  function hiddenModelsOf(route) {
    return sanitizeHiddenModelsList(state.hiddenModels?.[route])
  }

  function isModelHidden(route, modelId) {
    if (typeof modelId !== 'string' || modelId.trim() === '') return false
    const list = state.hiddenModels?.[route]
    return Array.isArray(list) && list.includes(modelId.trim())
  }

  function spawnEnv(provider) {
    const env = envWithDiscoveredPath({ ...process.env })
    for (const [key, value] of Object.entries(provider?.env ?? {})) {
      if (typeof value === 'string') env[key] = value
    }
    // Keep non-interactive CLIs from waiting on a TTY prompt.
    env.CI = env.CI ?? '1'
    env.NO_COLOR = env.NO_COLOR ?? '1'
    env.FORCE_COLOR = '0'
    return env
  }

  function sessionCwd(options) {
    if (typeof cfg.cwd === 'string' && cfg.cwd.trim() !== '') return cfg.cwd
    try {
      const sessions = ctx.get('sessions')
      const session = options?.sessionId !== undefined && sessions !== undefined
        ? sessions.get(options.sessionId)
        : undefined
      const cwd = session?.header?.cwd
      if (typeof cwd === 'string' && cwd !== '') return cwd
    } catch {
      /* a session that is not live falls through to the default directory */
    }
    try {
      const directory = ctx.get('workingDirectory')
      if (typeof directory?.defaultDirectory === 'string') return directory.defaultDirectory
    } catch {
      /* no directory service in this composition */
    }
    return process.cwd()
  }

  /**
   * Use the resolved DSH policy. An unavailable policy must never grant write access.
   *
   * A vendor CLI runs its own tools, so the Harness sandbox never wraps them.
   * The closest faithful translation is to hand the mode to the CLI's own
   * sandbox/permission switches (see each provider's `args`).
   */
  function permissionModeOf(options) {
    if (cfg.respectPermissionPresets === false) return 'danger-full-access'
    try {
      const session = options?.sessionId && ctx.get('sessions')?.get(options.sessionId)
      if (!session) return 'read-only'
      const policy = ctx.get('sandboxPolicy')
      return effectiveSandboxMode(policy?.resolve?.({ session })?.mode
        ?? policy?.overrideOf?.(session) ?? policy?.defaultMode)
    } catch {
      return 'read-only'
    }
  }

  function normalizeAvailableModels(provider, rawList) {
    const seen = new Set()
    const out = []
    for (const model of rawList) {
      if (isDefaultModel(model?.id) || seen.has(model.id)) continue
      seen.add(model.id)
      const item = { id: model.id, name: model.name || model.id }
      if (Array.isArray(model.reasoningEfforts) && model.reasoningEfforts.length > 0) {
        item.reasoningEfforts = model.reasoningEfforts
      }
      if (typeof model.defaultReasoningEffort === 'string' && model.defaultReasoningEffort !== '') {
        item.defaultReasoningEffort = model.defaultReasoningEffort
      }
      if (model.effortModelIds !== null && typeof model.effortModelIds === 'object') {
        item.effortModelIds = { ...model.effortModelIds }
      }
      if (Number.isFinite(model.contextWindow) && model.contextWindow > 0) {
        item.contextWindow = model.contextWindow
      }
      if (provider.id === 'claude' && !claudeFastModel(model.id)) {
        item.fastTier = null
      } else if (model.fastTier !== undefined) {
        item.fastTier = model.fastTier
      }
      out.push(item)
    }
    return provider.collapseEffortVariants === true ? collapseEffortVariantModels(out) : out
  }

  /** Every concrete model this CLI advertises, connected or not (used by the settings picker). */
  function availableModelsOf(provider) {
    const cached = probeCache.get(provider.id)
    let discovered = cached?.discovered
    const hasLiveDiscovered = Array.isArray(discovered) && discovered.length > 0
    if (!hasLiveDiscovered && cached?.broken !== true && cached?.signedIn !== false && cached?.missing !== true) {
      if (quickDetect(provider).binPath !== null || isConnected(provider.route)) {
        if (typeof provider.modelsCachePath === 'string' && provider.modelsCachePath !== '') {
          const rawCache = readJson(join(homedir(), provider.modelsCachePath))
          if (rawCache !== undefined) discovered = parseCodexModelsCache(rawCache)
        }
        if (!Array.isArray(discovered) || discovered.length === 0) {
          const persisted = getCachedModels(provider.id, null)
          if (persisted.length > 0) discovered = persisted
        }
      }
    }
    const list = Array.isArray(discovered) && discovered.length > 0 ? discovered : provider.models
    return normalizeAvailableModels(provider, list)
  }

  /** Effective Codex fast-mode boolean for one local or WSL route. */
  function configFastModeFor(provider, distro = null) {
    if (provider.supportsFastMode !== true) return null
    if (distro !== null) {
      const cached = wslProbeCache.get(distro)?.providers?.[provider.id]
      if (typeof cached?.configFastMode === 'boolean') return cached.configFastMode
      return null
    }
    const cached = probeCache.get(provider.id)
    if (typeof cached?.configFastMode === 'boolean') return cached.configFastMode
    if (provider.id === 'codex') {
      return readCodexConfigFastMode(join(homedir(), '.codex', 'config.toml'))
    }
    return null
  }

  function effectiveFastMode(provider, distro = null) {
    if (provider.supportsFastMode !== true) return false
    const route = distro !== null ? wslRouteFor(distro, provider.id) : provider.route
    if (typeof state.fastMode?.[route] === 'boolean') return state.fastMode[route]
    if (typeof provider.defaultFastMode === 'boolean') return provider.defaultFastMode
    const fromConfig = configFastModeFor(provider, distro)
    return fromConfig === true
  }

  /** Resolve the `-c service_tier="..."` value for a Codex turn (undefined = inherit CLI default). */
  function resolveServiceTier(provider, modelId, distro = null) {
    if (provider.supportsFastMode !== true) return undefined
    const route = distro !== null ? wslRouteFor(distro, provider.id) : provider.route
    const enabled = effectiveFastMode(provider, distro)
    if (provider.id === 'claude') {
      if (!claudeFastModel(modelId)) return undefined
      return enabled ? 'fast' : (state.fastMode?.[route] === false ? 'default' : undefined)
    }
    const models = distro !== null
      ? wslAvailableModelsOf(distro, provider)
      : availableModelsOf(provider)
    const match = rememberModels(route, models).find((entry) => entry.id === modelId)
    if (enabled) {
      if (match?.fastTier === null) return undefined
      return match?.fastTier?.id || 'fast'
    }
    // Explicitly turning Fast Mode off (or overriding a fast `config.toml`) sends `default`
    // so the user's `~/.codex/config.toml` cannot silently re-enable priority billing.
    if (state.fastMode?.[route] === false || provider.defaultFastMode === false || configFastModeFor(provider, distro) === true) {
      return 'default'
    }
    return undefined
  }

  function currentFastModeMap() {
    const out = {}
    for (const provider of providers) {
      if (provider.supportsFastMode === true) {
        out[provider.route] = effectiveFastMode(provider, null)
      }
    }
    for (const [route, info] of wslRouteMap.entries()) {
      if (info.provider.supportsFastMode === true) {
        out[route] = effectiveFastMode(info.provider, info.distro)
      }
    }
    return out
  }

  function modalitiesOf(provider) {
    return provider.supportsImages === true ? ['text', 'image'] : ['text']
  }

  /** Advertised models for one provider: connected routes only, excluding user-hidden models. */
  function modelsOf(provider) {
    if (!isConnected(provider.route)) return []
    // A CLI the probe explicitly found signed out, broken, or missing cannot run a turn.
    const cached = probeCache.get(provider.id)
    if (cached?.signedIn === false || cached?.broken === true || cached?.missing === true) return []
    return rememberModels(provider.route, availableModelsOf(provider))
      .filter((model) => !isModelHidden(provider.route, model.id))
      .map((model) => ({
        provider: provider.route,
        id: model.id,
        name: model.name,
        inputModalities: modalitiesOf(provider),
      }))
  }

  function buildModelInfo(route, provider, availableModels, modelId) {
    const remembered = rememberModels(route, availableModels)
    const match = remembered.find((entry) => entry.id === modelId)
    if (match === undefined && provider.collapseEffortVariants === true) {
      for (const entry of remembered) {
        const variants = entry.effortModelIds
        if (variants === undefined || variants === null || typeof variants !== 'object') continue
        const found = Object.entries(variants).find(([, variantId]) => variantId === modelId)
        if (found !== undefined) {
          const [effort] = found
          return {
            provider: route,
            id: modelId,
            name: `${entry.name} (${formatReasoningEffortName(effort) || effort})`,
            inputModalities: modalitiesOf(provider),
            context: { contextWindow: entry.contextWindow ?? contextWindow },
            defaultMaxTokens: maxTokens,
          }
        }
      }
    }
    const info = {
      provider: route,
      id: modelId,
      name: match?.name ?? modelId,
      inputModalities: modalitiesOf(provider),
      context: { contextWindow: match?.contextWindow ?? contextWindow },
      defaultMaxTokens: maxTokens,
    }
    const efforts = Array.isArray(match?.reasoningEfforts) && match.reasoningEfforts.length > 0
      ? match.reasoningEfforts
      : (Array.isArray(provider.reasoningEfforts) ? provider.reasoningEfforts : [])
    if (efforts.length > 0 && !(provider.id === 'claude' && /haiku/i.test(modelId))) {
      const defaultEffort = typeof match?.defaultReasoningEffort === 'string' && efforts.includes(match.defaultReasoningEffort)
        ? match.defaultReasoningEffort
        : undefined
      info.reasoning = {
        efforts: efforts.map((id) => ({ id, name: formatReasoningEffortName(id) || id })),
        ...(defaultEffort !== undefined ? { defaultEffort } : {}),
      }
    }
    return info
  }

  /**
   * Resolve a DSH `(modelId, reasoningEffort)` pair into the concrete model id
   * expected by the underlying CLI.
   *
   * Providers with `collapseEffortVariants` (Antigravity) advertise a two-level
   * Model + Effort picker (`gemini-4-neon` + `high`) while passing the concrete
   * effort-suffixed id (`gemini-4-neon-high`) to ACP `session/set_model` and `--model`.
   */
  function resolveCliModelId(provider, modelId, reasoningEffort, distro = null) {
    if (isDefaultModel(modelId)) return modelId
    if (provider?.collapseEffortVariants !== true) return modelId
    const route = distro !== null ? wslRouteFor(distro, provider.id) : provider.route
    const models = distro !== null
      ? wslAvailableModelsOf(distro, provider)
      : availableModelsOf(provider)
    const list = rememberModels(route, models)
    const normalizedEffort = typeof reasoningEffort === 'string' && reasoningEffort.trim() !== ''
      ? reasoningEffort.trim().toLowerCase()
      : null

    const match = list.find((entry) => entry.id === modelId)
    if (match !== undefined) {
      const variants = match.effortModelIds
      if (variants !== undefined && variants !== null && typeof variants === 'object') {
        const picked = pickClosestEffortVariant(variants, normalizedEffort, match.defaultReasoningEffort)
        if (picked !== null) return picked
      }
      return modelId
    }

    // Legacy concrete variant id (e.g. `gemini-4-neon-high` from an older session).
    for (const entry of list) {
      const variants = entry.effortModelIds
      if (variants === undefined || variants === null || typeof variants !== 'object') continue
      if (Object.values(variants).includes(modelId)) {
        if (normalizedEffort !== null && typeof variants[normalizedEffort] === 'string') {
          return variants[normalizedEffort]
        }
        return modelId
      }
    }

    // Cold-cache fallback when DSH explicitly provides a reasoning effort for a base id.
    if (normalizedEffort !== null && parseEffortVariantId(modelId) === null) {
      return `${modelId}-${normalizedEffort}`
    }
    return modelId
  }

  /** Resolve one model id to the metadata the runtime validates. */
  function modelInfo(provider, modelId) {
    return buildModelInfo(provider.route, provider, availableModelsOf(provider), modelId)
  }

  /** The attachment store, when this composition mounts one. */
  function attachmentsService() {
    try {
      return ctx.get('attachments')
    } catch {
      return undefined
    }
  }

  /** Map one CLI `usage` object onto the Harness token-usage shape. */
  function mapUsage(raw) {
    if (raw === null || typeof raw !== 'object') return undefined
    const input = Number(raw.input_tokens ?? raw.prompt_tokens ?? 0)
    const output = Number(raw.output_tokens ?? raw.completion_tokens ?? 0)
    const cacheReadRaw = Number(raw.cache_read_tokens ?? raw.cached_input_tokens ?? raw.cache_read_input_tokens ?? 0)
    const cacheRead = Number.isFinite(cacheReadRaw) && cacheReadRaw > 0 ? cacheReadRaw : 0
    const cacheWriteRaw = Number(raw.cache_write_tokens ?? raw.cache_write_input_tokens ?? 0)
    const cacheWrite = Number.isFinite(cacheWriteRaw) && cacheWriteRaw > 0 ? cacheWriteRaw : 0
    const total = Number(raw.total_tokens ?? (input + output))
    if (!Number.isFinite(input) && !Number.isFinite(output)) return undefined
    // `--output-format stream-json` and `codex exec --json` count cached reads inside
    // `input_tokens`, while the Harness treats `inputTokens` as the uncached remainder.
    const usage = {
      inputTokens: Math.max(0, Math.round((Number.isFinite(input) ? input : 0) - cacheRead)),
      outputTokens: Math.max(0, Math.round(Number.isFinite(output) ? output : 0)),
      totalTokens: Math.max(0, Math.round(Number.isFinite(total) ? total : 0)),
    }
    const reasoning = Number(raw.thinking_tokens ?? raw.reasoning_tokens ?? raw.reasoning_output_tokens)
    if (Number.isFinite(reasoning) && reasoning > 0) usage.reasoningTokens = Math.round(reasoning)
    if (cacheRead > 0) usage.cacheReadTokens = Math.round(cacheRead)
    if (cacheWrite > 0) usage.cacheWriteTokens = Math.round(cacheWrite)
    return usage
  }

  function removeTempDir(dir) {
    if (dir === undefined) return
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      /* the OS reclaims its temp tree eventually */
    }
  }

  /** WSL distro list & per-distro probe cache (populated on Windows). */
  let cachedWslDistros = []
  /** Map<distro, { probedAt, home, providers: Record<providerId, { binPath, credentialPath, version, broken, discovered, signedIn, quota }> }> */
  const wslProbeCache = new Map()
  /** Map<route, { distro, provider }> for Windows-side WSL routes. */
  const wslRouteMap = new Map()

  function wslRouteFor(distro, providerId) {
    return `${ROUTE_PREFIX}wsl-${wslDistroSlug(distro)}-${providerId}`
  }

  function isWslConnected(distro, providerId) {
    return state.wslConnected?.[distro]?.[providerId] === true
  }

  function wslAvailableModelsOf(distro, provider) {
    const info = wslProbeCache.get(distro)?.providers?.[provider.id]
    let discovered = info?.discovered
    const hasLiveDiscovered = Array.isArray(discovered) && discovered.length > 0
    if (!hasLiveDiscovered && info?.broken !== true && info?.signedIn !== false && info?.binPath !== null) {
      const persisted = getCachedModels(provider.id, distro)
      if (persisted.length > 0) discovered = persisted
    }
    const list = Array.isArray(discovered) && discovered.length > 0 ? discovered : provider.models
    return normalizeAvailableModels(provider, list)
  }

  function wslModelsOf(distro, provider) {
    if (!isWslConnected(distro, provider.id)) return []
    const info = wslProbeCache.get(distro)?.providers?.[provider.id]
    if (info?.signedIn === false || info?.broken === true || info?.binPath === null) return []
    const route = wslRouteFor(distro, provider.id)
    return rememberModels(route, wslAvailableModelsOf(distro, provider))
      .filter((model) => !isModelHidden(route, model.id))
      .map((model) => ({
        provider: route,
        id: model.id,
        name: model.name,
        inputModalities: modalitiesOf(provider),
      }))
  }

  function wslModelInfo(distro, provider, modelId) {
    const route = wslRouteFor(distro, provider.id)
    return buildModelInfo(route, provider, wslAvailableModelsOf(distro, provider), modelId)
  }

  function resolveRoute(route) {
    const local = byRoute.get(route)
    if (local !== undefined) return { provider: local, distro: null }
    const wsl = wslRouteMap.get(route)
    if (wsl !== undefined) return { provider: wsl.provider, distro: wsl.distro }
    return null
  }

  const services = {}

  return {
    ctx,
    cfg,
    providers,
    byRoute,
    state,
    saveState,
    hiddenModelsOf,
    isModelHidden,
    includeSystemPrompt,
    includeSkillCatalog: cfg.includeSkillCatalog === true,
    includeSessionInstructions: cfg.includeSessionInstructions === true,
    harnessToolsEnabled: cfg.harnessTools === true,
    strictWorkspaceIsolation,
    nativeSessionsEnabled,
    preserveToolLedger,
    acpIdleTtlMs,
    maxAcpPoolSize,
    timeoutMs,
    maxPromptChars,
    contextWindow,
    maxTokens,
    estimateUsage,
    thoughtRoot,
    acpPool,
    sessionStore,
    terminalBindings: createTerminalBindings(stateFile),
    probeCache,
    advertisedCache,
    inFlightActions,
    wslProbeCache,
    wslRouteMap,
    services,
    getCachedWslDistros: () => cachedWslDistros,
    setCachedWslDistros: (rows) => { cachedWslDistros = rows },
    rememberModels,
    forgetModels,
    getCachedModels,
    setCachedModels,
    clearCachedModels,
    isConnected,
    isWslConnected,
    wslRouteFor,
    spawnEnv,
    sessionCwd,
    permissionModeOf,
    availableModelsOf,
    wslAvailableModelsOf,
    configFastModeFor,
    effectiveFastMode,
    resolveServiceTier,
    currentFastModeMap,
    modalitiesOf,
    modelsOf,
    modelInfo,
    resolveCliModelId,
    wslModelsOf,
    wslModelInfo,
    resolveRoute,
    attachmentsService,
    mapUsage,
    removeTempDir,
  }
}
