import { React, h } from '../../../../../shared/client/react.js'
import {
  api,
  buildEmbedUrl,
  clearStoppedHostFrameState,
  ensureHostMounted,
  getSharedState,
  isTrustedEmbedOrigin,
  markHostFrameReady,
  MSG_SOURCE_CONTROLLER,
  MSG_SOURCE_GUEST,
  PANEL_ID,
  registerFrameCommandHandler,
  setSharedState,
  useSharedState,
} from '../api.js'
import CSS from '../styles/remote-ssh.css'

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
 * Each running Remote SSH Linux DSH Host stays alive across workspace/panel switches.
 */
export function SshFramePool({ context }) {
  const store = useSharedState()
  const poolRef = React.useRef(null)
  const iframesRef = React.useRef(new Map()) // hostId -> HTMLIFrameElement
  const readyRef = React.useRef(new Set()) // hostIds whose Guest embed script posted ready/state-sync
  const pendingCmdRef = React.useRef(new Map()) // hostId -> last queued command before ready
  const persistTimersRef = React.useRef(new Map()) // hostId -> timeout id
  const initialUrlByKeyRef = React.useRef(new Map()) // `${hostId}:${port}:${tick}` -> immutable src string
  const activeFrameKeyByHostRef = React.useRef(new Map()) // hostId -> current frameKey
  const loadFallbackTimersRef = React.useRef(new Map()) // frameKey -> fallback reveal timeout
  const mountSafetyTimersRef = React.useRef(new Map()) // frameKey -> hard safety reveal timeout
  const [stageRect, setStageRect] = React.useState(null)

  const markFrameReady = React.useCallback((hostId, frameKeyOverride = null) => {
    const key = frameKeyOverride ?? activeFrameKeyByHostRef.current.get(hostId)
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
    markHostFrameReady(hostId, key)
  }, [])

  React.useEffect(() => {
    const panelInfo = context?.layout?.panelInfo
    const syncPanel = () => {
      const active = panelInfo?.getSnapshot?.()?.activePanelId === PANEL_ID
      if (getSharedState().sshPanelActive !== active) {
        setSharedState({ sshPanelActive: active })
      }
    }
    syncPanel()
    const unsub = panelInfo?.subscribe?.(syncPanel)
    return () => {
      if (typeof unsub === 'function') unsub()
    }
  }, [context])

  const postToHost = React.useCallback((hostId, command) => {
    const iframe = iframesRef.current.get(hostId)
    if (iframe == null || iframe.contentWindow == null || !readyRef.current.has(hostId)) {
      if (command.type !== 'set-theme') {
        pendingCmdRef.current.set(hostId, command)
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

  React.useEffect(() => registerFrameCommandHandler(postToHost), [postToHost])

  React.useEffect(() => {
    if (typeof context?.on !== 'function') return undefined
    const off = context.on('theme/change', (snapshot) => {
      const pref = snapshot?.preference
      if (typeof pref !== 'string' || pref === '') return
      for (const hostId of iframesRef.current.keys()) {
        postToHost(hostId, { type: 'set-theme', preference: pref })
      }
    })
    return () => {
      if (typeof off === 'function') off()
    }
  }, [context, postToHost])

  React.useEffect(() => {
    if (typeof window?.addEventListener !== 'function') return undefined
    const onMessage = (event) => {
      if (!isTrustedEmbedOrigin(event?.origin)) return
      const msg = event?.data
      if (msg === null || typeof msg !== 'object' || msg.source !== MSG_SOURCE_GUEST) return
      const hostId = typeof msg.hostId === 'string' ? msg.hostId : null
      if (hostId === null || hostId === '') return

      const knownIframe = iframesRef.current.get(hostId)
      if (knownIframe != null && knownIframe.contentWindow !== event.source) return

      if (msg.type === 'ready') {
        readyRef.current.add(hostId)
        markFrameReady(hostId)
        const pref = currentThemePreference(context)
        if (pref) postToHost(hostId, { type: 'set-theme', preference: pref })
        const queued = pendingCmdRef.current.get(hostId)
        if (queued !== undefined) {
          pendingCmdRef.current.delete(hostId)
          postToHost(hostId, queued)
        }
        postToHost(hostId, { type: 'request-sync' })
        return
      }

      if (msg.type === 'state-sync' && Array.isArray(msg.workspaces)) {
        readyRef.current.add(hostId)
        markFrameReady(hostId)
        const queued = pendingCmdRef.current.get(hostId)
        if (queued !== undefined) {
          pendingCmdRef.current.delete(hostId)
          postToHost(hostId, queued)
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
            guestLiveByHost: {
              ...prev.guestLiveByHost,
              [hostId]: liveEntry,
            },
          }
          if (prev.sshPanelActive && prev.selectedHost === hostId && liveEntry.activeWorkspaceId !== null) {
            const activeWs = liveEntry.workspaces.find((w) => w.workspaceId === liveEntry.activeWorkspaceId)
            next.activeTarget = {
              hostId,
              workspaceId: liveEntry.activeWorkspaceId,
              path: activeWs?.path ?? prev.activeTarget?.path ?? null,
              sessionId: liveEntry.activeSessionId ?? null,
            }
          }
          return next
        })

        const existingTimer = persistTimersRef.current.get(hostId)
        if (existingTimer !== undefined) clearTimeout(existingTimer)
        const timerId = setTimeout(() => {
          persistTimersRef.current.delete(hostId)
          void api('POST', {
            action: 'sync-ssh-snapshot',
            hostId,
            workspaces: liveEntry.workspaces,
            hasRunningSessions: liveEntry.hasRunningSessions,
          }).catch(() => {})
        }, 600)
        persistTimersRef.current.set(hostId, timerId)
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
  }, [context, postToHost, markFrameReady])

  const activeHostId = store.selectedHost
  const activeHostInfo = (store.data?.hosts ?? []).find((h) => h.id === activeHostId) ?? null
  const activeHostRunning = activeHostInfo?.hostState?.status === 'running' && Boolean(activeHostInfo?.hostState?.url)

  React.useEffect(() => {
    if (store.sshPanelActive && activeHostId && activeHostRunning) {
      ensureHostMounted(activeHostId)
    }
  }, [store.sshPanelActive, activeHostId, activeHostRunning])

  const runningHostSet = React.useMemo(() => {
    const set = new Set()
    for (const h of store.data?.hosts ?? []) {
      if (h.hostState?.status === 'running' && h.hostState?.url) set.add(h.id)
    }
    return set
  }, [store.data])

  React.useEffect(() => {
    for (const hostId of [...readyRef.current]) {
      if (!runningHostSet.has(hostId)) {
        readyRef.current.delete(hostId)
      }
    }
    clearStoppedHostFrameState(runningHostSet)
  }, [runningHostSet])

  React.useEffect(() => {
    if (!store.sshPanelActive || !activeHostRunning) {
      setStageRect(null)
      return undefined
    }

    let rafId = 0
    let observedStage = null
    let resizeObserver = null

    const measure = () => {
      const poolEl = poolRef.current
      const stageEl = document.querySelector('[data-sshb-stage="true"]')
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
  }, [store.sshPanelActive, activeHostRunning, activeHostId])

  const mountedEntries = (store.mountedHosts ?? [])
    .map((hostId) => {
      const info = (store.data?.hosts ?? []).find((h) => h.id === hostId)
      const embedBaseUrl = info?.hostState?.proxyPath || info?.hostState?.authUrl || info?.hostState?.url
      if (!info || info.hostState?.status !== 'running' || !embedBaseUrl) return null
      const tick = store.frameTickByHost?.[hostId] ?? 0
      const frameKey = `${hostId}:${info.hostState.port}:${tick}`
      let src = initialUrlByKeyRef.current.get(frameKey)
      if (src === undefined) {
        const target = store.activeTarget?.hostId === hostId ? store.activeTarget : {}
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
      activeFrameKeyByHostRef.current.set(hostId, frameKey)
      return { hostId, label: info.label || hostId, frameKey, src }
    })
    .filter(Boolean)

  const mountedKeySignature = mountedEntries.map((e) => e.frameKey).join('|')
  React.useEffect(() => {
    const activeKeys = new Set(mountedEntries.map((e) => e.frameKey))
    for (const [key, id] of mountSafetyTimersRef.current.entries()) {
      if (!activeKeys.has(key)) {
        clearTimeout(id)
        mountSafetyTimersRef.current.delete(key)
      }
    }
    for (const { hostId, frameKey } of mountedEntries) {
      if (getSharedState().readyFrameKeyByHost?.[hostId] === frameKey) continue
      if (mountSafetyTimersRef.current.has(frameKey)) continue
      const id = setTimeout(() => {
        mountSafetyTimersRef.current.delete(frameKey)
        markFrameReady(hostId, frameKey)
      }, 12_000)
      mountSafetyTimersRef.current.set(frameKey, id)
    }
  }, [mountedKeySignature, markFrameReady])

  return h('div', { ref: poolRef, className: 'sshb-frame-pool', 'data-sshb-frame-pool': 'true' }, [
    h('style', { key: 'css' }, CSS),
    ...mountedEntries.map(({ hostId, label, frameKey, src }) => {
      const isVisible = store.sshPanelActive && activeHostId === hostId && stageRect !== null
      const isReady = store.readyFrameKeyByHost?.[hostId] === frameKey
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
      return h('div', { key: frameKey, className: 'sshb-frame-slot', 'data-ready': String(isReady), style }, [
        h('iframe', {
          key: 'if',
          className: 'sshb-wb-frame',
          src,
          title: `Remote SSH DSH Host (${label})`,
          onLoad: () => {
            if (getSharedState().readyFrameKeyByHost?.[hostId] === frameKey) return
            const existing = loadFallbackTimersRef.current.get(frameKey)
            if (existing !== undefined) clearTimeout(existing)
            const id = setTimeout(() => {
              loadFallbackTimersRef.current.delete(frameKey)
              markFrameReady(hostId, frameKey)
            }, 1200)
            loadFallbackTimersRef.current.set(frameKey, id)
          },
          ref: (node) => {
            if (node !== null) iframesRef.current.set(hostId, node)
            else if (iframesRef.current.get(hostId)?.src === src) {
              iframesRef.current.delete(hostId)
              readyRef.current.delete(hostId)
            }
          },
        }),
      ])
    }),
  ])
}
