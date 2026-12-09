import { CURRENT_WSL_DISTRO } from './constants.js'
import { displayLoginCommand, installCommandFor, updateCommandFor } from './process.js'
import { quickDetect } from './providers.js'
import { writeState } from './state.js'

export function createStateController(rt) {
  const {
    ctx,
    providers,
    byRoute,
    state,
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
    const saved = writeState(state)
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
    const saved = writeState(state)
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
    const saved = writeState(state)
    if (distro !== null) {
      await services.wslEnv.syncWslRemoteState(distro).catch(() => {})
    }
    return { ok: true, saved, route: resolvedRoute, fastMode: enabled, state: fullStateSnapshot() }
  }

  return {
    snapshotWslDistro,
    snapshot,
    fullStateSnapshot,
    announceModels,
    setConnected,
    setWslConnected,
    setFastMode,
  }
}
