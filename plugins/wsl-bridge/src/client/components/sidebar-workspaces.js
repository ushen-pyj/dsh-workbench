import { React, ReactDOM, h } from '../../../../../shared/client/react.js'
import {
  effectiveHostStatus,
  isDistroConnecting,
  refreshState,
  setSharedState,
  useSharedState,
  workspaceKey,
  workspacesForDistro,
} from '../api.js'
import { colorForDistro } from '../features/icon-styler.js'
import { FolderSvg, SpinnerSvg, WslIcon } from './icons.js'

const PORTAL_ATTR = 'data-wslb-sidebar-root'

function ChevronSvg({ expanded }) {
  return h('svg', {
    className: 'wslb-sb-caret',
    viewBox: '0 0 12 12',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    style: { transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)' },
  }, [
    h('path', { key: 'p', d: 'M4.2 2.5L7.8 6L4.2 9.5' }),
  ])
}

function PlusSvg() {
  return h('svg', {
    width: 13, height: 13, viewBox: '0 0 14 14', fill: 'none',
    stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round',
  }, [
    h('path', { key: 'a', d: 'M7 2.5v9M2.5 7h9' }),
  ])
}

function WslSidebarSection({ openWslWorkspace, openWslSession, newWslSession, onWorkspaceContextMenu, t }) {
  const store = useSharedState()
  const data = store.data
  const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden)
  const showBadge = data?.settings?.showDistroBadge !== false

  const items = React.useMemo(() => {
    const out = []
    const distroNames = new Set(visibleDistros.map((d) => d.name))
    for (const key of Object.keys(data?.wslWorkspaces ?? {})) distroNames.add(key)
    for (const key of Object.keys(store.guestLiveByDistro ?? {})) distroNames.add(key)

    for (const distro of distroNames) {
      const distroInfo = (data?.distros ?? []).find((d) => d.name === distro)
      if (distroInfo?.hidden) continue
      const status = effectiveHostStatus(distroInfo, store.connectingByDistro?.[distro])
      const distroBusy = isDistroConnecting(store, distroInfo, distro)
      const distroError = !distroBusy
        ? (store.connectErrorByDistro?.[distro] || (status === 'error' ? (distroInfo?.host?.lastError || t('hostError')) : null))
        : null
      const wsList = workspacesForDistro(store, distro)
      for (const ws of wsList) {
        out.push({
          key: workspaceKey(distro, ws.path),
          distro,
          distroRunning: !distroBusy && status === 'running',
          distroBusy,
          distroError,
          distroStatus: status,
          color: colorForDistro(data, distro),
          workspaceId: ws.workspaceId ?? null,
          path: ws.path,
          title: ws.title || ws.path,
          sessions: Array.isArray(ws.sessions) ? ws.sessions : [],
        })
      }
    }
    return out
  }, [
    data,
    visibleDistros,
    store.guestLiveByDistro,
    store.connectingByDistro,
    store.connectErrorByDistro,
    store.warmingFrameByDistro,
    store.readyFrameKeyByDistro,
    store.frameTickByDistro,
    t,
  ])

  const anyHostBusy = items.some((item) => (
    item.distroStatus === 'starting' || item.distroStatus === 'deploying' || item.distroStatus === 'updating'
  ))
  React.useEffect(() => {
    if (!anyHostBusy) return undefined
    const id = setInterval(() => { void refreshState() }, 1200)
    return () => clearInterval(id)
  }, [anyHostBusy])

  // Hide the WSL section until at least one WSL workspace has been added via the unified "Add workspace" flow.
  if (items.length === 0) return null

  const anyConnecting = items.some((item) => item.distroBusy)
  const anyUpdating = items.some((item) => item.distroBusy && item.distroStatus === 'updating')
  const anyDeploying = items.some((item) => item.distroBusy && item.distroStatus === 'deploying')
  const headBusyLabel = anyUpdating
    ? t('hostUpdating')
    : anyDeploying
      ? t('hostDeploying')
      : t('sbConnecting')

  const toggleExpand = (key) => {
    setSharedState((prev) => ({
      expandedWorkspaces: {
        ...prev.expandedWorkspaces,
        [key]: prev.expandedWorkspaces?.[key] === false,
      },
    }))
  }

  return h('div', { className: 'wslb-sb-section' }, [
    h('div', { key: 'head', className: 'wslb-sb-head' }, [
      h('span', { key: 'lbl', className: 'wslb-sb-head-label' }, [
        h(WslIcon, { key: 'ic', size: 13 }),
        h('span', { key: 'tx' }, t('sbHeading')),
      ]),
      anyConnecting
        ? h('span', { key: 'conn', className: 'wslb-sb-head-status', 'aria-live': 'polite' }, [
          h(SpinnerSvg, { key: 'sp', size: 11, className: 'wslb-sb-spinner' }),
          h('span', { key: 'tx' }, headBusyLabel),
        ])
        : null,
    ]),

    h('div', { key: 'list', className: 'wslb-sb-list' }, items.map((item) => {
        const expanded = store.expandedWorkspaces?.[item.key] !== false
        const isWorkspaceActive = !item.distroBusy
          && store.wslPanelActive
          && store.activeTarget?.distro === item.distro
          && ((item.workspaceId !== null && store.activeTarget?.workspaceId === item.workspaceId)
            || store.activeTarget?.path === item.path)
        const hasRunning = !item.distroBusy && item.distroRunning && item.sessions.some((s) => s.running)
        const busyLabel = item.distroStatus === 'updating'
          ? t('hostUpdating')
          : item.distroStatus === 'deploying'
            ? t('hostDeploying')
            : t('sbConnecting')

        return h('div', {
          key: item.key,
          className: 'wslb-sb-ws-group',
          'data-busy': String(item.distroBusy),
        }, [
          h('div', {
            key: 'row',
            className: 'wslb-sb-ws-row',
            'data-active': String(isWorkspaceActive && !store.activeTarget?.sessionId),
            'data-busy': String(item.distroBusy),
            'aria-disabled': item.distroBusy ? 'true' : undefined,
            'aria-busy': item.distroBusy ? 'true' : undefined,
            title: item.distroBusy ? `${item.distro}:${item.path} · ${busyLabel}` : `${item.distro}:${item.path}`,
            onClick: (e) => {
              if (item.distroBusy) {
                e?.preventDefault?.()
                e?.stopPropagation?.()
                return
              }
              setSharedState((prev) => ({
                expandedWorkspaces: { ...prev.expandedWorkspaces, [item.key]: true },
              }))
              openWslWorkspace(item.distro, { workspaceId: item.workspaceId, path: item.path })
            },
            onContextMenu: (e) => {
              if (item.distroBusy) {
                e?.preventDefault?.()
                e?.stopPropagation?.()
                return
              }
              if (typeof onWorkspaceContextMenu !== 'function') return
              e.preventDefault()
              e.stopPropagation()
              onWorkspaceContextMenu(item, { x: e.clientX, y: e.clientY })
            },
          }, [
            h('button', {
              key: 'car',
              type: 'button',
              className: 'wslb-sb-caret-btn',
              disabled: item.distroBusy,
              'aria-label': expanded ? t('collapseDetails') : t('expandDetails'),
              onClick: (e) => {
                e?.stopPropagation?.()
                if (item.distroBusy) return
                toggleExpand(item.key)
              },
            }, [h(ChevronSvg, { key: 'c', expanded })]),
            h('span', { key: 'ic', className: 'wslb-sb-folder', style: { color: item.color } }, [
              h(FolderSvg, { key: 'f', size: 15, color: item.color }),
            ]),
            h('span', { key: 'nm', className: 'wslb-sb-title' }, item.title),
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
            item.distroBusy
              ? h('span', {
                key: 'busy',
                className: 'wslb-sb-busy',
                title: busyLabel,
                role: 'status',
                'aria-label': busyLabel,
              }, [
                h(SpinnerSvg, { key: 'sp', size: 13, className: 'wslb-sb-spinner' }),
              ])
              : hasRunning
                ? h('span', { key: 'run', className: 'wslb-sb-pulse', title: t('hostRunning') })
                : item.distroRunning
                  ? h('span', { key: 'on', className: 'wslb-sb-live-dot', title: t('hostRunning') })
                  : item.distroError
                    ? h('span', { key: 'err', className: 'wslb-sb-error-dot', title: item.distroError })
                    : null,
            !item.distroBusy
              ? h('span', { key: 'acts', className: 'wslb-sb-actions' }, [
                h('button', {
                  key: 'new',
                  type: 'button',
                  className: 'wslb-sb-icon-btn',
                  title: t('sbNewSession'),
                  'aria-label': t('sbNewSession'),
                  onClick: (e) => {
                    e.stopPropagation()
                    newWslSession(item.distro, { workspaceId: item.workspaceId, path: item.path })
                  },
                }, [h(PlusSvg, { key: 'p' })]),
              ])
              : null,
          ]),

          expanded && item.sessions.length > 0
            ? h('div', { key: 'sess', className: 'wslb-sb-sessions' }, item.sessions.map((sess) => {
              const isSessionActive = !item.distroBusy
                && store.wslPanelActive
                && store.activeTarget?.distro === item.distro
                && store.activeTarget?.sessionId === sess.sessionId
              const label = sess.title && sess.title.trim() !== '' ? sess.title : t('sbUntitledSession')
              return h('button', {
                key: sess.sessionId,
                type: 'button',
                className: 'wslb-sb-sess-row',
                disabled: item.distroBusy,
                'data-active': String(isSessionActive),
                'data-busy': String(item.distroBusy),
                'aria-disabled': item.distroBusy ? 'true' : undefined,
                title: item.distroBusy ? `${label} · ${busyLabel}` : label,
                onClick: (e) => {
                  if (item.distroBusy) {
                    e?.preventDefault?.()
                    return
                  }
                  openWslSession(item.distro, {
                    workspaceId: item.workspaceId,
                    path: item.path,
                    sessionId: sess.sessionId,
                  })
                },
              }, [
                !item.distroBusy && item.distroRunning && sess.running
                  ? h('span', { key: 'p', className: 'wslb-sb-pulse' })
                  : null,
                h('span', { key: 't', className: 'wslb-sb-sess-title' }, label),
              ])
            }))
            : null,
        ])
      })),
  ])
}

/**
 * Portals `WslSidebarSection` cleanly into DSH's native left sidebar scroll area
 * (`[class*="regionArea"]`) without replacing or disrupting Windows `WorkspaceBrowser`.
 */
export function WslSidebarPortal(props) {
  const [mountNode, setMountNode] = React.useState(null)

  React.useEffect(() => {
    if (typeof document === 'undefined' || document.body == null) return undefined

    let hostEl = null

    const ensureMounted = () => {
      const regionArea = document.querySelector('[class*="regionArea"]')
      if (regionArea === null) {
        if (hostEl !== null) {
          hostEl = null
          setMountNode(null)
        }
        return
      }
      let existing = regionArea.querySelector(`[${PORTAL_ATTR}="true"]`)
      if (existing === null) {
        existing = document.createElement('div')
        existing.setAttribute(PORTAL_ATTR, 'true')
        existing.className = 'wslb-sb-portal-host'
        regionArea.appendChild(existing)
      }
      if (hostEl !== existing) {
        hostEl = existing
        setMountNode(existing)
      }
    }

    ensureMounted()
    const observer = typeof MutationObserver === 'function'
      ? new MutationObserver(ensureMounted)
      : null
    if (observer !== null) {
      observer.observe(document.body, { childList: true, subtree: true })
    }

    return () => {
      if (observer !== null) observer.disconnect()
      if (hostEl !== null && hostEl.parentNode !== null) {
        hostEl.parentNode.removeChild(hostEl)
      }
    }
  }, [])

  if (mountNode === null) return null
  return ReactDOM.createPortal(h(WslSidebarSection, props), mountNode)
}
