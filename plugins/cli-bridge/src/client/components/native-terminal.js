import '../features/xterm-env-guard.js'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { React, ReactDOM, h } from '../../../../../shared/client/react.js'
import { request } from '../api.js'
import { vendorOf } from '../features/cli-commands.js'
import {
  buildCliLaunchCommand,
  nativeTerminalStore,
  parseWslCwd,
} from '../stores/native-terminal.js'
import { useSessionModelSelection } from './codex-fast.js'

function useNativeTerminalStore() {
  return React.useSyncExternalStore(
    nativeTerminalStore.subscribe,
    nativeTerminalStore.getSnapshot,
    nativeTerminalStore.getSnapshot,
  )
}

const { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } = React

const TERMINAL_FONT_STACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
const IDLE_TERMINAL_STATE = { phase: 'idle', writable: false }
const TYPED_INPUT_WINDOW_MS = 250
const INPUT_GESTURES = ['keydown', 'beforeinput', 'paste', 'compositionend', 'drop', 'mousedown', 'touchstart']
const FOCUS_REPORTS = new Set(['\x1b[I', '\x1b[O'])
const ANSI_KEYS = [
  'black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white',
  'brightBlack', 'brightRed', 'brightGreen', 'brightYellow', 'brightBlue', 'brightMagenta', 'brightCyan', 'brightWhite',
]
const SPECIAL_KEYS = ['foreground', 'background', 'cursor']

const DARK_ANSI = {
  black: '#1f2328',
  red: '#f85149',
  green: '#3fb950',
  yellow: '#d29922',
  blue: '#58a6ff',
  magenta: '#bc8cff',
  cyan: '#39c5cf',
  white: '#d0d7de',
  brightBlack: '#6e7681',
  brightRed: '#ff7b72',
  brightGreen: '#56d364',
  brightYellow: '#e3b341',
  brightBlue: '#79c0ff',
  brightMagenta: '#d2a8ff',
  brightCyan: '#56d4dd',
  brightWhite: '#ffffff',
}

const LIGHT_ANSI = {
  black: '#24292f',
  red: '#cf222e',
  green: '#116329',
  yellow: '#9a6700',
  blue: '#0969da',
  magenta: '#8250df',
  cyan: '#1b7c83',
  white: '#6e7781',
  brightBlack: '#57606a',
  brightRed: '#a40e26',
  brightGreen: '#1a7f37',
  brightYellow: '#bf8700',
  brightBlue: '#218bff',
  brightMagenta: '#a475f9',
  brightCyan: '#3192aa',
  brightWhite: '#8c959f',
}

function parseRgbChannels(color) {
  if (typeof color !== 'string') return [0, 0, 0]
  if (color.startsWith('#') && color.length >= 7) {
    return [
      Number.parseInt(color.slice(1, 3), 16),
      Number.parseInt(color.slice(3, 5), 16),
      Number.parseInt(color.slice(5, 7), 16),
    ]
  }
  const nums = color.match(/[\d.]+/g)
  if (!nums || nums.length < 3) return [0, 0, 0]
  return [Number(nums[0]), Number(nums[1]), Number(nums[2])]
}

function isLightColor(color) {
  const [r, g, b] = parseRgbChannels(color).map((c) => {
    const v = c / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.35
}

function oscColor(value) {
  const rgb = /^rgb:([\da-f]{1,4})\/([\da-f]{1,4})\/([\da-f]{1,4})$/i.exec(value)
  let channels
  if (rgb !== null) {
    channels = rgb.slice(1)
    if (!channels.every((ch) => ch.length === channels[0].length)) return undefined
  } else {
    if (!/^#(?:[\da-f]{3}){1,4}$/i.test(value)) return undefined
    const width = (value.length - 1) / 3
    channels = [value.slice(1, width + 1), value.slice(width + 1, 2 * width + 1), value.slice(2 * width + 1)]
  }
  return '#' + channels.map((ch) => {
    const n = rgb === null
      ? Number.parseInt(ch.padEnd(2, '0').slice(0, 2), 16)
      : Math.round(Number.parseInt(ch, 16) * 255 / (16 ** ch.length - 1))
    return n.toString(16).padStart(2, '0')
  }).join('')
}

function createTerminalTheme(xterm) {
  let defaults = {}
  const indexed = new Map()
  const special = new Map()

  const apply = () => {
    const theme = { ...defaults, ...Object.fromEntries(special) }
    for (const [idx, color] of indexed) {
      if (idx < ANSI_KEYS.length) theme[ANSI_KEYS[idx]] = color
      else (theme.extendedAnsi ??= [])[idx - ANSI_KEYS.length] = color
    }
    xterm.options.theme = theme
  }

  const observe = (code, handler) => xterm.parser.registerOscHandler(code, (data) => { handler(data); return false })
  const subs = [
    observe(4, (data) => {
      const parts = data.split(';')
      for (let i = 0; i + 1 < parts.length; i += 2) {
        const idx = /^\d+$/.test(parts[i]) && Number(parts[i]) < 256 ? Number(parts[i]) : undefined
        const color = oscColor(parts[i + 1])
        if (idx !== undefined && color !== undefined) indexed.set(idx, color)
      }
      apply()
    }),
    observe(104, (data) => {
      if (data === '') indexed.clear()
      else {
        for (const p of data.split(';')) {
          const idx = /^\d+$/.test(p) && Number(p) < 256 ? Number(p) : undefined
          if (idx !== undefined) indexed.delete(idx)
        }
      }
      apply()
    }),
    ...SPECIAL_KEYS.flatMap((key, offset) => [
      observe(10 + offset, (data) => {
        for (const [i, part] of data.split(';').entries()) {
          const target = SPECIAL_KEYS[offset + i]
          const color = oscColor(part)
          if (target !== undefined && color !== undefined) special.set(target, color)
        }
        apply()
      }),
      observe(110 + offset, () => { special.delete(key); apply() }),
    ]),
  ]

  return {
    update(background, foreground) {
      if (defaults.background === background && defaults.foreground === foreground) return
      const light = isLightColor(background)
      defaults = {
        ...(light ? LIGHT_ANSI : DARK_ANSI),
        background,
        foreground,
        cursor: foreground,
        cursorAccent: background,
        selectionBackground: light ? 'rgba(9, 105, 218, 0.22)' : 'rgba(88, 166, 255, 0.30)',
        selectionInactiveBackground: light ? 'rgba(9, 105, 218, 0.12)' : 'rgba(88, 166, 255, 0.18)',
      }
      apply()
    },
    dispose() {
      for (const s of subs) s.dispose()
    },
  }
}

/** Fix IME composition commits dropped by xterm.js on Windows/macOS (xtermjs/xterm.js#5835). */
function observeImeCommits(xterm, container) {
  let disposed = false
  let forwarding = false
  let sent = 0
  let pending = 0
  let typed
  const delivered = []
  const data = xterm.onData((payload) => {
    if (forwarding) return
    sent += 1
    if (pending > 0) delivered.push({ at: sent, data: payload })
  })
  const keydown = (event) => {
    typed = event.keyCode === 229 ? sent : undefined
  }
  const keyup = () => { typed = undefined }
  const commit = (event) => {
    const mark = typed
    const text = event.data
    if (mark === undefined || event.isComposing || event.inputType !== 'insertText' || !text) return
    pending += 1
    setTimeout(() => {
      pending -= 1
      const handled = delivered.some((entry) => entry.at > mark && entry.data.includes(text))
      if (pending === 0) delivered.length = 0
      if (disposed || handled) return
      forwarding = true
      try { xterm.input(text, true) } finally { forwarding = false }
    }, 0)
  }
  container.addEventListener('keydown', keydown, { capture: true })
  container.addEventListener('keyup', keyup, { capture: true })
  container.addEventListener('input', commit, { capture: true })
  return {
    dispose() {
      disposed = true
      container.removeEventListener('keydown', keydown, { capture: true })
      container.removeEventListener('keyup', keyup, { capture: true })
      container.removeEventListener('input', commit, { capture: true })
      data.dispose()
    },
  }
}

function terminalFontFamily(list) {
  return typeof list === 'string' && list.trim() !== '' ? `${list}, ${TERMINAL_FONT_STACK}` : TERMINAL_FONT_STACK
}

function cwdBasename(cwd) {
  if (typeof cwd !== 'string' || cwd.trim() === '') return ''
  const wsl = parseWslCwd(cwd)
  if (wsl !== null) {
    const base = wsl.linuxPath.split('/').filter(Boolean).pop() || '/'
    return `${wsl.distro}:${base}`
  }
  const parts = cwd.trim().replace(/[\\/]+$/, '').split(/[\\/]/)
  return parts[parts.length - 1] || cwd
}

function vendorDisplayName(vendor) {
  if (vendor === 'antigravity') return 'Antigravity'
  if (vendor === 'codex') return 'Codex'
  if (vendor === 'claude') return 'Claude'
  if (vendor === 'grok') return 'Grok'
  return vendor || 'CLI'
}

export function TerminalIcon({ size = 14 }) {
  return h('svg', {
    className: 'clib-term-icon',
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    'aria-hidden': true,
    focusable: 'false',
  }, [
    h('rect', {
      key: 'box',
      x: 1.5,
      y: 2.5,
      width: 13,
      height: 11,
      rx: 2.2,
      stroke: 'currentColor',
      strokeWidth: 1.35,
    }),
    h('path', {
      key: 'prompt',
      d: 'M4.5 6.2 6.8 8 4.5 9.8M8.3 9.8h3.2',
      stroke: 'currentColor',
      strokeWidth: 1.35,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
  ])
}

function RestartIcon({ size = 13 }) {
  return h('svg', {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    'aria-hidden': true,
    focusable: 'false',
  }, [
    h('path', {
      key: 'arc',
      d: 'M13.2 8a5.2 5.2 0 1 1-1.3-3.45',
      stroke: 'currentColor',
      strokeWidth: 1.4,
      strokeLinecap: 'round',
    }),
    h('path', {
      key: 'head',
      d: 'M12.2 2.2v2.7H9.5',
      stroke: 'currentColor',
      strokeWidth: 1.4,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
  ])
}

function PlusIcon({ size = 13 }) {
  return h('svg', {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    'aria-hidden': true,
    focusable: 'false',
  }, h('path', {
    d: 'M8 3.2v9.6M3.2 8h9.6',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round',
  }))
}

/** Resolve session `cwd` from available DSH client hooks/services. */
function useSessionCwd(sessionId, useSessions, useWorkspaces, ctx) {
  let sessionCwd = ''
  if (typeof useSessions === 'function') {
    try {
      sessionCwd = useSessions((s) => (sessionId ? s?.byId?.[sessionId]?.cwd ?? '' : '')) || ''
    } catch { /* ignore */ }
  }
  // The frame learns its session ID after mount. Keep the hook order stable
  // when a session starts supplying its own directory.
  let workspaceCwd = ''
  if (typeof useWorkspaces === 'function') {
    try {
      workspaceCwd = useWorkspaces((s) => {
        if (sessionCwd || !sessionId || !Array.isArray(s?.items)) return ''
        const ws = s.items.find((item) => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId))
        return ws?.path ?? ''
      })
    } catch { /* ignore */ }
  }
  if (sessionCwd || workspaceCwd) return sessionCwd || workspaceCwd
  if (ctx && sessionId) {
    try {
      const binding = ctx.get?.('sessions')?.binding?.(sessionId)
      const wd = binding?.session?.projections?.faceOf?.('workingDirectory')?.getSnapshot?.()
      if (typeof wd === 'string') return wd.trim()
    } catch { /* ignore */ }
  }
  return ''
}

/** Resolve whether a session is a subagent session. */
function useIsSubagent(sessionId, useSession, useSessions) {
  let sub = false
  if (typeof useSession === 'function') {
    try {
      if (useSession((s) => s?.subagent !== null)) sub = true
    } catch { /* ignore */ }
  }
  if (typeof useSessions === 'function') {
    try {
      if (useSessions((s) => (sessionId ? s?.byId?.[sessionId]?.origin === 'subagent' : false))) sub = true
    } catch { /* ignore */ }
  }
  return sub
}

/** Fallback route reader when `useProjection` is unavailable (root-scoped slots). */
function useFallbackModelRoute(sessionId, ctx) {
  const [route, setRoute] = useState(null)
  useEffect(() => {
    if (!sessionId || !ctx) {
      setRoute(null)
      return undefined
    }
    let face
    try {
      face = ctx.get?.('sessions')?.binding?.(sessionId)?.session?.projections?.faceOf?.('modelSelection')
    } catch {
      face = undefined
    }
    if (!face || typeof face.getSnapshot !== 'function') {
      setRoute(null)
      return undefined
    }
    const read = () => {
      try {
        setRoute(face.getSnapshot()?.next?.provider ?? null)
      } catch {
        setRoute(null)
      }
    }
    read()
    if (typeof face.subscribe === 'function') return face.subscribe(read)
    return undefined
  }, [sessionId, ctx])
  return route
}

/**
 * Unified persistent top header toggle button.
 * Rendered directly in `conversation.session.header.utilities` on active sessions,
 * and portaled into the matching top-right `.titleRow` slot on blank (Hero) sessions.
 */
export function NativeTerminalHeaderButton({
  sessionId,
  subscribeModelDir,
  getDirectory,
  useProjection,
  useSession,
  useSessions,
  ctx,
  t,
  placement = 'utilities',
}) {
  useNativeTerminalStore()
  const selection = useSessionModelSelection(sessionId, subscribeModelDir, getDirectory, useProjection)
  const fallbackRoute = useFallbackModelRoute(selection?.provider ? null : sessionId, ctx)
  const route = selection?.provider ?? fallbackRoute ?? null
  const isSubagent = useIsSubagent(sessionId, useSession, useSessions)
  const vendor = vendorOf(route)

  if (!sessionId || isSubagent || !vendor) return null

  const active = nativeTerminalStore.isActive(sessionId)
  const tip = active ? t('cliTerminalExitTip') : t('cliTerminalEnterTip', { cli: vendorDisplayName(vendor) })

  return h('button', {
    type: 'button',
    className: 'clib-header-term-btn',
    'data-clib-header-toggle': placement,
    'data-active': active ? 'true' : 'false',
    'aria-pressed': active ? 'true' : 'false',
    'aria-label': tip,
    title: tip,
    onMouseDown: (e) => { e.preventDefault() },
    onClick: () => { nativeTerminalStore.setActive(sessionId, !active) },
  }, [
    h(TerminalIcon, { key: 'icon', size: 14 }),
    h('span', { key: 'label', className: 'clib-header-term-label' }, t(active ? 'cliTerminalBack' : 'cliTerminal')),
  ])
}

/**
 * Portals the exact same header toggle button into the blank-session header
 * (where DSH hides `conversation.session.header.utilities`), right before the
 * far-right corner button. Never duplicates once `utilities` mounts.
 */
function NativeTerminalBlankHeaderPortal({ frameRef, sessionId, subscribeModelDir, getDirectory, useSessions, ctx, t }) {
  const [mountEl, setMountEl] = useState(null)

  useEffect(() => {
    const frameNode = frameRef.current
    if (!frameNode || typeof document === 'undefined') {
      setMountEl(null)
      return undefined
    }
    const contentEl = frameNode.closest('[data-conversation-content]')
    const rootEl = contentEl?.parentElement
    const headerEl = rootEl?.querySelector('header')
    if (!headerEl) {
      setMountEl(null)
      return undefined
    }

    let host = null
    const sync = () => {
      const hasUtilitiesBtn = headerEl.querySelector('[data-clib-header-toggle="utilities"]') !== null
      if (hasUtilitiesBtn) {
        if (host !== null) {
          host.remove()
          host = null
          setMountEl(null)
        }
        return
      }
      const corner = headerEl.querySelector('[data-conversation-header-corner]')
      const titleRow = corner?.parentElement
      if (!corner || !titleRow) {
        if (host !== null) {
          host.remove()
          host = null
          setMountEl(null)
        }
        return
      }
      if (host === null || host.parentElement !== titleRow) {
        if (host !== null) host.remove()
        host = document.createElement('div')
        host.className = 'clib-header-blank-slot'
        titleRow.insertBefore(host, corner)
        setMountEl(host)
      }
    }

    sync()
    const observer = new MutationObserver(sync)
    observer.observe(headerEl, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      if (host !== null) host.remove()
      setMountEl(null)
    }
  }, [frameRef, sessionId])

  if (mountEl === null || !ReactDOM || typeof ReactDOM.createPortal !== 'function') return null

  return ReactDOM.createPortal(
    h(NativeTerminalHeaderButton, {
      sessionId,
      subscribeModelDir,
      getDirectory,
      useSessions,
      ctx,
      t,
      placement: 'blank-portal',
    }),
    mountEl,
  )
}

function fitXterm(xterm, fit, state, model) {
  let dims
  try {
    dims = fit.proposeDimensions()
  } catch {
    return
  }
  if (!dims || !Number.isFinite(dims.cols) || !Number.isFinite(dims.rows)) return
  const env = state.environment
  const cols = Math.min(dims.cols, env?.maxCols ?? 500)
  const rows = Math.min(dims.rows, env?.maxRows ?? 200)
  if (cols < 2 || rows < 1) return
  if (xterm.cols !== cols || xterm.rows !== rows) {
    try { xterm.resize(cols, rows) } catch { /* ignore */ }
  }
  model.resize(cols, rows)
}

function XtermCanvas({ model, state, theme, label }) {
  const containerRef = useRef(null)
  const xtermRef = useRef(null)
  const fitRef = useRef(null)
  const themeMgrRef = useRef(null)
  const lastRevisionRef = useRef(0)

  const fontFamily = terminalFontFamily(theme?.fontFamilies?.terminal ?? '')
  const fontSize = Number.isFinite(theme?.fontSizes?.terminal) ? theme.fontSizes.terminal : 13
  const liveRef = useRef({ state, fontFamily, fontSize })
  liveRef.current = { state, fontFamily, fontSize }

  useLayoutEffect(() => {
    const node = containerRef.current
    if (!node || !model) return undefined

    const xterm = new Terminal({
      minimumContrastRatio: 4.5,
      cursorBlink: true,
      fontSize: liveRef.current.fontSize,
      fontFamily: liveRef.current.fontFamily,
      scrollback: liveRef.current.state.environment?.scrollback ?? 2000,
      allowProposedApi: false,
    })
    const fit = new FitAddon()
    xterm.loadAddon(fit)
    xterm.open(node)

    const themeMgr = createTerminalTheme(xterm)
    themeMgrRef.current = themeMgr
    xtermRef.current = xterm
    fitRef.current = fit
    lastRevisionRef.current = 0

    try {
      const style = getComputedStyle(node)
      themeMgr.update(style.backgroundColor || '#1e1e1e', style.color || '#d4d4d4')
    } catch { /* ignore */ }

    if (xterm.textarea) xterm.textarea.setAttribute('aria-label', label)

    // Support Ctrl+Shift+C / Ctrl+C (when text selected) copy, and Ctrl+Shift+V paste.
    xterm.attachCustomKeyEventHandler((ev) => {
      if (ev.type !== 'keydown') return true
      const mod = ev.ctrlKey || ev.metaKey
      if (mod && ev.shiftKey && (ev.key === 'C' || ev.key === 'c')) {
        const sel = xterm.getSelection()
        if (sel) void navigator.clipboard?.writeText?.(sel).catch(() => {})
        return false
      }
      if (ev.ctrlKey && !ev.shiftKey && !ev.altKey && !ev.metaKey && (ev.key === 'c' || ev.key === 'C') && xterm.hasSelection()) {
        const sel = xterm.getSelection()
        if (sel) {
          void navigator.clipboard?.writeText?.(sel).catch(() => {})
          xterm.clearSelection()
          return false
        }
      }
      if (mod && ev.shiftKey && (ev.key === 'V' || ev.key === 'v')) {
        void navigator.clipboard?.readText?.().then((text) => {
          if (text) xterm.paste(text)
        }).catch(() => {})
        return false
      }
      if (ev.ctrlKey && !ev.shiftKey && !ev.altKey && !ev.metaKey && (ev.key === 'v' || ev.key === 'V')) {
        // Let native browser paste event deliver text into xterm's helper textarea.
        return false
      }
      return true
    })

    let gestureAt = Number.NEGATIVE_INFINITY
    const onGesture = () => { gestureAt = performance.now() }
    for (const type of INPUT_GESTURES) node.addEventListener(type, onGesture, { capture: true, passive: true })

    const dataSub = xterm.onData((data) => {
      const isTyped = performance.now() - gestureAt < TYPED_INPUT_WINDOW_MS && !FOCUS_REPORTS.has(data)
      model.write(data, isTyped)
    })
    const ime = observeImeCommits(xterm, node)

    let fitRaf = 0
    const scheduleFit = () => {
      if (fitRaf) cancelAnimationFrame(fitRaf)
      fitRaf = requestAnimationFrame(() => {
        fitRaf = 0
        if (!node.clientWidth || !node.clientHeight) return
        if (!liveRef.current.state.writable) return
        fitXterm(xterm, fit, liveRef.current.state, model)
      })
    }

    const observer = new ResizeObserver(scheduleFit)
    observer.observe(node)

    return () => {
      if (fitRaf) cancelAnimationFrame(fitRaf)
      ime.dispose()
      observer.disconnect()
      for (const type of INPUT_GESTURES) node.removeEventListener(type, onGesture, { capture: true })
      dataSub.dispose()
      themeMgr.dispose()
      xterm.dispose()
      xtermRef.current = null
      fitRef.current = null
      themeMgrRef.current = null
    }
  }, [model])

  // Sync DSH light/dark theme colors.
  useLayoutEffect(() => {
    const node = containerRef.current
    const mgr = themeMgrRef.current
    if (!node || !mgr) return
    try {
      const style = getComputedStyle(node)
      mgr.update(style.backgroundColor || '#1e1e1e', style.color || '#d4d4d4')
    } catch { /* ignore */ }
  }, [theme, model])

  // Sync font family & size.
  useLayoutEffect(() => {
    const xterm = xtermRef.current
    const fit = fitRef.current
    const node = containerRef.current
    if (!xterm || !fit || !node) return
    if (xterm.options.fontFamily === fontFamily && xterm.options.fontSize === fontSize) return
    xterm.options.fontFamily = fontFamily
    xterm.options.fontSize = fontSize
    if (liveRef.current.state.writable && node.clientWidth && node.clientHeight) {
      fitXterm(xterm, fit, liveRef.current.state, model)
    }
  }, [fontFamily, fontSize, model])

  // Render incoming snapshot / output frames in order with backpressure ack.
  useLayoutEffect(() => {
    const xterm = xtermRef.current
    const render = state.render
    if (!xterm || !render || render.revision <= lastRevisionRef.current) return
    lastRevisionRef.current = render.revision
    if (render.frame.type === 'snapshot') {
      xterm.reset()
      if (render.frame.info?.cols && render.frame.info?.rows) {
        try { xterm.resize(render.frame.info.cols, render.frame.info.rows) } catch { /* ignore */ }
      }
      xterm.write(render.frame.screen, () => { model.acknowledge(render.revision) })
    } else {
      xterm.write(render.frame.data, () => { model.acknowledge(render.revision) })
    }
  }, [state.render, model])

  // Sync writability, size, and focus.
  useLayoutEffect(() => {
    const xterm = xtermRef.current
    const fit = fitRef.current
    const node = containerRef.current
    if (!xterm || !fit || !node) return
    xterm.options.disableStdin = !state.writable
    if (state.writable && node.clientWidth && node.clientHeight) {
      fitXterm(xterm, fit, state, model)
    } else if (state.info && !state.writable) {
      try { xterm.resize(state.info.cols, state.info.rows) } catch { /* ignore */ }
    }
  }, [state.writable, state.info?.cols, state.info?.rows, model])

  useEffect(() => {
    if (state.writable) {
      try { xtermRef.current?.focus() } catch { /* ignore */ }
    }
  }, [state.writable, model])

  return h('div', {
    className: 'clib-term-screen',
    ref: containerRef,
    onMouseDown: () => {
      try { xtermRef.current?.focus() } catch { /* ignore */ }
    },
  })
}

function ActiveTerminalView({ sessionId, tab, cwd, binPath, runtime, useTheme, onRestartCli, onNewShell, t }) {
  const theme = typeof useTheme === 'function' ? useTheme((v) => v) : null
  const available = React.useSyncExternalStore(
    runtime.subscribeAvailability,
    runtime.isAvailable,
    runtime.isAvailable,
  )

  const model = useMemo(() => {
    if (!available || !sessionId || !tab?.terminalId) return null
    const resolveAutoCommand = tab.kind === 'cli'
      ? ({ shellPath }) => buildCliLaunchCommand({
        vendor: tab.vendor, route: tab.route, nativeId: tab.nativeId, binPath, cwd, shellPath,
      })
      : null
    return runtime.getOrCreate(sessionId, tab.terminalId, { resolveAutoCommand })
  }, [available, runtime, sessionId, tab, binPath, cwd])

  const state = React.useSyncExternalStore(
    useCallback((fn) => (model ? model.subscribe(fn) : () => {}), [model]),
    useCallback(() => (model ? model.getSnapshot() : IDLE_TERMINAL_STATE), [model]),
    () => IDLE_TERMINAL_STATE,
  )

  useEffect(() => {
    if (!model) return undefined
    return model.mount()
  }, [model])

  if (!available) {
    return h('div', { className: 'clib-term-empty', role: 'status' }, t('cliTerminalUnavailable'))
  }

  const ended = state.info?.state === 'exited' || state.phase === 'closed'
  const retryable = !ended && (state.phase === 'failed' || state.phase === 'disconnected')
  let bannerText = ''
  if (state.phase === 'idle' || state.phase === 'loading') bannerText = t('cliTerminalConnecting')
  else if (state.phase === 'creating') bannerText = t('cliTerminalStarting')
  else if (state.phase === 'connecting') bannerText = t('cliTerminalConnecting')
  else if (state.phase === 'disconnected') bannerText = t('cliTerminalDisconnected')
  else if (state.info?.state === 'exited') bannerText = t('cliTerminalExited', { code: String(state.info.exitCode ?? '—') })
  else if (state.phase === 'closed') bannerText = t('cliTerminalClosed')
  else if (state.phase === 'failed') bannerText = state.error || t('cliTerminalFailed')

  return h('div', { className: 'clib-term-stage' }, [
    bannerText
      ? h('div', { className: 'clib-term-banner', role: 'status', key: 'banner' }, [
        h('span', { key: 'msg', className: 'clib-term-banner-msg' }, bannerText),
        retryable
          ? h('button', {
            key: 'reconnect',
            type: 'button',
            className: 'clib-term-action',
            onClick: () => {
              if (state.info) model?.connect()
              else void model?.refresh()
            },
          }, t('cliTerminalReconnect'))
          : null,
        ended
          ? h('button', {
            key: 'restart',
            type: 'button',
            className: 'clib-term-action clib-term-action-primary',
            onClick: onRestartCli,
          }, t('cliTerminalRestart'))
          : null,
        ended
          ? h('button', {
            key: 'shell',
            type: 'button',
            className: 'clib-term-action',
            onClick: onNewShell,
          }, t('cliTerminalNewShell'))
          : null,
      ])
      : null,
    model && state.info
      ? h(XtermCanvas, {
        key: tab.terminalId,
        model,
        state,
        theme,
        label: tab.label || t('cliTerminal'),
      })
      : h('div', { className: 'clib-term-placeholder', key: 'placeholder' }),
  ])
}

function NativeTerminalPane({ sessionId, route, vendor, cwd, runtime, useTheme, t }) {
  useNativeTerminalStore()
  const saved = nativeTerminalStore.getTabs(sessionId)
  const [target, setTarget] = useState(null)
  const [retry, setRetry] = useState(0)

  // Resolve before mounting any saved PTY. A previous launch for this vendor
  // may belong to a different conversation, or to an empty CLI prompt.
  useEffect(() => {
    let cancelled = false
    let timer
    setTarget(null)
    const load = async () => {
      try {
        const { terminal } = await request('POST', { action: 'cli-terminal', sessionId, route })
        if (cancelled) return
        if (terminal?.status === 'running') {
          setTarget({ error: 'cliTerminalBusy' })
          timer = setTimeout(load, 1500)
          return
        }
        if (terminal?.status === 'unavailable') {
          setTarget({ error: 'cliTerminalNoBinary' })
          return
        }
        const launch = terminal && buildCliLaunchCommand({ ...terminal, route, vendor })
        if (!launch || terminal.status !== (launch.resumed ? 'resume' : 'blank')) {
          setTarget({ error: 'cliTerminalNoSession' })
          return
        }
        const current = nativeTerminalStore.getTabs(sessionId)
        const tabs = current?.tabs ?? []
        const { nativeId, messageId } = terminal
        const matching = tabs.find(item => item.kind === 'cli' && item.route === route &&
          item.vendor === vendor && item.nativeId === nativeId && item.messageId === messageId)
        if (matching) {
          nativeTerminalStore.setTabs(sessionId, { activeId: matching.id, tabs })
        } else {
          const id = runtime.newTerminalId()
          const tab = { id, terminalId: id, kind: 'cli', vendor, route, nativeId, messageId, label: vendorDisplayName(vendor) }
          nativeTerminalStore.setTabs(sessionId, { activeId: id, tabs: [...tabs.slice(-7), tab] })
        }
        setTarget(terminal)
      } catch (error) {
        if (!cancelled) setTarget({ error: /unknown action/i.test(error.message) ? 'cliTerminalOldHost' : 'cliTerminalFailed' })
      }
    }
    void load()
    return () => { cancelled = true; clearTimeout(timer) }
  }, [sessionId, vendor, route, runtime, retry])

  const tabs = saved?.tabs ?? []
  const activeTab = tabs.find(item => item.id === saved?.activeId) ?? tabs[0] ?? null

  const selectTab = useCallback((tabId) => {
    const current = nativeTerminalStore.getTabs(sessionId)
    if (!current) return
    nativeTerminalStore.setTabs(sessionId, { ...current, activeId: tabId })
  }, [sessionId])

  const handleRestartCli = useCallback(() => {
    if (!sessionId || !vendor) return
    const current = nativeTerminalStore.getTabs(sessionId) ?? { activeId: null, tabs: [] }
    const previous = current.tabs.find(item => item.kind === 'cli' && item.route === route &&
      item.nativeId === target?.nativeId && item.messageId === target?.messageId)
    if (previous) {
      void runtime.closeTerminal(sessionId, previous.terminalId)
      nativeTerminalStore.setTabs(sessionId, { activeId: null, tabs: current.tabs.filter(item => item !== previous) })
    }
    setTarget(null)
    setRetry(value => value + 1)
  }, [sessionId, vendor, route, target, runtime])

  const handleNewShell = useCallback(() => {
    if (!sessionId) return
    const current = nativeTerminalStore.getTabs(sessionId) ?? { activeId: null, tabs: [] }
    const shellCount = current.tabs.filter((item) => item.kind === 'shell').length
    const freshId = runtime.newTerminalId()
    const shellTab = {
      id: freshId,
      terminalId: freshId,
      kind: 'shell',
      vendor: null,
      route: null,
      label: shellCount === 0 ? t('cliTerminalShell') : `${t('cliTerminalShell')} ${shellCount + 1}`,
    }
    nativeTerminalStore.setTabs(sessionId, {
      activeId: shellTab.id,
      tabs: [...current.tabs.slice(-7), shellTab],
    })
  }, [sessionId, runtime, t])

  const handleCloseTab = useCallback((tabId, ev) => {
    ev.stopPropagation()
    const current = nativeTerminalStore.getTabs(sessionId)
    if (!current) return
    const target = current.tabs.find((item) => item.id === tabId)
    if (!target) return
    void runtime.closeTerminal(sessionId, target.terminalId)
    const remaining = current.tabs.filter((item) => item.id !== tabId)
    if (remaining.length === 0) {
      // Closing the last tab switches back to Chat cleanly and clears stored tabs.
      nativeTerminalStore.setTabs(sessionId, null)
      nativeTerminalStore.setActive(sessionId, false)
      return
    }
    const nextActive = current.activeId === tabId ? remaining[remaining.length - 1].id : current.activeId
    nativeTerminalStore.setTabs(sessionId, { activeId: nextActive, tabs: remaining })
  }, [sessionId, runtime])

  // A blank session can have no header utilities. Keep an exit inside the
  // pane even while resolution is pending or the terminal service is down.
  const backToChat = h('button', {
    key: 'back',
    type: 'button',
    className: 'clib-term-action',
    title: t('cliTerminalExitTip'),
    onClick: () => nativeTerminalStore.setActive(sessionId, false),
  }, t('cliTerminalBack'))

  if (!target || target.error) {
    return h('section', { className: 'clib-term-pane', 'data-conversation-region': 'terminal' },
      h('div', { className: 'clib-term-empty', role: 'status' }, [
        h('span', { key: 'status' }, t(target?.error ?? 'cliTerminalConnecting')),
        backToChat,
        target?.error && target.error !== 'cliTerminalBusy'
          ? h('button', { key: 'retry', type: 'button', className: 'clib-term-action',
            onClick: () => setRetry(value => value + 1) }, t('cliTerminalReconnect'))
          : null,
      ]))
  }
  const shortCwd = cwdBasename(cwd)

  return h('section', {
    className: 'clib-term-pane',
    'data-conversation-region': 'terminal',
    onKeyDown: (e) => { e.stopPropagation() },
  }, [
    h('div', { className: 'clib-term-bar', key: 'bar' }, [
      backToChat,
      h('div', { className: 'clib-term-tabs', role: 'tablist', key: 'tabs' }, tabs.map((tab) => {
        const isCurrent = tab.id === activeTab?.id
        return h('div', {
          key: tab.id,
          role: 'tab',
          tabIndex: 0,
          'aria-selected': isCurrent ? 'true' : 'false',
          className: isCurrent ? 'clib-term-tab clib-term-tab-active' : 'clib-term-tab',
          onClick: () => selectTab(tab.id),
          onKeyDown: (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              selectTab(tab.id)
            }
          },
        }, [
          h('span', { className: 'clib-term-tab-dot', 'data-kind': tab.kind, key: 'dot' }),
          h('span', { className: 'clib-term-tab-label', key: 'label' }, tab.label),
          tabs.length > 1 || tab.kind === 'shell'
            ? h('button', {
              key: 'close',
              type: 'button',
              className: 'clib-term-tab-close',
              'aria-label': t('cliTerminalCloseTab'),
              title: t('cliTerminalCloseTab'),
              onClick: (e) => handleCloseTab(tab.id, e),
            }, '×')
            : null,
        ])
      })),
      h('div', { className: 'clib-term-tools', key: 'tools' }, [
        shortCwd
          ? h('span', { className: 'clib-term-cwd', title: cwd, key: 'cwd' }, shortCwd)
          : null,
        h('button', {
          key: 'restart',
          type: 'button',
          className: 'clib-term-tool-btn',
          title: t('cliTerminalRestartTip', { cli: vendorDisplayName(vendor) }),
          onMouseDown: (e) => { e.preventDefault() },
          onClick: handleRestartCli,
        }, [
          h(RestartIcon, { key: 'icon', size: 13 }),
          h('span', { key: 'label' }, t('cliTerminalRestart')),
        ]),
        h('button', {
          key: 'new-shell',
          type: 'button',
          className: 'clib-term-tool-btn',
          title: t('cliTerminalNewShellTip'),
          onMouseDown: (e) => { e.preventDefault() },
          onClick: handleNewShell,
        }, [
          h(PlusIcon, { key: 'icon', size: 13 }),
          h('span', { key: 'label' }, t('cliTerminalNewShell')),
        ]),
      ]),
    ]),
    activeTab
      ? h(ActiveTerminalView, {
        key: `${sessionId}:${activeTab.terminalId}`,
        sessionId,
        tab: activeTab,
        binPath: activeTab.route === route ? target.binPath : undefined,
        cwd: target.cwd || cwd,
        runtime,
        useTheme,
        onRestartCli: handleRestartCli,
        onNewShell: handleNewShell,
        t,
      })
      : null,
  ])
}

/**
 * HOC registered on `conversation.hero.frame`.
 * Wraps the Conversation scroll body in both Hero and Active phases:
 * - When terminal mode is OFF, renders `display: contents` so Chat layout/scrolling is 100% untouched.
 * - When terminal mode is ON, hides the Chat scroll body (`display: none`, keeping DOM/scroll/draft intact)
 *   and displays the full-area native terminal pane in its place.
 * - On blank (Hero) sessions, portals the persistent top-right toggle button into the header so the button
 *   position never jumps between blank and active sessions.
 */
export function NativeTerminalFrame({
  hero,
  children,
  subscribeModelDir,
  getDirectory,
  runtime,
  ctx,
  useSessions,
  useWorkspaces,
  useTheme,
  t,
}) {
  useNativeTerminalStore()
  const frameRef = useRef(null)
  const [hostMeta, setHostMeta] = useState({ sessionId: '', variant: 'main', phase: '' })

  useLayoutEffect(() => {
    const node = frameRef.current
    if (!node) return undefined
    const contentEl = node.closest('[data-conversation-content]')
    if (!contentEl) return undefined

    const read = () => {
      const nextSessionId = contentEl.getAttribute('data-conversation-session') || ''
      const nextVariant = contentEl.getAttribute('data-conversation-variant') || 'main'
      const nextPhase = contentEl.getAttribute('data-content-phase') || ''
      setHostMeta((prev) => (
        prev.sessionId === nextSessionId && prev.variant === nextVariant && prev.phase === nextPhase
          ? prev
          : { sessionId: nextSessionId, variant: nextVariant, phase: nextPhase }
      ))
    }

    read()
    const observer = new MutationObserver(read)
    observer.observe(contentEl, {
      attributes: true,
      attributeFilter: ['data-conversation-session', 'data-conversation-variant', 'data-content-phase'],
    })
    return () => { observer.disconnect() }
  }, [])

  const sessionId = hostMeta.sessionId
  const isMain = hostMeta.variant !== 'embedded'
  const selection = useSessionModelSelection(sessionId, subscribeModelDir, getDirectory, undefined)
  const fallbackRoute = useFallbackModelRoute(selection?.provider ? null : sessionId, ctx)
  const route = selection?.provider ?? fallbackRoute ?? null
  const isSubagent = useIsSubagent(sessionId, undefined, useSessions)
  const vendor = vendorOf(route)
  const cwd = useSessionCwd(sessionId, useSessions, useWorkspaces, ctx)

  const eligible = Boolean(isMain && sessionId && !isSubagent && vendor)
  const showTerminal = eligible && nativeTerminalStore.isActive(sessionId)
  const isBlankPhase = hero === true || hostMeta.phase === 'hero'

  return h('div', {
    ref: frameRef,
    className: showTerminal ? 'clib-hero-frame clib-hero-frame-terminal' : 'clib-hero-frame',
  }, [
    h('div', {
      key: 'chat',
      className: showTerminal ? 'clib-hero-chat-hidden' : 'clib-hero-chat-slot',
    }, children),
    showTerminal
      ? h(NativeTerminalPane, {
        key: `term:${sessionId}:${route}`,
        sessionId,
        route,
        vendor,
        cwd,
        runtime,
        useTheme,
        t,
      })
      : null,
    eligible && isBlankPhase
      ? h(NativeTerminalBlankHeaderPortal, {
        key: `blank-hdr:${sessionId}`,
        frameRef,
        sessionId,
        subscribeModelDir,
        getDirectory,
        useSessions,
        ctx,
        t,
      })
      : null,
  ])
}
