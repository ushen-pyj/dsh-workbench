import { mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readJson } from '../../../../shared/wsl.js'

export const ROUTE_PATH = '/plugin/dsh-workbench/remote-ssh'
export const GUEST_PROXY_PREFIX = `${ROUTE_PATH}/guest`
export const DSH_HOME = process.env.DSH_HOME ?? join(homedir(), '.dsh')
export const STATE_FILE = join(DSH_HOME, 'dsh-workbench', 'remote-ssh.json')

/** Same-origin reverse-proxy mount root for one Remote SSH host's Linux DSH Host. */
export function buildGuestProxyPath(hostId) {
  return `${GUEST_PROXY_PREFIX}/${encodeURIComponent(String(hostId ?? ''))}/`
}

// At runtime `import.meta.url` is `plugins/remote-ssh/index.js` (bundled output).
export const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url))
export const PLUGINS_ROOT = resolve(PLUGIN_DIR, '..')
export const CLI_BRIDGE_DIR = join(PLUGINS_ROOT, 'cli-bridge')

export const DEFAULT_PORT_BASE = 17920
export const DEFAULT_NODE_VERSION = '24.23.0'
export const DEFAULT_DSH_VERSION = '0.2.2-rc.5'
export const MAX_LOG_LINES = 240

const FALLBACK_PALETTE = ['#0EA5E9', '#6366F1', '#14B8A6', '#8B5CF6', '#F59E0B', '#EC4899', '#10B981', '#06B6D4']

/** Deterministic fallback accent color for any SSH host id. */
export function defaultColorForHost(hostId) {
  const clean = String(hostId ?? '').trim()
  let hash = 0
  for (let i = 0; i < clean.length; i += 1) {
    hash = ((hash << 5) - hash + clean.charCodeAt(i)) | 0
  }
  return FALLBACK_PALETTE[Math.abs(hash) % FALLBACK_PALETTE.length]
}

/** Validate a hex color string (#RGB or #RRGGBB). */
export function normalizeHexColor(value, fallback = '#0EA5E9') {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed) || /^#[0-9a-fA-F]{3}$/.test(trimmed)) return trimmed
  return fallback
}

export function resolveColor(state, hostId) {
  if (state.iconColorMode === 'unified') return normalizeHexColor(state.iconColor, '#0EA5E9')
  const custom = state.hostColors?.[hostId]
  if (typeof custom === 'string' && custom.trim() !== '') {
    return normalizeHexColor(custom, defaultColorForHost(hostId))
  }
  return defaultColorForHost(hostId)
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

export function normalizeSshHostEntry(raw) {
  if (raw === null || typeof raw !== 'object') return null
  const rawHost = typeof raw.host === 'string' ? raw.host.trim() : ''
  const rawId = typeof raw.id === 'string' ? raw.id.trim() : ''
  const id = rawId !== '' ? rawId : rawHost
  const host = rawHost !== '' ? rawHost : rawId
  if (id === '' || host === '') return null
  const label = typeof raw.label === 'string' && raw.label.trim() !== '' ? raw.label.trim() : id
  const portNum = Number(raw.port)
  const port = Number.isInteger(portNum) && portNum >= 1 && portNum <= 65535 ? portNum : 22
  const user = typeof raw.user === 'string' && raw.user.trim() !== '' ? raw.user.trim() : null
  const identityFile = typeof raw.identityFile === 'string' && raw.identityFile.trim() !== '' ? raw.identityFile.trim() : null
  const proxyJump = typeof raw.proxyJump === 'string' && raw.proxyJump.trim() !== '' ? raw.proxyJump.trim() : null
  const extraArgs = typeof raw.extraArgs === 'string' ? raw.extraArgs.trim() : ''
  const defaultPath = typeof raw.defaultPath === 'string' && raw.defaultPath.trim() !== '' ? raw.defaultPath.trim() : null
  return {
    id,
    label,
    host,
    port,
    user,
    identityFile,
    proxyJump,
    extraArgs,
    defaultPath,
    source: 'manual',
  }
}

export function normalizeManualHosts(rawHosts) {
  if (!Array.isArray(rawHosts)) return []
  const seen = new Set()
  const out = []
  for (const item of rawHosts) {
    const normalized = normalizeSshHostEntry(item)
    if (normalized === null) continue
    const key = normalized.id.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(normalized)
  }
  return out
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

export function normalizeSshWorkspacesMap(rawMap) {
  const result = {}
  if (rawMap === null || typeof rawMap !== 'object') return result
  for (const [hostId, entries] of Object.entries(rawMap)) {
    const cleanHost = typeof hostId === 'string' ? hostId.trim() : ''
    if (cleanHost === '' || !Array.isArray(entries)) continue
    for (const entry of entries) {
      const normalized = normalizeCachedWorkspace(entry)
      if (normalized === null) continue
      const list = result[cleanHost] ?? (result[cleanHost] = [])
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
  }
  return result
}

export function defaultState(cfg) {
  const strict = cfg?.strictHostKeyChecking
  return {
    iconColorMode: 'per-host', // 'unified' | 'per-host'
    iconColor: '#0EA5E9',
    hostColors: {},
    showHostBadge: true,
    defaultPickerTab: 'remember', // 'remember' | 'ssh' | 'local'
    lastPickerTab: 'ssh',
    lastHost: null,
    lastPathByHost: {},
    hosts: normalizeManualHosts(cfg?.hosts),
    useSshConfig: cfg?.useSshConfig !== false,
    hiddenHosts: Array.isArray(cfg?.hiddenHosts) ? cfg.hiddenHosts : [],
    strictHostKeyChecking: strict === 'yes' || strict === 'no' || strict === 'accept-new' ? strict : 'accept-new',
    sshBinary: typeof cfg?.sshBinary === 'string' && cfg.sshBinary.trim() !== '' ? cfg.sshBinary.trim() : 'ssh',
    syncCliBridge: cfg?.syncCliBridge !== false,
    syncCredentials: cfg?.syncCredentials !== false,
    syncDshSettings: cfg?.syncDshSettings !== false,
    idleSleepMinutes: Number.isFinite(Number(cfg?.idleSleepMinutes)) && Number(cfg.idleSleepMinutes) >= 0
      ? Math.round(Number(cfg.idleSleepMinutes))
      : 0,
    dshVersion: typeof cfg?.dshVersion === 'string' && cfg.dshVersion.trim() !== '' ? cfg.dshVersion.trim() : DEFAULT_DSH_VERSION,
    nodeVersion: typeof cfg?.nodeVersion === 'string' && cfg.nodeVersion.trim() !== '' ? cfg.nodeVersion.trim() : DEFAULT_NODE_VERSION,
    portByHost: {},
    remotePortByHost: {},
    sshWorkspaces: {}, // hostId -> [{ workspaceId, path, title, sessions, updatedAt }]
  }
}

export function readState(cfg) {
  const base = defaultState(cfg)
  const raw = readJson(STATE_FILE)
  if (raw === null || typeof raw !== 'object') return base
  const idleRaw = Number(raw.idleSleepMinutes)
  const strict = raw.strictHostKeyChecking
  return {
    ...base,
    iconColorMode: raw.iconColorMode === 'unified' ? 'unified' : 'per-host',
    iconColor: normalizeHexColor(raw.iconColor, base.iconColor),
    hostColors: raw.hostColors !== null && typeof raw.hostColors === 'object' ? { ...raw.hostColors } : {},
    showHostBadge: typeof raw.showHostBadge === 'boolean' ? raw.showHostBadge : base.showHostBadge,
    defaultPickerTab: ['remember', 'ssh', 'local'].includes(raw.defaultPickerTab) ? raw.defaultPickerTab : base.defaultPickerTab,
    lastPickerTab: raw.lastPickerTab === 'local' ? 'local' : 'ssh',
    lastHost: typeof raw.lastHost === 'string' && raw.lastHost !== '' ? raw.lastHost : null,
    lastPathByHost: raw.lastPathByHost !== null && typeof raw.lastPathByHost === 'object' ? { ...raw.lastPathByHost } : {},
    hosts: Array.isArray(raw.hosts) ? normalizeManualHosts(raw.hosts) : base.hosts,
    useSshConfig: typeof raw.useSshConfig === 'boolean' ? raw.useSshConfig : base.useSshConfig,
    hiddenHosts: Array.isArray(raw.hiddenHosts)
      ? raw.hiddenHosts.filter((h) => typeof h === 'string' && h.trim() !== '')
      : base.hiddenHosts,
    strictHostKeyChecking: strict === 'yes' || strict === 'no' || strict === 'accept-new' ? strict : base.strictHostKeyChecking,
    sshBinary: typeof raw.sshBinary === 'string' && raw.sshBinary.trim() !== '' ? raw.sshBinary.trim() : base.sshBinary,
    syncCliBridge: typeof raw.syncCliBridge === 'boolean' ? raw.syncCliBridge : base.syncCliBridge,
    syncCredentials: typeof raw.syncCredentials === 'boolean' ? raw.syncCredentials : base.syncCredentials,
    syncDshSettings: typeof raw.syncDshSettings === 'boolean' ? raw.syncDshSettings : base.syncDshSettings,
    idleSleepMinutes: Number.isFinite(idleRaw) && idleRaw >= 0 && idleRaw <= 1440 ? Math.round(idleRaw) : base.idleSleepMinutes,
    dshVersion: typeof raw.dshVersion === 'string' && raw.dshVersion.trim() !== '' ? raw.dshVersion.trim() : base.dshVersion,
    nodeVersion: typeof raw.nodeVersion === 'string' && raw.nodeVersion.trim() !== '' ? raw.nodeVersion.trim() : base.nodeVersion,
    portByHost: raw.portByHost !== null && typeof raw.portByHost === 'object' ? { ...raw.portByHost } : {},
    remotePortByHost: raw.remotePortByHost !== null && typeof raw.remotePortByHost === 'object' ? { ...raw.remotePortByHost } : {},
    sshWorkspaces: normalizeSshWorkspacesMap(raw.sshWorkspaces),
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
