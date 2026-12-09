import { mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_HIDDEN_WSL_DISTROS, readJson } from '../../../../shared/wsl.js'

export const ROUTE_PATH = '/plugin/dsh-workbench/wsl-bridge'
export const DSH_HOME = process.env.DSH_HOME ?? join(homedir(), '.dsh')
export const STATE_FILE = join(DSH_HOME, 'dsh-workbench', 'wsl-bridge.json')

// At runtime `import.meta.url` is `plugins/wsl-bridge/index.js` (bundled output).
export const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url))
export const PLUGINS_ROOT = resolve(PLUGIN_DIR, '..')
export const CLI_BRIDGE_DIR = join(PLUGINS_ROOT, 'cli-bridge')

export const DEFAULT_HIDDEN_DISTROS = DEFAULT_HIDDEN_WSL_DISTROS
export const DEFAULT_PORT_BASE = 17820
export const DEFAULT_NODE_VERSION = '24.23.0'
export const DEFAULT_DSH_VERSION = '0.2.2-rc.5'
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
    autoOpenHostOnAdd: false,
    dshVersion: typeof cfg?.dshVersion === 'string' && cfg.dshVersion.trim() !== '' ? cfg.dshVersion.trim() : DEFAULT_DSH_VERSION,
    nodeVersion: typeof cfg?.nodeVersion === 'string' && cfg.nodeVersion.trim() !== '' ? cfg.nodeVersion.trim() : DEFAULT_NODE_VERSION,
    portByDistro: {},
    workspaces: {}, // uncPathLower -> { distro, linuxPath, uncPath }
  }
}

export function readState(cfg) {
  const base = defaultState(cfg)
  const raw = readJson(STATE_FILE)
  if (raw === null || typeof raw !== 'object') return base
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
    autoOpenHostOnAdd: typeof raw.autoOpenHostOnAdd === 'boolean' ? raw.autoOpenHostOnAdd : base.autoOpenHostOnAdd,
    dshVersion: typeof raw.dshVersion === 'string' && raw.dshVersion.trim() !== '' ? raw.dshVersion.trim() : base.dshVersion,
    nodeVersion: typeof raw.nodeVersion === 'string' && raw.nodeVersion.trim() !== '' ? raw.nodeVersion.trim() : base.nodeVersion,
    portByDistro: raw.portByDistro !== null && typeof raw.portByDistro === 'object' ? { ...raw.portByDistro } : {},
    workspaces: raw.workspaces !== null && typeof raw.workspaces === 'object' ? { ...raw.workspaces } : {},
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
