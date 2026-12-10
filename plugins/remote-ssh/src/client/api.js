import { React } from '../../../../shared/client/react.js'
import { createNonceTransport } from '../../../../shared/client/transport.js'
export {
  buildEmbedUrl,
  EMBED_STYLE_TAG_ID,
  isLoopbackOrigin,
  isTrustedEmbedOrigin,
  MSG_SOURCE_CONTROLLER,
  MSG_SOURCE_GUEST,
  workspaceKey,
} from './protocol.js'

export const ROUTE_PATH = '/plugin/dsh-workbench/remote-ssh'
export const PANEL_ID = 'dsh-workbench-remote-ssh'
export const STYLE_TAG_ID = 'dsh-workbench-remote-ssh-icons'

export const PRESET_COLORS = [
  '#0EA5E9',
  '#6366F1',
  '#14B8A6',
  '#8B5CF6',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#06B6D4',
]

const transport = createNonceTransport({
  routePath: ROUTE_PATH,
  headerName: 'x-dsh-workbench-remote-ssh',
  bootGlobal: '__DSH_WORKBENCH_REMOTE_SSH__',
  strictOk: false,
})

export const bootInfo = transport.bootInfo
export const api = transport.request

// ----------------------------------------------------- Shared client store

export const storeListeners = new Set()
let sharedState = {
  loaded: false,
  error: null,
  data: null,
  selectedHost: null,
  activeTarget: null, // { hostId, workspaceId, path, sessionId }
  guestLiveByHost: {}, // hostId -> { phase, activeWorkspaceId, activeSessionId, hasRunningSessions, workspaces }
  connectingByHost: {}, // hostId -> 'starting' | 'deploying'
  connectErrorByHost: {}, // hostId -> string
  warmingFrameByHost: {}, // hostId -> true while pre-mounted keep-alive iframe finishes initial load
  readyFrameKeyByHost: {}, // hostId -> `${hostId}:${port}:${tick}` once iframe posts ready/state-sync or fallback fires
  mountedHosts: [],
  expandedWorkspaces: {}, // workspaceKey -> boolean
  frameTickByHost: {}, // hostId -> number (manual reload only)
  sshPanelActive: false,
}

export function getSharedState() {
  return sharedState
}

function notifyStore() {
  for (const listener of storeListeners) {
    try { listener() } catch { /* ignore */ }
  }
}

export function setSharedState(patch) {
  sharedState = typeof patch === 'function'
    ? { ...sharedState, ...patch(sharedState) }
    : { ...sharedState, ...patch }
  notifyStore()
}

export function useSharedState() {
  const [, setTick] = React.useState(0)
  React.useEffect(() => {
    const listener = () => setTick((n) => n + 1)
    storeListeners.add(listener)
    return () => { storeListeners.delete(listener) }
  }, [])
  return sharedState
}

// ----------------------------------------------------- Frame command bus

let frameCommandHandler = null

export function registerFrameCommandHandler(fn) {
  frameCommandHandler = fn
  return () => {
    if (frameCommandHandler === fn) frameCommandHandler = null
  }
}

export function sendFrameCommand(hostId, command) {
  if (typeof frameCommandHandler === 'function') {
    frameCommandHandler(hostId, command)
  }
}

export function ensureHostMounted(hostId) {
  if (typeof hostId !== 'string' || hostId === '') return
  if (sharedState.mountedHosts.includes(hostId)) return
  setSharedState((prev) => (
    prev.mountedHosts.includes(hostId)
      ? {}
      : { mountedHosts: [...prev.mountedHosts, hostId] }
  ))
}

export function bumpFrameTick(hostId) {
  if (typeof hostId !== 'string' || hostId === '') return
  setSharedState((prev) => ({
    frameTickByHost: {
      ...prev.frameTickByHost,
      [hostId]: (prev.frameTickByHost[hostId] ?? 0) + 1,
    },
  }))
}

export function setHostConnecting(hostId, phase) {
  if (typeof hostId !== 'string' || hostId === '') return
  setSharedState((prev) => {
    const nextConnecting = { ...prev.connectingByHost }
    const nextErrors = { ...prev.connectErrorByHost }
    if (phase === 'starting' || phase === 'deploying') {
      nextConnecting[hostId] = phase
      delete nextErrors[hostId]
    } else {
      delete nextConnecting[hostId]
    }
    return {
      connectingByHost: nextConnecting,
      connectErrorByHost: nextErrors,
    }
  })
}

export function setHostConnectError(hostId, error) {
  if (typeof hostId !== 'string' || hostId === '') return
  setSharedState((prev) => {
    const nextErrors = { ...prev.connectErrorByHost }
    if (error) nextErrors[hostId] = String(error)
    else delete nextErrors[hostId]
    return { connectErrorByHost: nextErrors }
  })
}

export function effectiveHostStatus(hostInfo, connectingPhase = null) {
  const raw = hostInfo?.hostState?.status ?? 'stopped'
  if (raw === 'running' || raw === 'deploying' || raw === 'starting') return raw
  if (connectingPhase === 'deploying' || connectingPhase === 'starting') return connectingPhase
  return raw
}

export function expectedFrameKey(store, hostInfo, hostId) {
  if (!hostId || hostInfo?.hostState?.status !== 'running' || !Number.isInteger(hostInfo?.hostState?.port)) {
    return null
  }
  const tick = store?.frameTickByHost?.[hostId] ?? 0
  return `${hostId}:${hostInfo.hostState.port}:${tick}`
}

export function isHostConnecting(store, hostInfo, hostId) {
  if (!hostId) return false
  const status = effectiveHostStatus(hostInfo, store?.connectingByHost?.[hostId])
  if (status === 'starting' || status === 'deploying') return true
  if (status === 'running' && store?.warmingFrameByHost?.[hostId] === true) {
    const key = expectedFrameKey(store, hostInfo, hostId)
    if (key !== null && store?.readyFrameKeyByHost?.[hostId] !== key) return true
  }
  return false
}

export function markHostFrameReady(hostId, frameKey) {
  if (typeof hostId !== 'string' || hostId === '' || typeof frameKey !== 'string' || frameKey === '') return
  setSharedState((prev) => {
    const alreadyReady = prev.readyFrameKeyByHost?.[hostId] === frameKey
    const wasWarming = prev.warmingFrameByHost?.[hostId] === true
    if (alreadyReady && !wasWarming) return {}
    const nextReady = { ...prev.readyFrameKeyByHost, [hostId]: frameKey }
    const nextWarming = { ...prev.warmingFrameByHost }
    delete nextWarming[hostId]
    return {
      readyFrameKeyByHost: nextReady,
      warmingFrameByHost: nextWarming,
    }
  })
}

export function clearStoppedHostFrameState(runningHostSet) {
  setSharedState((prev) => {
    let changed = false
    const nextReady = {}
    for (const [hostId, key] of Object.entries(prev.readyFrameKeyByHost ?? {})) {
      if (runningHostSet.has(hostId)) nextReady[hostId] = key
      else changed = true
    }
    const nextWarming = {}
    for (const [hostId, flag] of Object.entries(prev.warmingFrameByHost ?? {})) {
      if (runningHostSet.has(hostId)) nextWarming[hostId] = flag
      else changed = true
    }
    return changed
      ? { readyFrameKeyByHost: nextReady, warmingFrameByHost: nextWarming }
      : {}
  })
}

export function hostsWithWorkspaces(data) {
  const hosts = Array.isArray(data?.hosts) ? data.hosts : []
  const hostById = new Map(hosts.map((h) => [h.id, h]))
  const hiddenSet = new Set((data?.settings?.hiddenHosts ?? []).map((n) => String(n).toLowerCase()))
  const out = []
  for (const [hostId, list] of Object.entries(data?.sshWorkspaces ?? {})) {
    if (!Array.isArray(list) || list.length === 0) continue
    const info = hostById.get(hostId)
    if (info?.source === 'ssh-config' && hiddenSet.has(hostId.toLowerCase())) continue
    if (info?.hidden) continue
    if (hosts.length > 0 && info === undefined) continue
    out.push(hostId)
  }
  return out
}

export async function refreshState({ deep = false, onBeforeCommit = null } = {}) {
  try {
    const body = deep ? await api('POST', { action: 'refresh', deep: true }) : await api('GET')
    const data = body.state ?? null
    const visible = (data?.hosts ?? []).filter((h) => !h.hidden)
    let selected = sharedState.selectedHost
    if (!selected || !visible.some((h) => h.id === selected)) {
      selected = data?.settings?.lastHost && visible.some((h) => h.id === data.settings.lastHost)
        ? data.settings.lastHost
        : (visible[0]?.id ?? null)
    }
    const extra = typeof onBeforeCommit === 'function' ? (onBeforeCommit(data, sharedState) ?? {}) : {}
    setSharedState({ ...extra, loaded: true, error: null, data, selectedHost: selected })
    return data
  } catch (error) {
    setSharedState({ loaded: true, error: error instanceof Error ? error.message : String(error) })
    return null
  }
}

/** Merge live Guest postMessage workspaces with cached Host state workspaces for a host. */
export function workspacesForHost(store, hostId) {
  const live = store.guestLiveByHost?.[hostId]
  if (live !== undefined && Array.isArray(live.workspaces)) {
    return live.workspaces
  }
  const cached = store.data?.sshWorkspaces?.[hostId]
  return Array.isArray(cached) ? cached : []
}
