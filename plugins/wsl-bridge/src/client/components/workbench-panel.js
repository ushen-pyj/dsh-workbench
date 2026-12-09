import { React, h } from '../../../../../shared/client/react.js'
import { api, refreshState, setSharedState, useSharedState } from '../api.js'
import { colorForDistro } from '../features/icon-styler.js'
import CSS from '../styles/wsl-bridge.css'
import { WslIcon } from './icons.js'

export function WslWorkbenchPanel({ t }) {
  const store = useSharedState()
  const data = store.data
  const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden)
  const selectedName = store.selectedDistro ?? visibleDistros[0]?.name ?? null
  const selected = visibleDistros.find((d) => d.name === selectedName) ?? visibleDistros[0] ?? null
  const [showLogs, setShowLogs] = React.useState(false)
  const [actionBusy, setActionBusy] = React.useState(false)
  const [actionError, setActionError] = React.useState(null)

  React.useEffect(() => {
    void refreshState({ deep: true })
  }, [])

  const hostStatus = selected?.host?.status ?? 'stopped'
  React.useEffect(() => {
    if (hostStatus !== 'deploying' && hostStatus !== 'starting') return
    const id = setInterval(() => {
      void refreshState()
    }, 1200)
    return () => clearInterval(id)
  }, [hostStatus])

  const runHostAction = async (action, targetDistro) => {
    if (!targetDistro || actionBusy) return
    setActionBusy(true)
    setActionError(null)
    try {
      const res = await api('POST', { action, distro: targetDistro })
      if (res.state) setSharedState({ data: res.state })
      else await refreshState()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error))
      await refreshState()
    } finally {
      setActionBusy(false)
    }
  }

  if (!store.loaded) {
    return h('div', { className: 'wslb-wb' }, [
      h('style', { key: 's' }, CSS),
      h('div', { className: 'wslb-wb-empty', key: 'l' }, t('readingHost')),
    ])
  }

  if (visibleDistros.length === 0) {
    return h('div', { className: 'wslb-wb' }, [
      h('style', { key: 's' }, CSS),
      h('div', { className: 'wslb-wb-empty', key: 'e' }, [
        h('div', { key: 'm', className: 'wslb-desc' }, t('wbNoDistros')),
        h('button', { key: 'r', type: 'button', className: 'wslb-btn', onClick: () => void refreshState({ deep: true }) }, t('refresh')),
      ]),
    ])
  }

  const host = selected?.host ?? { status: 'stopped', url: null, logs: [] }
  const probe = selected?.probe ?? null
  const statusLabel = {
    running: t('hostRunning'),
    starting: t('hostStarting'),
    deploying: t('hostDeploying'),
    stopped: probe?.dshReady ? t('hostStopped') : t('hostNotDeployed'),
    error: t('hostError'),
  }[host.status] ?? t('hostStopped')

  const statusTone = host.status === 'running'
    ? 'ok'
    : host.status === 'error'
      ? 'err'
      : (host.status === 'starting' || host.status === 'deploying' ? 'warn' : undefined)

  return h('div', { className: 'wslb-wb' }, [
    h('style', { key: 's' }, CSS),
    h('div', { className: 'wslb-wb-bar', key: 'bar' }, [
      h('div', { className: 'wslb-row-left', key: 'left' }, [
        h('div', { className: 'wslb-distro-bar', key: 'tabs' }, visibleDistros.map((item) => {
          const accent = colorForDistro(data, item.name)
          const active = item.name === selected?.name
          return h('button', {
            key: item.name,
            type: 'button',
            className: 'wslb-distro-chip',
            'data-active': String(active),
            style: { '--wslb-accent': accent },
            onClick: () => {
              setActionError(null)
              setSharedState({ selectedDistro: item.name })
            },
          }, [
            h('span', { key: 'd', className: 'wslb-dot', style: { background: accent } }),
            h('span', { key: 'n' }, item.name),
            item.host?.status === 'running'
              ? h('span', { key: 'p', className: 'wslb-dot', 'data-state': 'running' })
              : null,
          ])
        })),
        h('span', { key: 'st', className: 'wslb-pill', 'data-tone': statusTone }, statusLabel),
        host.url ? h('span', { key: 'url', className: 'wslb-unc' }, host.url) : null,
      ]),
      h('div', { className: 'wslb-row-right', key: 'right' }, [
        host.status === 'running'
          ? [
            h('button', {
              key: 'reload', type: 'button', className: 'wslb-btn',
              onClick: () => setSharedState({ frameTick: store.frameTick + 1 }),
            }, t('wbReloadFrame')),
            h('button', {
              key: 'tab', type: 'button', className: 'wslb-btn',
              onClick: () => window.open(host.url, '_blank', 'noopener'),
            }, t('btnOpenTab')),
            h('button', {
              key: 'restart', type: 'button', className: 'wslb-btn', disabled: actionBusy,
              onClick: () => void runHostAction('restart-host', selected.name),
            }, t('btnRestart')),
            h('button', {
              key: 'stop', type: 'button', className: 'wslb-btn', 'data-danger': 'true', disabled: actionBusy,
              onClick: () => void runHostAction('stop-host', selected.name),
            }, t('btnStop')),
          ]
          : [
            h('button', {
              key: 'start', type: 'button', className: 'wslb-btn', 'data-primary': 'true',
              disabled: actionBusy || host.status === 'deploying' || host.status === 'starting',
              onClick: () => void runHostAction('start-host', selected.name),
            }, probe?.dshReady ? t('btnStart') : t('wbDeployAndStart')),
          ],
        h('button', {
          key: 'logs', type: 'button', className: 'wslb-btn',
          onClick: () => setShowLogs((v) => !v),
        }, showLogs ? t('btnHideLogs') : t('btnLogs')),
      ]),
    ]),

    h('div', { className: 'wslb-wb-body', key: 'body' }, [
      host.status === 'running' && host.url
        ? h('iframe', {
          key: `${selected.name}:${host.port}:${store.frameTick}`,
          className: 'wslb-wb-frame',
          src: host.url,
          title: `WSL DSH Host (${selected.name})`,
        })
        : h('div', { className: 'wslb-wb-empty', key: 'setup' }, [
          h(WslIcon, { key: 'ic', size: 36 }),
          h('h2', { key: 'h', className: 'wslb-title' }, t('wbSetupTitle', { distro: selected.name })),
          h('p', { key: 'd', className: 'wslb-desc' }, t('wbSetupDesc', { distro: selected.name })),
          actionError || host.lastError
            ? h('div', { key: 'err', className: 'wslb-error', style: { width: '100%', textAlign: 'left' } }, actionError || host.lastError)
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
          host.status === 'deploying' || host.status === 'starting'
            ? h('div', { key: 'hint', className: 'wslb-desc' }, host.status === 'deploying' ? t('wbDeployingHint', { distro: selected.name }) : t('wbStartingHint', { distro: selected.name }))
            : h('button', {
              key: 'go', type: 'button', className: 'wslb-btn', 'data-primary': 'true',
              disabled: actionBusy,
              onClick: () => void runHostAction('start-host', selected.name),
            }, probe?.dshReady ? t('btnStart') : t('wbDeployAndStart')),
          host.logs?.length > 0
            ? h('pre', { key: 'inline-logs', className: 'wslb-logs', style: { width: '100%', textAlign: 'left' } }, host.logs.join('\n'))
            : null,
        ]),
    ]),

    showLogs && host.status === 'running'
      ? h('div', { className: 'wslb-wb-drawer', key: 'drawer' }, [
        h('pre', { className: 'wslb-logs' }, host.logs?.length ? host.logs.join('\n') : '(no logs yet)'),
      ])
      : null,
  ])
}
