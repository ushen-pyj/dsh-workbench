import { React, h } from '../../../../../shared/client/react.js'
import {
  api,
  effectiveHostStatus,
  inferStartPhase,
  PRESET_COLORS,
  refreshState,
  setDistroConnecting,
  setSharedState,
  useSharedState,
} from '../api.js'
import { colorForDistro } from '../features/icon-styler.js'
import CSS from '../styles/wsl-bridge.css'
import { SpinnerSvg } from './icons.js'

export function WslSettingsPage({ t, openWorkbenchFor }) {
  const store = useSharedState()
  const data = store.data
  const [refreshing, setRefreshing] = React.useState(false)
  const [busyDistro, setBusyDistro] = React.useState(null)
  const [openDistros, setOpenDistros] = React.useState({})
  const [openLogs, setOpenLogs] = React.useState({})
  const [hiddenInput, setHiddenInput] = React.useState('')
  const [actionError, setActionError] = React.useState(null)

  React.useEffect(() => {
    void (async () => {
      const fresh = await refreshState({ deep: true })
      if (fresh?.settings?.hiddenDistros) {
        setHiddenInput(fresh.settings.hiddenDistros.join(', '))
      }
    })()
  }, [])

  const anyBusy = (data?.distros ?? []).some((d) => {
    const status = effectiveHostStatus(d, store.connectingByDistro?.[d.name])
    return status === 'deploying' || status === 'updating' || status === 'starting'
  }) || Object.keys(store.connectingByDistro ?? {}).length > 0
  React.useEffect(() => {
    if (!anyBusy) return
    const id = setInterval(() => { void refreshState() }, 1200)
    return () => clearInterval(id)
  }, [anyBusy])

  const patchSettings = async (patch) => {
    try {
      const res = await api('POST', { action: 'settings', patch })
      if (res.state) setSharedState({ data: res.state })
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error))
    }
  }

  const runDistroAction = async (distro, action) => {
    setBusyDistro(`${distro}:${action}`)
    setActionError(null)
    const isStartLike = action === 'start-host' || action === 'setup-host' || action === 'restart-host' || action === 'sync-dsh-version'
    if (isStartLike) {
      const targetInfo = (data?.distros ?? []).find((d) => d.name === distro)
      const phase = action === 'sync-dsh-version'
        ? 'updating'
        : action === 'setup-host'
          ? 'deploying'
          : inferStartPhase(targetInfo, data)
      setDistroConnecting(distro, phase)
    }
    try {
      const res = await api('POST', { action, distro })
      if (res.state) setSharedState({ data: res.state })
      else await refreshState()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error))
      await refreshState()
    } finally {
      if (isStartLike) setDistroConnecting(distro, null)
      setBusyDistro(null)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    setActionError(null)
    await refreshState({ deep: true })
    setRefreshing(false)
  }

  if (!store.loaded) {
    return h('div', { className: 'wslb-page' }, [
      h('style', { key: 's' }, CSS),
      h('div', { className: 'wslb-desc', key: 'l' }, t('readingHost')),
    ])
  }

  if (store.error !== null && data === null) {
    return h('div', { className: 'wslb-page' }, [
      h('style', { key: 's' }, CSS),
      h('div', { className: 'wslb-error', key: 'e' }, `${t('loadFailed')} (${store.error})`),
      h('button', { key: 'r', type: 'button', className: 'wslb-btn', onClick: () => void handleRefresh() }, t('retry')),
    ])
  }

  if (data?.mode === 'guest') {
    const settings = data.settings ?? {}
    return h('div', { className: 'wslb-page' }, [
      h('style', { key: 's' }, CSS),
      h('div', { className: 'wslb-head', key: 'head' }, [
        h('h2', { className: 'wslb-title', key: 't' }, t('guestTitle', { distro: data.guestDistro ?? 'WSL' })),
        h('p', { className: 'wslb-desc', key: 'd' }, t('guestDesc')),
      ]),
      h('div', { className: 'wslb-card', key: 'appearance' }, [
        h('div', { className: 'wslb-section-title', key: 'at' }, t('appearanceHeading')),
        h('div', { className: 'wslb-swatches', key: 'sw' }, [
          ...PRESET_COLORS.map((hex) => h('button', {
            key: hex, type: 'button', className: 'wslb-swatch',
            style: { background: hex },
            'data-active': String((settings.iconColor ?? '').toLowerCase() === hex.toLowerCase()),
            onClick: () => void patchSettings({ iconColorMode: 'unified', iconColor: hex }),
          })),
          h('input', {
            key: 'custom', type: 'color', className: 'wslb-color-input',
            value: settings.iconColor ?? '#10B981',
            onChange: (e) => void patchSettings({ iconColorMode: 'unified', iconColor: e.target.value }),
          }),
        ]),
        h('label', { className: 'wslb-check', key: 'badge' }, [
          h('input', {
            key: 'cb', type: 'checkbox', checked: settings.showDistroBadge !== false,
            onChange: (e) => void patchSettings({ showDistroBadge: e.target.checked }),
          }),
          h('span', { key: 'lb' }, t('showBadgeLabel')),
        ]),
      ]),
    ])
  }

  if (data?.mode !== 'controller') {
    return h('div', { className: 'wslb-page' }, [
      h('style', { key: 's' }, CSS),
      h('div', { className: 'wslb-desc', key: 'u' }, t('unsupportedHost')),
    ])
  }

  const settings = data.settings ?? {}
  const distros = data.distros ?? []

  return h('div', { className: 'wslb-page' }, [
    h('style', { key: 's' }, CSS),
    h('div', { className: 'wslb-head', key: 'head' }, [
      h('h2', { className: 'wslb-title', key: 't' }, t('sectionTitle')),
      h('p', { className: 'wslb-desc', key: 'd' }, t('sectionDesc')),
    ]),

    actionError ? h('div', { className: 'wslb-error', key: 'err' }, actionError) : null,

    h('div', { className: 'wslb-section', key: 'distros' }, [
      h('div', { className: 'wslb-section-head', key: 'sh' }, [
        h('div', { className: 'wslb-section-title', key: 'st' }, t('distrosHeading')),
        h('button', {
          key: 'ref', type: 'button', className: 'wslb-btn', disabled: refreshing,
          onClick: () => void handleRefresh(),
        }, refreshing ? t('refreshing') : t('refresh')),
      ]),

      distros.length === 0
        ? h('div', { className: 'wslb-card', key: 'empty' }, h('div', { className: 'wslb-desc' }, t('distrosEmpty')))
        : distros.map((item) => {
          const host = item.host ?? { status: 'stopped', url: null, logs: [] }
          const hostStatus = effectiveHostStatus(item, store.connectingByDistro?.[item.name])
          const probe = item.probe ?? null
          const dshOutdated = item.dshVersionOutdated === true && Boolean(data.targetDshVersion)
          const accent = colorForDistro(data, item.name)
          const hasDetails = probe !== null
          const isExpanded = openDistros[item.name] === true
          const detailsId = `wslb-details-${item.name}`
          const logsVisible = openLogs[item.name] === true
          const isBusy = busyDistro?.startsWith(`${item.name}:`) || hostStatus === 'deploying' || hostStatus === 'updating' || hostStatus === 'starting'

          const toggleDistro = () => {
            if (!hasDetails) return
            setOpenDistros((prev) => ({ ...prev, [item.name]: !prev[item.name] }))
          }
          const onHeaderClick = (event) => {
            if (!hasDetails) return
            if (event.target?.closest?.('button, input, a, label')) return
            if (typeof window !== 'undefined' && window.getSelection?.()?.toString()) return
            toggleDistro()
          }

          const hostLabel = {
            running: t('hostRunning'),
            starting: t('hostStarting'),
            deploying: t('hostDeploying'),
            updating: t('hostUpdating'),
            stopped: probe?.dshReady ? t('hostStopped') : t('hostNotDeployed'),
            error: t('hostError'),
          }[hostStatus] ?? t('hostStopped')

          const hostTone = hostStatus === 'running' ? 'ok' : hostStatus === 'error' ? 'err' : (hostStatus === 'starting' || hostStatus === 'deploying' || hostStatus === 'updating' ? 'warn' : undefined)

          return h('div', {
            key: item.name,
            className: 'wslb-card',
            'data-running': String(host.status === 'running'),
            'data-expanded': String(hasDetails && isExpanded),
            style: item.hidden ? { opacity: 0.6 } : undefined,
          }, [
            h('div', {
              className: 'wslb-card-head',
              key: 'head',
              'data-expandable': hasDetails ? 'true' : 'false',
              onClick: onHeaderClick,
            }, [
              h('div', { className: 'wslb-row', key: 'top' }, [
                h('div', { className: 'wslb-row-left', key: 'l' }, [
                  h('input', {
                    key: 'col', type: 'color', className: 'wslb-color-input',
                    title: item.name,
                    value: accent,
                    onChange: (e) => void patchSettings({ distroColors: { [item.name]: e.target.value } }),
                  }),
                  h('span', { key: 'nm', className: 'wslb-distro-name' }, item.name),
                  item.isDefault ? h('span', { key: 'def', className: 'wslb-pill' }, t('defaultBadge')) : null,
                  h('span', { key: 'ver', className: 'wslb-pill' }, `WSL${item.version}`),
                  h('span', { key: 'wst', className: 'wslb-pill', 'data-tone': item.running ? 'ok' : undefined }, item.running ? t('statusRunning') : t('statusStopped')),
                  h('span', { key: 'hst', className: 'wslb-pill', 'data-tone': hostTone }, [
                    hostStatus === 'starting' || hostStatus === 'deploying' || hostStatus === 'updating'
                      ? h(SpinnerSvg, { key: 'sp', size: 10 })
                      : null,
                    h('span', { key: 'tx' }, hostLabel),
                  ]),
                  dshOutdated && hostStatus !== 'deploying' && hostStatus !== 'updating' && hostStatus !== 'starting'
                    ? h('span', { key: 'vsync', className: 'wslb-pill', 'data-tone': 'warn' }, t('dshOutdatedPill', { version: data.targetDshVersion }))
                    : null,
                ]),
                h('div', { className: 'wslb-row-right', key: 'r' }, [
                  host.status === 'running'
                    ? [
                      h('button', {
                        key: 'open', type: 'button', className: 'wslb-btn', 'data-primary': 'true',
                        onClick: () => openWorkbenchFor(item.name, { autoStart: false }),
                      }, t('btnOpenEmbedded')),
                      h('button', {
                        key: 'tab', type: 'button', className: 'wslb-btn',
                        onClick: () => window.open(host.authUrl || host.url, '_blank', 'noopener'),
                      }, t('btnOpenTab')),
                      dshOutdated
                        ? h('button', {
                          key: 'syncver', type: 'button', className: 'wslb-btn', disabled: isBusy,
                          onClick: () => void runDistroAction(item.name, 'sync-dsh-version'),
                        }, t('btnSyncDsh'))
                        : null,
                      h('button', {
                        key: 'restart', type: 'button', className: 'wslb-btn', disabled: isBusy,
                        onClick: () => void runDistroAction(item.name, 'restart-host'),
                      }, t('btnRestart')),
                      h('button', {
                        key: 'stop', type: 'button', className: 'wslb-btn', 'data-danger': 'true', disabled: isBusy,
                        onClick: () => void runDistroAction(item.name, 'stop-host'),
                      }, t('btnStop')),
                    ]
                    : [
                      h('button', {
                        key: 'start', type: 'button', className: 'wslb-btn', 'data-primary': 'true', disabled: isBusy,
                        onClick: () => void runDistroAction(item.name, 'start-host'),
                      }, probe?.dshReady ? t('btnStart') : t('wbDeployAndStart')),
                      dshOutdated
                        ? h('button', {
                          key: 'syncver', type: 'button', className: 'wslb-btn', disabled: isBusy,
                          onClick: () => void runDistroAction(item.name, 'sync-dsh-version'),
                        }, t('btnSyncDsh'))
                        : null,
                      probe?.dshReady
                        ? h('button', {
                          key: 'redep', type: 'button', className: 'wslb-btn', disabled: isBusy,
                          onClick: () => void runDistroAction(item.name, 'setup-host'),
                        }, t('btnRedeploy'))
                        : null,
                    ],
                  h('button', {
                    key: 'insp', type: 'button', className: 'wslb-btn', disabled: isBusy,
                    onClick: () => void runDistroAction(item.name, 'inspect'),
                  }, t('btnInspect')),
                  host.logs?.length > 0
                    ? h('button', {
                      key: 'log', type: 'button', className: 'wslb-btn',
                      onClick: () => setOpenLogs((prev) => ({ ...prev, [item.name]: !prev[item.name] })),
                    }, logsVisible ? t('btnHideLogs') : t('btnLogs'))
                    : null,
                ]),
              ]),
              hasDetails
                ? h('button', {
                  key: 'expand',
                  type: 'button',
                  className: 'wslb-expand-btn',
                  'aria-expanded': isExpanded ? 'true' : 'false',
                  'aria-controls': detailsId,
                  'aria-label': isExpanded ? t('collapseDetails') : t('expandDetails'),
                  title: isExpanded ? t('collapseDetails') : t('expandDetails'),
                  onClick: (event) => {
                    event.stopPropagation()
                    toggleDistro()
                  },
                }, h('svg', {
                  className: 'wslb-expand-caret',
                  viewBox: '0 0 12 12',
                  'aria-hidden': true,
                  style: { transform: isExpanded ? 'rotate(180deg)' : 'none' },
                }, h('path', {
                  d: 'M2.5 4.5L6 8l3.5-3.5',
                  fill: 'none',
                  stroke: 'currentColor',
                  strokeWidth: 1.5,
                  strokeLinecap: 'round',
                  strokeLinejoin: 'round',
                })))
                : null,
            ]),

            hasDetails && isExpanded
              ? h('div', { className: 'wslb-card-body', id: detailsId, key: 'body' }, [
                h('div', { className: 'wslb-meta-grid', key: 'meta' }, [
                  h('div', { key: 'n', className: 'wslb-meta-item' }, [
                    h('span', { key: 'k', className: 'wslb-meta-k' }, t('envNode')),
                    h('span', { key: 'v', className: 'wslb-meta-v' }, probe.nodeVersion || t('envMissing')),
                  ]),
                  h('div', { key: 'd', className: 'wslb-meta-item' }, [
                    h('span', { key: 'k', className: 'wslb-meta-k' }, t('envDsh')),
                    h('span', { key: 'v', className: 'wslb-meta-v' }, probe.dshReady
                      ? (dshOutdated && probe.dshVersion
                        ? t('envDshOutdated', { current: probe.dshVersion, target: data.targetDshVersion })
                        : (probe.dshVersion || t('envInstalled')))
                      : t('envMissing')),
                  ]),
                  h('div', { key: 'c', className: 'wslb-meta-item' }, [
                    h('span', { key: 'k', className: 'wslb-meta-k' }, t('envCliBridge')),
                    h('span', { key: 'v', className: 'wslb-meta-v' }, probe.hasCliBridge ? t('envInstalled') : t('envMissing')),
                  ]),
                  h('div', { key: 'cl', className: 'wslb-meta-item' }, [
                    h('span', { key: 'k', className: 'wslb-meta-k' }, t('envClis')),
                    h('span', { key: 'v', className: 'wslb-meta-v' }, probe.clis?.length ? probe.clis.map((c) => c.id).join(', ') : t('envNone')),
                  ]),
                ]),
              ])
              : null,

            host.lastError ? h('div', { className: 'wslb-error', key: 'herr' }, host.lastError) : null,
            logsVisible && host.logs?.length > 0
              ? h('pre', { className: 'wslb-logs', key: 'lpre' }, host.logs.join('\n'))
              : null,
          ])
        }),
    ]),

    h('div', { className: 'wslb-card', key: 'appearance' }, [
      h('div', { className: 'wslb-section-title', key: 'at' }, t('appearanceHeading')),
      h('div', { className: 'wslb-desc', key: 'ad' }, t('appearanceDesc')),
      h('div', { className: 'wslb-row', key: 'mode' }, [
        h('span', { key: 'l', style: { fontSize: '13px' } }, t('colorModeLabel')),
        h('div', { className: 'wslb-seg', key: 'seg' }, [
          h('button', {
            key: 'pd', type: 'button', className: 'wslb-seg-btn',
            'data-active': String(settings.iconColorMode !== 'unified'),
            onClick: () => void patchSettings({ iconColorMode: 'per-distro' }),
          }, t('colorModePerDistro')),
          h('button', {
            key: 'un', type: 'button', className: 'wslb-seg-btn',
            'data-active': String(settings.iconColorMode === 'unified'),
            onClick: () => void patchSettings({ iconColorMode: 'unified' }),
          }, t('colorModeUnified')),
        ]),
      ]),
      settings.iconColorMode === 'unified'
        ? h('div', { className: 'wslb-row', key: 'ucol' }, [
          h('span', { key: 'l', style: { fontSize: '13px' } }, t('unifiedColorLabel')),
          h('div', { className: 'wslb-swatches', key: 'sw' }, [
            ...PRESET_COLORS.map((hex) => h('button', {
              key: hex, type: 'button', className: 'wslb-swatch',
              style: { background: hex },
              'data-active': String((settings.iconColor ?? '').toLowerCase() === hex.toLowerCase()),
              onClick: () => void patchSettings({ iconColor: hex }),
            })),
            h('input', {
              key: 'custom', type: 'color', className: 'wslb-color-input',
              value: settings.iconColor ?? '#10B981',
              onChange: (e) => void patchSettings({ iconColor: e.target.value }),
            }),
          ]),
        ])
        : null,
      h('label', { className: 'wslb-check', key: 'badge' }, [
        h('input', {
          key: 'cb', type: 'checkbox', checked: settings.showDistroBadge !== false,
          onChange: (e) => void patchSettings({ showDistroBadge: e.target.checked }),
        }),
        h('span', { key: 'lb' }, t('showBadgeLabel')),
      ]),
    ]),

    h('div', { className: 'wslb-card', key: 'picker' }, [
      h('div', { className: 'wslb-section-title', key: 'pt' }, t('pickerHeading')),
      h('div', { className: 'wslb-row', key: 'dtab' }, [
        h('span', { key: 'l', style: { fontSize: '13px' } }, t('defaultTabLabel')),
        h('div', { className: 'wslb-seg', key: 'seg' }, [
          h('button', {
            key: 'rem', type: 'button', className: 'wslb-seg-btn',
            'data-active': String(settings.defaultPickerTab === 'remember'),
            onClick: () => void patchSettings({ defaultPickerTab: 'remember' }),
          }, t('tabRemember')),
          h('button', {
            key: 'wsl', type: 'button', className: 'wslb-seg-btn',
            'data-active': String(settings.defaultPickerTab === 'wsl'),
            onClick: () => void patchSettings({ defaultPickerTab: 'wsl' }),
          }, t('tabWsl')),
          h('button', {
            key: 'win', type: 'button', className: 'wslb-seg-btn',
            'data-active': String(settings.defaultPickerTab === 'windows'),
            onClick: () => void patchSettings({ defaultPickerTab: 'windows' }),
          }, t('tabWindows')),
        ]),
      ]),
      h('div', { className: 'wslb-row', key: 'idle' }, [
        h('span', { key: 'l', style: { fontSize: '13px' } }, t('idleSleepLabel')),
        h('div', { className: 'wslb-seg', key: 'seg' }, [
          ...[
            [0, t('idleSleepOff')],
            [15, t('idleSleep15m')],
            [30, t('idleSleep30m')],
            [60, t('idleSleep60m')],
          ].map(([mins, label]) => h('button', {
            key: String(mins),
            type: 'button',
            className: 'wslb-seg-btn',
            'data-active': String((settings.idleSleepMinutes ?? 0) === mins),
            onClick: () => void patchSettings({ idleSleepMinutes: mins }),
          }, label)),
        ]),
      ]),
      h('label', { className: 'wslb-check', key: 'syncver' }, [
        h('input', {
          key: 'cb', type: 'checkbox', checked: settings.syncDshVersion !== false,
          onChange: (e) => void patchSettings({ syncDshVersion: e.target.checked }),
        }),
        h('span', { key: 'lb' }, t('syncDshVersionLabel')),
      ]),
      h('label', { className: 'wslb-check', key: 'syncdsh' }, [
        h('input', {
          key: 'cb', type: 'checkbox', checked: settings.syncDshSettings !== false,
          onChange: (e) => void patchSettings({ syncDshSettings: e.target.checked }),
        }),
        h('span', { key: 'lb' }, t('syncDshSettingsLabel')),
      ]),
      h('label', { className: 'wslb-check', key: 'synccli' }, [
        h('input', {
          key: 'cb', type: 'checkbox', checked: settings.syncCliBridge !== false,
          onChange: (e) => void patchSettings({ syncCliBridge: e.target.checked }),
        }),
        h('span', { key: 'lb' }, t('syncCliBridgeLabel')),
      ]),
      h('label', { className: 'wslb-check', key: 'synccred' }, [
        h('input', {
          key: 'cb', type: 'checkbox', checked: settings.syncCredentials !== false,
          onChange: (e) => void patchSettings({ syncCredentials: e.target.checked }),
        }),
        h('span', { key: 'lb' }, t('syncCredsLabel')),
      ]),
      h('div', { className: 'wslb-row', key: 'hid' }, [
        h('span', { key: 'l', style: { fontSize: '13px' } }, t('hiddenDistrosLabel')),
        h('div', { className: 'wslb-row-right', key: 'r' }, [
          h('input', {
            key: 'inp', type: 'text', className: 'wslb-input', style: { width: '240px' },
            value: hiddenInput,
            onChange: (e) => setHiddenInput(e.target.value),
          }),
          h('button', {
            key: 'sv', type: 'button', className: 'wslb-btn',
            onClick: () => void patchSettings({
              hiddenDistros: hiddenInput.split(',').map((s) => s.trim()).filter(Boolean),
            }),
          }, t('saveHidden')),
        ]),
      ]),
    ]),
  ])
}
