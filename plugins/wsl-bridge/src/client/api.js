import { React } from '../../../../shared/client/react.js'
import { createNonceTransport } from '../../../../shared/client/transport.js'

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
  frameTick: 0,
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
  sharedState = { ...sharedState, ...patch }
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

export async function refreshState({ deep = false } = {}) {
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
    setSharedState({ loaded: true, error: null, data, selectedDistro: selected })
    return data
  } catch (error) {
    setSharedState({ loaded: true, error: error instanceof Error ? error.message : String(error) })
    return null
  }
}
