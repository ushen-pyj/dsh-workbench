import { React } from '../../../../../shared/client/react.js'
import { registerStateSync, request, triggerBridgeStateLoad } from '../api.js'
import { getFastModeSnapshot } from './fast-mode.js'

const quotaListeners = new Set()
let quotaSnapshot = { byRoute: {}, refreshing: {}, loaded: false }

function notifyQuota() {
  for (const listener of quotaListeners) {
    try { listener() } catch { /* ignore */ }
  }
}

export function subscribeQuota(listener) {
  quotaListeners.add(listener)
  return () => { quotaListeners.delete(listener) }
}

export function getQuotaSnapshot() {
  return quotaSnapshot
}

export function syncQuotaFromState(hostState) {
  if (hostState === null || typeof hostState !== 'object') return
  const nextByRoute = { ...quotaSnapshot.byRoute }
  const ingestList = (list) => {
    if (!Array.isArray(list)) return
    for (const provider of list) {
      if (provider === null || typeof provider !== 'object' || typeof provider.route !== 'string') continue
      const prev = nextByRoute[provider.route]
      const nextRows = Array.isArray(provider.quota)
        ? provider.quota
        : (Array.isArray(prev?.quota) ? prev.quota : [])
      const supportsQuota = provider.supportsQuota === true
        || nextRows.length > 0
        || provider.id === 'codex'
        || provider.id === 'antigravity'
        || provider.id === 'grok'
      nextByRoute[provider.route] = {
        id: provider.id,
        name: provider.name,
        distro: provider.distro ?? null,
        probed: provider.probed !== false,
        supportsQuota,
        quota: nextRows,
        quotaUpdatedAt: typeof provider.quotaUpdatedAt === 'number'
          ? provider.quotaUpdatedAt
          : (nextRows.length > 0 ? (prev?.quotaUpdatedAt ?? Date.now()) : (prev?.quotaUpdatedAt ?? null)),
      }
    }
  }
  ingestList(hostState.providers)
  if (hostState.wslProviders !== null && typeof hostState.wslProviders === 'object') {
    for (const list of Object.values(hostState.wslProviders)) ingestList(list)
  }
  quotaSnapshot = { ...quotaSnapshot, byRoute: nextByRoute, loaded: true }
  notifyQuota()
}

const quotaRefreshPromises = new Map()
export function refreshQuotaForRoute(route, { force = false } = {}) {
  if (typeof route !== 'string' || route === '') return Promise.resolve(null)
  const existing = quotaRefreshPromises.get(route)
  if (existing !== undefined) return existing
  const entry = quotaSnapshot.byRoute[route]
  const payload = {
    action: 'quota',
    route,
    force: force === true,
    ...(typeof entry?.distro === 'string' && entry.distro !== '' ? { distro: entry.distro } : {}),
  }
  quotaSnapshot = {
    ...quotaSnapshot,
    refreshing: { ...quotaSnapshot.refreshing, [route]: true },
  }
  notifyQuota()
  const op = request('POST', payload)
    .catch(() => null)
    .finally(() => {
      quotaRefreshPromises.delete(route)
      if (route in quotaSnapshot.refreshing) {
        const nextRefreshing = { ...quotaSnapshot.refreshing }
        delete nextRefreshing[route]
        quotaSnapshot = { ...quotaSnapshot, refreshing: nextRefreshing }
        notifyQuota()
      }
    })
  quotaRefreshPromises.set(route, op)
  return op
}

export function useQuotaStore() {
  return React.useSyncExternalStore(subscribeQuota, getQuotaSnapshot, getQuotaSnapshot)
}

registerStateSync(syncQuotaFromState)

export function ensureBridgeStateLoaded() {
  triggerBridgeStateLoad(getFastModeSnapshot().loaded && quotaSnapshot.loaded)
}
