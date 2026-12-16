const PREFS_KEY = 'dsh-workbench.cli-bridge.native-terminal.prefs.v1'
const TABS_KEY = 'dsh-workbench.cli-bridge.native-terminal.tabs.v1'
const MAX_SESSION_PREFS = 64
const MAX_SESSION_TABS = 32
const VALID_NATIVE_ID = /^[a-zA-Z0-9_][a-zA-Z0-9._-]{0,127}$/
const VALID_TERMINAL_ID = /^[\w-]{1,128}$/

const VENDOR_BINS = {
  codex: 'codex',
  claude: 'claude',
  grok: 'grok',
  antigravity: 'agy',
}

/** Parse a cli-bridge route into `{ vendor, wslSlug }` or `null`. */
export function parseRouteTarget(route) {
  if (typeof route !== 'string') return null
  const match = /^dsh-workbench-(?:wsl-(.+)-)?(codex|claude|grok|antigravity)$/.exec(route)
  if (match === null) return null
  return {
    vendor: match[2],
    wslSlug: match[1] ?? null,
  }
}

/** Parse a Windows UNC WSL path `\\wsl.localhost\<distro>\...` into `{ distro, linuxPath }` or `null`. */
export function parseWslCwd(rawCwd) {
  if (typeof rawCwd !== 'string' || rawCwd.trim() === '') return null
  const normalized = rawCwd.trim().replace(/\//g, '\\')
  const match = /^\\\\wsl(?:\.localhost|\$)\\([^\\]+)(?:\\(.*))?$/i.exec(normalized)
  if (match === null) return null
  const distro = match[1]
  const rest = (match[2] ?? '').replace(/\\+/g, '/').replace(/^\/+|\/+$/g, '')
  return { distro, linuxPath: rest === '' ? '/' : `/${rest}` }
}

/** Whether a shell path indicates a POSIX shell (already inside Linux/macOS/WSL). */
export function isPosixShellPath(shellPath) {
  if (typeof shellPath !== 'string' || shellPath.trim() === '') return false
  const s = shellPath.trim()
  return s.startsWith('/')
}

/** Quote a path argument for Windows shells (PowerShell / cmd). */
function quoteWinArg(value) {
  const s = String(value ?? '')
  if (/^[A-Za-z0-9._:/~-]+$/.test(s)) return s
  return '"' + s + '"'
}

function executable(path, shellPath, wsl) {
  if (/[\x00-\x1f\x7f]/.test(path)) return null
  if (isPosixShellPath(shellPath)) return "'" + path.replaceAll("'", "'\\''") + "'"
  if (wsl || /(?:^|[\\/])cmd(?:\.exe)?$/i.test(shellPath)) {
    return /["%!$`]/.test(path) ? null : quoteWinArg(path)
  }
  return "& '" + path.replaceAll("'", "''") + "'"
}

/**
 * Build the auto-launch CLI command for a newly created native terminal.
 * Returns `{ command, display, resumed, wslDistro }` or `null`.
 */
export function buildCliLaunchCommand({ vendor, route, nativeId, cwd, shellPath, binPath } = {}) {
  const parsed = parseRouteTarget(route)
  const resolvedVendor = vendor || parsed?.vendor || null
  const bin = resolvedVendor ? VENDOR_BINS[resolvedVendor] : null
  if (!bin) return null

  const validId = typeof nativeId === 'string' && VALID_NATIVE_ID.test(nativeId) ? nativeId : null
  if (nativeId != null && !validId) return null
  const wslCwd = parseWslCwd(cwd)
  const wslSlug = parsed?.wslSlug ?? null
  const needsWslWrapper = !isPosixShellPath(shellPath) && (wslCwd !== null || wslSlug !== null)
  const launch = binPath ? executable(binPath, shellPath, needsWslWrapper) : bin
  if (!launch) return null
  // The Windows desktop app ships a standalone binary without the CLI daemon package.
  const desktopCodex = resolvedVendor === 'codex' && !needsWslWrapper &&
    /[\\/]WindowsApps[\\/]OpenAI\.Codex_[^\\/]+[\\/]app[\\/]resources[\\/]codex\.exe$/i.test(binPath)
  const args = (desktopCodex ? ' --no-daemon' : '') +
    (validId ? (resolvedVendor === 'codex' ? ' resume ' : ' --resume ') + validId : '')
  const baseCmd = launch + args
  if (needsWslWrapper) {
    const distro = wslCwd?.distro ?? wslSlug
    const safeDistro = typeof distro === 'string' && /^[A-Za-z0-9._-]+$/.test(distro) ? distro : null
    if (!safeDistro || /[\x00-\x1f\x7f"%!$`]/.test(wslCwd?.linuxPath ?? '')) return null
    const cdPart = wslCwd?.linuxPath ? ` --cd ${quoteWinArg(wslCwd.linuxPath)}` : ''
    return {
      command: `wsl.exe -d ${safeDistro}${cdPart} -- ${baseCmd}`,
      display: `${bin}${args} (${safeDistro})`,
      resumed: validId !== null,
      wslDistro: safeDistro,
    }
  }

  return {
    command: baseCmd,
    display: bin + args,
    resumed: validId !== null,
    wslDistro: wslCwd?.distro ?? null,
  }
}

function defaultPrefs() {
  return { defaultOn: false, sessions: {} }
}

function readStorageJson(key) {
  if (typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(key)
    if (raw === null || raw === '') return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function writeStorageJson(key, value) {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage quota or private mode */
  }
}

function sanitizePrefs(raw) {
  if (raw === null || typeof raw !== 'object') return defaultPrefs()
  const defaultOn = raw.defaultOn === true
  const sessions = {}
  if (raw.sessions !== null && typeof raw.sessions === 'object') {
    const entries = Object.entries(raw.sessions)
    const slice = entries.slice(-MAX_SESSION_PREFS)
    for (const [sid, val] of slice) {
      if (typeof sid === 'string' && sid !== '' && typeof val === 'boolean') {
        sessions[sid] = val
      }
    }
  }
  return { defaultOn, sessions }
}

function sanitizeTab(raw) {
  if (raw === null || typeof raw !== 'object') return null
  const id = typeof raw.id === 'string' && raw.id !== '' ? raw.id : null
  const terminalId = typeof raw.terminalId === 'string' && VALID_TERMINAL_ID.test(raw.terminalId) ? raw.terminalId : null
  if (id === null || terminalId === null) return null
  const kind = raw.kind === 'shell' ? 'shell' : 'cli'
  return {
    id,
    terminalId,
    kind,
    nativeId: typeof raw.nativeId === 'string' && VALID_NATIVE_ID.test(raw.nativeId) ? raw.nativeId : null,
    messageId: typeof raw.messageId === 'string' ? raw.messageId : null,
    vendor: typeof raw.vendor === 'string' ? raw.vendor : null,
    route: typeof raw.route === 'string' ? raw.route : null,
    label: typeof raw.label === 'string' && raw.label.trim() !== '' ? raw.label.trim() : (kind === 'shell' ? 'Shell' : (raw.vendor || 'CLI')),
  }
}

function sanitizeTabsMap(raw) {
  const result = {}
  if (raw === null || typeof raw !== 'object') return result
  const entries = Object.entries(raw).slice(-MAX_SESSION_TABS)
  for (const [sid, rec] of entries) {
    if (typeof sid !== 'string' || sid === '' || rec === null || typeof rec !== 'object') continue
    const tabs = Array.isArray(rec.tabs) ? rec.tabs.map(sanitizeTab).filter(Boolean).slice(0, 8) : []
    if (tabs.length === 0) continue
    const activeId = typeof rec.activeId === 'string' && tabs.some((t) => t.id === rec.activeId)
      ? rec.activeId
      : tabs[0].id
    result[sid] = { activeId, tabs }
  }
  return result
}

export function createNativeTerminalStore({ read = readStorageJson, write = writeStorageJson } = {}) {
  let state = {
    prefs: sanitizePrefs(read(PREFS_KEY)),
    tabsBySession: sanitizeTabsMap(read(TABS_KEY)),
  }
  const listeners = new Set()

  const emit = () => {
    for (const listener of listeners) {
      try { listener() } catch { /* ignore */ }
    }
  }

  const getSnapshot = () => state

  const subscribe = (listener) => {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  }

  const persistPrefs = (prefs) => {
    const entries = Object.entries(prefs.sessions)
    const trimmed = entries.length > MAX_SESSION_PREFS
      ? Object.fromEntries(entries.slice(-MAX_SESSION_PREFS))
      : prefs.sessions
    const nextPrefs = { defaultOn: prefs.defaultOn === true, sessions: trimmed }
    state = { ...state, prefs: nextPrefs }
    write(PREFS_KEY, nextPrefs)
    emit()
  }

  const persistTabs = (tabsBySession) => {
    const entries = Object.entries(tabsBySession)
    const trimmed = entries.length > MAX_SESSION_TABS
      ? Object.fromEntries(entries.slice(-MAX_SESSION_TABS))
      : tabsBySession
    state = { ...state, tabsBySession: trimmed }
    write(TABS_KEY, trimmed)
    emit()
  }

  const isActive = (sessionId) => {
    if (typeof sessionId !== 'string' || sessionId === '') return state.prefs.defaultOn
    if (Object.prototype.hasOwnProperty.call(state.prefs.sessions, sessionId)) {
      return state.prefs.sessions[sessionId] === true
    }
    return state.prefs.defaultOn
  }

  const setActive = (sessionId, enabled, { updateDefault = true } = {}) => {
    const next = Boolean(enabled)
    const nextSessions = { ...state.prefs.sessions }
    if (typeof sessionId === 'string' && sessionId !== '') {
      // Refresh insertion order for LRU eviction.
      delete nextSessions[sessionId]
      nextSessions[sessionId] = next
    }
    persistPrefs({
      defaultOn: updateDefault ? next : state.prefs.defaultOn,
      sessions: nextSessions,
    })
  }

  const toggle = (sessionId) => {
    const next = !isActive(sessionId)
    setActive(sessionId, next, { updateDefault: true })
    return next
  }

  const getTabs = (sessionId) => {
    if (typeof sessionId !== 'string' || sessionId === '') return null
    return state.tabsBySession[sessionId] ?? null
  }

  const setTabs = (sessionId, record) => {
    if (typeof sessionId !== 'string' || sessionId === '') return
    const nextMap = { ...state.tabsBySession }
    delete nextMap[sessionId]
    if (record !== null && record !== undefined && Array.isArray(record.tabs) && record.tabs.length > 0) {
      const tabs = record.tabs.map(sanitizeTab).filter(Boolean).slice(0, 8)
      if (tabs.length > 0) {
        const activeId = tabs.some((t) => t.id === record.activeId) ? record.activeId : tabs[0].id
        nextMap[sessionId] = { activeId, tabs }
      }
    }
    persistTabs(nextMap)
  }

  return {
    getSnapshot,
    subscribe,
    isActive,
    setActive,
    toggle,
    getTabs,
    setTabs,
  }
}

export const nativeTerminalStore = createNativeTerminalStore()
