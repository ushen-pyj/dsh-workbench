import { React, h } from '../../../../../shared/client/react.js'
import {
  api,
  bumpFrameTick,
  effectiveHostStatus,
  ensureDistroMounted,
  inferStartPhase,
  refreshState,
  setDistroConnectError,
  setDistroConnecting,
  setSharedState,
  useSharedState,
} from '../api.js'
import CSS from '../styles/wsl-bridge.css'
import { SpinnerSvg, WslIcon, WslLoader } from './icons.js'

/**
 * Main panel for WSL workspaces (`main` slot, key = PANEL_ID).
 *
 * When the selected distro's Linux DSH Host is running, renders a frameless
 * full-bleed stage (`data-wslb-stage="true"`) over which `WslFramePool` aligns
 * the keep-alive embedded Linux DSH iframe with zero duplicate chrome.
 * When stopped / deploying / starting / error, renders a clean native status view.
 */
export function WslWorkbenchPanel({ t }) {
  const store = useSharedState()
  const data = store.data
  const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden)
  const selectedName = store.selectedDistro ?? visibleDistros[0]?.name ?? null
  const selected = visibleDistros.find((d) => d.name === selectedName) ?? visibleDistros[0] ?? null
  const [actionBusy, setActionBusy] = React.useState(false)
  const [actionError, setActionError] = React.useState(null)

  React.useEffect(() => {
    if (!store.loaded) void refreshState({ deep: true })
  }, [store.loaded])

  const activeDistroName = selected?.name ?? selectedName
  const pendingPhase = activeDistroName ? (store.connectingByDistro?.[activeDistroName] ?? null) : null
  const hostStatus = effectiveHostStatus(selected, pendingPhase)
  React.useEffect(() => {
    if (hostStatus !== 'deploying' && hostStatus !== 'updating' && hostStatus !== 'starting') return undefined
    const id = setInterval(() => {
      void refreshState()
    }, 1000)
    return () => clearInterval(id)
  }, [hostStatus])

  React.useEffect(() => {
    if (selected?.name && hostStatus === 'running') {
      ensureDistroMounted(selected.name)
    }
  }, [selected?.name, hostStatus])

  const runHostAction = async (action, targetDistro) => {
    if (!targetDistro || actionBusy) return
    setActionBusy(true)
    setActionError(null)
    if (action === 'start-host' || action === 'setup-host') {
      const targetInfo = visibleDistros.find((d) => d.name === targetDistro)
      const phase = action === 'setup-host' ? 'deploying' : inferStartPhase(targetInfo, data)
      setDistroConnecting(targetDistro, phase)
    }
    try {
      const res = await api('POST', { action, distro: targetDistro })
      if (res.state) setSharedState({ data: res.state })
      else await refreshState()
      if (res.ok === false && res.error) {
        setActionError(res.error)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      setActionError(message)
      setDistroConnectError(targetDistro, message)
      await refreshState()
    } finally {
      if (action === 'start-host' || action === 'setup-host') {
        setDistroConnecting(targetDistro, null)
      }
      setActionBusy(false)
    }
  }

  if (!store.loaded) {
    return h('div', { className: 'wslb-wb' }, [
      h('style', { key: 's' }, CSS),
      h('div', { className: 'wslb-wb-empty', key: 'l', 'data-state': 'loading' }, [
        h(WslLoader, { key: 'ld', size: 52, iconSize: 22 }),
        h('div', { key: 'tx', className: 'wslb-desc' }, t('readingHost')),
      ]),
    ])
  }

  if (visibleDistros.length === 0 || selected === null) {
    if (activeDistroName && (pendingPhase === 'starting' || pendingPhase === 'deploying' || pendingPhase === 'updating')) {
      return h('div', { className: 'wslb-wb' }, [
        h('style', { key: 's' }, CSS),
        h('div', { className: 'wslb-wb-empty', key: 'conn', 'data-state': pendingPhase }, [
          h(WslLoader, { key: 'ld', size: 56, iconSize: 24 }),
          h('h2', { key: 'h', className: 'wslb-title' }, pendingPhase === 'updating'
            ? t('wbUpdatingTitle', { distro: activeDistroName })
            : pendingPhase === 'deploying'
              ? t('wbDeployingTitle', { distro: activeDistroName })
              : t('wbConnectingTitle', { distro: activeDistroName })),
          h('div', { key: 'hint', className: 'wslb-loading-status' }, [
            h(SpinnerSvg, { key: 'sp', size: 14 }),
            h('span', { key: 'tx' }, pendingPhase === 'updating'
              ? t('wbUpdatingHint', { distro: activeDistroName })
              : pendingPhase === 'deploying'
                ? t('wbDeployingHint', { distro: activeDistroName })
                : t('wbStartingHint', { distro: activeDistroName })),
          ]),
        ]),
      ])
    }
    return h('div', { className: 'wslb-wb' }, [
      h('style', { key: 's' }, CSS),
      h('div', { className: 'wslb-wb-empty', key: 'e' }, [
        h('div', { key: 'm', className: 'wslb-desc' }, t('wbNoDistros')),
        h('button', { key: 'r', type: 'button', className: 'wslb-btn', onClick: () => void refreshState({ deep: true }) }, t('refresh')),
      ]),
    ])
  }

  const host = selected.host ?? { status: 'stopped', url: null, logs: [] }
  const probe = selected.probe ?? null
  const isConnecting = hostStatus === 'deploying' || hostStatus === 'updating' || hostStatus === 'starting'
  const connectError = store.connectErrorByDistro?.[selected.name] ?? null

  // Frameless full-bleed stage when running: WslFramePool positions the keep-alive iframe right over this element.
  if (host.status === 'running' && host.url) {
    return h('div', { className: 'wslb-wb' }, [
      h('style', { key: 's' }, CSS),
      h('div', {
        key: 'stage',
        className: 'wslb-stage',
        'data-wslb-stage': 'true',
        'data-distro': selected.name,
      }, [
        h('div', { key: 'loading-bg', className: 'wslb-wb-empty', 'data-state': 'connecting' }, [
          h(WslLoader, { key: 'ld', size: 56, iconSize: 24 }),
          h('h2', { key: 'h', className: 'wslb-title' }, t('wbConnectingTitle', { distro: selected.name })),
          h('div', { key: 'tx', className: 'wslb-loading-status' }, [
            h(SpinnerSvg, { key: 'sp', size: 14 }),
            h('span', { key: 'st' }, t('wbConnectingHint', { distro: selected.name })),
          ]),
          h('div', { key: 'acts', className: 'wslb-row-right' }, [
            h('button', {
              key: 'reload', type: 'button', className: 'wslb-btn',
              onClick: () => bumpFrameTick(selected.name),
            }, t('wbReloadFrame')),
            h('button', {
              key: 'tab', type: 'button', className: 'wslb-btn',
              onClick: () => window.open(host.authUrl || host.url, '_blank', 'noopener'),
            }, t('btnOpenTab')),
          ]),
        ]),
      ]),
    ])
  }

  // Non-running state (stopped / deploying / starting / error): clean centered launch & logs view.
  const displayError = isConnecting ? null : (actionError || connectError || host.lastError)
  return h('div', { className: 'wslb-wb' }, [
    h('style', { key: 's' }, CSS),
    h('div', { className: 'wslb-wb-empty', key: 'setup', 'data-state': hostStatus }, [
      isConnecting
        ? h(WslLoader, { key: 'ld', size: 56, iconSize: 24 })
        : h(WslIcon, { key: 'ic', size: 36 }),
      h('h2', { key: 'h', className: 'wslb-title' }, isConnecting
        ? (hostStatus === 'updating'
          ? t('wbUpdatingTitle', { distro: selected.name })
          : hostStatus === 'deploying'
            ? t('wbDeployingTitle', { distro: selected.name })
            : t('wbConnectingTitle', { distro: selected.name }))
        : t('wbSetupTitle', { distro: selected.name })),
      isConnecting
        ? h('div', { key: 'hint', className: 'wslb-loading-status' }, [
          h(SpinnerSvg, { key: 'sp', size: 14 }),
          h('span', { key: 'tx' }, hostStatus === 'updating'
            ? t('wbUpdatingHint', { distro: selected.name })
            : hostStatus === 'deploying'
              ? t('wbDeployingHint', { distro: selected.name })
              : t('wbStartingHint', { distro: selected.name })),
        ])
        : h('p', { key: 'd', className: 'wslb-desc' }, t('wbSetupDesc', { distro: selected.name })),
      displayError
        ? h('div', { key: 'err', className: 'wslb-error', style: { width: '100%', textAlign: 'left' } }, displayError)
        : null,
      probe
        ? h('div', { key: 'meta', className: 'wslb-meta-grid', style: { width: '100%', textAlign: 'left' } }, [
          h('div', { key: 'n', className: 'wslb-meta-item' }, [
            h('span', { key: 'k', className: 'wslb-meta-k' }, t('envNode')),
            h('span', { key: 'v', className: 'wslb-meta-v' }, probe.nodeVersion || t('envMissing')),
          ]),
          h('div', { key: 'dsh', className: 'wslb-meta-item' }, [
            h('span', { key: 'k', className: 'wslb-meta-k' }, t('envDsh')),
            h('span', { key: 'v', className: 'wslb-meta-v' }, probe.dshReady ? (probe.dshVersion || t('envInstalled')) : t('envMissing')),
          ]),
          h('div', { key: 'cb', className: 'wslb-meta-item' }, [
            h('span', { key: 'k', className: 'wslb-meta-k' }, t('envCliBridge')),
            h('span', { key: 'v', className: 'wslb-meta-v' }, probe.hasCliBridge ? t('envInstalled') : t('envMissing')),
          ]),
          h('div', { key: 'clis', className: 'wslb-meta-item' }, [
            h('span', { key: 'k', className: 'wslb-meta-k' }, t('envClis')),
            h('span', { key: 'v', className: 'wslb-meta-v' }, probe.clis?.length ? probe.clis.map((c) => c.id).join(', ') : t('envNone')),
          ]),
        ])
        : null,
      isConnecting
        ? null
        : h('button', {
          key: 'go', type: 'button', className: 'wslb-btn', 'data-primary': 'true',
          disabled: actionBusy,
          onClick: () => void runHostAction('start-host', selected.name),
        }, probe?.dshReady ? t('btnStart') : t('wbDeployAndStart')),
      host.logs?.length > 0
        ? h('pre', { key: 'inline-logs', className: 'wslb-logs', style: { width: '100%', textAlign: 'left' } }, host.logs.join('\n'))
        : null,
    ]),
  ])
}
