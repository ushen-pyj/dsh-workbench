import { mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_DSH_VERSION, LEGACY_DEFAULT_DSH_VERSIONS } from '../../../../shared/dsh-version.js'
import { DEFAULT_HIDDEN_WSL_DISTROS, readJson } from '../../../../shared/wsl.js'

export const ROUTE_PATH = '/plugin/dsh-workbench/wsl-bridge'
export const GUEST_PROXY_PREFIX = `${ROUTE_PATH}/guest`
export const DSH_HOME = process.env.DSH_HOME ?? join(homedir(), '.dsh')
export const STATE_FILE = join(DSH_HOME, 'dsh-workbench', 'wsl-bridge.json')

/** Same-origin reverse-proxy mount root for one WSL distro's Linux DSH Host. */
export function buildGuestProxyPath(distro) {
  return `${GUEST_PROXY_PREFIX}/${encodeURIComponent(String(distro ?? ''))}/`
}

// At runtime `import.meta.url` is `plugins/wsl-bridge/index.js` (bundled output).
export const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url))
export const PLUGINS_ROOT = resolve(PLUGIN_DIR, '..')
export const CLI_BRIDGE_DIR = join(PLUGINS_ROOT, 'cli-bridge')

export { DEFAULT_DSH_VERSION }
export const DEFAULT_HIDDEN_DISTROS = DEFAULT_HIDDEN_WSL_DISTROS
export const DEFAULT_PORT_BASE = 17820
export const DEFAULT_NODE_VERSION = '24.23.0'
export const MAX_LOG_LINES = 240

/** Curated default accent colors per well-known WSL distro family. */
const DISTRO_COLOR_HINTS = [
  [/ubuntu/i, '#E95420'],
  [/debian/i, '#D70A53'],
  [/arch|manjaro|endeavour/i, '#1793D1'],
  [/fedora|rhel|centos|rocky|alma/i, '#3C6EB4'],
  [/suse|opensuse/i, '#73BA25'],
  [/alpine/i, '#0D597F'],
  [/kali/i, '#268BEE'],
  [/claude/i, '#D97757'],
  [/nixos/i, '#5277C3'],
]

const FALLBACK_PALETTE = ['#10B981', '#14B8A6', '#0EA5E9', '#8B5CF6', '#F59E0B', '#EC4899']

/** Deterministic fallback color for any distro name. */
export function defaultColorForDistro(name) {
  const clean = String(name ?? '').trim()
  for (const [pattern, color] of DISTRO_COLOR_HINTS) {
    if (pattern.test(clean)) return color
  }
  let hash = 0
  for (let i = 0; i < clean.length; i += 1) {
    hash = ((hash << 5) - hash + clean.charCodeAt(i)) | 0
  }
  return FALLBACK_PALETTE[Math.abs(hash) % FALLBACK_PALETTE.length]
}

/** Validate a hex color string (#RGB or #RRGGBB). */
export function normalizeHexColor(value, fallback = '#10B981') {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed) || /^#[0-9a-fA-F]{3}$/.test(trimmed)) return trimmed
  return fallback
}

export function resolveColor(state, distroName) {
  if (state.iconColorMode === 'unified') return normalizeHexColor(state.iconColor, '#10B981')
  const custom = state.distroColors?.[distroName]
  if (typeof custom === 'string' && custom.trim() !== '') {
    return normalizeHexColor(custom, defaultColorForDistro(distroName))
  }
  return defaultColorForDistro(distroName)
}

export function workspaceTitleFromPath(linuxPath) {
  const normalized = String(linuxPath ?? '').replace(/\/+$/, '')
  if (normalized === '' || normalized === '/') return '/'
  const idx = normalized.lastIndexOf('/')
  return idx >= 0 ? normalized.slice(idx + 1) : normalized
}

export function normalizeLinuxPath(rawPath) {
  const raw = String(rawPath ?? '').trim().replace(/\\/g, '/')
  if (raw === '' || raw === '/') return '/'
  return raw.replace(/\/+$/, '') || '/'
}

export function normalizeCachedSession(raw) {
  if (raw === null || typeof raw !== 'object') return null
  const sessionId = typeof raw.sessionId === 'string' && raw.sessionId.trim() !== '' ? raw.sessionId.trim() : null
  if (sessionId === null) return null
  return {
    sessionId,
    title: typeof raw.title === 'string' ? raw.title : '',
    blank: raw.blank === true,
    running: raw.running === true,
    updatedAt: typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : null,
  }
}

export function normalizeCachedWorkspace(raw) {
  if (raw === null || typeof raw !== 'object') return null
  const path = typeof raw.path === 'string' && raw.path.trim() !== '' ? normalizeLinuxPath(raw.path) : null
  if (path === null) return null
  const workspaceId = typeof raw.workspaceId === 'string' && raw.workspaceId.trim() !== ''
    ? raw.workspaceId.trim()
    : null
  const title = typeof raw.title === 'string' && raw.title.trim() !== ''
    ? raw.title.trim()
    : workspaceTitleFromPath(path)
  const sessions = Array.isArray(raw.sessions)
    ? raw.sessions.map(normalizeCachedSession).filter(Boolean).slice(0, 60)
    : []
  return {
    workspaceId,
    path,
    title,
    sessions,
    updatedAt: typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now(),
  }
}

export function normalizeWslWorkspacesMap(rawMap, legacyWorkspaces) {
  const result = {}
  const addEntry = (distro, entry) => {
    const cleanDistro = typeof distro === 'string' ? distro.trim() : ''
    if (cleanDistro === '') return
    const normalized = normalizeCachedWorkspace(entry)
    if (normalized === null) return
    const list = result[cleanDistro] ?? (result[cleanDistro] = [])
    const existingIdx = list.findIndex((item) =>
      (normalized.workspaceId !== null && item.workspaceId === normalized.workspaceId)
      || item.path === normalized.path,
    )
    if (existingIdx >= 0) {
      const prev = list[existingIdx]
      list[existingIdx] = {
        ...prev,
        ...normalized,
        workspaceId: normalized.workspaceId ?? prev.workspaceId,
        sessions: normalized.sessions.length > 0 ? normalized.sessions : prev.sessions,
      }
    } else {
      list.push(normalized)
    }
  }

  if (rawMap !== null && typeof rawMap === 'object') {
    for (const [distro, entries] of Object.entries(rawMap)) {
      if (!Array.isArray(entries)) continue
      for (const entry of entries) addEntry(distro, entry)
    }
  }

  // Migrate any legacy `state.workspaces` entries (keyed by UNC path) into `wslWorkspaces`.
  if (legacyWorkspaces !== null && typeof legacyWorkspaces === 'object') {
    for (const item of Object.values(legacyWorkspaces)) {
      if (item !== null && typeof item === 'object' && typeof item.distro === 'string' && typeof item.linuxPath === 'string') {
        addEntry(item.distro, { path: item.linuxPath, title: workspaceTitleFromPath(item.linuxPath) })
      }
    }
  }

  return result
}

export function defaultState(cfg) {
  return {
    iconColorMode: 'per-distro', // 'unified' | 'per-distro'
    iconColor: '#10B981',
    distroColors: {},
    showDistroBadge: true,
    defaultPickerTab: 'remember', // 'remember' | 'wsl' | 'windows'
    lastPickerTab: 'wsl',
    lastDistro: null,
    lastPathByDistro: {},
    hiddenDistros: Array.isArray(cfg?.hiddenDistros) ? cfg.hiddenDistros : [...DEFAULT_HIDDEN_DISTROS],
    syncCliBridge: cfg?.syncCliBridge !== false,
    syncCredentials: cfg?.syncCredentials !== false,
    syncDshSettings: cfg?.syncDshSettings !== false,
    syncDshVersion: cfg?.syncDshVersion !== false,
    idleSleepMinutes: Number.isFinite(Number(cfg?.idleSleepMinutes)) && Number(cfg.idleSleepMinutes) >= 0
      ? Math.round(Number(cfg.idleSleepMinutes))
      : 0,
    dshVersion: typeof cfg?.dshVersion === 'string' && cfg.dshVersion.trim() !== '' ? cfg.dshVersion.trim() : DEFAULT_DSH_VERSION,
    nodeVersion: typeof cfg?.nodeVersion === 'string' && cfg.nodeVersion.trim() !== '' ? cfg.nodeVersion.trim() : DEFAULT_NODE_VERSION,
    portByDistro: {},
    wslWorkspaces: {}, // distro -> [{ workspaceId, path, title, sessions, updatedAt }]
    workspaces: {}, // legacy map kept empty for clean migration
  }
}

export function readState(cfg) {
  const base = defaultState(cfg)
  const raw = readJson(STATE_FILE)
  if (raw === null || typeof raw !== 'object') return base
  const idleRaw = Number(raw.idleSleepMinutes)
  const wslWorkspaces = normalizeWslWorkspacesMap(raw.wslWorkspaces, raw.workspaces)
  const rawDshVersion = typeof raw.dshVersion === 'string' ? raw.dshVersion.trim() : ''
  const hasExplicitCfgVersion = typeof cfg?.dshVersion === 'string' && cfg.dshVersion.trim() !== ''
  const dshVersion = hasExplicitCfgVersion
    ? base.dshVersion
    : (rawDshVersion !== '' && !LEGACY_DEFAULT_DSH_VERSIONS.has(rawDshVersion)
      ? rawDshVersion
      : base.dshVersion)
  return {
    ...base,
    iconColorMode: raw.iconColorMode === 'unified' ? 'unified' : 'per-distro',
    iconColor: normalizeHexColor(raw.iconColor, base.iconColor),
    distroColors: raw.distroColors !== null && typeof raw.distroColors === 'object' ? { ...raw.distroColors } : {},
    showDistroBadge: typeof raw.showDistroBadge === 'boolean' ? raw.showDistroBadge : base.showDistroBadge,
    defaultPickerTab: ['remember', 'wsl', 'windows'].includes(raw.defaultPickerTab) ? raw.defaultPickerTab : base.defaultPickerTab,
    lastPickerTab: raw.lastPickerTab === 'windows' ? 'windows' : 'wsl',
    lastDistro: typeof raw.lastDistro === 'string' && raw.lastDistro !== '' ? raw.lastDistro : null,
    lastPathByDistro: raw.lastPathByDistro !== null && typeof raw.lastPathByDistro === 'object' ? { ...raw.lastPathByDistro } : {},
    hiddenDistros: Array.isArray(raw.hiddenDistros)
      ? raw.hiddenDistros.filter((d) => typeof d === 'string' && d.trim() !== '')
      : base.hiddenDistros,
    syncCliBridge: typeof raw.syncCliBridge === 'boolean' ? raw.syncCliBridge : base.syncCliBridge,
    syncCredentials: typeof raw.syncCredentials === 'boolean' ? raw.syncCredentials : base.syncCredentials,
    syncDshSettings: typeof raw.syncDshSettings === 'boolean' ? raw.syncDshSettings : base.syncDshSettings,
    syncDshVersion: typeof raw.syncDshVersion === 'boolean' ? raw.syncDshVersion : base.syncDshVersion,
    idleSleepMinutes: Number.isFinite(idleRaw) && idleRaw >= 0 && idleRaw <= 1440 ? Math.round(idleRaw) : base.idleSleepMinutes,
    dshVersion,
    nodeVersion: typeof raw.nodeVersion === 'string' && raw.nodeVersion.trim() !== '' ? raw.nodeVersion.trim() : base.nodeVersion,
    portByDistro: raw.portByDistro !== null && typeof raw.portByDistro === 'object' ? { ...raw.portByDistro } : {},
    wslWorkspaces,
    workspaces: {},
  }
}

export function writeState(state) {
  try {
    mkdirSync(dirname(STATE_FILE), { recursive: true })
    writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8')
    return true
  } catch {
    return false
  }
}
