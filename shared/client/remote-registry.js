import { React } from './react.js'

const REGISTRY_KEY = '__DSH_WORKBENCH_REMOTE_REGISTRY__'

function getRegistry() {
  let reg = globalThis[REGISTRY_KEY]
  if (reg == null || typeof reg !== 'object' || typeof reg.providers?.get !== 'function') {
    reg = {
      providers: new Map(),
      listeners: new Set(),
    }
    globalThis[REGISTRY_KEY] = reg
  }
  return reg
}

function notify() {
  const reg = getRegistry()
  for (const fn of [...reg.listeners]) {
    try { fn() } catch { /* ignore */ }
  }
}

/**
 * Register a remote-environment workspace provider (e.g. `wsl` or `ssh`) so
 * single-winner DSH slots (`directoryFlow` and `conversation.hero.workspace`)
 * seamlessly render tabs and workspaces from all installed workbench bridges.
 */
export function registerRemoteProvider(provider) {
  if (provider == null || typeof provider.id !== 'string' || provider.id === '') {
    return () => {}
  }
  const reg = getRegistry()
  reg.providers.set(provider.id, provider)
  notify()
  return () => {
    if (reg.providers.get(provider.id) === provider) {
      reg.providers.delete(provider.id)
      notify()
    }
  }
}

export function listRemoteProviders() {
  const reg = getRegistry()
  return [...reg.providers.values()].sort((a, b) => (a.order ?? 100) - (b.order ?? 100))
}

export function subscribeRemoteProviders(listener) {
  const reg = getRegistry()
  reg.listeners.add(listener)
  return () => { reg.listeners.delete(listener) }
}

/** Subscribe to both registry membership changes and each provider's store updates. */
export function useRemoteProviders() {
  const [, setTick] = React.useState(0)
  React.useEffect(() => {
    const bump = () => setTick((n) => n + 1)
    let providerUnsubs = []
    const resubProviders = () => {
      for (const fn of providerUnsubs) {
        try { fn() } catch { /* ignore */ }
      }
      providerUnsubs = listRemoteProviders()
        .map((p) => (typeof p.subscribe === 'function' ? p.subscribe(bump) : null))
        .filter((fn) => typeof fn === 'function')
    }
    resubProviders()
    const unsubReg = subscribeRemoteProviders(() => {
      resubProviders()
      bump()
    })
    return () => {
      unsubReg()
      for (const fn of providerUnsubs) {
        try { fn() } catch { /* ignore */ }
      }
    }
  }, [])
  return listRemoteProviders()
}
