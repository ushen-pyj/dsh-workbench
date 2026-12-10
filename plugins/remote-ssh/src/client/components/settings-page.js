import { React, h } from '../../../../../shared/client/react.js'
import {
  api,
  effectiveHostStatus,
  PRESET_COLORS,
  refreshState,
  setHostConnecting,
  setSharedState,
  useSharedState,
} from '../api.js'
import { colorForHost } from '../features/icon-styler.js'
import CSS from '../styles/remote-ssh.css'
import { SpinnerSvg } from './icons.js'

const EMPTY_FORM = {
  editingId: null,
  quickCommand: '',
  id: '',
  label: '',
  host: '',
  port: '22',
  user: '',
  identityFile: '',
  proxyJump: '',
  extraArgs: '',
}

function parseQuickCommandClient(raw) {
  const tokens = String(raw ?? '').trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return null
  let idx = tokens[0].toLowerCase() === 'ssh' || tokens[0].toLowerCase() === 'ssh.exe' ? 1 : 0
  let host = ''
  let user = ''
  let port = '22'
  let identityFile = ''
  let proxyJump = ''
  const extra = []
  for (let i = idx; i < tokens.length; i += 1) {
    const tok = tokens[i]
    if (tok === '-p' && i + 1 < tokens.length) { port = tokens[++i]; continue }
    if (tok === '-l' && i + 1 < tokens.length) { user = tokens[++i]; continue }
    if (tok === '-i' && i + 1 < tokens.length) { identityFile = tokens[++i]; continue }
    if (tok === '-J' && i + 1 < tokens.length) { proxyJump = tokens[++i]; continue }
    if (tok === '-o' && i + 1 < tokens.length) { extra.push('-o', tokens[++i]); continue }
    if (tok.startsWith('-')) { extra.push(tok); continue }
    if (host === '') host = tok
  }
  if (!host) return null
  const at = host.lastIndexOf('@')
  if (at > 0) {
    if (!user) user = host.slice(0, at)
    host = host.slice(at + 1)
  }
  const colon = host.indexOf(':')
  if (colon > 0 && colon === host.lastIndexOf(':') && /^\d+$/.test(host.slice(colon + 1))) {
    port = host.slice(colon + 1)
    host = host.slice(0, colon)
  }
  return { host, user, port, identityFile, proxyJump, extraArgs: extra.join(' ') }
}

function formatHostEndpoint(item) {
  const userPart = item.user ? `${item.user}@` : ''
  const portPart = item.port && item.port !== 22 ? `:${item.port}` : ''
  return `${userPart}${item.host}${portPart}`
}

export function SshSettingsPage({ t, openWorkbenchFor }) {
  const store = useSharedState()
  const data = store.data
  const [refreshing, setRefreshing] = React.useState(false)
  const [busyHost, setBusyHost] = React.useState(null)
  const [openHosts, setOpenHosts] = React.useState({})
  const [openLogs, setOpenLogs] = React.useState({})
  const [hiddenInput, setHiddenInput] = React.useState('')
  const [actionError, setActionError] = React.useState(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [form, setForm] = React.useState(EMPTY_FORM)
  const [savingHost, setSavingHost] = React.useState(false)

  React.useEffect(() => {
    void (async () => {
      const fresh = await refreshState()
      if (fresh?.settings?.hiddenHosts) {
        setHiddenInput(fresh.settings.hiddenHosts.join(', '))
      }
    })()
  }, [])

  const anyBusy = (data?.hosts ?? []).some((item) => {
    const status = effectiveHostStatus(item, store.connectingByHost?.[item.id])
    return status === 'deploying' || status === 'starting'
  }) || Object.keys(store.connectingByHost ?? {}).length > 0

  React.useEffect(() => {
    if (!anyBusy) return undefined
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

  const runHostAction = async (hostId, action) => {
    setBusyHost(`${hostId}:${action}`)
    setActionError(null)
    const isStartLike = action === 'start-host' || action === 'setup-host' || action === 'restart-host'
    if (isStartLike) {
      setHostConnecting(hostId, action === 'setup-host' ? 'deploying' : 'starting')
    }
    try {
      const res = await api('POST', { action, hostId })
      if (res.state) setSharedState({ data: res.state })
      else await refreshState()
      if (res.ok === false && res.error) setActionError(res.error)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error))
      await refreshState()
    } finally {
      if (isStartLike) setHostConnecting(hostId, null)
      setBusyHost(null)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    setActionError(null)
    await refreshState({ deep: false })
    setRefreshing(false)
  }

  const openAddForm = () => {
    setActionError(null)
    setForm(EMPTY_FORM)
    setFormOpen(true)
  }

  const openEditForm = (item) => {
    setActionError(null)
    setForm({
      editingId: item.id,
      quickCommand: '',
      id: item.id,
      label: item.label || item.id,
      host: item.host || '',
      port: String(item.port || 22),
      user: item.user || '',
      identityFile: item.identityFile || '',
      proxyJump: item.proxyJump || '',
      extraArgs: item.extraArgs || '',
    })
    setFormOpen(true)
  }

  const applyQuickParse = () => {
    const parsed = parseQuickCommandClient(form.quickCommand)
    if (parsed === null) return
    setForm((prev) => ({
      ...prev,
      host: parsed.host || prev.host,
      user: parsed.user || prev.user,
      port: parsed.port || prev.port,
      identityFile: parsed.identityFile || prev.identityFile,
      proxyJump: parsed.proxyJump || prev.proxyJump,
      extraArgs: parsed.extraArgs || prev.extraArgs,
      label: prev.label || (parsed.user ? `${parsed.user}@${parsed.host}` : parsed.host),
      id: prev.id || (parsed.user ? `${parsed.user}@${parsed.host}` : parsed.host),
    }))
  }

  const handleSaveHost = async (e) => {
    e?.preventDefault?.()
    const cleanHost = form.host.trim()
    if (!cleanHost) return
    setSavingHost(true)
    setActionError(null)
    try {
      const payload = {
        id: (form.id || form.label || cleanHost).trim(),
        label: (form.label || form.id || cleanHost).trim(),
        host: cleanHost,
        port: Number(form.port) || 22,
        user: form.user.trim() || null,
        identityFile: form.identityFile.trim() || null,
        proxyJump: form.proxyJump.trim() || null,
        extraArgs: form.extraArgs.trim(),
      }
      const res = form.editingId
        ? await api('POST', { action: 'update-host', hostId: form.editingId, patch: payload })
        : await api('POST', { action: 'add-host', host: payload })
      if (res.state) setSharedState({ data: res.state })
      setFormOpen(false)
      setForm(EMPTY_FORM)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error))
    } finally {
      setSavingHost(false)
    }
  }

  if (!store.loaded) {
    return h('div', { className: 'sshb-page' }, [
      h('style', { key: 's' }, CSS),
      h('div', { className: 'sshb-desc', key: 'l' }, t('readingHost')),
    ])
  }

  if (store.error !== null && data === null) {
    return h('div', { className: 'sshb-page' }, [
      h('style', { key: 's' }, CSS),
      h('div', { className: 'sshb-error', key: 'e' }, `${t('loadFailed')} (${store.error})`),
      h('button', { key: 'r', type: 'button', className: 'sshb-btn', onClick: () => void handleRefresh() }, t('retry')),
    ])
  }

  if (data?.mode === 'guest') {
    const settings = data.settings ?? {}
    return h('div', { className: 'sshb-page' }, [
      h('style', { key: 's' }, CSS),
      h('div', { className: 'sshb-head', key: 'head' }, [
        h('h2', { className: 'sshb-title', key: 't' }, t('guestTitle', { host: data.guestHostLabel || data.guestHost || 'SSH' })),
        h('p', { className: 'sshb-desc', key: 'd' }, t('guestDesc')),
      ]),
      h('div', { className: 'sshb-card', key: 'appearance' }, [
        h('div', { className: 'sshb-section-title', key: 'at' }, t('appearanceHeading')),
        h('div', { className: 'sshb-swatches', key: 'sw' }, [
          ...PRESET_COLORS.map((hex) => h('button', {
            key: hex, type: 'button', className: 'sshb-swatch',
            style: { background: hex },
            'data-active': String((settings.iconColor ?? '').toLowerCase() === hex.toLowerCase()),
            onClick: () => void patchSettings({ iconColorMode: 'unified', iconColor: hex }),
          })),
          h('input', {
            key: 'custom', type: 'color', className: 'sshb-color-input',
            value: settings.iconColor ?? '#0EA5E9',
            onChange: (e) => void patchSettings({ iconColorMode: 'unified', iconColor: e.target.value }),
          }),
        ]),
        h('label', { className: 'sshb-check', key: 'badge' }, [
          h('input', {
            key: 'cb', type: 'checkbox', checked: settings.showHostBadge !== false,
            onChange: (e) => void patchSettings({ showHostBadge: e.target.checked }),
          }),
          h('span', { key: 'lb' }, t('showBadgeLabel')),
        ]),
      ]),
    ])
  }

  if (data?.mode !== 'controller') {
    return h('div', { className: 'sshb-page' }, [
      h('style', { key: 's' }, CSS),
      h('div', { className: 'sshb-desc', key: 'u' }, t('unsupportedHost')),
    ])
  }

  const settings = data.settings ?? {}
  const hosts = data.hosts ?? []

  return h('div', { className: 'sshb-page' }, [
    h('style', { key: 's' }, CSS),
    h('div', { className: 'sshb-head', key: 'head' }, [
      h('h2', { className: 'sshb-title', key: 't' }, t('sectionTitle')),
      h('p', { className: 'sshb-desc', key: 'd' }, t('sectionDesc')),
    ]),

    actionError ? h('div', { className: 'sshb-error', key: 'err' }, actionError) : null,

    h('div', { className: 'sshb-section', key: 'hosts' }, [
      h('div', { className: 'sshb-section-head', key: 'sh' }, [
        h('div', { className: 'sshb-section-title', key: 'st' }, t('hostsHeading')),
        h('div', { className: 'sshb-row-right', key: 'sr' }, [
          h('button', {
            key: 'add', type: 'button', className: 'sshb-btn', 'data-primary': 'true',
            onClick: openAddForm,
          }, t('btnAddHost')),
          h('button', {
            key: 'ref', type: 'button', className: 'sshb-btn', disabled: refreshing,
            onClick: () => void handleRefresh(),
          }, refreshing ? t('refreshing') : t('refresh')),
        ]),
      ]),

      formOpen
        ? h('form', { className: 'sshb-card', key: 'host-form', onSubmit: (e) => void handleSaveHost(e) }, [
          h('div', { className: 'sshb-section-title', key: 'ft' }, form.editingId ? t('editHostTitle') : t('addHostTitle')),
          !form.editingId
            ? h('div', { className: 'sshb-field', key: 'quick' }, [
              h('label', { key: 'l', className: 'sshb-field-label' }, t('quickParseLabel')),
              h('div', { key: 'r', className: 'sshb-path-bar' }, [
                h('input', {
                  key: 'qi', type: 'text', className: 'sshb-input sshb-path-input',
                  value: form.quickCommand,
                  placeholder: t('quickParsePlaceholder'),
                  onChange: (e) => setForm((p) => ({ ...p, quickCommand: e.target.value })),
                }),
                h('button', { key: 'qb', type: 'button', className: 'sshb-btn', onClick: applyQuickParse }, t('quickParseBtn')),
              ]),
            ])
            : null,
          h('div', { className: 'sshb-form-grid', key: 'grid' }, [
            h('div', { className: 'sshb-field', key: 'alias' }, [
              h('label', { key: 'l', className: 'sshb-field-label' }, t('fieldAlias')),
              h('input', {
                key: 'i', type: 'text', className: 'sshb-input',
                value: form.label,
                placeholder: t('fieldAliasPlaceholder'),
                onChange: (e) => setForm((p) => ({
                  ...p,
                  label: e.target.value,
                  ...(p.editingId ? {} : { id: e.target.value }),
                })),
              }),
            ]),
            h('div', { className: 'sshb-field', key: 'host' }, [
              h('label', { key: 'l', className: 'sshb-field-label' }, t('fieldHost')),
              h('input', {
                key: 'i', type: 'text', className: 'sshb-input', required: true,
                value: form.host,
                placeholder: t('fieldHostPlaceholder'),
                onChange: (e) => setForm((p) => ({ ...p, host: e.target.value })),
              }),
            ]),
            h('div', { className: 'sshb-field', key: 'user' }, [
              h('label', { key: 'l', className: 'sshb-field-label' }, t('fieldUser')),
              h('input', {
                key: 'i', type: 'text', className: 'sshb-input',
                value: form.user,
                placeholder: t('fieldUserPlaceholder'),
                onChange: (e) => setForm((p) => ({ ...p, user: e.target.value })),
              }),
            ]),
            h('div', { className: 'sshb-field', key: 'port' }, [
              h('label', { key: 'l', className: 'sshb-field-label' }, t('fieldPort')),
              h('input', {
                key: 'i', type: 'number', min: 1, max: 65535, className: 'sshb-input',
                value: form.port,
                onChange: (e) => setForm((p) => ({ ...p, port: e.target.value })),
              }),
            ]),
            h('div', { className: 'sshb-field', key: 'identity' }, [
              h('label', { key: 'l', className: 'sshb-field-label' }, t('fieldIdentity')),
              h('input', {
                key: 'i', type: 'text', className: 'sshb-input',
                value: form.identityFile,
                placeholder: t('fieldIdentityPlaceholder'),
                onChange: (e) => setForm((p) => ({ ...p, identityFile: e.target.value })),
              }),
            ]),
            h('div', { className: 'sshb-field', key: 'jump' }, [
              h('label', { key: 'l', className: 'sshb-field-label' }, t('fieldProxyJump')),
              h('input', {
                key: 'i', type: 'text', className: 'sshb-input',
                value: form.proxyJump,
                placeholder: t('fieldProxyJumpPlaceholder'),
                onChange: (e) => setForm((p) => ({ ...p, proxyJump: e.target.value })),
              }),
            ]),
            h('div', { className: 'sshb-field sshb-field-full', key: 'extra' }, [
              h('label', { key: 'l', className: 'sshb-field-label' }, t('fieldExtraArgs')),
              h('input', {
                key: 'i', type: 'text', className: 'sshb-input',
                value: form.extraArgs,
                placeholder: t('fieldExtraArgsPlaceholder'),
                onChange: (e) => setForm((p) => ({ ...p, extraArgs: e.target.value })),
              }),
            ]),
          ]),
          h('div', { className: 'sshb-row-right', key: 'acts' }, [
            h('button', { key: 'sv', type: 'submit', className: 'sshb-btn', 'data-primary': 'true', disabled: savingHost || !form.host.trim() }, t('btnSaveHost')),
            h('button', { key: 'cl', type: 'button', className: 'sshb-btn', onClick: () => setFormOpen(false) }, t('btnCancel')),
          ]),
        ])
        : null,

      hosts.length === 0
        ? h('div', { className: 'sshb-card', key: 'empty' }, h('div', { className: 'sshb-desc' }, t('hostsEmpty')))
        : hosts.map((item) => {
          const hostState = item.hostState ?? { status: 'stopped', url: null, logs: [] }
          const hostStatus = effectiveHostStatus(item, store.connectingByHost?.[item.id])
          const probe = item.probe ?? null
          const accent = colorForHost(data, item.id)
          const hasDetails = probe !== null
          const isExpanded = openHosts[item.id] === true
          const detailsId = `sshb-details-${item.id}`
          const logsVisible = openLogs[item.id] === true
          const isBusy = busyHost?.startsWith(`${item.id}:`) || hostStatus === 'deploying' || hostStatus === 'starting'

          const toggleHost = () => {
            if (!hasDetails) return
            setOpenHosts((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
          }
          const onHeaderClick = (event) => {
            if (!hasDetails) return
            if (event.target?.closest?.('button, input, a, label')) return
            if (typeof window !== 'undefined' && window.getSelection?.()?.toString()) return
            toggleHost()
          }

          const hostLabel = {
            running: t('hostRunning'),
            starting: t('hostStarting'),
            deploying: t('hostDeploying'),
            stopped: probe?.dshReady ? t('hostStopped') : t('hostNotDeployed'),
            error: t('hostError'),
          }[hostStatus] ?? t('hostStopped')

          const hostTone = hostStatus === 'running' ? 'ok' : hostStatus === 'error' ? 'err' : (hostStatus === 'starting' || hostStatus === 'deploying' ? 'warn' : undefined)

          return h('div', {
            key: item.id,
            className: 'sshb-card',
            'data-running': String(hostState.status === 'running'),
            'data-expanded': String(hasDetails && isExpanded),
            style: item.hidden ? { opacity: 0.6 } : undefined,
          }, [
            h('div', {
              className: 'sshb-card-head',
              key: 'head',
              'data-expandable': hasDetails ? 'true' : 'false',
              onClick: onHeaderClick,
            }, [
              h('div', { className: 'sshb-row', key: 'top' }, [
                h('div', { className: 'sshb-row-left', key: 'l' }, [
                  h('input', {
                    key: 'col', type: 'color', className: 'sshb-color-input',
                    title: item.label || item.id,
                    value: accent,
                    onChange: (e) => void patchSettings({ hostColors: { [item.id]: e.target.value } }),
                  }),
                  h('span', { key: 'nm', className: 'sshb-host-name' }, item.label || item.id),
                  h('span', { key: 'addr', className: 'sshb-host-addr' }, formatHostEndpoint(item)),
                  h('span', { key: 'src', className: 'sshb-pill' }, item.source === 'ssh-config' ? t('sourceSshConfig') : t('sourceManual')),
                  h('span', { key: 'hst', className: 'sshb-pill', 'data-tone': hostTone }, [
                    hostStatus === 'starting' || hostStatus === 'deploying'
                      ? h(SpinnerSvg, { key: 'sp', size: 10 })
                      : null,
                    h('span', { key: 'tx' }, hostLabel),
                  ]),
                ]),
                h('div', { className: 'sshb-row-right', key: 'r' }, [
                  hostState.status === 'running'
                    ? [
                      h('button', {
                        key: 'open', type: 'button', className: 'sshb-btn', 'data-primary': 'true',
                        onClick: () => openWorkbenchFor(item.id, { autoStart: false }),
                      }, t('btnOpenEmbedded')),
                      h('button', {
                        key: 'tab', type: 'button', className: 'sshb-btn',
                        onClick: () => window.open(hostState.proxyPath || hostState.authUrl || hostState.url, '_blank', 'noopener'),
                      }, t('btnOpenTab')),
                      h('button', {
                        key: 'restart', type: 'button', className: 'sshb-btn', disabled: isBusy,
                        onClick: () => void runHostAction(item.id, 'restart-host'),
                      }, t('btnRestart')),
                      h('button', {
                        key: 'stop', type: 'button', className: 'sshb-btn', 'data-danger': 'true', disabled: isBusy,
                        onClick: () => void runHostAction(item.id, 'stop-host'),
                      }, t('btnStop')),
                    ]
                    : [
                      h('button', {
                        key: 'start', type: 'button', className: 'sshb-btn', 'data-primary': 'true', disabled: isBusy,
                        onClick: () => void runHostAction(item.id, 'start-host'),
                      }, probe?.dshReady ? t('btnStart') : t('wbDeployAndStart')),
                      probe?.dshReady
                        ? h('button', {
                          key: 'redep', type: 'button', className: 'sshb-btn', disabled: isBusy,
                          onClick: () => void runHostAction(item.id, 'setup-host'),
                        }, t('btnRedeploy'))
                        : null,
                    ],
                  h('button', {
                    key: 'insp', type: 'button', className: 'sshb-btn', disabled: isBusy,
                    onClick: () => void runHostAction(item.id, 'inspect'),
                  }, t('btnInspect')),
                  item.source === 'manual'
                    ? [
                      h('button', {
                        key: 'edit', type: 'button', className: 'sshb-btn', disabled: isBusy,
                        onClick: () => openEditForm(item),
                      }, t('btnEdit')),
                      h('button', {
                        key: 'del', type: 'button', className: 'sshb-btn', 'data-danger': 'true', disabled: isBusy,
                        onClick: () => void runHostAction(item.id, 'remove-host'),
                      }, t('btnDelete')),
                    ]
                    : null,
                  hostState.logs?.length > 0
                    ? h('button', {
                      key: 'log', type: 'button', className: 'sshb-btn',
                      onClick: () => setOpenLogs((prev) => ({ ...prev, [item.id]: !prev[item.id] })),
                    }, logsVisible ? t('btnHideLogs') : t('btnLogs'))
                    : null,
                ]),
              ]),
              hasDetails
                ? h('button', {
                  key: 'expand',
                  type: 'button',
                  className: 'sshb-expand-btn',
                  'aria-expanded': isExpanded ? 'true' : 'false',
                  'aria-controls': detailsId,
                  'aria-label': isExpanded ? t('collapseDetails') : t('expandDetails'),
                  title: isExpanded ? t('collapseDetails') : t('expandDetails'),
                  onClick: (event) => {
                    event.stopPropagation()
                    toggleHost()
                  },
                }, h('svg', {
                  className: 'sshb-expand-caret',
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
              ? h('div', { className: 'sshb-card-body', id: detailsId, key: 'body' }, [
                probe.error ? h('div', { className: 'sshb-error', key: 'perr' }, probe.error) : null,
                h('div', { className: 'sshb-meta-grid', key: 'meta' }, [
                  h('div', { key: 'n', className: 'sshb-meta-item' }, [
                    h('span', { key: 'k', className: 'sshb-meta-k' }, t('envNode')),
                    h('span', { key: 'v', className: 'sshb-meta-v' }, probe.nodeVersion || t('envMissing')),
                  ]),
                  h('div', { key: 'd', className: 'sshb-meta-item' }, [
                    h('span', { key: 'k', className: 'sshb-meta-k' }, t('envDsh')),
                    h('span', { key: 'v', className: 'sshb-meta-v' }, probe.dshReady ? (probe.dshVersion || t('envInstalled')) : t('envMissing')),
                  ]),
                  h('div', { key: 'c', className: 'sshb-meta-item' }, [
                    h('span', { key: 'k', className: 'sshb-meta-k' }, t('envCliBridge')),
                    h('span', { key: 'v', className: 'sshb-meta-v' }, probe.hasCliBridge ? t('envInstalled') : t('envMissing')),
                  ]),
                  h('div', { key: 'cl', className: 'sshb-meta-item' }, [
                    h('span', { key: 'k', className: 'sshb-meta-k' }, t('envClis')),
                    h('span', { key: 'v', className: 'sshb-meta-v' }, probe.clis?.length ? probe.clis.map((c) => c.id).join(', ') : t('envNone')),
                  ]),
                ]),
              ])
              : null,

            hostState.lastError ? h('div', { className: 'sshb-error', key: 'herr' }, hostState.lastError) : null,
            logsVisible && hostState.logs?.length > 0
              ? h('pre', { className: 'sshb-logs', key: 'lpre' }, hostState.logs.join('\n'))
              : null,
          ])
        }),
    ]),

    h('div', { className: 'sshb-card', key: 'appearance' }, [
      h('div', { className: 'sshb-section-title', key: 'at' }, t('appearanceHeading')),
      h('div', { className: 'sshb-desc', key: 'ad' }, t('appearanceDesc')),
      h('div', { className: 'sshb-row', key: 'mode' }, [
        h('span', { key: 'l', style: { fontSize: '13px' } }, t('colorModeLabel')),
        h('div', { className: 'sshb-seg', key: 'seg' }, [
          h('button', {
            key: 'ph', type: 'button', className: 'sshb-seg-btn',
            'data-active': String(settings.iconColorMode !== 'unified'),
            onClick: () => void patchSettings({ iconColorMode: 'per-host' }),
          }, t('colorModePerHost')),
          h('button', {
            key: 'un', type: 'button', className: 'sshb-seg-btn',
            'data-active': String(settings.iconColorMode === 'unified'),
            onClick: () => void patchSettings({ iconColorMode: 'unified' }),
          }, t('colorModeUnified')),
        ]),
      ]),
      settings.iconColorMode === 'unified'
        ? h('div', { className: 'sshb-row', key: 'ucol' }, [
          h('span', { key: 'l', style: { fontSize: '13px' } }, t('unifiedColorLabel')),
          h('div', { className: 'sshb-swatches', key: 'sw' }, [
            ...PRESET_COLORS.map((hex) => h('button', {
              key: hex, type: 'button', className: 'sshb-swatch',
              style: { background: hex },
              'data-active': String((settings.iconColor ?? '').toLowerCase() === hex.toLowerCase()),
              onClick: () => void patchSettings({ iconColor: hex }),
            })),
            h('input', {
              key: 'custom', type: 'color', className: 'sshb-color-input',
              value: settings.iconColor ?? '#0EA5E9',
              onChange: (e) => void patchSettings({ iconColor: e.target.value }),
            }),
          ]),
        ])
        : null,
      h('label', { className: 'sshb-check', key: 'badge' }, [
        h('input', {
          key: 'cb', type: 'checkbox', checked: settings.showHostBadge !== false,
          onChange: (e) => void patchSettings({ showHostBadge: e.target.checked }),
        }),
        h('span', { key: 'lb' }, t('showBadgeLabel')),
      ]),
    ]),

    h('div', { className: 'sshb-card', key: 'picker' }, [
      h('div', { className: 'sshb-section-title', key: 'pt' }, t('pickerHeading')),
      h('div', { className: 'sshb-row', key: 'dtab' }, [
        h('span', { key: 'l', style: { fontSize: '13px' } }, t('defaultTabLabel')),
        h('div', { className: 'sshb-seg', key: 'seg' }, [
          h('button', {
            key: 'rem', type: 'button', className: 'sshb-seg-btn',
            'data-active': String(settings.defaultPickerTab === 'remember'),
            onClick: () => void patchSettings({ defaultPickerTab: 'remember' }),
          }, t('tabRemember')),
          h('button', {
            key: 'ssh', type: 'button', className: 'sshb-seg-btn',
            'data-active': String(settings.defaultPickerTab === 'ssh'),
            onClick: () => void patchSettings({ defaultPickerTab: 'ssh' }),
          }, t('tabSsh')),
          h('button', {
            key: 'loc', type: 'button', className: 'sshb-seg-btn',
            'data-active': String(settings.defaultPickerTab === 'local'),
            onClick: () => void patchSettings({ defaultPickerTab: 'local' }),
          }, t('tabLocal')),
        ]),
      ]),
      h('div', { className: 'sshb-row', key: 'idle' }, [
        h('span', { key: 'l', style: { fontSize: '13px' } }, t('idleSleepLabel')),
        h('div', { className: 'sshb-seg', key: 'seg' }, [
          ...[
            [0, t('idleSleepOff')],
            [15, t('idleSleep15m')],
            [30, t('idleSleep30m')],
            [60, t('idleSleep60m')],
          ].map(([mins, label]) => h('button', {
            key: String(mins),
            type: 'button',
            className: 'sshb-seg-btn',
            'data-active': String((settings.idleSleepMinutes ?? 0) === mins),
            onClick: () => void patchSettings({ idleSleepMinutes: mins }),
          }, label)),
        ]),
      ]),
      h('div', { className: 'sshb-row', key: 'hk' }, [
        h('span', { key: 'l', style: { fontSize: '13px' } }, t('hostKeyLabel')),
        h('div', { className: 'sshb-seg', key: 'seg' }, [
          ...[
            ['accept-new', t('hostKeyAcceptNew')],
            ['yes', t('hostKeyYes')],
            ['no', t('hostKeyNo')],
          ].map(([mode, label]) => h('button', {
            key: mode,
            type: 'button',
            className: 'sshb-seg-btn',
            'data-active': String((settings.strictHostKeyChecking ?? 'accept-new') === mode),
            onClick: () => void patchSettings({ strictHostKeyChecking: mode }),
          }, label)),
        ]),
      ]),
      h('label', { className: 'sshb-check', key: 'sshcfg' }, [
        h('input', {
          key: 'cb', type: 'checkbox', checked: settings.useSshConfig !== false,
          onChange: (e) => void patchSettings({ useSshConfig: e.target.checked }),
        }),
        h('span', { key: 'lb' }, t('useSshConfigLabel')),
      ]),
      h('label', { className: 'sshb-check', key: 'syncdsh' }, [
        h('input', {
          key: 'cb', type: 'checkbox', checked: settings.syncDshSettings !== false,
          onChange: (e) => void patchSettings({ syncDshSettings: e.target.checked }),
        }),
        h('span', { key: 'lb' }, t('syncDshSettingsLabel')),
      ]),
      h('label', { className: 'sshb-check', key: 'synccli' }, [
        h('input', {
          key: 'cb', type: 'checkbox', checked: settings.syncCliBridge !== false,
          onChange: (e) => void patchSettings({ syncCliBridge: e.target.checked }),
        }),
        h('span', { key: 'lb' }, t('syncCliBridgeLabel')),
      ]),
      h('label', { className: 'sshb-check', key: 'synccred' }, [
        h('input', {
          key: 'cb', type: 'checkbox', checked: settings.syncCredentials !== false,
          onChange: (e) => void patchSettings({ syncCredentials: e.target.checked }),
        }),
        h('span', { key: 'lb' }, t('syncCredsLabel')),
      ]),
      h('div', { className: 'sshb-row', key: 'hid' }, [
        h('span', { key: 'l', style: { fontSize: '13px' } }, t('hiddenHostsLabel')),
        h('div', { className: 'sshb-row-right', key: 'r' }, [
          h('input', {
            key: 'inp', type: 'text', className: 'sshb-input', style: { width: '240px' },
            value: hiddenInput,
            onChange: (e) => setHiddenInput(e.target.value),
          }),
          h('button', {
            key: 'sv', type: 'button', className: 'sshb-btn',
            onClick: () => void patchSettings({
              hiddenHosts: hiddenInput.split(',').map((s) => s.trim()).filter(Boolean),
            }),
          }, t('saveHidden')),
        ]),
      ]),
    ]),
  ])
}
