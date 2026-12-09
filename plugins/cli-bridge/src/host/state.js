import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readJson } from '../../../../shared/wsl.js'
import { ROUTE_PREFIX, STATE_FILE } from './constants.js'
import { BUILTIN } from './providers.js'

/** The plugin's own durable state: which local & WSL routes the user connected, plus per-route fast mode. */
export function readState() {
  const knownIds = new Set(BUILTIN.map((provider) => provider.id))
  const knownRoutes = new Set(BUILTIN.map((provider) => `${ROUTE_PREFIX}${provider.id}`))
  const fastCapableIds = new Set(BUILTIN.filter((provider) => provider.supportsFastMode === true).map((provider) => provider.id))
  const isFastRoute = (route) => {
    if (typeof route !== 'string' || !route.startsWith(ROUTE_PREFIX)) return false
    for (const id of fastCapableIds) {
      if (route === `${ROUTE_PREFIX}${id}`) return true
      if (route.startsWith(`${ROUTE_PREFIX}wsl-`) && route.endsWith(`-${id}`)) return true
    }
    return false
  }
  const raw = readJson(STATE_FILE)
  const state = { connected: {}, wslConnected: {}, fastMode: {} }
  const connected = raw?.connected
  if (connected !== null && typeof connected === 'object') {
    for (const [route, value] of Object.entries(connected)) {
      if (value === true && knownRoutes.has(route)) state.connected[route] = true
    }
  }
  const wslConnected = raw?.wslConnected
  if (wslConnected !== null && typeof wslConnected === 'object') {
    for (const [distro, map] of Object.entries(wslConnected)) {
      if (map === null || typeof map !== 'object') continue
      const clean = {}
      for (const [providerId, value] of Object.entries(map)) {
        if (value === true && knownIds.has(providerId)) clean[providerId] = true
      }
      if (Object.keys(clean).length > 0) state.wslConnected[distro] = clean
    }
  }
  const fastMode = raw?.fastMode
  if (fastMode !== null && typeof fastMode === 'object') {
    for (const [route, value] of Object.entries(fastMode)) {
      if (typeof value === 'boolean' && isFastRoute(route)) state.fastMode[route] = value
    }
  }
  return state
}

export function writeState(state) {
  try {
    mkdirSync(join(STATE_FILE, '..'), { recursive: true })
    writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8')
    return true
  } catch {
    return false
  }
}
