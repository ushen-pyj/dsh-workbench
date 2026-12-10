import { mkdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { readJson } from '../../../../shared/wsl.js'
import { MODELS_CACHE_FILE, ROUTE_PREFIX, STATE_FILE } from './constants.js'
import { isDefaultModel } from './process.js'
import { BUILTIN } from './providers.js'

/** Sanitize a list of hidden model ids into a deduplicated, JSON-safe string array. */
export function sanitizeHiddenModelsList(list) {
  if (!Array.isArray(list)) return []
  const seen = new Set()
  const out = []
  for (const item of list) {
    if (typeof item !== 'string') continue
    const id = item.trim()
    if (id === '' || isDefaultModel(id) || seen.has(id)) continue
    seen.add(id)
    out.push(id)
  }
  return out
}

/** The plugin's own durable state: which local & WSL routes the user connected, fast mode, and hidden models. */
export function readState(filePath = STATE_FILE) {
  const knownIds = new Set(BUILTIN.map((provider) => provider.id))
  const knownRoutes = new Set(BUILTIN.map((provider) => `${ROUTE_PREFIX}${provider.id}`))
  const fastCapableIds = new Set(BUILTIN.filter((provider) => provider.supportsFastMode === true).map((provider) => provider.id))
  const isKnownOrWslRoute = (route) => {
    if (typeof route !== 'string' || !route.startsWith(ROUTE_PREFIX)) return false
    if (knownRoutes.has(route)) return true
    if (!route.startsWith(`${ROUTE_PREFIX}wsl-`)) return false
    for (const id of knownIds) {
      if (route.endsWith(`-${id}`)) return true
    }
    return false
  }
  const isFastRoute = (route) => {
    if (typeof route !== 'string' || !route.startsWith(ROUTE_PREFIX)) return false
    for (const id of fastCapableIds) {
      if (route === `${ROUTE_PREFIX}${id}`) return true
      if (route.startsWith(`${ROUTE_PREFIX}wsl-`) && route.endsWith(`-${id}`)) return true
    }
    return false
  }
  const raw = readJson(filePath)
  const state = { connected: {}, wslConnected: {}, fastMode: {}, hiddenModels: {} }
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
  const hiddenModels = raw?.hiddenModels
  if (hiddenModels !== null && typeof hiddenModels === 'object') {
    for (const [route, list] of Object.entries(hiddenModels)) {
      if (!isKnownOrWslRoute(route)) continue
      const clean = sanitizeHiddenModelsList(list)
      if (clean.length > 0) state.hiddenModels[route] = clean
    }
  }
  return state
}

export function writeState(state, filePath = STATE_FILE) {
  try {
    mkdirSync(join(filePath, '..'), { recursive: true })
    writeFileSync(filePath, JSON.stringify(state, null, 2), 'utf8')
    return true
  } catch {
    return false
  }
}

/** Sanitize a raw discovered-model array into a compact, JSON-safe list for disk caching. */
export function sanitizeCachedModels(models) {
  if (!Array.isArray(models)) return []
  const seen = new Set()
  const out = []
  for (const model of models) {
    if (model === null || typeof model !== 'object') continue
    const id = typeof model.id === 'string' ? model.id.trim() : ''
    if (id === '' || isDefaultModel(id) || seen.has(id)) continue
    seen.add(id)
    const entry = {
      id,
      name: typeof model.name === 'string' && model.name.trim() !== '' ? model.name.trim() : id,
    }
    if (Array.isArray(model.reasoningEfforts)) {
      const efforts = model.reasoningEfforts.filter((e) => typeof e === 'string' && e.trim() !== '')
      if (efforts.length > 0) entry.reasoningEfforts = efforts
    }
    if (typeof model.defaultReasoningEffort === 'string' && model.defaultReasoningEffort.trim() !== '') {
      entry.defaultReasoningEffort = model.defaultReasoningEffort.trim()
    }
    if (model.effortModelIds !== null && typeof model.effortModelIds === 'object') {
      const cleanVariants = {}
      for (const [effort, variantId] of Object.entries(model.effortModelIds)) {
        if (typeof effort === 'string' && effort !== '' && typeof variantId === 'string' && variantId.trim() !== '') {
          cleanVariants[effort] = variantId.trim()
        }
      }
      if (Object.keys(cleanVariants).length > 0) entry.effortModelIds = cleanVariants
    }
    if (Number.isFinite(model.contextWindow) && model.contextWindow > 0) {
      entry.contextWindow = Math.round(model.contextWindow)
    }
    if (model.fastTier === null) {
      entry.fastTier = null
    } else if (model.fastTier !== undefined && typeof model.fastTier === 'object' && typeof model.fastTier.id === 'string' && model.fastTier.id.trim() !== '') {
      entry.fastTier = {
        id: model.fastTier.id.trim(),
        name: typeof model.fastTier.name === 'string' && model.fastTier.name.trim() !== '' ? model.fastTier.name.trim() : 'Fast',
        description: typeof model.fastTier.description === 'string' && model.fastTier.description.trim() !== '' ? model.fastTier.description.trim() : null,
      }
    }
    out.push(entry)
  }
  return out
}

export function sameCachedModels(a, b) {
  return JSON.stringify(sanitizeCachedModels(a)) === JSON.stringify(sanitizeCachedModels(b))
}

/** Read persisted last-discovered model lists (local & WSL) for instant startup rendering. */
export function readModelCache(filePath = MODELS_CACHE_FILE) {
  const knownIds = new Set(BUILTIN.map((provider) => provider.id))
  const empty = { version: 1, local: {}, wsl: {} }
  const raw = readJson(filePath)
  if (raw === undefined || raw === null || typeof raw !== 'object') return empty
  if (raw.local !== null && typeof raw.local === 'object') {
    for (const [providerId, entry] of Object.entries(raw.local)) {
      if (!knownIds.has(providerId) || entry === null || typeof entry !== 'object') continue
      const models = sanitizeCachedModels(entry.models)
      if (models.length === 0) continue
      empty.local[providerId] = {
        updatedAt: Number.isFinite(entry.updatedAt) ? entry.updatedAt : 0,
        models,
      }
    }
  }
  if (raw.wsl !== null && typeof raw.wsl === 'object') {
    for (const [distro, providersMap] of Object.entries(raw.wsl)) {
      if (typeof distro !== 'string' || distro.trim() === '' || providersMap === null || typeof providersMap !== 'object') continue
      const cleanDistro = {}
      for (const [providerId, entry] of Object.entries(providersMap)) {
        if (!knownIds.has(providerId) || entry === null || typeof entry !== 'object') continue
        const models = sanitizeCachedModels(entry.models)
        if (models.length === 0) continue
        cleanDistro[providerId] = {
          updatedAt: Number.isFinite(entry.updatedAt) ? entry.updatedAt : 0,
          models,
        }
      }
      if (Object.keys(cleanDistro).length > 0) empty.wsl[distro] = cleanDistro
    }
  }
  return empty
}

/** Persist last-discovered model lists atomically when possible. */
export function writeModelCache(cache, filePath = MODELS_CACHE_FILE) {
  try {
    mkdirSync(dirname(filePath), { recursive: true })
    const payload = JSON.stringify({
      version: 1,
      local: cache?.local ?? {},
      wsl: cache?.wsl ?? {},
    }, null, 2)
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`
    try {
      writeFileSync(tmpPath, payload, 'utf8')
      renameSync(tmpPath, filePath)
    } catch {
      try { unlinkSync(tmpPath) } catch { /* ignore */ }
      writeFileSync(filePath, payload, 'utf8')
    }
    return true
  } catch {
    return false
  }
}
