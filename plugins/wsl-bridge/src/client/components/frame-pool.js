import { React, h } from '../../../../../shared/client/react.js'
import {
  api,
  buildEmbedUrl,
  clearStoppedDistroFrameState,
  ensureDistroMounted,
  getSharedState,
  isTrustedEmbedOrigin,
  markDistroFrameReady,
  MSG_SOURCE_CONTROLLER,
  MSG_SOURCE_GUEST,
  PANEL_ID,
  registerFrameCommandHandler,
  setSharedState,
  useSharedState,
} from '../api.js'
import CSS from '../styles/wsl-bridge.css'

function getService(context, name) {
  if (context == null) return undefined
  if (typeof context.get === 'function') {
    const svc = context.get(name)
    if (svc !== undefined) return svc
  }
  return context[name]
}

function currentThemePreference(context) {
  try {
    return getService(context, 'theme')?.getTheme?.()?.preference ?? null
  } catch {
    return null
  }
}

/**
 * Persistent keep-alive iframe pool mounted inside DSH's `shell.overlay` slot.
 *
 * Because `shell.overlay` never unmounts across panel switches, each running
 * WSL Linux DSH Host stays alive in its own iframe without reloading when the
 * user switches between WSL workspaces, Windows workspaces, or Settings.
 */
export function WslFramePool({ context }) {
  const store = useSharedState()
  const poolRef = React.useRef(null)
  const iframesRef = React.useRef(new Map()) // distro -> HTMLIFrameElement
  const readyRef = React.useRef(new Set()) // distros whose Guest embed script posted ready/state-sync
  const pendingCmdRef = React.useRef(new Map()) // distro -> last queued command before ready
  const persistTimersRef = React.useRef(new Map()) // distro -> timeout id
  const initialUrlByKeyRef = React.useRef(new Map()) // `${distro}:${port}:${tick}` -> immutable src string
  const activeFrameKeyByDistroRef = React.useRef(new Map()) // distro -> current frameKey
  const loadFallbackTimersRef = React.useRef(new Map()) // frameKey -> fallback reveal timeout
  const mountSafetyTimersRef = React.useRef(new Map()) // frameKey -> hard safety reveal timeout
  const [stageRect, setStageRect] = React.useState(null)

  const markFrameReady = React.useCallback((distro, frameKeyOverride = null) => {
    const key = frameKeyOverride ?? activeFrameKeyByDistroRef.current.get(distro)
    if (!key) return
    const fallback = loadFallbackTimersRef.current.get(key)
    if (fallback !== undefined) {
      clearTimeout(fallback)
      loadFallbackTimersRef.current.delete(key)
    }
    const safety = mountSafetyTimersRef.current.get(key)
    if (safety !== undefined) {
      clearTimeout(safety)
      mountSafetyTimersRef.current.delete(key)
    }
    markDistroFrameReady(distro, key)
  }, [])

  // Track whether DSH's active main panel is our WSL panel.
  React.useEffect(() => {
    const panelInfo = context?.layout?.panelInfo
    const syncPanel = () => {
      const active = panelInfo?.getSnapshot?.()?.activePanelId === PANEL_ID
      if (getSharedState().wslPanelActive !== active) {
        setSharedState({ wslPanelActive: active })
      }
    }
    syncPanel()
    const unsub = panelInfo?.subscribe?.(syncPanel)
    return () => {
      if (typeof unsub === 'function') unsub()
    }
  }, [context])

  const postToDistro = React.useCallback((distro, command) => {
    const iframe = iframesRef.current.get(distro)
    if (iframe == null || iframe.contentWindow == null || !readyRef.current.has(distro)) {
      if (command.type !== 'set-theme') {
        pendingCmdRef.current.set(distro, command)
      }
      return false
    }
    try {
      const targetOrigin = new URL(iframe.src, window?.location?.href).origin
      iframe.contentWindow.postMessage({ source: MSG_SOURCE_CONTROLLER, ...command }, targetOrigin)
      return true
    } catch {
      return false
    }
  }, [])

  React.useEffect(() => registerFrameCommandHandler(postToDistro), [postToDistro])

  // Broadcast Windows theme changes to all mounted Guest iframes.
  React.useEffect(() => {
    if (typeof context?.on !== 'function') return undefined
    const off = context.on('theme/change', (snapshot) => {
      const pref = snapshot?.preference
      if (typeof pref !== 'string' || pref === '') return
      for (const distro of iframesRef.current.keys()) {
        postToDistro(distro, { type: 'set-theme', preference: pref })
      }
    })
    return () => {
      if (typeof off === 'function') off()
    }
  }, [context, postToDistro])

  // Listen to Guest postMessage events (`ready` and lightweight `state-sync`).
  React.useEffect(() => {
    if (typeof window?.addEventListener !== 'function') return undefined
    const onMessage = (event) => {
      if (!isTrustedEmbedOrigin(event?.origin)) return
      const msg = event?.data
      if (msg === null || typeof msg !== 'object' || msg.source !== MSG_SOURCE_GUEST) return
      const distro = typeof msg.distro === 'string' ? msg.distro : null
      if (distro === null || distro === '') return

      // Verify this message comes from a known mounted iframe for `distro`.
      const knownIframe = iframesRef.current.get(distro)
      if (knownIframe != null && knownIframe.contentWindow !== event.source) return

      if (msg.type === 'ready') {
        readyRef.current.add(distro)
        markFrameReady(distro)
        const pref = currentThemePreference(context)
        if (pref) postToDistro(distro, { type: 'set-theme', preference: pref })
        const queued = pendingCmdRef.current.get(distro)
        if (queued !== undefined) {
          pendingCmdRef.current.delete(distro)
          postToDistro(distro, queued)
        }
        postToDistro(distro, { type: 'request-sync' })
        return
      }

      if (msg.type === 'state-sync' && Array.isArray(msg.workspaces)) {
        readyRef.current.add(distro)
        markFrameReady(distro)
        const queued = pendingCmdRef.current.get(distro)
        if (queued !== undefined) {
          pendingCmdRef.current.delete(distro)
          postToDistro(distro, queued)
        }

        const liveEntry = {
          phase: msg.phase ?? 'ready',
          activeWorkspaceId: msg.activeWorkspaceId ?? null,
          activeSessionId: msg.activeSessionId ?? null,
          hasRunningSessions: msg.hasRunningSessions === true,
          workspaces: msg.workspaces,
        }

        setSharedState((prev) => {
          const next = {
            guestLiveByDistro: {
              ...prev.guestLiveByDistro,
              [distro]: liveEntry,
            },
          }
          if (prev.wslPanelActive && prev.selectedDistro === distro && liveEntry.activeWorkspaceId !== null) {
            const activeWs = liveEntry.workspaces.find((w) => w.workspaceId === liveEntry.activeWorkspaceId)
            next.activeTarget = {
              distro,
              workspaceId: liveEntry.activeWorkspaceId,
              path: activeWs?.path ?? prev.activeTarget?.path ?? null,
              sessionId: liveEntry.activeSessionId ?? null,
            }
          }
          return next
        })

        // Persist lightweight metadata cache to Windows Host state (debounced).
        const existingTimer = persistTimersRef.current.get(distro)
        if (existingTimer !== undefined) clearTimeout(existingTimer)
        const timerId = setTimeout(() => {
          persistTimersRef.current.delete(distro)
          void api('POST', {
            action: 'sync-wsl-snapshot',
            distro,
            workspaces: liveEntry.workspaces,
            hasRunningSessions: liveEntry.hasRunningSessions,
          }).catch(() => {})
        }, 600)
        persistTimersRef.current.set(distro, timerId)
      }
    }

    window.addEventListener('message', onMessage)
    return () => {
      window.removeEventListener('message', onMessage)
      for (const id of persistTimersRef.current.values()) clearTimeout(id)
      persistTimersRef.current.clear()
      for (const id of loadFallbackTimersRef.current.values()) clearTimeout(id)
      loadFallbackTimersRef.current.clear()
      for (const id of mountSafetyTimersRef.current.values()) clearTimeout(id)
      mountSafetyTimersRef.current.clear()
    }
  }, [context, postToDistro, markFrameReady])

  // Auto-mount any distro whose Host is running and currently selected.
  const activeDistro = store.selectedDistro
  const activeDistroInfo = (store.data?.distros ?? []).find((d) => d.name === activeDistro) ?? null
  const activeHostRunning = activeDistroInfo?.host?.status === 'running' && Boolean(activeDistroInfo?.host?.url)

  React.useEffect(() => {
    if (store.wslPanelActive && activeDistro && activeHostRunning) {
      ensureDistroMounted(activeDistro)
    }
  }, [store.wslPanelActive, activeDistro, activeHostRunning])

  // Clean up ready state whenever a distro stops running.
  const runningDistroSet = React.useMemo(() => {
    const set = new Set()
    for (const d of store.data?.distros ?? []) {
      if (d.host?.status === 'running' && d.host?.url) set.add(d.name)
    }
    return set
  }, [store.data])

  React.useEffect(() => {
    for (const distro of [...readyRef.current]) {
      if (!runningDistroSet.has(distro)) {
        readyRef.current.delete(distro)
      }
    }
    clearStoppedDistroFrameState(runningDistroSet)
  }, [runningDistroSet])

  // Measure the active `[data-wslb-stage="true"]` element so the active keep-alive iframe aligns pixel-perfectly.
  React.useEffect(() => {
    if (!store.wslPanelActive || !activeHostRunning) {
      setStageRect(null)
      return undefined
    }

    let rafId = 0
    let observedStage = null
    let resizeObserver = null

    const measure = () => {
      const poolEl = poolRef.current
      const stageEl = document.querySelector('[data-wslb-stage="true"]')
      if (poolEl === null || stageEl === null) {
        setStageRect(null)
        return
      }
      if (stageEl !== observedStage) {
        if (resizeObserver !== null) resizeObserver.disconnect()
        observedStage = stageEl
        if (typeof ResizeObserver === 'function') {
          resizeObserver = new ResizeObserver(scheduleMeasure)
          resizeObserver.observe(stageEl)
          resizeObserver.observe(poolEl)
        }
      }
      const pRect = poolEl.getBoundingClientRect()
      const sRect = stageEl.getBoundingClientRect()
      if (sRect.width <= 0 || sRect.height <= 0) {
        setStageRect(null)
        return
      }
      const next = {
        left: Math.round(sRect.left - pRect.left),
        top: Math.round(sRect.top - pRect.top),
        width: Math.round(sRect.width),
        height: Math.round(sRect.height),
      }
      setStageRect((prev) => (
        prev !== null
        && prev.left === next.left
        && prev.top === next.top
        && prev.width === next.width
        && prev.height === next.height
          ? prev
          : next
      ))
    }

    const scheduleMeasure = () => {
      if (rafId !== 0) return
      rafId = requestAnimationFrame(() => {
        rafId = 0
        measure()
      })
    }

    measure()
    const mutationObserver = typeof MutationObserver === 'function'
      ? new MutationObserver(scheduleMeasure)
      : null
    if (mutationObserver !== null && document.body != null) {
      mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'data-sidebar-collapsed', 'data-rightbar-collapsed', 'data-animating'],
      })
    }
    window.addEventListener('resize', scheduleMeasure)
    window.addEventListener('transitionend', scheduleMeasure, true)

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId)
      if (resizeObserver !== null) resizeObserver.disconnect()
      if (mutationObserver !== null) mutationObserver.disconnect()
      window.removeEventListener('resize', scheduleMeasure)
      window.removeEventListener('transitionend', scheduleMeasure, true)
    }
  }, [store.wslPanelActive, activeHostRunning, activeDistro])

  // Render one persistent iframe per mounted & running distro.
  const mountedEntries = (store.mountedDistros ?? [])
    .map((distro) => {
      const info = (store.data?.distros ?? []).find((d) => d.name === distro)
      const embedBaseUrl = info?.host?.proxyPath || info?.host?.authUrl || info?.host?.url
      if (!info || info.host?.status !== 'running' || !embedBaseUrl) return null
      const tick = store.frameTickByDistro?.[distro] ?? 0
      const frameKey = `${distro}:${info.host.port}:${tick}`
      let src = initialUrlByKeyRef.current.get(frameKey)
      if (src === undefined) {
        const target = store.activeTarget?.distro === distro ? store.activeTarget : {}
        src = buildEmbedUrl(embedBaseUrl, {
          workspaceId: target.workspaceId,
          path: target.path,
          sessionId: target.sessionId,
          theme: currentThemePreference(context),
          parentOrigin: window?.location?.origin,
          parentHostname: window?.location?.hostname,
        })
        initialUrlByKeyRef.current.set(frameKey, src)
      }
      activeFrameKeyByDistroRef.current.set(distro, frameKey)
      return { distro, frameKey, src }
    })
    .filter(Boolean)

  // Ensure every mounted, unready frame has a hard safety timeout so sidebar warming can never hang forever.
  const mountedKeySignature = mountedEntries.map((e) => e.frameKey).join('|')
  React.useEffect(() => {
    const activeKeys = new Set(mountedEntries.map((e) => e.frameKey))
    for (const [key, id] of mountSafetyTimersRef.current.entries()) {
      if (!activeKeys.has(key)) {
        clearTimeout(id)
        mountSafetyTimersRef.current.delete(key)
      }
    }
    for (const { distro, frameKey } of mountedEntries) {
      if (getSharedState().readyFrameKeyByDistro?.[distro] === frameKey) continue
      if (mountSafetyTimersRef.current.has(frameKey)) continue
      const id = setTimeout(() => {
        mountSafetyTimersRef.current.delete(frameKey)
        markFrameReady(distro, frameKey)
      }, 10_000)
      mountSafetyTimersRef.current.set(frameKey, id)
    }
  }, [mountedKeySignature, markFrameReady])

  return h('div', { ref: poolRef, className: 'wslb-frame-pool', 'data-wslb-frame-pool': 'true' }, [
    h('style', { key: 'css' }, CSS),
    ...mountedEntries.map(({ distro, frameKey, src }) => {
      const isVisible = store.wslPanelActive && activeDistro === distro && stageRect !== null
      const isReady = store.readyFrameKeyByDistro?.[distro] === frameKey
      const style = isVisible
        ? {
          left: `${stageRect.left}px`,
          top: `${stageRect.top}px`,
          width: `${stageRect.width}px`,
          height: `${stageRect.height}px`,
          visibility: 'visible',
          opacity: isReady ? 1 : 0,
          pointerEvents: isReady ? 'auto' : 'none',
          zIndex: isReady ? 1 : 0,
        }
        : {
          left: '0px',
          top: '0px',
          width: '1px',
          height: '1px',
          visibility: 'hidden',
          opacity: 0,
          pointerEvents: 'none',
          zIndex: -1,
        }
      return h('div', { key: frameKey, className: 'wslb-frame-slot', 'data-ready': String(isReady), style }, [
        h('iframe', {
          key: 'if',
          className: 'wslb-wb-frame',
          src,
          title: `WSL DSH Host (${distro})`,
          onLoad: () => {
            if (getSharedState().readyFrameKeyByDistro?.[distro] === frameKey) return
            const existing = loadFallbackTimersRef.current.get(frameKey)
            if (existing !== undefined) clearTimeout(existing)
            const id = setTimeout(() => {
              loadFallbackTimersRef.current.delete(frameKey)
              markFrameReady(distro, frameKey)
            }, 1200)
            loadFallbackTimersRef.current.set(frameKey, id)
          },
          ref: (node) => {
            if (node !== null) iframesRef.current.set(distro, node)
            else if (iframesRef.current.get(distro)?.src === src) {
              iframesRef.current.delete(distro)
              readyRef.current.delete(distro)
            }
          },
        }),
      ])
    }),
  ])
}
