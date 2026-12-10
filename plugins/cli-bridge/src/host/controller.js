import { CURRENT_WSL_DISTRO } from './constants.js'
import { displayLoginCommand, installCommandFor, isDefaultModel } from './process.js'
import { quickDetect } from './providers.js'
import { sanitizeHiddenModelsList } from './state.js'

export function createStateController(rt) {
  const {
    ctx,
    providers,
    byRoute,
    state,
    saveState,
    hiddenModelsOf,
    sessionStore,
    probeCache,
    inFlightActions,
    wslProbeCache,
    wslRouteMap,
    services,
    forgetModels,
    isConnected,
    availableModelsOf,
    effectiveFastMode,
    modelsOf,
    wslRouteFor,
    isWslConnected,
    wslAvailableModelsOf,
    wslModelsOf,
    resolveRoute,
  } = rt

  function snapshotWslDistro(distro) {
    const cachedDistro = wslProbeCache.get(distro)
    return providers.map((provider) => {
      const info = cachedDistro?.providers?.[provider.id] ?? null
      const route = wslRouteFor(distro, provider.id)
      const binPath = info?.broken ? null : (info?.binPath ?? null)
      const credentialPath = info?.credentialPath ?? null
      const signedIn = info?.signedIn === true
        ? true
        : credentialPath !== null && info?.signedIn !== false
          ? true
          : info?.signedIn === false
            ? false
            : null
      const status = binPath === null ? 'missing' : signedIn === true ? 'ready' : 'found'
      return {
        id: provider.id,
        route,
        distro,
        name: provider.name,
        vendor: provider.vendor,
        blurb: provider.blurb,
        blurbEn: provider.blurbEn,
        install: provider.installUnix ?? provider.install,
        busyAction: inFlightActions.get(`wsl:${distro}:${provider.id}`) ?? null,
        loginHint: displayLoginCommand(provider, distro, binPath),
        probeCommand: provider.probeArgs === undefined ? null : `${provider.bin[0]} ${provider.probeArgs.join(' ')}`,
        docs: provider.docs,
        binPath,
        version: info?.version ?? null,
        credentialPath,
        signedIn,
        discovered: info?.discovered ?? [],
        connected: isWslConnected(distro, provider.id),
        models: wslModelsOf(distro, provider),
        availableModels: wslAvailableModelsOf(distro, provider),
        hiddenModels: hiddenModelsOf(route),
        quota: Array.isArray(info?.quota) ? info.quota : null,
        quotaUpdatedAt: typeof info?.quotaUpdatedAt === 'number' ? info.quotaUpdatedAt : null,
        supportsQuota: services.detection.providerSupportsQuota(provider),
        images: provider.supportsImages === true,
        supportsFastMode: provider.supportsFastMode === true,
        fastMode: effectiveFastMode(provider, distro),
        streamJson: provider.streamJson === true,
        acp: provider.acp === true,
        permissionAware: provider.permissionAware === true,
        extensions: provider.extensions === true,
        probed: info !== null && info.partial !== true,
        status,
      }
    })
  }

  function snapshot() {
    return providers.map((provider) => {
      const detected = quickDetect(provider)
      const cached = probeCache.get(provider.id)
      const binPath = cached?.broken ? null : detected.binPath
      const signedIn = cached?.signedIn === true
        ? true
        : detected.credentialPath !== null && cached?.signedIn !== false
          ? true
          : cached?.signedIn === false
            ? false
            : null
      const status = binPath === null ? 'missing' : signedIn === true ? 'ready' : 'found'
      return {
        id: provider.id,
        route: provider.route,
        name: provider.name,
        vendor: provider.vendor,
        blurb: provider.blurb,
        blurbEn: provider.blurbEn,
        install: installCommandFor(provider),
        busyAction: inFlightActions.get(provider.id) ?? null,
        loginHint: displayLoginCommand(provider, null),
        probeCommand: provider.probeArgs === undefined
          ? null
          : `${provider.bin[0]} ${provider.probeArgs.join(' ')}`,
        docs: provider.docs,
        binPath,
        version: cached?.version ?? null,
        credentialPath: detected.credentialPath,
        signedIn,
        discovered: cached?.discovered ?? [],
        connected: isConnected(provider.route),
        models: modelsOf(provider),
        availableModels: availableModelsOf(provider),
        hiddenModels: hiddenModelsOf(provider.route),
        quota: Array.isArray(cached?.quota) ? cached.quota : null,
        quotaUpdatedAt: typeof cached?.quotaUpdatedAt === 'number' ? cached.quotaUpdatedAt : null,
        supportsQuota: services.detection.providerSupportsQuota(provider),
        images: provider.supportsImages === true,
        supportsFastMode: provider.supportsFastMode === true,
        fastMode: effectiveFastMode(provider, null),
        streamJson: provider.streamJson === true,
        acp: provider.acp === true,
        permissionAware: provider.permissionAware === true,
        extensions: provider.extensions === true,
        probed: cached !== undefined && cached.partial !== true,
        status,
      }
    })
  }

  function fullStateSnapshot() {
    const wslProviders = {}
    for (const item of rt.getCachedWslDistros()) {
      wslProviders[item.name] = snapshotWslDistro(item.name)
    }
    return {
      env: {
        platform: process.platform,
        wslDistro: CURRENT_WSL_DISTRO,
      },
      providers: snapshot(),
      wslDistros: rt.getCachedWslDistros().map((d) => ({
        ...d,
        probed: wslProbeCache.has(d.name) && wslProbeCache.get(d.name)?.partial !== true,
      })),
      wslProviders,
    }
  }

  function announceModels() {
    for (const provider of providers) {
      try {
        ctx.emit('llm/models-updated', provider.route)
      } catch {
        /* events are best-effort; the picker also refreshes on reload */
      }
    }
    for (const route of wslRouteMap.keys()) {
      try {
        ctx.emit('llm/models-updated', route)
      } catch {
        /* ignore */
      }
    }
  }

  function setConnected(route, connected) {
    const provider = byRoute.get(route)
    if (provider === undefined) return { ok: false, error: `Unknown provider "${String(route)}".` }
    if (connected) state.connected[route] = true
    else delete state.connected[route]
    if (!connected) {
      forgetModels(route)
      sessionStore.invalidateAllForVendor(provider.id, null)
    }
    const saved = saveState()
    announceModels()
    return { ok: true, saved, state: fullStateSnapshot() }
  }

  async function setWslConnected(distro, route, connected) {
    if (!services.wslEnv.validWslDistro(distro)) return { ok: false, error: `Unknown WSL distro "${String(distro)}".` }
    const target = resolveRoute(route)
    const provider = target?.provider ?? providers.find((p) => p.route === route || p.id === route)
    if (provider === undefined) return { ok: false, error: `Unknown provider "${String(route)}".` }
    state.wslConnected[distro] = state.wslConnected[distro] ?? {}
    if (connected) state.wslConnected[distro][provider.id] = true
    else delete state.wslConnected[distro][provider.id]
    if (Object.keys(state.wslConnected[distro]).length === 0) delete state.wslConnected[distro]
    if (!connected) {
      forgetModels(wslRouteFor(distro, provider.id))
      sessionStore.invalidateAllForVendor(provider.id, distro)
    }
    const saved = saveState()
    services.stream.registerWslRoutes()
    announceModels()
    // Sync to the WSL distro's own ~/.dsh/dsh-workbench/cli-bridge.json so its Linux DSH Host stays aligned.
    await services.wslEnv.syncWslRemoteState(distro).catch(() => {})
    return { ok: true, saved, state: fullStateSnapshot() }
  }

  async function setFastMode(route, enabled, explicitDistro = null) {
    if (typeof enabled !== 'boolean') {
      return { ok: false, error: 'enabled must be a boolean' }
    }
    let target = resolveRoute(route)
    let distro = target?.distro ?? explicitDistro
    let provider = target?.provider ?? null
    if (provider === null && distro !== null) {
      provider = providers.find((p) => p.route === route || p.id === route) ?? null
    }
    if (provider === null) {
      return { ok: false, error: `Unknown provider "${String(route)}".` }
    }
    if (provider.supportsFastMode !== true) {
      return { ok: false, error: `${provider.name} does not support Fast mode.` }
    }
    if (distro !== null && !services.wslEnv.validWslDistro(distro)) {
      return { ok: false, error: `Unknown WSL distro "${String(distro)}".` }
    }
    const resolvedRoute = distro !== null ? wslRouteFor(distro, provider.id) : provider.route
    state.fastMode = state.fastMode ?? {}
    state.fastMode[resolvedRoute] = enabled
    const saved = saveState()
    if (distro !== null) {
      await services.wslEnv.syncWslRemoteState(distro).catch(() => {})
    }
    return { ok: true, saved, route: resolvedRoute, fastMode: enabled, state: fullStateSnapshot() }
  }

  function resolveVisibilityTarget(route, explicitDistro = null) {
    const cleanDistro = typeof explicitDistro === 'string' && explicitDistro.trim() !== ''
      ? explicitDistro.trim()
      : null
    const target = resolveRoute(route)
    const distro = target?.distro ?? cleanDistro
    let provider = target?.provider ?? null
    if (provider === null && distro !== null) {
      provider = providers.find((p) => p.route === route || p.id === route) ?? null
    }
    if (provider === null) {
      return { ok: false, error: `Unknown provider "${String(route)}".` }
    }
    if (distro !== null && !services.wslEnv.validWslDistro(distro)) {
      return { ok: false, error: `Unknown WSL distro "${String(distro)}".` }
    }
    const resolvedRoute = distro !== null ? wslRouteFor(distro, provider.id) : provider.route
    return { ok: true, resolvedRoute, provider, distro }
  }

  async function setModelVisibility(route, modelId, visible, explicitDistro = null) {
    if (typeof visible !== 'boolean') {
      return { ok: false, error: 'visible must be a boolean' }
    }
    const cleanModelId = typeof modelId === 'string' ? modelId.trim() : ''
    if (cleanModelId === '' || isDefaultModel(cleanModelId)) {
      return { ok: false, error: 'modelId must be a non-empty model identifier' }
    }
    const resolved = resolveVisibilityTarget(route, explicitDistro)
    if (!resolved.ok) return resolved
    const { resolvedRoute, distro } = resolved
    state.hiddenModels = state.hiddenModels ?? {}
    const current = new Set(sanitizeHiddenModelsList(state.hiddenModels[resolvedRoute]))
    if (visible) current.delete(cleanModelId)
    else current.add(cleanModelId)
    if (current.size === 0) delete state.hiddenModels[resolvedRoute]
    else state.hiddenModels[resolvedRoute] = [...current]
    const saved = saveState()
    try {
      ctx.emit('llm/models-updated', resolvedRoute)
    } catch {
      /* events are best-effort; the picker also refreshes on reload */
    }
    if (distro !== null) {
      await services.wslEnv.syncWslRemoteState(distro).catch(() => {})
    }
    return {
      ok: true,
      saved,
      route: resolvedRoute,
      modelId: cleanModelId,
      visible,
      hiddenModels: hiddenModelsOf(resolvedRoute),
      state: fullStateSnapshot(),
    }
  }

  async function setModelsVisibility({ route = null, distro: explicitDistro = null, modelIds = null, visible, targets = null } = {}) {
    if (typeof visible !== 'boolean') {
      return { ok: false, error: 'visible must be a boolean' }
    }
    const entries = []
    if (Array.isArray(targets)) {
      for (const item of targets) {
        if (item === null || typeof item !== 'object') {
          return { ok: false, error: 'Each visibility target must be an object' }
        }
        const resolved = resolveVisibilityTarget(item.route, item.distro ?? null)
        if (!resolved.ok) return resolved
        entries.push({
          ...resolved,
          modelIds: Array.isArray(item.modelIds) ? item.modelIds : null,
        })
      }
    } else if (route !== null && route !== undefined && route !== '') {
      const resolved = resolveVisibilityTarget(route, explicitDistro)
      if (!resolved.ok) return resolved
      entries.push({
        ...resolved,
        modelIds: Array.isArray(modelIds) ? modelIds : null,
      })
    } else {
      for (const provider of providers) {
        if (isConnected(provider.route)) {
          entries.push({ resolvedRoute: provider.route, provider, distro: null, modelIds: null })
        }
      }
      for (const item of rt.getCachedWslDistros()) {
        for (const provider of providers) {
          if (isWslConnected(item.name, provider.id)) {
            entries.push({
              resolvedRoute: wslRouteFor(item.name, provider.id),
              provider,
              distro: item.name,
              modelIds: null,
            })
          }
        }
      }
    }

    state.hiddenModels = state.hiddenModels ?? {}
    const touchedRoutes = []
    const touchedDistros = new Set()
    for (const entry of entries) {
      const { resolvedRoute, provider, distro: entryDistro, modelIds: entryModelIds } = entry
      const current = new Set(sanitizeHiddenModelsList(state.hiddenModels[resolvedRoute]))
      if (visible) {
        if (Array.isArray(entryModelIds)) {
          for (const id of sanitizeHiddenModelsList(entryModelIds)) current.delete(id)
        } else {
          current.clear()
        }
      } else {
        const ids = Array.isArray(entryModelIds)
          ? sanitizeHiddenModelsList(entryModelIds)
          : sanitizeHiddenModelsList(
            (entryDistro !== null ? wslAvailableModelsOf(entryDistro, provider) : availableModelsOf(provider))
              .map((model) => model.id),
          )
        for (const id of ids) current.add(id)
      }
      if (current.size === 0) delete state.hiddenModels[resolvedRoute]
      else state.hiddenModels[resolvedRoute] = [...current]
      if (!touchedRoutes.includes(resolvedRoute)) touchedRoutes.push(resolvedRoute)
      if (entryDistro !== null) touchedDistros.add(entryDistro)
    }

    const saved = saveState()
    for (const touchedRoute of touchedRoutes) {
      try {
        ctx.emit('llm/models-updated', touchedRoute)
      } catch {
        /* events are best-effort; the picker also refreshes on reload */
      }
    }
    if (touchedDistros.size > 0) {
      await Promise.all([...touchedDistros].map((d) => services.wslEnv.syncWslRemoteState(d).catch(() => {})))
    }
    return {
      ok: true,
      saved,
      routes: touchedRoutes,
      visible,
      state: fullStateSnapshot(),
    }
  }

  return {
    snapshotWslDistro,
    snapshot,
    fullStateSnapshot,
    announceModels,
    setConnected,
    setWslConnected,
    setFastMode,
    setModelVisibility,
    setModelsVisibility,
  }
}
