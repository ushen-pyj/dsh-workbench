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

export const ROUTE_PATH = '/plugin/dsh-workbench/wsl-bridge'
export const PANEL_ID = 'dsh-workbench-wsl-bridge'
export const STYLE_TAG_ID = 'dsh-workbench-wsl-bridge-icons'

export const PRESET_COLORS = [
  '#10B981',
  '#14B8A6',
  '#E95420',
  '#0EA5E9',
  '#8B5CF6',
  '#D70A53',
  '#F59E0B',
  '#22C55E',
]

const transport = createNonceTransport({
  routePath: ROUTE_PATH,
  headerName: 'x-dsh-workbench-wsl-bridge',
  bootGlobal: '__DSH_WORKBENCH_WSL_BRIDGE__',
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
  selectedDistro: null,
  activeTarget: null, // { distro, workspaceId, path, sessionId }
  guestLiveByDistro: {}, // distro -> { phase, activeWorkspaceId, activeSessionId, hasRunningSessions, workspaces }
  connectingByDistro: {}, // distro -> 'starting' | 'deploying' | 'updating'
  connectErrorByDistro: {}, // distro -> string
  warmingFrameByDistro: {}, // distro -> true while pre-mounted keep-alive iframe finishes initial load
  readyFrameKeyByDistro: {}, // distro -> `${distro}:${port}:${tick}` once iframe posts ready/state-sync or fallback fires
  mountedDistros: [],
  expandedWorkspaces: {}, // workspaceKey -> boolean
  frameTickByDistro: {}, // distro -> number (manual reload only)
  stageLogsOpen: false,
  wslPanelActive: false,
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

export function sendFrameCommand(distro, command) {
  if (typeof frameCommandHandler === 'function') {
    frameCommandHandler(distro, command)
  }
}

export function ensureDistroMounted(distro) {
  if (typeof distro !== 'string' || distro === '') return
  if (sharedState.mountedDistros.includes(distro)) return
  setSharedState((prev) => (
    prev.mountedDistros.includes(distro)
      ? {}
      : { mountedDistros: [...prev.mountedDistros, distro] }
  ))
}

export function bumpFrameTick(distro) {
  if (typeof distro !== 'string' || distro === '') return
  setSharedState((prev) => ({
    frameTickByDistro: {
      ...prev.frameTickByDistro,
      [distro]: (prev.frameTickByDistro[distro] ?? 0) + 1,
    },
  }))
}

export function setDistroConnecting(distro, phase) {
  if (typeof distro !== 'string' || distro === '') return
  setSharedState((prev) => {
    const nextConnecting = { ...prev.connectingByDistro }
    const nextErrors = { ...prev.connectErrorByDistro }
    if (phase === 'starting' || phase === 'deploying' || phase === 'updating') {
      nextConnecting[distro] = phase
      delete nextErrors[distro]
    } else {
      delete nextConnecting[distro]
    }
    return {
      connectingByDistro: nextConnecting,
      connectErrorByDistro: nextErrors,
    }
  })
}

export function setDistroConnectError(distro, error) {
  if (typeof distro !== 'string' || distro === '') return
  setSharedState((prev) => {
    const nextErrors = { ...prev.connectErrorByDistro }
    if (error) nextErrors[distro] = String(error)
    else delete nextErrors[distro]
    return { connectErrorByDistro: nextErrors }
  })
}

export function effectiveHostStatus(distroInfo, connectingPhase = null) {
  const raw = distroInfo?.host?.status ?? 'stopped'
  if (raw === 'running' || raw === 'deploying' || raw === 'updating' || raw === 'starting') return raw
  if (connectingPhase === 'deploying' || connectingPhase === 'updating' || connectingPhase === 'starting') return connectingPhase
  return raw
}

export function inferStartPhase(distroInfo, data = null) {
  const raw = distroInfo?.host?.status ?? 'stopped'
  if (raw === 'updating') return 'updating'
  if (raw === 'deploying' || (distroInfo?.probe && !distroInfo.probe.dshReady)) return 'deploying'
  if (distroInfo?.dshVersionOutdated === true && data?.settings?.syncDshVersion !== false) return 'updating'
  return 'starting'
}

export function expectedFrameKey(store, distroInfo, distro) {
  if (!distro || distroInfo?.host?.status !== 'running' || !Number.isInteger(distroInfo?.host?.port)) {
    return null
  }
  const tick = store?.frameTickByDistro?.[distro] ?? 0
  return `${distro}:${distroInfo.host.port}:${tick}`
}

export function isDistroConnecting(store, distroInfo, distro) {
  if (!distro) return false
  const status = effectiveHostStatus(distroInfo, store?.connectingByDistro?.[distro])
  if (status === 'starting' || status === 'deploying' || status === 'updating') return true
  if (status === 'running' && store?.warmingFrameByDistro?.[distro] === true) {
    const key = expectedFrameKey(store, distroInfo, distro)
    if (key !== null && store?.readyFrameKeyByDistro?.[distro] !== key) return true
  }
  return false
}

export function markDistroFrameReady(distro, frameKey) {
  if (typeof distro !== 'string' || distro === '' || typeof frameKey !== 'string' || frameKey === '') return
  setSharedState((prev) => {
    const alreadyReady = prev.readyFrameKeyByDistro?.[distro] === frameKey
    const wasWarming = prev.warmingFrameByDistro?.[distro] === true
    if (alreadyReady && !wasWarming) return {}
    const nextReady = { ...prev.readyFrameKeyByDistro, [distro]: frameKey }
    const nextWarming = { ...prev.warmingFrameByDistro }
    delete nextWarming[distro]
    return {
      readyFrameKeyByDistro: nextReady,
      warmingFrameByDistro: nextWarming,
    }
  })
}

export function clearStoppedDistroFrameState(runningDistroSet) {
  setSharedState((prev) => {
    let changed = false
    const nextReady = {}
    for (const [distro, key] of Object.entries(prev.readyFrameKeyByDistro ?? {})) {
      if (runningDistroSet.has(distro)) nextReady[distro] = key
      else changed = true
    }
    const nextWarming = {}
    for (const [distro, flag] of Object.entries(prev.warmingFrameByDistro ?? {})) {
      if (runningDistroSet.has(distro)) nextWarming[distro] = flag
      else changed = true
    }
    return changed
      ? { readyFrameKeyByDistro: nextReady, warmingFrameByDistro: nextWarming }
      : {}
  })
}

export function distrosWithWorkspaces(data) {
  const distros = Array.isArray(data?.distros) ? data.distros : []
  const distroByName = new Map(distros.map((d) => [d.name, d]))
  const hiddenSet = new Set((data?.settings?.hiddenDistros ?? []).map((n) => String(n).toLowerCase()))
  const out = []
  for (const [distro, list] of Object.entries(data?.wslWorkspaces ?? {})) {
    if (!Array.isArray(list) || list.length === 0) continue
    if (hiddenSet.has(distro.toLowerCase())) continue
    const info = distroByName.get(distro)
    if (info?.hidden) continue
    if (distros.length > 0 && info === undefined) continue
    out.push(distro)
  }
  return out
}

export async function refreshState({ deep = false, onBeforeCommit = null } = {}) {
  try {
    const body = deep ? await api('POST', { action: 'refresh', deep: true }) : await api('GET')
    const data = body.state ?? null
    const visible = (data?.distros ?? []).filter((d) => !d.hidden)
    let selected = sharedState.selectedDistro
    if (!selected || !visible.some((d) => d.name === selected)) {
      selected = data?.settings?.lastDistro && visible.some((d) => d.name === data.settings.lastDistro)
        ? data.settings.lastDistro
        : (visible.find((d) => d.isDefault)?.name ?? visible[0]?.name ?? null)
    }
    const extra = typeof onBeforeCommit === 'function' ? (onBeforeCommit(data, sharedState) ?? {}) : {}
    setSharedState({ ...extra, loaded: true, error: null, data, selectedDistro: selected })
    return data
  } catch (error) {
    setSharedState({ loaded: true, error: error instanceof Error ? error.message : String(error) })
    return null
  }
}

/** Merge live Guest postMessage workspaces with cached Host state workspaces for a distro. */
export function workspacesForDistro(store, distro) {
  const live = store.guestLiveByDistro?.[distro]
  if (live !== undefined && Array.isArray(live.workspaces)) {
    return live.workspaces
  }
  const cached = store.data?.wslWorkspaces?.[distro]
  return Array.isArray(cached) ? cached : []
}
