import { existsSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'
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
  ROUTE_PREFIX,
} from './constants.js'
import { parseCodexModelsCache, readCodexConfigFastMode } from './parsers.js'
import { isDefaultModel, pathDirs } from './process.js'
import { buildProviders, quickDetect } from './providers.js'
import { createSessionContinuityStore } from './session-continuity.js'
import { readState } from './state.js'

export function createRuntimeContext(ctx, config) {
  const cfg = config !== null && typeof config === 'object' ? config : {}
  const providers = buildProviders(cfg)
  const byRoute = new Map(providers.map((provider) => [provider.route, provider]))
  const state = readState()

  const includeSystemPrompt = cfg.includeSystemPrompt !== false
  const strictWorkspaceIsolation = cfg.strictWorkspaceIsolation !== false
  const nativeSessionsEnabled = cfg.nativeSessions !== false
  const preserveToolLedger = cfg.preserveToolLedger !== false
  const acpIdleTtlMs = Number.isFinite(cfg.acpIdleTtlMs) && cfg.acpIdleTtlMs >= 0 ? cfg.acpIdleTtlMs : DEFAULT_ACP_IDLE_TTL_MS
  const maxAcpPoolSize = Number.isFinite(cfg.maxAcpPoolSize) && cfg.maxAcpPoolSize >= 1 ? Math.floor(cfg.maxAcpPoolSize) : DEFAULT_MAX_ACP_POOL_SIZE
  const timeoutMs = Number.isFinite(cfg.timeoutMs) ? cfg.timeoutMs : DEFAULT_TIMEOUT_MS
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

  function spawnEnv(provider) {
    const env = { ...process.env }
    if (discoveredPathDirs.length > 0) {
      const pathKey = Object.keys(env).find((key) => key.toLowerCase() === 'path') ?? 'PATH'
      const current = String(env[pathKey] ?? '').split(delimiter).filter((entry) => entry.trim() !== '')
      const seen = new Set(current.map((entry) => (process.platform === 'win32' ? entry.toLowerCase() : entry)))
      const merged = [...current]
      for (const dir of discoveredPathDirs) {
        const key = process.platform === 'win32' ? dir.toLowerCase() : dir
        if (!seen.has(key)) {
          seen.add(key)
          merged.push(dir)
        }
      }
      env[pathKey] = merged.join(delimiter)
    }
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
   * The Session's current DSH permission mode, or null when the composition
   * exposes none.
   *
   * A vendor CLI runs its own tools, so the Harness sandbox never wraps them.
   * The closest faithful translation is to hand the mode to the CLI's own
   * sandbox/permission switches (see each provider's `args`).
   */
  function permissionModeOf(options) {
    if (cfg.respectPermissionPresets === false) return null
    try {
      const sessions = ctx.get('sessions')
      const session = options?.sessionId !== undefined && sessions !== undefined
        ? sessions.get(options.sessionId)
        : undefined
      if (session === undefined) return null
      const policy = ctx.get('sandboxPolicy')
      const own = policy?.overrideOf?.(session)
      if (typeof own === 'string' && own !== '') return own
      const fallback = policy?.defaultMode
      return typeof fallback === 'string' && fallback !== '' ? fallback : null
    } catch {
      return null
    }
  }

  /** Every concrete model this CLI advertises, connected or not (used by the settings picker). */
  function availableModelsOf(provider) {
    const cached = probeCache.get(provider.id)
    let discovered = cached?.discovered
    if (cached === undefined && typeof provider.modelsCachePath === 'string' && provider.modelsCachePath !== '') {
      if (quickDetect(provider).binPath !== null) {
        const rawCache = readJson(join(homedir(), provider.modelsCachePath))
        if (rawCache !== undefined) discovered = parseCodexModelsCache(rawCache)
      }
    }
    const list = Array.isArray(discovered) && discovered.length > 0 ? discovered : provider.models
    const seen = new Set()
    const out = []
    for (const model of list) {
      if (isDefaultModel(model?.id) || seen.has(model.id)) continue
      seen.add(model.id)
      const item = { id: model.id, name: model.name || model.id }
      if (Array.isArray(model.reasoningEfforts) && model.reasoningEfforts.length > 0) {
        item.reasoningEfforts = model.reasoningEfforts
      }
      if (Number.isFinite(model.contextWindow) && model.contextWindow > 0) {
        item.contextWindow = model.contextWindow
      }
      if (model.fastTier !== undefined) {
        item.fastTier = model.fastTier
      }
      out.push(item)
    }
    return out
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

  /** Advertised models for one provider: connected routes only. */
  function modelsOf(provider) {
    if (!isConnected(provider.route)) return []
    // A CLI the probe explicitly found signed out cannot run a turn, so none
    // of its models may stay selectable.
    if (probeCache.get(provider.id)?.signedIn === false) return []
    return rememberModels(provider.route, availableModelsOf(provider)).map((model) => ({
      provider: provider.route,
      id: model.id,
      name: model.name,
      inputModalities: modalitiesOf(provider),
    }))
  }

  /** Resolve one model id to the metadata the runtime validates. */
  function modelInfo(provider, modelId) {
    const match = rememberModels(provider.route, availableModelsOf(provider))
      .find((entry) => entry.id === modelId)
    const info = {
      provider: provider.route,
      id: modelId,
      name: match?.name ?? modelId,
      inputModalities: modalitiesOf(provider),
      context: { contextWindow: match?.contextWindow ?? contextWindow },
      defaultMaxTokens: maxTokens,
    }
    const efforts = Array.isArray(match?.reasoningEfforts) && match.reasoningEfforts.length > 0
      ? match.reasoningEfforts
      : (Array.isArray(provider.reasoningEfforts) ? provider.reasoningEfforts : [])
    if (efforts.length > 0) {
      info.reasoning = {
        efforts: efforts.map((id) => ({ id, name: id })),
      }
    }
    return info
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
    const discovered = wslProbeCache.get(distro)?.providers?.[provider.id]?.discovered
    const list = Array.isArray(discovered) && discovered.length > 0 ? discovered : provider.models
    const seen = new Set()
    const out = []
    for (const model of list) {
      if (isDefaultModel(model?.id) || seen.has(model.id)) continue
      seen.add(model.id)
      const item = { id: model.id, name: model.name || model.id }
      if (Array.isArray(model.reasoningEfforts) && model.reasoningEfforts.length > 0) {
        item.reasoningEfforts = model.reasoningEfforts
      }
      if (Number.isFinite(model.contextWindow) && model.contextWindow > 0) {
        item.contextWindow = model.contextWindow
      }
      if (model.fastTier !== undefined) {
        item.fastTier = model.fastTier
      }
      out.push(item)
    }
    return out
  }

  function wslModelsOf(distro, provider) {
    if (!isWslConnected(distro, provider.id)) return []
    if (wslProbeCache.get(distro)?.providers?.[provider.id]?.signedIn === false) return []
    const route = wslRouteFor(distro, provider.id)
    return rememberModels(route, wslAvailableModelsOf(distro, provider)).map((model) => ({
      provider: route,
      id: model.id,
      name: model.name,
      inputModalities: modalitiesOf(provider),
    }))
  }

  function wslModelInfo(distro, provider, modelId) {
    const route = wslRouteFor(distro, provider.id)
    const match = rememberModels(route, wslAvailableModelsOf(distro, provider))
      .find((entry) => entry.id === modelId)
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
    if (efforts.length > 0) {
      info.reasoning = {
        efforts: efforts.map((id) => ({ id, name: id })),
      }
    }
    return info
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
    includeSystemPrompt,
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
    wslModelsOf,
    wslModelInfo,
    resolveRoute,
    attachmentsService,
    mapUsage,
    removeTempDir,
  }
}
