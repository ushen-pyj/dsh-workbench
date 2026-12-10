import { React, ReactDOM, h } from '../../../../../shared/client/react.js'
import {
  effectiveHostStatus,
  isHostConnecting,
  setSharedState,
  useSharedState,
  workspaceKey,
  workspacesForHost,
} from '../api.js'
import { colorForHost } from '../features/icon-styler.js'
import { FolderSvg, SpinnerSvg, SshIcon } from './icons.js'

const PORTAL_ATTR = 'data-sshb-sidebar-root'

function ChevronSvg({ expanded }) {
  return h('svg', {
    className: 'sshb-sb-caret',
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

function SshSidebarSection({ openSshWorkspace, openSshSession, newSshSession, onWorkspaceContextMenu, t }) {
  const store = useSharedState()
  const data = store.data
  const visibleHosts = (data?.hosts ?? []).filter((item) => !item.hidden)
  const showBadge = data?.settings?.showHostBadge !== false

  const items = React.useMemo(() => {
    const out = []
    const hostIds = new Set(visibleHosts.map((item) => item.id))
    for (const key of Object.keys(data?.sshWorkspaces ?? {})) hostIds.add(key)
    for (const key of Object.keys(store.guestLiveByHost ?? {})) hostIds.add(key)

    for (const hostId of hostIds) {
      const hostInfo = (data?.hosts ?? []).find((item) => item.id === hostId)
      if (hostInfo?.hidden) continue
      const label = hostInfo?.label || hostId
      const status = effectiveHostStatus(hostInfo, store.connectingByHost?.[hostId])
      const hostBusy = isHostConnecting(store, hostInfo, hostId)
      const hostError = !hostBusy
        ? (store.connectErrorByHost?.[hostId] || (status === 'error' ? (hostInfo?.hostState?.lastError || t('hostError')) : null))
        : null
      const wsList = workspacesForHost(store, hostId)
      for (const ws of wsList) {
        out.push({
          key: workspaceKey(hostId, ws.path),
          hostId,
          hostLabel: label,
          hostRunning: !hostBusy && status === 'running',
          hostBusy,
          hostError,
          hostStatus: status,
          color: colorForHost(data, hostId),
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
    visibleHosts,
    store.guestLiveByHost,
    store.connectingByHost,
    store.connectErrorByHost,
    store.warmingFrameByHost,
    store.readyFrameKeyByHost,
    store.frameTickByHost,
    t,
  ])

  if (items.length === 0) return null

  const anyConnecting = items.some((item) => item.hostBusy)
  const anyDeploying = items.some((item) => item.hostBusy && item.hostStatus === 'deploying')

  const toggleExpand = (key) => {
    setSharedState((prev) => ({
      expandedWorkspaces: {
        ...prev.expandedWorkspaces,
        [key]: prev.expandedWorkspaces?.[key] === false,
      },
    }))
  }

  return h('div', { className: 'sshb-sb-section' }, [
    h('div', { key: 'head', className: 'sshb-sb-head' }, [
      h('span', { key: 'lbl', className: 'sshb-sb-head-label' }, [
        h(SshIcon, { key: 'ic', size: 13 }),
        h('span', { key: 'tx' }, t('sbHeading')),
      ]),
      anyConnecting
        ? h('span', { key: 'conn', className: 'sshb-sb-head-status', 'aria-live': 'polite' }, [
          h(SpinnerSvg, { key: 'sp', size: 11, className: 'sshb-sb-spinner' }),
          h('span', { key: 'tx' }, anyDeploying ? t('hostDeploying') : t('sbConnecting')),
        ])
        : null,
    ]),

    h('div', { key: 'list', className: 'sshb-sb-list' }, items.map((item) => {
      const expanded = store.expandedWorkspaces?.[item.key] !== false
      const isWorkspaceActive = !item.hostBusy
        && store.sshPanelActive
        && store.activeTarget?.hostId === item.hostId
        && ((item.workspaceId !== null && store.activeTarget?.workspaceId === item.workspaceId)
          || store.activeTarget?.path === item.path)
      const hasRunning = !item.hostBusy && item.hostRunning && item.sessions.some((s) => s.running)
      const busyLabel = item.hostStatus === 'deploying' ? t('hostDeploying') : t('sbConnecting')

      return h('div', {
        key: item.key,
        className: 'sshb-sb-ws-group',
        'data-busy': String(item.hostBusy),
      }, [
        h('div', {
          key: 'row',
          className: 'sshb-sb-ws-row',
          'data-active': String(isWorkspaceActive && !store.activeTarget?.sessionId),
          'data-busy': String(item.hostBusy),
          'aria-disabled': item.hostBusy ? 'true' : undefined,
          'aria-busy': item.hostBusy ? 'true' : undefined,
          title: item.hostBusy ? `${item.hostLabel}:${item.path} · ${busyLabel}` : `${item.hostLabel}:${item.path}`,
          onClick: (e) => {
            if (item.hostBusy) {
              e?.preventDefault?.()
              e?.stopPropagation?.()
              return
            }
            setSharedState((prev) => ({
              expandedWorkspaces: { ...prev.expandedWorkspaces, [item.key]: true },
            }))
            openSshWorkspace(item.hostId, { workspaceId: item.workspaceId, path: item.path })
          },
          onContextMenu: (e) => {
            if (item.hostBusy) {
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
            className: 'sshb-sb-caret-btn',
            disabled: item.hostBusy,
            'aria-label': expanded ? t('collapseDetails') : t('expandDetails'),
            onClick: (e) => {
              e?.stopPropagation?.()
              if (item.hostBusy) return
              toggleExpand(item.key)
            },
          }, [h(ChevronSvg, { key: 'c', expanded })]),
          h('span', { key: 'ic', className: 'sshb-sb-folder', style: { color: item.color } }, [
            h(FolderSvg, { key: 'f', size: 15, color: item.color }),
          ]),
          h('span', { key: 'nm', className: 'sshb-sb-title' }, item.title),
          showBadge
            ? h('span', {
              key: 'bg',
              className: 'sshb-sb-badge',
              style: {
                color: item.color,
                background: `color-mix(in srgb, ${item.color} 14%, transparent)`,
                borderColor: `color-mix(in srgb, ${item.color} 32%, transparent)`,
              },
            }, item.hostLabel)
            : null,
          item.hostBusy
            ? h('span', {
              key: 'busy',
              className: 'sshb-sb-busy',
              title: busyLabel,
              role: 'status',
              'aria-label': busyLabel,
            }, [
              h(SpinnerSvg, { key: 'sp', size: 13, className: 'sshb-sb-spinner' }),
            ])
            : hasRunning
              ? h('span', { key: 'run', className: 'sshb-sb-pulse', title: t('hostRunning') })
              : item.hostRunning
                ? h('span', { key: 'on', className: 'sshb-sb-live-dot', title: t('hostRunning') })
                : item.hostError
                  ? h('span', { key: 'err', className: 'sshb-sb-error-dot', title: item.hostError })
                  : null,
          !item.hostBusy
            ? h('span', { key: 'acts', className: 'sshb-sb-actions' }, [
              h('button', {
                key: 'new',
                type: 'button',
                className: 'sshb-sb-icon-btn',
                title: t('sbNewSession'),
                'aria-label': t('sbNewSession'),
                onClick: (e) => {
                  e.stopPropagation()
                  newSshSession(item.hostId, { workspaceId: item.workspaceId, path: item.path })
                },
              }, [h(PlusSvg, { key: 'p' })]),
            ])
            : null,
        ]),

        expanded && item.sessions.length > 0
          ? h('div', { key: 'sess', className: 'sshb-sb-sessions' }, item.sessions.map((sess) => {
            const isSessionActive = !item.hostBusy
              && store.sshPanelActive
              && store.activeTarget?.hostId === item.hostId
              && store.activeTarget?.sessionId === sess.sessionId
            const label = sess.title && sess.title.trim() !== '' ? sess.title : t('sbUntitledSession')
            return h('button', {
              key: sess.sessionId,
              type: 'button',
              className: 'sshb-sb-sess-row',
              disabled: item.hostBusy,
              'data-active': String(isSessionActive),
              'data-busy': String(item.hostBusy),
              'aria-disabled': item.hostBusy ? 'true' : undefined,
              title: item.hostBusy ? `${label} · ${busyLabel}` : label,
              onClick: (e) => {
                if (item.hostBusy) {
                  e?.preventDefault?.()
                  return
                }
                openSshSession(item.hostId, {
                  workspaceId: item.workspaceId,
                  path: item.path,
                  sessionId: sess.sessionId,
                })
              },
            }, [
              !item.hostBusy && item.hostRunning && sess.running
                ? h('span', { key: 'p', className: 'sshb-sb-pulse' })
                : null,
              h('span', { key: 't', className: 'sshb-sb-sess-title' }, label),
            ])
          }))
          : null,
      ])
    })),
  ])
}

/**
 * Portals `SshSidebarSection` into DSH's native left sidebar scroll area
 * (`[class*="regionArea"]`) cleanly alongside native & WSL workspaces.
 */
export function SshSidebarPortal(props) {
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
        existing.className = 'sshb-sb-portal-host'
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
  return ReactDOM.createPortal(h(SshSidebarSection, props), mountNode)
}
