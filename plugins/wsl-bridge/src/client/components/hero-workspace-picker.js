import { React, ReactDOM, h } from '../../../../../shared/client/react.js'
import { useRemoteProviders } from '../../../../../shared/client/remote-registry.js'
import { isDistroConnecting, refreshState, useSharedState, workspaceKey, workspacesForDistro } from '../api.js'
import { colorForDistro } from '../features/icon-styler.js'
import CSS from '../styles/wsl-bridge.css'
import { WslDirectoryFlow } from './directory-flow.js'
import { FolderSvg, SpinnerSvg } from './icons.js'

const DEFAULT_WORKSPACE_DIRECTORY = 'default-workspace'

function CheckSvg() {
  return h('svg', {
    className: 'wslb-menu-check',
    width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none',
    stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
  }, [
    h('path', { key: 'p', d: 'M3.2 8.4L6.4 11.6L12.8 4.8' }),
  ])
}

function PlusSvg() {
  return h('svg', {
    width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none',
    stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round',
  }, [
    h('path', { key: 'p', d: 'M8 3.2v9.6M3.2 8h9.6' }),
  ])
}

/**
 * Compute distinguishing trailing path suffixes for workspaces that share the
 * same display title (mirrors DSH's native `WorkspacePicker` disambiguation).
 */
function distinguishingSuffixes(rows) {
  const counts = new Map()
  for (const row of rows) counts.set(row.title, (counts.get(row.title) ?? 0) + 1)
  const suffixes = new Map()
  for (const row of rows) {
    if ((counts.get(row.title) ?? 0) <= 1 || !row.path) continue
    const parts = String(row.path).replace(/\\/g, '/').split('/').filter(Boolean)
    if (parts.length >= 2) {
      suffixes.set(row.id, parts.slice(-2, -1)[0])
    }
  }
  return suffixes
}

function useNativeWorkspaces(context) {
  const listStore = context?.workspaces?.list
  const [snap, setSnap] = React.useState(() => (
    listStore?.getSnapshot?.() ?? { phase: 'ready', items: [] }
  ))

  React.useEffect(() => {
    if (listStore == null) return undefined
    const sync = () => {
      try {
        const next = listStore.getSnapshot?.()
        if (next != null) setSnap(next)
      } catch { /* ignore */ }
    }
    sync()
    const unsub = listStore.subscribe?.(sync)
    return () => {
      if (typeof unsub === 'function') unsub()
    }
  }, [listStore])

  return snap
}

/**
 * Shadows DSH's `conversation.hero.workspace` single slot so the new-session
 * workspace dropdown lets users pick BOTH Windows workspaces and native WSL
 * workspaces (plus "+ Add workspace…") directly from the hero screen.
 */
export function WslHeroWorkspacePicker({
  context,
  open,
  anchorRef,
  selectedId,
  onPick,
  onClose,
  nativePick,
  openWslWorkspace,
  newWslSession,
  t,
}) {
  const store = useSharedState()
  const data = store.data
  const showBadge = data?.settings?.showDistroBadge !== false
  const wsSnap = useNativeWorkspaces(context)
  const providers = useRemoteProviders()
  const extraProviders = providers.filter((p) => p.id !== 'wsl' && typeof p.getHeroItems === 'function')
  const menuRef = React.useRef(null)
  const [pos, setPos] = React.useState(null)
  const [flowOpen, setFlowOpen] = React.useState(false)
  const [pickingFolder, setPickingFolder] = React.useState(false)
  const [adoptError, setAdoptError] = React.useState(null)

  const defaultName = t('heroDefaultWorkspace')

  const winItems = React.useMemo(() => {
    const raw = Array.isArray(wsSnap?.items) ? wsSnap.items : []
    const rows = raw.map((ws) => ({
      id: ws.workspaceId,
      title: ws.title === DEFAULT_WORKSPACE_DIRECTORY ? defaultName : (ws.title || ws.path || defaultName),
      path: ws.path ?? '',
    }))
    const suffixes = distinguishingSuffixes(rows)
    return rows.map((row) => ({ ...row, suffix: suffixes.get(row.id) ?? null }))
  }, [wsSnap, defaultName])

  const wslItems = React.useMemo(() => {
    const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden)
    const distroNames = new Set(visibleDistros.map((d) => d.name))
    for (const key of Object.keys(data?.wslWorkspaces ?? {})) distroNames.add(key)
    for (const key of Object.keys(store.guestLiveByDistro ?? {})) distroNames.add(key)

    const out = []
    for (const distro of distroNames) {
      const distroInfo = (data?.distros ?? []).find((d) => d.name === distro)
      if (distroInfo?.hidden) continue
      const distroBusy = isDistroConnecting(store, distroInfo, distro)
      const wsList = workspacesForDistro(store, distro)
      for (const ws of wsList) {
        out.push({
          key: workspaceKey(distro, ws.path),
          distro,
          distroBusy,
          color: colorForDistro(data, distro),
          workspaceId: ws.workspaceId ?? null,
          path: ws.path,
          title: ws.title || ws.path,
        })
      }
    }
    return out
  }, [
    data,
    store.guestLiveByDistro,
    store.connectingByDistro,
    store.warmingFrameByDistro,
    store.readyFrameKeyByDistro,
    store.frameTickByDistro,
  ])

  // Position the popover directly under `anchorRef` (flipping above if near the bottom).
  const useLayout = React.useLayoutEffect ?? React.useEffect
  useLayout(() => {
    if (!open || typeof window === 'undefined') {
      setPos(null)
      return undefined
    }
    if (!store.loaded) void refreshState()
    const updatePosition = () => {
      const anchor = anchorRef?.current
      if (anchor == null || typeof anchor.getBoundingClientRect !== 'function') {
        setPos(null)
        return
      }
      const rect = anchor.getBoundingClientRect()
      const gap = 6
      const estWidth = Math.max(220, Math.min(340, rect.width + 60))
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - estWidth - 8))
      const spaceBelow = window.innerHeight - rect.bottom - gap - 12
      const spaceAbove = rect.top - gap - 12
      if (spaceBelow < 180 && spaceAbove > spaceBelow) {
        setPos({ left, bottom: Math.max(8, window.innerHeight - rect.top + gap), maxHeight: Math.max(160, Math.min(360, spaceAbove)) })
      } else {
        setPos({ left, top: rect.bottom + gap, maxHeight: Math.max(160, Math.min(360, spaceBelow)) })
      }
    }
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, anchorRef])

  // Close on outside pointerdown or Escape key.
  React.useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined
    const onPointerDown = (e) => {
      const target = e.target
      if (menuRef.current != null && menuRef.current.contains(target)) return
      if (anchorRef?.current != null && anchorRef.current.contains(target)) return
      onClose?.()
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose?.()
      }
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [open, anchorRef, onClose])

  const openAddFlow = () => {
    setAdoptError(null)
    onClose?.()
    setFlowOpen(true)
  }

  const handlePickedWindowsPath = async (pickedPath) => {
    if (!pickedPath) return
    setPickingFolder(true)
    setAdoptError(null)
    try {
      const created = await context.workspaces.create({ path: pickedPath })
      setFlowOpen(false)
      if (created?.workspaceId) onPick?.(created.workspaceId)
    } catch (error) {
      setFlowOpen(false)
      setAdoptError(error instanceof Error ? error.message : String(error))
    } finally {
      setPickingFolder(false)
    }
  }

  const extraSections = extraProviders
    .map((prov) => ({
      id: prov.id,
      heading: prov.getSectionLabel?.() ?? prov.id,
      items: prov.getHeroItems?.() ?? [],
    }))
    .filter((sec) => sec.items.length > 0)

  const menuEl = open && pos !== null && typeof document !== 'undefined' && document.body != null
    ? ReactDOM.createPortal(
      h('div', {
        ref: menuRef,
        className: 'wslb-hero-menu',
        role: 'menu',
        style: {
          left: `${pos.left}px`,
          ...(pos.top !== undefined ? { top: `${pos.top}px` } : {}),
          ...(pos.bottom !== undefined ? { bottom: `${pos.bottom}px` } : {}),
        },
      }, [
        h('style', { key: 'css' }, CSS),
        h('div', {
          key: 'scroll',
          className: 'wslb-hero-menu-list',
          style: { maxHeight: `${pos.maxHeight}px` },
        }, [
          ...winItems.map((ws) => {
            const isSelected = ws.id === selectedId
            return h('button', {
              key: `win:${ws.id}`,
              type: 'button',
              role: 'menuitem',
              className: 'wslb-hero-menu-item',
              'data-selected': String(isSelected),
              title: ws.path || ws.title,
              disabled: pickingFolder,
              onClick: () => {
                onPick?.(ws.id)
              },
            }, [
              h('span', { key: 'ic', className: 'wslb-hero-menu-icon' }, [
                h(FolderSvg, { key: 'f', size: 15 }),
              ]),
              h('span', { key: 'lb', className: 'wslb-hero-menu-label' }, [
                h('span', { key: 't', className: 'wslb-hero-menu-title' }, ws.title),
                ws.suffix ? h('span', { key: 's', className: 'wslb-hero-menu-suffix' }, ws.suffix) : null,
              ]),
              isSelected ? h(CheckSvg, { key: 'ck' }) : null,
            ])
          }),

          wslItems.length > 0 && winItems.length > 0
            ? h('div', { key: 'wsl-div', className: 'wslb-hero-menu-divider' })
            : null,

          wslItems.length > 0
            ? h('div', { key: 'wsl-sec', className: 'wslb-hero-menu-section' }, t('sbHeading'))
            : null,

          ...wslItems.map((item) => h('button', {
            key: `wsl:${item.key}`,
            type: 'button',
            role: 'menuitem',
            className: 'wslb-hero-menu-item',
            'data-busy': String(item.distroBusy),
            title: item.distroBusy ? `${item.distro}:${item.path} · ${t('sbConnecting')}` : `${item.distro}:${item.path}`,
            disabled: pickingFolder || item.distroBusy,
            onClick: () => {
              if (item.distroBusy) return
              onClose?.()
              newWslSession(item.distro, { workspaceId: item.workspaceId, path: item.path })
            },
          }, [
            h('span', { key: 'ic', className: 'wslb-hero-menu-icon', style: { color: item.color } }, [
              h(FolderSvg, { key: 'f', size: 15, color: item.color }),
            ]),
            h('span', { key: 'lb', className: 'wslb-hero-menu-label' }, [
              h('span', { key: 't', className: 'wslb-hero-menu-title' }, item.title),
            ]),
            item.distroBusy
              ? h(SpinnerSvg, { key: 'sp', size: 12, className: 'wslb-sb-spinner' })
              : null,
            showBadge
              ? h('span', {
                key: 'bg',
                className: 'wslb-sb-badge',
                style: {
                  color: item.color,
                  background: `color-mix(in srgb, ${item.color} 14%, transparent)`,
                  borderColor: `color-mix(in srgb, ${item.color} 32%, transparent)`,
                },
              }, item.distro)
              : null,
          ])),

          ...extraSections.flatMap((sec) => [
            h('div', { key: `div-${sec.id}`, className: 'wslb-hero-menu-divider' }),
            h('div', { key: `sec-${sec.id}`, className: 'wslb-hero-menu-section' }, sec.heading),
            ...sec.items.map((item) => h('button', {
              key: `${sec.id}:${item.key}`,
              type: 'button',
              role: 'menuitem',
              className: 'wslb-hero-menu-item',
              'data-busy': String(Boolean(item.busy)),
              title: item.tooltip || item.path || item.title,
              disabled: pickingFolder || Boolean(item.busy),
              onClick: () => {
                if (item.busy) return
                onClose?.()
                item.onSelect?.()
              },
            }, [
              h('span', { key: 'ic', className: 'wslb-hero-menu-icon', style: { color: item.color } }, [
                h(FolderSvg, { key: 'f', size: 15, color: item.color }),
              ]),
              h('span', { key: 'lb', className: 'wslb-hero-menu-label' }, [
                h('span', { key: 't', className: 'wslb-hero-menu-title' }, item.title),
              ]),
              item.busy ? h(SpinnerSvg, { key: 'sp', size: 12, className: 'wslb-sb-spinner' }) : null,
              item.showBadge && item.badge
                ? h('span', {
                  key: 'bg',
                  className: 'wslb-sb-badge',
                  style: {
                    color: item.color,
                    background: `color-mix(in srgb, ${item.color} 14%, transparent)`,
                    borderColor: `color-mix(in srgb, ${item.color} 32%, transparent)`,
                  },
                }, item.badge)
                : null,
            ])),
          ]),
        ]),

        h('div', { key: 'foot-div', className: 'wslb-hero-menu-divider' }),
        h('button', {
          key: 'add',
          type: 'button',
          role: 'menuitem',
          className: 'wslb-hero-menu-item',
          disabled: pickingFolder,
          onClick: openAddFlow,
        }, [
          h('span', { key: 'ic', className: 'wslb-hero-menu-icon' }, [h(PlusSvg, { key: 'p' })]),
          h('span', { key: 'lb', className: 'wslb-hero-menu-label' }, [
            h('span', { key: 't', className: 'wslb-hero-menu-title' }, t('heroAddWorkspace')),
          ]),
        ]),
      ]),
      document.body,
    )
    : null

  const errorModal = adoptError !== null && typeof document !== 'undefined' && document.body != null
    ? ReactDOM.createPortal(
      h('div', { className: 'wslb-backdrop', onClick: () => setAdoptError(null) }, [
        h('style', { key: 'css' }, CSS),
        h('div', { className: 'wslb-modal', style: { maxWidth: '420px' }, onClick: (e) => e.stopPropagation() }, [
          h('div', { key: 'h', className: 'wslb-modal-head' }, [
            h('h3', { key: 't', className: 'wslb-modal-title' }, t('addTitle')),
          ]),
          h('div', { key: 'b', className: 'wslb-modal-body' }, [
            h('div', { key: 'e', className: 'wslb-error' }, adoptError),
          ]),
          h('div', { key: 'f', className: 'wslb-modal-foot' }, [
            h('button', { key: 'c', type: 'button', className: 'wslb-btn', onClick: () => setAdoptError(null) }, t('wslCancel')),
            h('button', { key: 'r', type: 'button', className: 'wslb-btn', 'data-primary': 'true', onClick: openAddFlow }, t('retry')),
          ]),
        ]),
      ]),
      document.body,
    )
    : null

  return h(React.Fragment, null, [
    menuEl,
    h(WslDirectoryFlow, {
      key: 'flow',
      open: flowOpen,
      busy: pickingFolder,
      nativePick,
      openWslWorkspace,
      t,
      onPicked: (pickedPath) => void handlePickedWindowsPath(pickedPath),
      onCancel: () => setFlowOpen(false),
      onError: (msg) => {
        setFlowOpen(false)
        setAdoptError(msg)
      },
    }),
    errorModal,
  ])
}
