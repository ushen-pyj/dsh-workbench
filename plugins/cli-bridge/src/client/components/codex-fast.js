import { React, h } from '../../../../../shared/client/react.js'
import {
  ensureFastModeLoaded,
  formatFastModeDesc,
  isCodexFastRoute,
  setFastModeForRoute,
  useFastModeStore,
} from '../stores/fast-mode.js'

export function BoltIcon({ active, size = 14 }) {
  return h('svg', {
    className: 'clib-bolt',
    'data-active': active ? 'true' : 'false',
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    'aria-hidden': true,
    focusable: 'false',
  }, h('path', {
    d: 'M9.2 1.4 3.4 8.8h4.1l-.7 5.8 5.8-7.4H8.5l.7-5.8Z',
    fill: active ? 'currentColor' : 'none',
    stroke: 'currentColor',
    strokeWidth: 1.35,
    strokeLinejoin: 'round',
    strokeLinecap: 'round',
  }))
}

export function FastModeSwitch({ checked, disabled, label, onToggle }) {
  return h('button', {
    type: 'button',
    role: 'switch',
    className: 'clib-switch',
    'aria-checked': checked ? 'true' : 'false',
    'aria-label': label,
    disabled,
    onClick: () => { if (!disabled) onToggle(!checked) },
  }, h('span', { className: 'clib-switch-thumb', 'aria-hidden': true }))
}

/** Resolve the Session's active `{ provider, model }` from the shared model directory or projection. */
export function useSessionModelSelection(sessionId, subscribeModelDir, getDirectory, useProjection) {
  const dirVersion = React.useSyncExternalStore(
    subscribeModelDir ?? (() => () => {}),
    () => (typeof getDirectory === 'function' && typeof sessionId === 'string' && sessionId !== ''
      ? (getDirectory(sessionId)?.store ?? null)
      : null),
    () => null,
  )
  const store = dirVersion
  const subscribe = React.useCallback((listener) => {
    if (store === null || typeof store.subscribe !== 'function') return () => {}
    return store.subscribe(listener)
  }, [store])
  const getSnapshot = React.useCallback(() => {
    if (store === null || typeof store.getSnapshot !== 'function') return null
    return store.getSnapshot()
  }, [store])
  const dirState = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  let projected
  try {
    projected = typeof useProjection === 'function' ? useProjection('modelSelection') : undefined
  } catch {
    projected = undefined
  }
  return dirState?.current ?? projected?.next ?? null
}

/** Resolve fast-mode availability, enabled flag, and localized speed caption for the active model. */
export function resolveFastInfo(selection, fastState, t) {
  if (selection === null || selection === undefined) return null
  const route = typeof selection.provider === 'string' ? selection.provider : ''
  if (route === '') return null
  const entry = fastState.byRoute[route]
  const supported = entry?.supported === true || isCodexFastRoute(route)
  if (!supported) return null
  const modelId = typeof selection.model === 'string' ? selection.model : ''
  const tier = entry?.models?.[modelId]
  // Explicit `null` means this specific model does not advertise a fast tier.
  if (tier === null) return null
  const fallbackTier = tier ?? Object.values(entry?.models ?? {}).find((v) => v !== null && typeof v === 'object') ?? null
  const enabled = entry?.enabled === true
  const pending = fastState.pending[route] === true
  const desc = formatFastModeDesc(fallbackTier?.description ?? null, t)
  return { route, enabled, pending, desc }
}

export function CodexFastComposerButton({ sessionId, subscribeModelDir, getDirectory, useProjection, useSession, useSessions, t }) {
  const fastState = useFastModeStore()
  const selection = useSessionModelSelection(sessionId, subscribeModelDir, getDirectory, useProjection)
  let isSubagent = false
  try {
    if (typeof useSession === 'function' && useSession((s) => s?.subagent !== null)) isSubagent = true
    if (typeof useSessions === 'function' && useSessions((s) => s?.byId?.[sessionId]?.origin === 'subagent')) isSubagent = true
  } catch {
    /* ignore */
  }
  const info = isSubagent ? null : resolveFastInfo(selection, fastState, t)
  React.useEffect(() => {
    if (info !== null) ensureFastModeLoaded()
  }, [info !== null])
  if (info === null) return null
  const tip = t(info.enabled ? 'fastModeOnTip' : 'fastModeOffTip', { desc: info.desc })
  return h('button', {
    type: 'button',
    className: 'clib-fast-chip',
    'data-active': info.enabled ? 'true' : 'false',
    'aria-pressed': info.enabled ? 'true' : 'false',
    'aria-label': tip,
    title: tip,
    disabled: info.pending,
    onMouseDown: (event) => { event.preventDefault() },
    onClick: () => { void setFastModeForRoute(info.route, !info.enabled) },
  }, [
    h(BoltIcon, { key: 'icon', active: info.enabled, size: 13 }),
    h('span', { key: 'label' }, t('fastModeShort')),
  ])
}

export function CodexFastMenuOption({ sessionId, subscribeModelDir, getDirectory, useProjection, useSession, useSessions, locked, reportFailure, t }) {
  const fastState = useFastModeStore()
  const selection = useSessionModelSelection(sessionId, subscribeModelDir, getDirectory, useProjection)
  let isSubagent = false
  try {
    if (typeof useSession === 'function' && useSession((s) => s?.subagent !== null)) isSubagent = true
    if (typeof useSessions === 'function' && useSessions((s) => s?.byId?.[sessionId]?.origin === 'subagent')) isSubagent = true
  } catch {
    /* ignore */
  }
  const info = isSubagent ? null : resolveFastInfo(selection, fastState, t)
  React.useEffect(() => {
    if (info !== null) ensureFastModeLoaded()
  }, [info !== null])
  if (info === null) return null
  const disabled = locked === true || info.pending
  const onToggle = (next) => {
    void setFastModeForRoute(info.route, next).then((res) => {
      if (!res.ok && typeof reportFailure === 'function') {
        reportFailure(t('fastModeFailed', { error: res.error || t('saveFailed') }))
      }
    })
  }
  return h('div', { className: 'clib-fast-menu-row' }, [
    h('div', { className: 'clib-fast-menu-copy', key: 'copy' }, [
      h(BoltIcon, { key: 'icon', active: info.enabled, size: 14 }),
      h('div', { className: 'clib-fast-menu-text', key: 'text' }, [
        h('span', { className: 'clib-fast-menu-label', key: 'l' }, t('fastModeLabel')),
        h('span', { className: 'clib-fast-menu-desc', key: 'd' }, info.desc),
      ]),
    ]),
    h(FastModeSwitch, {
      key: 'switch',
      checked: info.enabled,
      disabled,
      label: t('fastModeLabel'),
      onToggle,
    }),
  ])
}
