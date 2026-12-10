/**
 * Host/OS-specific or plugin-owned DSH settings namespaces that must stay
 * independent between the local controller and each remote Linux DSH Host.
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
 * Filter provider routes for a remote SSH Linux DSH Host:
 * - WSL-only routes (`dsh-workbench-wsl-<distro>-<vendor>`) do not exist on remote SSH servers -> `null`
 * - everything else (e.g. `deepseek`, `dsh-workbench-<vendor>`) -> unchanged
 */
export function mapProviderRouteForRemote(provider) {
  if (typeof provider !== 'string' || provider === '') return provider
  if (WSL_CLI_ROUTE_RE.test(provider)) return null
  return provider
}

function rewriteModelProviderFields(value) {
  if (Array.isArray(value)) {
    return value.map((item) => rewriteModelProviderFields(item))
  }
  if (!isPlainObject(value)) return value
  const out = {}
  for (const [key, child] of Object.entries(value)) {
    if (key === 'provider' && typeof child === 'string') {
      const mapped = mapProviderRouteForRemote(child)
      if (mapped === null) return null
      out[key] = mapped
    } else if (isPlainObject(child) || Array.isArray(child)) {
      const next = rewriteModelProviderFields(child)
      if (next !== null) out[key] = next
    } else {
      out[key] = child
    }
  }
  return out
}

/**
 * Normalize one local settings namespace section for a remote Linux SSH Host.
 * Returns `null` when this namespace should not overwrite the remote Host's value.
 */
export function normalizeSectionForRemote(ns, userSection) {
  if (!isPlainObject(userSection)) return null
  if (ns === 'agent-default-model' || ns === 'tool-subagent' || ns === 'tool-subagent-fork') {
    const rewritten = rewriteModelProviderFields(userSection)
    return isPlainObject(rewritten) ? rewritten : null
  }
  return structuredClone(userSection)
}

/**
 * Collect syncable local DSH settings sections from the running controller's
 * `settings` service to mirror into a remote SSH Linux DSH Host.
 */
export function collectLocalSettingsPayload(ctx) {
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
    const normalized = normalizeSectionForRemote(ns, rawUser)
    if (normalized !== null) {
      sections[ns] = normalized
    }
  }
  return { available: true, sections }
}

/**
 * Project a plain settings section against a serialized Schemastery schema
 * so desktop-only fields absent on the Linux `web` profile are dropped cleanly.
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
 * Apply local DSH settings sections inside a Remote SSH Linux Guest Host via its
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
