import {
  EMBED_STYLE_TAG_ID,
  isTrustedEmbedOrigin,
  MSG_SOURCE_CONTROLLER,
  MSG_SOURCE_GUEST,
} from '../protocol.js'

const EMBED_CSS = `
html[data-wslb-embedded="1"] [class*="sidebarCol"],
html[data-wslb-embedded="1"] [class*="handle"][data-side="sidebar"],
html[data-wslb-embedded="1"] [data-shell-leading],
html[data-wslb-embedded="1"] [data-sidebar-mask],
html[data-wslb-embedded="1"] [data-windows-menu] {
  display: none !important;
}
html[data-wslb-embedded="1"] {
  --dsh-windows-titlebar-height: 0px !important;
  --dsh-frame-top-clearance: 0px !important;
  --dsh-frame-chrome-top: 0px !important;
}
html[data-wslb-embedded="1"] [class*="frame"] > [class*="centerCol"] {
  grid-column: 1 / 3 !important;
  border-radius: 0 !important;
  border-left: none !important;
}
html[data-wslb-embedded="1"] [class*="frame"] {
  padding-top: 0 !important;
  --dsh-frame-leading-clearance: 0px !important;
}
html[data-wslb-embedded="1"] [class*="frame"]::before {
  display: none !important;
}
`

function normalizePath(value) {
  const raw = String(value ?? '').trim().replace(/\\/g, '/')
  if (raw === '' || raw === '/') return '/'
  return raw.replace(/\/+$/, '') || '/'
}

function getService(context, name) {
  if (context == null) return undefined
  if (typeof context.get === 'function') {
    const svc = context.get(name)
    if (svc !== undefined) return svc
  }
  return context[name]
}

function isEmbeddedContext() {
  try {
    const search = typeof window?.location?.search === 'string' ? window.location.search : ''
    const hash = typeof window?.location?.hash === 'string' ? window.location.hash : ''
    if (search.includes('wslb_embed=1') || hash.includes('wslb_embed=1')) return true
    if (typeof window !== 'undefined' && window.self !== window.top) return true
  } catch {
    return true
  }
  return false
}

function readBootQuery() {
  try {
    const searchParams = new URLSearchParams(window?.location?.search ?? '')
    const rawHash = typeof window?.location?.hash === 'string' ? window.location.hash.replace(/^#/, '') : ''
    const hashParams = new URLSearchParams(rawHash)
    const getParam = (key) => hashParams.get(key) || searchParams.get(key) || null
    return {
      parentOrigin: getParam('wslb_parent_origin'),
      workspaceId: getParam('wslb_workspace'),
      path: getParam('wslb_path'),
      sessionId: getParam('wslb_session'),
      theme: getParam('wslb_theme'),
    }
  } catch {
    return { parentOrigin: null, workspaceId: null, path: null, sessionId: null, theme: null }
  }
}

/**
 * Installs frameless embedded mode and bidirectional postMessage control inside
 * a WSL Linux DSH Guest Host when embedded in the Windows DSH shell.
 */
export function installGuestEmbedBridge(context) {
  if (!isEmbeddedContext()) return () => {}

  const guestDistro = globalThis.__DSH_WORKBENCH_WSL_BRIDGE__?.guestDistro ?? 'WSL'
  const query = readBootQuery()
  let targetParentOrigin = isTrustedEmbedOrigin(query.parentOrigin) ? query.parentOrigin : '*'

  // 1. Apply frameless embedded CSS (hide duplicate left sidebar, keep center + native rightbar).
  const rootEl = document.documentElement
  if (rootEl?.dataset) rootEl.dataset.wslbEmbedded = '1'
  let styleEl = document.getElementById(EMBED_STYLE_TAG_ID)
  if (styleEl === null && document.head !== null && typeof document.createElement === 'function') {
    styleEl = document.createElement('style')
    styleEl.id = EMBED_STYLE_TAG_ID
    styleEl.textContent = EMBED_CSS
    document.head.appendChild(styleEl)
  }

  const postToParent = (payload) => {
    try {
      if (window?.parent && window.parent !== window) {
        window.parent.postMessage({ source: MSG_SOURCE_GUEST, distro: guestDistro, ...payload }, targetParentOrigin)
      }
    } catch {
      /* parent not reachable */
    }
  }

  const applyThemePreference = (preference) => {
    if (typeof preference !== 'string' || preference === '') return
    const theme = getService(context, 'theme')
    if (theme === undefined || typeof theme.setTheme !== 'function') return
    try {
      const current = theme.getTheme?.()?.preference
      if (current !== preference) theme.setTheme(preference)
    } catch {
      /* ignore unsupported theme id */
    }
  }

  // Pending navigation command while workspaces/sessions stores finish initial sync.
  let disposed = false
  let pendingNav = null
  let navInProgress = false
  let navFlushTimer = null
  if (query.sessionId) {
    pendingNav = { type: 'select-session', sessionId: query.sessionId, workspaceId: query.workspaceId, path: query.path }
  } else if (query.workspaceId || query.path) {
    pendingNav = { type: 'select-workspace', workspaceId: query.workspaceId, path: query.path }
  }

  const findWorkspace = (items, workspaceId, path) => {
    if (!Array.isArray(items)) return null
    if (typeof workspaceId === 'string' && workspaceId !== '') {
      const byId = items.find((w) => w.workspaceId === workspaceId)
      if (byId !== undefined) return byId
    }
    if (typeof path === 'string' && path !== '') {
      const norm = normalizePath(path)
      const byPath = items.find((w) => normalizePath(w.path) === norm)
      if (byPath !== undefined) return byPath
    }
    return null
  }

  const resolveNavigationPlan = (cmd) => {
    const workspacesSvc = getService(context, 'workspaces')
    const sessionsSvc = getService(context, 'sessions')
    const uiWorkspace = getService(context, 'uiWorkspace')
    const layout = getService(context, 'layout')
    if (workspacesSvc?.list === undefined || uiWorkspace === undefined) {
      return { status: 'wait' }
    }

    const wsSnap = workspacesSvc.list.getSnapshot?.() ?? { phase: 'idle', items: [], archivedSessionIds: [] }
    const sessSnap = sessionsSvc?.list?.getSnapshot?.() ?? { phase: 'ready', ids: [], byId: {} }

    if (cmd.type === 'select-session' && typeof cmd.sessionId === 'string' && cmd.sessionId !== '') {
      if (sessSnap.phase !== 'ready' && sessSnap.byId?.[cmd.sessionId] === undefined) {
        return { status: 'wait' }
      }
      return { status: 'run', kind: 'open-session', sessionId: cmd.sessionId, uiWorkspace, layout }
    }

    if (wsSnap.phase !== 'ready' && (wsSnap.items?.length ?? 0) === 0) {
      return { status: 'wait' }
    }
    const target = findWorkspace(wsSnap.items, cmd.workspaceId, cmd.path)
    if (target === null) {
      // Wait until workspace list finishes syncing if still loading.
      return wsSnap.phase === 'ready' ? { status: 'drop' } : { status: 'wait' }
    }

    if (cmd.type === 'new-session') {
      return { status: 'run', kind: 'new-session', workspaceId: target.workspaceId, uiWorkspace, layout }
    }

    // select-workspace: wait for sessions list when the workspace already lists sessions
    // so we open the most recent non-blank session rather than creating a blank one prematurely.
    const candidateIds = Array.isArray(target.sessionIds) ? target.sessionIds : []
    if (candidateIds.length > 0 && sessSnap.phase !== 'ready') {
      return { status: 'wait' }
    }

    // Open the most recent non-archived, non-blank session in this workspace, or create/reuse blank.
    const archived = new Set(Array.isArray(wsSnap.archivedSessionIds) ? wsSnap.archivedSessionIds : [])
    const byId = sessSnap.byId ?? {}
    let bestSession = null
    let bestTs = -1
    for (const id of candidateIds) {
      if (archived.has(id)) continue
      const row = byId[id]
      if (row === undefined || row.blank) continue
      const ts = typeof row.updatedAt === 'number' ? row.updatedAt : 0
      if (bestSession === null || ts > bestTs) {
        bestSession = id
        bestTs = ts
      }
    }

    if (bestSession !== null && typeof uiWorkspace.openSession === 'function') {
      return { status: 'run', kind: 'open-session', sessionId: bestSession, uiWorkspace, layout }
    }
    return { status: 'run', kind: 'open-workspace', workspaceId: target.workspaceId, uiWorkspace, layout }
  }

  const runNavigationPlan = (plan) => {
    try { plan.layout?.selectPanel?.(null) } catch { /* ignore */ }
    if (plan.kind === 'open-session') {
      plan.uiWorkspace.openSession?.(plan.sessionId)
      return
    }
    if (plan.kind === 'new-session') {
      if (typeof plan.uiWorkspace.openWorkspace === 'function') {
        void plan.uiWorkspace.openWorkspace(plan.workspaceId).catch(() => {})
      } else {
        plan.uiWorkspace.startSession?.(plan.workspaceId)
      }
      return
    }
    if (plan.kind === 'open-workspace' && typeof plan.uiWorkspace.openWorkspace === 'function') {
      void plan.uiWorkspace.openWorkspace(plan.workspaceId).catch(() => {})
    }
  }

  const scheduleNavFlush = () => {
    if (disposed || pendingNav === null || navFlushTimer !== null) return
    navFlushTimer = setTimeout(() => {
      navFlushTimer = null
      if (!disposed) flushPendingNav()
    }, 0)
  }

  const flushPendingNav = () => {
    if (disposed || pendingNav === null || navInProgress) return
    const cmd = pendingNav
    const plan = resolveNavigationPlan(cmd)
    if (plan.status === 'wait') return
    // Consume `pendingNav` BEFORE invoking `uiWorkspace.*`: `openSession()`
    // synchronously retains the session and notifies `sessions.list` subscribers
    // (`scheduleSync`), which would otherwise re-enter `flushPendingNav()`
    // recursively until the call stack overflows and leaves `openState` stuck on `'loading'`.
    pendingNav = null
    if (plan.status === 'drop') return
    navInProgress = true
    try {
      runNavigationPlan(plan)
    } catch {
      /* do not re-queue a failing navigation */
    } finally {
      navInProgress = false
      if (pendingNav !== null) scheduleNavFlush()
    }
  }

  // 2. Build & emit lightweight workspace + session summaries to the Windows controller.
  let lastDigest = ''
  let syncTimer = null

  const emitStateSync = (force = false) => {
    const workspacesSvc = getService(context, 'workspaces')
    const sessionsSvc = getService(context, 'sessions')
    const wsSnap = workspacesSvc?.list?.getSnapshot?.()
    if (wsSnap === undefined) return

    const sessSnap = sessionsSvc?.list?.getSnapshot?.() ?? { ids: [], byId: {} }
    const byId = sessSnap.byId ?? {}
    const archived = new Set(Array.isArray(wsSnap.archivedSessionIds) ? wsSnap.archivedSessionIds : [])

    let activeSessionId = null
    let activeWorkspaceId = null
    let hasRunningSessions = false

    for (const row of Object.values(byId)) {
      if (row === null || typeof row !== 'object') continue
      if (row.running === true) hasRunningSessions = true
      if ((row.retainedBy?.mainView ?? 0) > 0) {
        activeSessionId = row.sessionId ?? row.id ?? activeSessionId
      }
    }

    const workspaces = (Array.isArray(wsSnap.items) ? wsSnap.items : []).map((ws) => {
      const sessionIds = Array.isArray(ws.sessionIds) ? ws.sessionIds : []
      if (activeSessionId !== null && sessionIds.includes(activeSessionId)) {
        activeWorkspaceId = ws.workspaceId
      }
      const sessions = sessionIds
        .filter((id) => !archived.has(id))
        .map((id) => {
          const row = byId[id]
          if (row === undefined) return null
          return {
            sessionId: id,
            title: typeof row.title === 'string' ? row.title : '',
            blank: row.blank === true,
            running: row.running === true,
            updatedAt: typeof row.updatedAt === 'number' ? row.updatedAt : null,
          }
        })
        .filter((item) => item !== null && (!item.blank || item.sessionId === activeSessionId))
        .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
        .slice(0, 40)

      return {
        workspaceId: ws.workspaceId,
        path: ws.path,
        title: ws.title,
        sessions,
      }
    })

    const payload = {
      type: 'state-sync',
      phase: wsSnap.phase ?? 'ready',
      activeWorkspaceId,
      activeSessionId,
      hasRunningSessions,
      workspaces,
    }
    const digest = JSON.stringify(payload)
    if (!force && digest === lastDigest) return
    lastDigest = digest
    postToParent(payload)
  }

  const scheduleSync = () => {
    if (disposed) return
    // Defer pending navigation out of synchronous store subscriber notifications
    // so `uiWorkspace.openSession()` never mutates `sessions.list` re-entrantly.
    if (pendingNav !== null) scheduleNavFlush()
    if (syncTimer !== null) return
    syncTimer = setTimeout(() => {
      syncTimer = null
      if (!disposed) emitStateSync(false)
    }, 100)
  }

  const onMessage = (event) => {
    if (disposed) return
    if (!isTrustedEmbedOrigin(event?.origin)) return
    const data = event?.data
    if (data === null || typeof data !== 'object' || data.source !== MSG_SOURCE_CONTROLLER) return
    targetParentOrigin = event.origin

    if (data.type === 'set-theme') {
      applyThemePreference(data.preference)
      return
    }
    if (data.type === 'request-sync') {
      emitStateSync(true)
      return
    }
    if (data.type === 'select-workspace' || data.type === 'select-session' || data.type === 'new-session') {
      pendingNav = data
      flushPendingNav()
      setTimeout(() => {
        if (!disposed) emitStateSync(true)
      }, 180)
    }
  }

  if (typeof window?.addEventListener === 'function') {
    window.addEventListener('message', onMessage)
  }

  const unsubWorkspaces = getService(context, 'workspaces')?.list?.subscribe?.(scheduleSync)
  const unsubSessions = getService(context, 'sessions')?.list?.subscribe?.(scheduleSync)

  if (query.theme) applyThemePreference(query.theme)
  postToParent({ type: 'ready' })
  scheduleSync()

  return () => {
    disposed = true
    if (navFlushTimer !== null) {
      clearTimeout(navFlushTimer)
      navFlushTimer = null
    }
    if (syncTimer !== null) {
      clearTimeout(syncTimer)
      syncTimer = null
    }
    if (typeof window?.removeEventListener === 'function') {
      window.removeEventListener('message', onMessage)
    }
    if (typeof unsubWorkspaces === 'function') unsubWorkspaces()
    if (typeof unsubSessions === 'function') unsubSessions()
    if (rootEl?.dataset) delete rootEl.dataset.wslbEmbedded
    if (styleEl !== null && styleEl.parentNode !== null) {
      styleEl.parentNode.removeChild(styleEl)
    }
  }
}
