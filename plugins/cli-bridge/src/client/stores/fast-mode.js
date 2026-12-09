import { React } from '../../../../../shared/client/react.js'
import { registerStateSync, request, triggerBridgeStateLoad } from '../api.js'

export function isCodexFastRoute(route) {
  if (typeof route !== 'string' || route === '') return false
  return route === 'dsh-workbench-codex' || (route.startsWith('dsh-workbench-wsl-') && route.endsWith('-codex'))
}

export function formatFastModeDesc(rawDesc, t) {
  if (typeof rawDesc === 'string' && rawDesc.trim() !== '') {
    const text = rawDesc.trim()
    const rateMatch = /(\d+(?:\.\d+)?)x\s*speed/i.exec(text)
    const moreUsage = /increased\s+usage|more\s+usage|higher\s+usage/i.test(text)
    if (rateMatch !== null) {
      return moreUsage
        ? t('fastModeSpeedUsage', { rate: rateMatch[1] })
        : t('fastModeSpeed', { rate: rateMatch[1] })
    }
    return text
  }
  return t('fastModeDesc')
}

const fastModeListeners = new Set()
let fastModeSnapshot = (() => {
  const byRoute = {}
  const injected = globalThis.__DSH_WORKBENCH_CLI_BRIDGE__
  if (injected !== null && typeof injected === 'object' && injected.fastMode !== null && typeof injected.fastMode === 'object') {
    for (const [route, enabled] of Object.entries(injected.fastMode)) {
      if (typeof enabled === 'boolean') {
        byRoute[route] = { enabled, supported: true, models: {} }
      }
    }
  }
  return { byRoute, pending: {}, loaded: false }
})()

function notifyFastMode() {
  for (const listener of fastModeListeners) {
    try { listener() } catch { /* ignore */ }
  }
}

export function subscribeFastMode(listener) {
  fastModeListeners.add(listener)
  return () => { fastModeListeners.delete(listener) }
}

export function getFastModeSnapshot() {
  return fastModeSnapshot
}

export function syncFastModeFromState(hostState) {
  if (hostState === null || typeof hostState !== 'object') return
  const nextByRoute = { ...fastModeSnapshot.byRoute }
  const ingestList = (list) => {
    if (!Array.isArray(list)) return
    for (const provider of list) {
      if (provider === null || typeof provider !== 'object' || typeof provider.route !== 'string') continue
      if (provider.supportsFastMode !== true) continue
      const models = {}
      const sourceModels = Array.isArray(provider.availableModels) ? provider.availableModels : []
      for (const model of sourceModels) {
        if (model !== null && typeof model === 'object' && typeof model.id === 'string' && model.fastTier !== undefined) {
          models[model.id] = model.fastTier
        }
      }
      nextByRoute[provider.route] = {
        enabled: provider.fastMode === true,
        supported: true,
        models,
      }
    }
  }
  ingestList(hostState.providers)
  if (hostState.wslProviders !== null && typeof hostState.wslProviders === 'object') {
    for (const list of Object.values(hostState.wslProviders)) ingestList(list)
  }
  fastModeSnapshot = { ...fastModeSnapshot, byRoute: nextByRoute, loaded: true }
  notifyFastMode()
}

registerStateSync(syncFastModeFromState)

export async function setFastModeForRoute(route, nextEnabled, distro = null) {
  if (typeof route !== 'string' || route === '') return { ok: false, error: 'missing route' }
  const prevEntry = fastModeSnapshot.byRoute[route] ?? { enabled: false, supported: true, models: {} }
  fastModeSnapshot = {
    ...fastModeSnapshot,
    byRoute: { ...fastModeSnapshot.byRoute, [route]: { ...prevEntry, enabled: nextEnabled } },
    pending: { ...fastModeSnapshot.pending, [route]: true },
  }
  notifyFastMode()
  try {
    const payload = distro !== null && distro !== undefined
      ? { action: 'set-fast-mode', route, enabled: nextEnabled, distro }
      : { action: 'set-fast-mode', route, enabled: nextEnabled }
    const body = await request('POST', payload)
    const nextPending = { ...fastModeSnapshot.pending }
    delete nextPending[route]
    fastModeSnapshot = { ...fastModeSnapshot, pending: nextPending }
    notifyFastMode()
    return { ok: true, body }
  } catch (error) {
    const nextPending = { ...fastModeSnapshot.pending }
    delete nextPending[route]
    fastModeSnapshot = {
      ...fastModeSnapshot,
      byRoute: { ...fastModeSnapshot.byRoute, [route]: prevEntry },
      pending: nextPending,
    }
    notifyFastMode()
    return { ok: false, error: error instanceof Error ? error.message : String(error), forbidden: error?.code === 'forbidden' }
  }
}

export function useFastModeStore() {
  return React.useSyncExternalStore(subscribeFastMode, getFastModeSnapshot, getFastModeSnapshot)
}

export function ensureFastModeLoaded() {
  triggerBridgeStateLoad(fastModeSnapshot.loaded)
}
