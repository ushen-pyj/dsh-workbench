import { createNonceTransport } from '../../../../shared/client/transport.js'

/** Exact route the Host registers; a relative URL is same-origin by construction. */
export const ROUTE_PATH = '/plugin/dsh-workbench/cli-bridge'

const stateSyncHooks = new Set()

export function registerStateSync(hook) {
  stateSyncHooks.add(hook)
  return () => { stateSyncHooks.delete(hook) }
}

const transport = createNonceTransport({
  routePath: ROUTE_PATH,
  headerName: 'x-dsh-workbench-cli-bridge',
  bootGlobal: '__DSH_WORKBENCH_CLI_BRIDGE__',
  strictOk: true,
  onBody: (body) => {
    if (body.state !== undefined && body.state !== null) {
      for (const hook of stateSyncHooks) {
        try { hook(body.state) } catch { /* ignore */ }
      }
    }
  },
})

export const bootInfo = transport.bootInfo
export const send = transport.send
export const request = transport.request

/** The Host can turn the workspace scoping of the model menu off (`envFilter: false`). */
export const envFilterEnabled = (() => {
  try {
    if (globalThis.localStorage?.getItem('dsh-workbench-cli-env-filter') === '0') return false
  } catch {
    /* storage unavailable */
  }
  const injected = globalThis.__DSH_WORKBENCH_CLI_BRIDGE__
  return injected === null || typeof injected !== 'object' || injected.envFilter !== false
})()

let bridgeStateLoadPromise = null
export function triggerBridgeStateLoad(alreadyLoaded) {
  if (alreadyLoaded || bridgeStateLoadPromise !== null) return
  bridgeStateLoadPromise = request('GET')
    .catch(() => null)
    .finally(() => { bridgeStateLoadPromise = null })
}
