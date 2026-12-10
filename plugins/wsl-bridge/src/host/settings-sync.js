import { wslDistroSlug } from '../../../../shared/wsl.js'

/**
 * Host/OS-specific or plugin-owned DSH settings namespaces that must stay
 * independent between Windows and each WSL Linux DSH Host.
 */
export const EXCLUDED_SETTINGS_NAMESPACES = new Set([
  'bash-local',
  'pwsh-local',
  'tool-bash',
  'tool-pwsh',
  'mcp-manager',
  'web-server',
  'remote-access',
  'http',
  'connection',
])

const WSL_CLI_ROUTE_RE = /^dsh-workbench-wsl-([a-z0-9-]+)-([a-z0-9-]+)$/

export function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

export function isExcludedSettingsNamespace(ns) {
  if (typeof ns !== 'string' || ns === '') return true
  if (EXCLUDED_SETTINGS_NAMESPACES.has(ns)) return true
  if (ns.startsWith('dsh-workbench-')) return true
  return false
}

/**
 * Translate a Windows-side provider route into the route id valid inside one
 * target WSL Linux DSH Host:
 * - `dsh-workbench-wsl-<thisDistroSlug>-<vendor>` -> `dsh-workbench-<vendor>`
 * - `dsh-workbench-wsl-<otherDistroSlug>-<vendor>` -> `null` (belongs to another distro)
 * - everything else (e.g. `deepseek`, `dsh-workbench-<vendor>`) -> unchanged
 */
export function mapProviderRouteForDistro(provider, distro) {
  if (typeof provider !== 'string' || provider === '') return provider
  const match = WSL_CLI_ROUTE_RE.exec(provider)
  if (match === null) return provider
  const [, routeSlug, vendorId] = match
  const targetSlug = wslDistroSlug(distro)
  if (targetSlug !== '' && routeSlug === targetSlug) {
    return `dsh-workbench-${vendorId}`
  }
  return null
}

function rewriteModelProviderFields(value, distro) {
  if (Array.isArray(value)) {
    return value.map((item) => rewriteModelProviderFields(item, distro))
  }
  if (!isPlainObject(value)) return value
  const out = {}
  for (const [key, child] of Object.entries(value)) {
    if (key === 'provider' && typeof child === 'string') {
      const mapped = mapProviderRouteForDistro(child, distro)
      if (mapped === null) return null
      out[key] = mapped
    } else if (isPlainObject(child) || Array.isArray(child)) {
      const next = rewriteModelProviderFields(child, distro)
      if (next !== null) out[key] = next
    } else {
      out[key] = child
    }
  }
  return out
}

/**
 * Normalize one Windows settings namespace section for a target WSL distro.
 * Returns `null` when this namespace should not overwrite the distro's value.
 */
export function normalizeSectionForDistro(ns, userSection, distro) {
  if (!isPlainObject(userSection)) return null
  if (ns === 'agent-default-model' || ns === 'tool-subagent' || ns === 'tool-subagent-fork') {
    const rewritten = rewriteModelProviderFields(userSection, distro)
    return isPlainObject(rewritten) ? rewritten : null
  }
  return structuredClone(userSection)
}

/**
 * Collect syncable Windows DSH settings sections for one WSL distro from the
 * running Host's `settings` service.
 */
export function collectWindowsSettingsPayload(ctx, distro) {
  let settingsSvc
  try {
    settingsSvc = ctx?.get?.('settings')
  } catch {
    settingsSvc = undefined
  }
  if (settingsSvc === undefined || typeof settingsSvc.describe !== 'function') {
    return { available: false, sections: {} }
  }
  let descriptors
  try {
    descriptors = settingsSvc.describe({ redactSecrets: false })
  } catch {
    return { available: false, sections: {} }
  }
  if (!Array.isArray(descriptors)) {
    return { available: false, sections: {} }
  }
  const sections = {}
  for (const desc of descriptors) {
    const ns = desc?.ns
    if (isExcludedSettingsNamespace(ns)) continue
    const rawUser = isPlainObject(desc?.user) ? desc.user : {}
    const normalized = normalizeSectionForDistro(ns, rawUser, distro)
    if (normalized !== null) {
      sections[ns] = normalized
    }
  }
  return { available: true, sections }
}

/**
 * Project a plain settings section against a serialized Schemastery schema
 * (`form.toJSON()`) so desktop-only fields absent on the Linux `web` profile
 * are dropped cleanly instead of failing validation.
 */
export function projectSectionBySchema(schema, value) {
  if (schema === null || typeof schema !== 'object') return value
  if (schema.type === 'object' && isPlainObject(value)) {
    const dict = isPlainObject(schema.dict) ? schema.dict : {}
    const out = {}
    for (const [key, childSchema] of Object.entries(dict)) {
      if (Object.hasOwn(value, key) && value[key] !== undefined) {
        out[key] = projectSectionBySchema(childSchema, value[key])
      }
    }
    return out
  }
  return value
}

/** Deterministic JSON serialization for equality checks independent of key order. */
export function canonicalJson(value) {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(',')}]`
  }
  if (isPlainObject(value)) {
    const keys = Object.keys(value).sort()
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(',')}}`
  }
  return JSON.stringify(value)
}

/**
 * Apply Windows DSH settings sections inside a WSL Linux Guest Host via its
 * native `ctx.settings` service (live hot-update + persisted to `cordis.patch.yml`).
 */
export async function applyGuestSettingsSync(ctx, sections) {
  if (!isPlainObject(sections)) {
    return { ok: false, error: 'sections must be an object', applied: [], skipped: [], errors: [] }
  }
  let settingsSvc
  try {
    settingsSvc = ctx?.get?.('settings')
  } catch {
    settingsSvc = undefined
  }
  if (settingsSvc === undefined || typeof settingsSvc.describe !== 'function' || typeof settingsSvc.replace !== 'function') {
    return { ok: false, error: 'settings service unavailable', applied: [], skipped: [], errors: [] }
  }

  const descriptors = settingsSvc.describe({ redactSecrets: false })
  const guestByNs = new Map()
  if (Array.isArray(descriptors)) {
    for (const desc of descriptors) {
      if (typeof desc?.ns === 'string') guestByNs.set(desc.ns, desc)
    }
  }

  const applied = []
  const skipped = []
  const errors = []

  for (const [ns, incoming] of Object.entries(sections)) {
    if (isExcludedSettingsNamespace(ns) || !isPlainObject(incoming)) {
      skipped.push(ns)
      continue
    }
    const guestDesc = guestByNs.get(ns)
    if (guestDesc === undefined) {
      skipped.push(ns)
      continue
    }
    const projected = projectSectionBySchema(guestDesc.schema, incoming)
    const currentUser = isPlainObject(guestDesc.user) ? guestDesc.user : {}

    // Preserve Guest's web welcome-notice acknowledgement if Windows desktop does not set one.
    if (
      ns === 'ui-settings-general'
      && projected.welcomeNoticeVersion === undefined
      && typeof currentUser.welcomeNoticeVersion === 'string'
      && currentUser.welcomeNoticeVersion !== ''
    ) {
      projected.welcomeNoticeVersion = currentUser.welcomeNoticeVersion
    }

    if (canonicalJson(projected) === canonicalJson(currentUser)) {
      skipped.push(ns)
      continue
    }

    try {
      await settingsSvc.replace(ns, projected)
      applied.push(ns)
    } catch (error) {
      errors.push({ ns, message: error instanceof Error ? error.message : String(error) })
    }
  }

  return { ok: true, applied, skipped, errors }
}
