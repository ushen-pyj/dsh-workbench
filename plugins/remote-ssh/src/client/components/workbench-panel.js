import { React, h } from '../../../../../shared/client/react.js'
import {
  api,
  bumpFrameTick,
  effectiveHostStatus,
  ensureHostMounted,
  refreshState,
  setHostConnectError,
  setHostConnecting,
  setSharedState,
  useSharedState,
} from '../api.js'
import CSS from '../styles/remote-ssh.css'
import { SpinnerSvg, SshIcon, SshLoader } from './icons.js'

/**
 * Main panel for Remote SSH workspaces (`main` slot, key = PANEL_ID).
 *
 * When the selected SSH host's remote Linux DSH Host is running, renders a
 * frameless full-bleed stage (`data-sshb-stage="true"`) over which `SshFramePool`
 * aligns the keep-alive embedded Linux DSH iframe with zero duplicate chrome.
 */
export function SshWorkbenchPanel({ t }) {
  const store = useSharedState()
  const data = store.data
  const visibleHosts = (data?.hosts ?? []).filter((item) => !item.hidden)
  const selectedId = store.selectedHost ?? visibleHosts[0]?.id ?? null
  const selected = visibleHosts.find((item) => item.id === selectedId) ?? visibleHosts[0] ?? null
  const [actionBusy, setActionBusy] = React.useState(false)
  const [actionError, setActionError] = React.useState(null)

  React.useEffect(() => {
    if (!store.loaded) void refreshState()
  }, [store.loaded])

  const activeHostId = selected?.id ?? selectedId
  const activeHostLabel = selected?.label || activeHostId || 'SSH'
  const pendingPhase = activeHostId ? (store.connectingByHost?.[activeHostId] ?? null) : null
  const hostStatus = effectiveHostStatus(selected, pendingPhase)

  React.useEffect(() => {
    if (hostStatus !== 'deploying' && hostStatus !== 'starting') return undefined
    const id = setInterval(() => {
      void refreshState()
    }, 1000)
    return () => clearInterval(id)
  }, [hostStatus])

  React.useEffect(() => {
    if (selected?.id && hostStatus === 'running') {
      ensureHostMounted(selected.id)
    }
  }, [selected?.id, hostStatus])

  const runHostAction = async (action, targetHostId) => {
    if (!targetHostId || actionBusy) return
    setActionBusy(true)
    setActionError(null)
    if (action === 'start-host' || action === 'setup-host') {
      const targetInfo = visibleHosts.find((item) => item.id === targetHostId)
      const phase = action === 'setup-host' || (targetInfo?.probe && !targetInfo.probe.dshReady)
        ? 'deploying'
        : 'starting'
      setHostConnecting(targetHostId, phase)
    }
    try {
      const res = await api('POST', { action, hostId: targetHostId })
      if (res.state) setSharedState({ data: res.state })
      else await refreshState()
      if (res.ok === false && res.error) {
        setActionError(res.error)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      setActionError(message)
      setHostConnectError(targetHostId, message)
      await refreshState()
    } finally {
      if (action === 'start-host' || action === 'setup-host') {
        setHostConnecting(targetHostId, null)
      }
      setActionBusy(false)
    }
  }

  if (!store.loaded) {
    return h('div', { className: 'sshb-wb' }, [
      h('style', { key: 's' }, CSS),
      h('div', { className: 'sshb-wb-empty', key: 'l', 'data-state': 'loading' }, [
        h(SshLoader, { key: 'ld', size: 52, iconSize: 22 }),
        h('div', { key: 'tx', className: 'sshb-desc' }, t('readingHost')),
      ]),
    ])
  }

  if (visibleHosts.length === 0 || selected === null) {
    if (activeHostId && (pendingPhase === 'starting' || pendingPhase === 'deploying')) {
      return h('div', { className: 'sshb-wb' }, [
        h('style', { key: 's' }, CSS),
        h('div', { className: 'sshb-wb-empty', key: 'conn', 'data-state': pendingPhase }, [
          h(SshLoader, { key: 'ld', size: 56, iconSize: 24 }),
          h('h2', { key: 'h', className: 'sshb-title' }, pendingPhase === 'deploying'
            ? t('wbDeployingTitle', { host: activeHostLabel })
            : t('wbConnectingTitle', { host: activeHostLabel })),
          h('div', { key: 'hint', className: 'sshb-loading-status' }, [
            h(SpinnerSvg, { key: 'sp', size: 14 }),
            h('span', { key: 'tx' }, pendingPhase === 'deploying'
              ? t('wbDeployingHint', { host: activeHostLabel })
              : t('wbStartingHint', { host: activeHostLabel })),
          ]),
        ]),
      ])
    }
    return h('div', { className: 'sshb-wb' }, [
      h('style', { key: 's' }, CSS),
      h('div', { className: 'sshb-wb-empty', key: 'e' }, [
        h('div', { key: 'm', className: 'sshb-desc' }, t('wbNoHosts')),
        h('button', { key: 'r', type: 'button', className: 'sshb-btn', onClick: () => void refreshState() }, t('refresh')),
      ]),
    ])
  }

  const hostState = selected.hostState ?? { status: 'stopped', url: null, logs: [] }
  const probe = selected.probe ?? null
  const isConnecting = hostStatus === 'deploying' || hostStatus === 'starting'
  const connectError = store.connectErrorByHost?.[selected.id] ?? null

  if (hostState.status === 'running' && hostState.url) {
    return h('div', { className: 'sshb-wb' }, [
      h('style', { key: 's' }, CSS),
      h('div', {
        key: 'stage',
        className: 'sshb-stage',
        'data-sshb-stage': 'true',
        'data-host': selected.id,
      }, [
        h('div', { key: 'loading-bg', className: 'sshb-wb-empty', 'data-state': 'connecting' }, [
          h(SshLoader, { key: 'ld', size: 56, iconSize: 24 }),
          h('h2', { key: 'h', className: 'sshb-title' }, t('wbConnectingTitle', { host: activeHostLabel })),
          h('div', { key: 'tx', className: 'sshb-loading-status' }, [
            h(SpinnerSvg, { key: 'sp', size: 14 }),
            h('span', { key: 'st' }, t('wbConnectingHint', { host: activeHostLabel })),
          ]),
          h('div', { key: 'acts', className: 'sshb-row-right' }, [
            h('button', {
              key: 'reload', type: 'button', className: 'sshb-btn',
              onClick: () => bumpFrameTick(selected.id),
            }, t('wbReloadFrame')),
            h('button', {
              key: 'tab', type: 'button', className: 'sshb-btn',
              onClick: () => window.open(hostState.proxyPath || hostState.authUrl || hostState.url, '_blank', 'noopener'),
            }, t('btnOpenTab')),
          ]),
        ]),
      ]),
    ])
  }

  const displayError = isConnecting ? null : (actionError || connectError || hostState.lastError)
  return h('div', { className: 'sshb-wb' }, [
    h('style', { key: 's' }, CSS),
    h('div', { className: 'sshb-wb-empty', key: 'setup', 'data-state': hostStatus }, [
      isConnecting
        ? h(SshLoader, { key: 'ld', size: 56, iconSize: 24 })
        : h(SshIcon, { key: 'ic', size: 36 }),
      h('h2', { key: 'h', className: 'sshb-title' }, isConnecting
        ? (hostStatus === 'deploying'
          ? t('wbDeployingTitle', { host: activeHostLabel })
          : t('wbConnectingTitle', { host: activeHostLabel }))
        : t('wbSetupTitle', { host: activeHostLabel })),
      isConnecting
        ? h('div', { key: 'hint', className: 'sshb-loading-status' }, [
          h(SpinnerSvg, { key: 'sp', size: 14 }),
          h('span', { key: 'tx' }, hostStatus === 'deploying'
            ? t('wbDeployingHint', { host: activeHostLabel })
            : t('wbStartingHint', { host: activeHostLabel })),
        ])
        : h('p', { key: 'd', className: 'sshb-desc' }, t('wbSetupDesc', { host: activeHostLabel })),
      displayError
        ? h('div', { key: 'err', className: 'sshb-error', style: { width: '100%', textAlign: 'left' } }, displayError)
        : null,
      probe
        ? h('div', { key: 'meta', className: 'sshb-meta-grid', style: { width: '100%', textAlign: 'left' } }, [
          h('div', { key: 'n', className: 'sshb-meta-item' }, [
            h('span', { key: 'k', className: 'sshb-meta-k' }, t('envNode')),
            h('span', { key: 'v', className: 'sshb-meta-v' }, probe.nodeVersion || t('envMissing')),
          ]),
          h('div', { key: 'dsh', className: 'sshb-meta-item' }, [
            h('span', { key: 'k', className: 'sshb-meta-k' }, t('envDsh')),
            h('span', { key: 'v', className: 'sshb-meta-v' }, probe.dshReady ? (probe.dshVersion || t('envInstalled')) : t('envMissing')),
          ]),
          h('div', { key: 'cb', className: 'sshb-meta-item' }, [
            h('span', { key: 'k', className: 'sshb-meta-k' }, t('envCliBridge')),
            h('span', { key: 'v', className: 'sshb-meta-v' }, probe.hasCliBridge ? t('envInstalled') : t('envMissing')),
          ]),
          h('div', { key: 'clis', className: 'sshb-meta-item' }, [
            h('span', { key: 'k', className: 'sshb-meta-k' }, t('envClis')),
            h('span', { key: 'v', className: 'sshb-meta-v' }, probe.clis?.length ? probe.clis.map((c) => c.id).join(', ') : t('envNone')),
          ]),
        ])
        : null,
      isConnecting
        ? null
        : h('button', {
          key: 'go', type: 'button', className: 'sshb-btn', 'data-primary': 'true',
          disabled: actionBusy,
          onClick: () => void runHostAction('start-host', selected.id),
        }, probe?.dshReady ? t('btnStart') : t('wbDeployAndStart')),
      hostState.logs?.length > 0
        ? h('pre', { key: 'inline-logs', className: 'sshb-logs', style: { width: '100%', textAlign: 'left' } }, hostState.logs.join('\n'))
        : null,
    ]),
  ])
}
