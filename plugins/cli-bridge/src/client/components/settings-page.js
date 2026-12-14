import { React, h } from '../../../../../shared/client/react.js'
import { request } from '../api.js'
import { formatFastModeDesc, setFastModeForRoute, useFastModeStore } from '../stores/fast-mode.js'
import CSS from '../styles/settings.css'
import { BoltIcon, FastModeSwitch } from './codex-fast.js'
import { modelName, QuotaBlock } from './composer-quota.js'

export function StatusDot({ status, t }) {
  const label = t(status)
  return h('span', {
    className: 'clib-dot',
    'data-status': status,
    role: 'img',
    'aria-label': label,
    title: label,
  })
}

export function ModelPicker({ provider, models, t, defaultOpen = false }) {
  const [open, setOpen] = React.useState(defaultOpen)
  const panelId = `clib-models-${provider.id}`
  const count = models.length
  const probed = provider.probed !== false
  if (!probed) {
    return h('div', { className: 'clib-picker' }, [
      h('div', { className: 'clib-hint', key: 'reading', role: 'status' }, t('modelsReading')),
    ])
  }
  if (provider.signedIn === false) {
    return h('div', { className: 'clib-picker' }, [
      h('div', { className: 'clib-hint', key: 'signin' }, t('modelsNeedSignIn', { cmd: provider.loginHint ?? provider.name })),
    ])
  }
  return h('div', { className: 'clib-picker' }, [
    h('button', {
      key: 'toggle',
      type: 'button',
      className: 'clib-select',
      'aria-expanded': open ? 'true' : 'false',
      'aria-controls': panelId,
      onClick: () => setOpen((current) => !current),
    }, [
      h('span', { className: 'clib-select-label', key: 'l' }, t(open ? 'modelsCollapse' : 'modelsExpand')),
      h('span', { className: 'clib-select-count', key: 'c' }, String(count)),
      h('svg', {
        key: 'caret',
        className: 'clib-select-caret',
        viewBox: '0 0 10 10',
        'aria-hidden': true,
        style: { transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .12s ease' },
      }, h('path', {
        d: 'M2 4l3 3 3-3',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.4,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      })),
    ]),
    open
      ? (count === 0
        ? h('div', { className: 'clib-hint', id: panelId, key: 'empty' }, t('noModels'))
        : h('div', { id: panelId, key: 'list', role: 'region', 'aria-label': t('modelsExpand') }, [
          h('div', { className: 'clib-models', key: 'grid' }, models.map((model) => h('div', {
            className: 'clib-model',
            key: model.id,
          }, [
            h('span', { className: 'clib-model-name', key: 'n' }, modelName(model)),
            model.name === model.id
              ? null
              : h('span', { className: 'clib-model-id', key: 'i' }, model.id),
          ]))),
          provider.connected
            ? null
            : h('div', { className: 'clib-hint', key: 'hint', style: { paddingTop: 6 } }, t('modelsNotConnected')),
        ]))
      : null,
  ])
}

export function describeNotice(notice, provider, t) {
  if (notice === null || notice === undefined) return null
  if (notice.action === 'install') {
    if (notice.status === 'installed') {
      const version = notice.afterVersion || provider?.version || null
      const needsLogin = provider?.status !== 'ready' && typeof notice.loginHint === 'string' && notice.loginHint !== ''
      if (needsLogin) {
        return {
          tone: 'success',
          text: version
            ? t('installedVersionSignIn', { version, cmd: notice.loginHint })
            : t('installedSignIn', { cmd: notice.loginHint }),
        }
      }
      return {
        tone: 'success',
        text: version ? t('installedVersion', { version }) : t('installed'),
      }
    }
    if (notice.status === 'already-installed') return { tone: 'info', text: t('alreadyInstalled') }
    if (notice.status === 'installed-restart-needed') return { tone: 'warn', text: t('installedRestartNeeded') }
    return { tone: 'error', text: t('installFailed', { error: notice.error || t('saveFailed') }) }
  }
  if (notice.action === 'update') {
    if (notice.status === 'updated-restart-needed') return { tone: 'info', text: t('codexDesktopUpdateRestart') }
    if (notice.status === 'update-terminal-opened') return { tone: 'info', text: t('updateTerminalOpened') }
    if (notice.status === 'update-in-progress') return { tone: 'info', text: t('updateInProgress') }
    if (notice.status === 'up-to-date') {
      const version = notice.afterVersion || notice.beforeVersion || notice.latestVersion || provider?.version || null
      return {
        tone: 'info',
        text: version ? t('upToDateVersion', { version }) : t('upToDate'),
      }
    }
    if (notice.status === 'updated') {
      const before = notice.beforeVersion || null
      const after = notice.afterVersion || provider?.version || null
      const text = before && after && before !== after
        ? t('updatedFromTo', { before, after })
        : after
          ? t('updatedTo', { after })
          : t('updatedGeneric')
      return { tone: 'success', text }
    }
    if (notice.status === 'not-installed') return { tone: 'warn', text: t('updateNotInstalled') }
    return { tone: 'error', text: t('updateFailed', { error: notice.error || t('saveFailed') }) }
  }
  if (notice.action === 'login') {
    const name = provider?.name || ''
    if (notice.status === 'launched') {
      return {
        tone: 'info',
        text: t('loginLaunched', { name }),
        loginHelper: true,
        command: notice.command || provider?.loginHint || null,
        stillSignedOut: notice.stillSignedOut === true,
      }
    }
    if (notice.status === 'manual') {
      return {
        tone: 'warn',
        text: t('loginManual', { name }),
        loginHelper: true,
        command: notice.command || provider?.loginHint || null,
        stillSignedOut: notice.stillSignedOut === true,
      }
    }
    if (notice.status === 'signed-in') {
      return { tone: 'success', text: t('loginSignedIn', { name }) }
    }
    if (notice.status === 'not-installed') {
      return { tone: 'warn', text: t('loginNotInstalled') }
    }
    return {
      tone: 'error',
      text: t('loginFailed', { error: notice.error || t('saveFailed') }),
      loginHelper: Boolean(notice.command || provider?.loginHint),
      command: notice.command || provider?.loginHint || null,
      stillSignedOut: false,
    }
  }
  return null
}

export async function copyToClipboard(text) {
  if (typeof text !== 'string' || text === '') return false
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall back to execCommand */
  }
  try {
    const el = document.createElement('textarea')
    el.value = text
    el.setAttribute('readonly', '')
    el.style.position = 'fixed'
    el.style.opacity = '0'
    document.body.appendChild(el)
    el.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(el)
    return ok
  } catch {
    return false
  }
}

/**
 * Read-only inventory of the vendor CLI's own plugins, MCP servers and
 * skills. Loaded on demand: reading them spawns the CLI, which is too
 * costly to do for every card on every settings visit.
 */
export function ExtensionsBlock({ provider, t }) {
  const [open, setOpen] = React.useState(false)
  const [state, setState] = React.useState({ phase: 'idle', data: null, error: null, showBuiltin: false })

  const load = React.useCallback(async () => {
    setState((current) => ({ ...current, phase: 'loading', error: null }))
    try {
      const body = await request('POST', {
        action: 'extensions',
        route: provider.route,
        ...(provider.distro === undefined || provider.distro === null ? {} : { distro: provider.distro }),
      })
      setState({ phase: 'ready', data: body.extensions ?? null, error: null, showBuiltin: false })
    } catch (error) {
      setState({
        phase: 'error',
        data: null,
        error: error instanceof Error ? error.message : String(error),
        showBuiltin: false,
      })
    }
  }, [provider.route, provider.distro])

  const toggle = () => {
    const next = !open
    setOpen(next)
    if (next && state.phase === 'idle') void load()
  }

  const data = state.data
  const plugins = Array.isArray(data?.plugins) ? data.plugins : []
  const servers = Array.isArray(data?.mcp) ? data.mcp : []
  const skills = Array.isArray(data?.skills) ? data.skills : []
  const customSkills = skills.filter((skill) => skill.builtin !== true)
  const builtinSkills = skills.filter((skill) => skill.builtin === true)
  const total = plugins.length + servers.length + customSkills.length
  const summary = state.phase === 'ready' ? String(total) : null

  const group = (key, title, rows, emptyText) => h('div', { className: 'clib-ext-group', key }, [
    h('div', { className: 'clib-ext-title', key: 't' }, `${title} (${rows.length})`),
    rows.length === 0
      ? h('div', { className: 'clib-ext-desc', key: 'empty' }, emptyText)
      : h('div', { className: 'clib-ext-list', key: 'list' }, rows),
  ])

  return h('div', { className: 'clib-ext' }, [
    h('button', {
      key: 'toggle',
      type: 'button',
      className: 'clib-select',
      'aria-expanded': open ? 'true' : 'false',
      onClick: toggle,
    }, [
      h('span', { className: 'clib-select-label', key: 'l' }, t('extToggle')),
      summary === null ? null : h('span', { className: 'clib-select-count', key: 'c' }, summary),
      h('svg', {
        key: 'caret',
        className: 'clib-select-caret',
        viewBox: '0 0 10 10',
        'aria-hidden': true,
        style: { transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .12s ease' },
      }, h('path', {
        d: 'M2 4l3 3 3-3',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.4,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      })),
    ]),
    open
      ? (state.phase === 'loading'
        ? h('div', { className: 'clib-hint', key: 'loading', role: 'status' }, t('extLoading'))
        : state.phase === 'error'
          ? h('div', { className: 'clib-hint', key: 'error', role: 'alert' }, [
            h('span', { key: 'm' }, t('extFailed', { error: state.error })),
            h('button', { key: 'r', type: 'button', className: 'clib-btn', onClick: () => void load() }, t('retry')),
          ])
          : data?.missing === true
            ? h('div', { className: 'clib-hint', key: 'missing' }, t('extMissing'))
            : h('div', { key: 'body' }, [
              group('plugins', t('extPlugins'), plugins.map((plugin) => h('div', { className: 'clib-ext-row', key: `p:${plugin.name}` }, [
                h('span', { key: 'n', className: 'clib-ext-name' }, plugin.name),
                plugin.version === null ? null : h('span', { key: 'v', className: 'clib-pill' }, plugin.version),
                plugin.enabled === false ? h('span', { key: 'd', className: 'clib-pill' }, t('extDisabled')) : null,
              ])), t('extNoPlugins')),
              group('mcp', t('extMcp'), servers.map((server) => h('div', { className: 'clib-ext-row', key: `m:${server.name}` }, [
                h('span', { key: 'n', className: 'clib-ext-name' }, server.name),
                server.transport ? h('span', { key: 'tr', className: 'clib-pill' }, server.transport) : null,
                server.enabled === false ? h('span', { key: 'd', className: 'clib-pill' }, t('extDisabled')) : null,
              ])), t('extNoMcp')),
              group('skills', t('extSkills'), customSkills.map((skill) => h('div', { className: 'clib-ext-row', key: `s:${skill.id}` }, [
                h('span', { key: 'n', className: 'clib-ext-name' }, skill.name),
                skill.description === null ? null : h('span', { key: 'd', className: 'clib-ext-desc' }, skill.description),
              ])), t('extNoSkills')),
              builtinSkills.length === 0
                ? null
                : h('div', { className: 'clib-ext-group', key: 'builtin' }, [
                  h('button', {
                    key: 'b',
                    type: 'button',
                    className: 'clib-btn',
                    onClick: () => setState((current) => ({ ...current, showBuiltin: !current.showBuiltin })),
                  }, state.showBuiltin ? t('extBuiltinHide') : t('extBuiltinToggle', { count: builtinSkills.length })),
                  state.showBuiltin
                    ? h('div', { className: 'clib-ext-list', key: 'list' }, builtinSkills.map((skill) => h('div', { className: 'clib-ext-row', key: `b:${skill.id}` }, [
                      h('span', { key: 'n', className: 'clib-ext-name' }, skill.name),
                      h('span', { key: 'p', className: 'clib-pill' }, t('extBuiltin')),
                    ])))
                    : null,
                ]),
            ]))
      : null,
  ])
}

export function ProviderCard({ provider, connected, pendingAction, busy, notice, checkingLogin, watchingLogin, t, now, onToggle, onInstall, onUpdate, onLogin, onCheckLogin, onDismissNotice }) {
  const [copied, setCopied] = React.useState(false)
  const [expanded, setExpanded] = React.useState(false)
  const fastState = useFastModeStore()
  const models = provider.availableModels ?? provider.models ?? []
  const missing = provider.status === 'missing'
  const detecting = provider.probed === false
  const signedOut = provider.signedIn === false
  const needsLogin = !missing && !detecting && (signedOut || provider.status === 'found')
  const pillText = detecting ? t('detecting') : connected ? t('connected') : missing ? t('missing') : t('notConnected')
  const showToggle = !missing || connected
  const activeAction = pendingAction ?? provider.busyAction ?? null
  const disabled = activeAction !== null || busy
  const formattedNotice = describeNotice(notice, provider, t)
  const supportsFast = provider.supportsFastMode === true
  const fastEnabled = fastState.byRoute[provider.route]?.enabled ?? (provider.fastMode === true)
  const hasQuota = Array.isArray(provider.quota) && provider.quota.length > 0
  const hasDetails = !missing || hasQuota
  const detailsId = `clib-details-${provider.route ?? provider.id}`
  const toggleExpanded = () => {
    if (!hasDetails) return
    setExpanded((current) => !current)
  }
  const onHeaderClick = (event) => {
    if (!hasDetails) return
    if (event.target?.closest?.('button, input, a, label')) return
    if (typeof window !== 'undefined' && window.getSelection?.()?.toString()) return
    toggleExpanded()
  }
  const handleCopy = async (cmd) => {
    const ok = await copyToClipboard(cmd)
    if (!ok) return
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  return h('div', {
    className: 'clib-card',
    'data-status': provider.status,
    'data-connected': connected ? 'true' : 'false',
    'data-expanded': hasDetails && expanded ? 'true' : 'false',
  }, [
    h('div', {
      className: 'clib-card-head',
      key: 'head',
      'data-expandable': hasDetails ? 'true' : 'false',
      onClick: onHeaderClick,
    }, [
      h('div', { className: 'clib-card-top', key: 'top' }, [
        h('div', { className: 'clib-id', key: 'id' }, [
          h(StatusDot, { status: provider.status, t, key: 'dot' }),
          h('div', { key: 'text' }, [
            h('div', { className: 'clib-name', key: 'n' }, provider.name),
            h('div', { className: 'clib-vendor-row', key: 'vr' }, [
              h('span', { className: 'clib-vendor', key: 'v' }, provider.vendor),
              !missing && typeof provider.version === 'string' && provider.version !== ''
                ? h('span', { className: 'clib-version', key: 'ver' }, provider.version)
                : null,
            ]),
            !missing
              ? h('div', { className: 'clib-caps', key: 'caps' }, [
                provider.images ? h('span', { className: 'clib-cap', key: 'img' }, t('capImages')) : null,
                supportsFast ? h('span', { className: 'clib-cap', key: 'fast', 'data-accent': fastEnabled ? 'true' : 'false' }, t('capFastMode')) : null,
                provider.acp ? h('span', { className: 'clib-cap', key: 'acp' }, t('capAcp')) : null,
                provider.streamJson ? h('span', { className: 'clib-cap', key: 'stream' }, t('capStream')) : null,
                hasQuota
                  ? h('span', { className: 'clib-cap', key: 'quota' }, t('capQuota'))
                  : null,
                provider.permissionAware
                  ? h('span', { className: 'clib-cap', key: 'perm', 'data-accent': 'true' }, t('capPermission'))
                  : null,
              ])
              : null,
          ]),
        ]),
        h('div', { className: 'clib-side', key: 'side' }, [
          h('span', { className: 'clib-pill', 'data-on': connected ? 'true' : 'false', key: 'pill' }, pillText),
          needsLogin
            ? h('span', {
              className: 'clib-pill',
              'data-tone': 'warn',
              key: 'signin',
              title: provider.loginHint || undefined,
            }, t('signedOut'))
            : null,
          needsLogin
            ? h('button', {
              key: 'login',
              type: 'button',
              className: 'clib-btn',
              'data-primary': 'true',
              disabled,
              title: provider.loginHint || undefined,
              onClick: () => onLogin(provider.route),
            }, activeAction === 'login' ? t('loggingIn') : t('login'))
            : null,
          missing
            ? h('button', {
              key: 'install',
              type: 'button',
              className: 'clib-btn',
              'data-primary': connected ? 'false' : 'true',
              disabled,
              onClick: () => onInstall(provider.route),
            }, activeAction === 'install' ? t('installing') : t('install'))
            : h('button', {
              key: 'update',
              type: 'button',
              className: 'clib-btn',
              'data-primary': 'false',
              disabled,
              onClick: () => onUpdate(provider.route),
            }, activeAction === 'update' ? t('updating') : t('update')),
          showToggle
            ? h('button', {
              key: 'toggle',
              type: 'button',
              className: 'clib-btn',
              'data-primary': connected || needsLogin ? 'false' : 'true',
              disabled,
              onClick: () => onToggle(provider.route, !connected),
            }, activeAction === 'connect'
              ? t('connecting')
              : activeAction === 'disconnect'
                ? t('disconnecting')
                : connected
                  ? t('disconnect')
                  : t('connect'))
            : null,
        ]),
      ]),
      hasDetails
        ? h('button', {
          key: 'expand',
          type: 'button',
          className: 'clib-expand-btn',
          'aria-expanded': expanded ? 'true' : 'false',
          'aria-controls': detailsId,
          'aria-label': expanded ? t('collapseDetails') : t('expandDetails'),
          title: expanded ? t('collapseDetails') : t('expandDetails'),
          onClick: (event) => {
            event.stopPropagation()
            toggleExpanded()
          },
        }, h('svg', {
          className: 'clib-expand-caret',
          viewBox: '0 0 12 12',
          'aria-hidden': true,
          style: { transform: expanded ? 'rotate(180deg)' : 'none' },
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
    formattedNotice !== null
      ? h('div', {
        className: 'clib-notice',
        key: 'notice',
        'data-tone': formattedNotice.tone,
        role: formattedNotice.tone === 'error' ? 'alert' : 'status',
      }, [
        h('div', { className: 'clib-notice-body', key: 'body' }, [
          h('span', { key: 'msg' }, formattedNotice.text),
          formattedNotice.loginHelper
            ? h('div', { className: 'clib-login-bar', key: 'bar' }, [
              formattedNotice.command
                ? h('code', { className: 'clib-login-cmd', key: 'cmd' }, formattedNotice.command)
                : null,
              formattedNotice.command
                ? h('button', {
                  key: 'copy',
                  type: 'button',
                  className: 'clib-btn',
                  onClick: () => void handleCopy(formattedNotice.command),
                }, copied ? t('loginCopied') : t('loginCopyCmd'))
                : null,
              h('button', {
                key: 'check',
                type: 'button',
                className: 'clib-btn',
                disabled: checkingLogin || busy,
                onClick: () => onCheckLogin(provider.route),
              }, checkingLogin ? t('loginChecking') : t('loginCheckNow')),
            ])
            : null,
          formattedNotice.loginHelper && formattedNotice.stillSignedOut
            ? h('div', { className: 'clib-login-wait', key: 'still' }, t('loginStillSignedOut'))
            : formattedNotice.loginHelper && watchingLogin
              ? h('div', { className: 'clib-login-wait', key: 'wait' }, t('loginWaiting'))
              : null,
        ]),
        h('button', {
          key: 'close',
          type: 'button',
          className: 'clib-notice-close',
          'aria-label': t('dismiss'),
          onClick: () => onDismissNotice(provider.route),
        }, '×'),
      ])
      : null,
    hasDetails && expanded
      ? h('div', { className: 'clib-card-body', id: detailsId, key: 'body' }, [
        missing
          ? null
          : h(ModelPicker, { key: 'picker', provider, models, t, defaultOpen: true }),
        provider.extensions === true && !missing
          ? h(ExtensionsBlock, { key: 'ext', provider, t })
          : null,
        hasQuota
          ? h(QuotaBlock, { key: 'quota', quota: provider.quota, t, now })
          : null,
      ])
      : null,
  ])
}

export function BridgePage({ t: tProp }) {
  const t = tProp
  const [view, setView] = React.useState({
    phase: 'loading',
    env: null,
    providers: [],
    wslDistros: [],
    wslProviders: {},
    error: null,
    errorKind: 'load',
    forbidden: false,
  })
  /** Selected environment: null for local host, or a WSL distro name on Windows. */
  const [selectedDistro, setSelectedDistro] = React.useState(null)
  const [probingDistro, setProbingDistro] = React.useState(null)
  const [pendingByRoute, setPendingByRoute] = React.useState({})
  const [noticesByRoute, setNoticesByRoute] = React.useState({})
  const [checkingLoginByRoute, setCheckingLoginByRoute] = React.useState({})
  const [watchingLoginByRoute, setWatchingLoginByRoute] = React.useState({})
  const [busy, setBusy] = React.useState(false)
  const [now, setNow] = React.useState(() => Date.now())
  const mountedRef = React.useRef(true)
  const loginCheckMetaRef = React.useRef({})

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  const applyStatePayload = (body, errorKind = 'load') => {
    const st = body?.state ?? {}
    setView({
      phase: 'ready',
      env: st.env ?? null,
      providers: st.providers ?? [],
      wslDistros: st.wslDistros ?? [],
      wslProviders: st.wslProviders ?? {},
      error: null,
      errorKind,
      forbidden: false,
    })
  }

  const load = React.useCallback(async () => {
    setView((current) => ({ ...current, phase: 'loading', error: null }))
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const body = await request('GET')
        applyStatePayload(body, 'load')
        return
      } catch (error) {
        const forbidden = error?.code === 'forbidden'
        if (forbidden || attempt === 2) {
          setView({
            phase: 'error',
            env: null,
            providers: [],
            wslDistros: [],
            wslProviders: {},
            error: error instanceof Error ? error.message : String(error),
            errorKind: 'load',
            forbidden,
          })
          return
        }
        await new Promise((resolve) => setTimeout(resolve, 600))
      }
    }
  }, [])

  React.useEffect(() => {
    void load()
  }, [load])

  const setRoutePending = (route, action) => {
    setPendingByRoute((current) => {
      const next = { ...current }
      if (action === null) delete next[route]
      else next[route] = action
      return next
    })
  }

  const setRouteNotice = (route, notice) => {
    setNoticesByRoute((current) => {
      const next = { ...current }
      if (notice === null) delete next[route]
      else next[route] = notice
      return next
    })
  }

  const stopWatchingLogin = React.useCallback((route) => {
    setWatchingLoginByRoute((current) => {
      if (!(route in current)) return current
      const next = { ...current }
      delete next[route]
      return next
    })
  }, [])

  const dismissNotice = (route) => {
    setRouteNotice(route, null)
    stopWatchingLogin(route)
  }

  const checkLoginNow = React.useCallback(async (route, distro, { manual = false } = {}) => {
    const meta = loginCheckMetaRef.current[route] ?? { inFlight: false, lastAt: 0 }
    if (meta.inFlight) return
    meta.inFlight = true
    meta.lastAt = Date.now()
    loginCheckMetaRef.current[route] = meta
    if (manual && mountedRef.current) {
      setCheckingLoginByRoute((current) => ({ ...current, [route]: true }))
    }
    try {
      const payload = distro !== null ? { action: 'check-login', route, distro } : { action: 'check-login', route }
      const body = await request('POST', payload)
      if (!mountedRef.current) return
      applyStatePayload(body, 'refresh')
      setNow(Date.now())
      if (body.signedIn === true) {
        stopWatchingLogin(route)
        setRouteNotice(route, { action: 'login', status: 'signed-in' })
      } else if (manual) {
        setNoticesByRoute((current) => {
          const prev = current[route]
          if (!prev || prev.action !== 'login') return current
          return { ...current, [route]: { ...prev, stillSignedOut: true } }
        })
      }
    } catch {
      /* silent on background poll; manual retry remains available */
    } finally {
      meta.inFlight = false
      if (manual && mountedRef.current) {
        setCheckingLoginByRoute((current) => {
          if (!(route in current)) return current
          const next = { ...current }
          delete next[route]
          return next
        })
      }
    }
  }, [stopWatchingLogin])

  React.useEffect(() => {
    const entries = Object.entries(watchingLoginByRoute)
    if (entries.length === 0) return undefined
    const LOGIN_WATCH_TTL_MS = 5 * 60_000
    const runPoll = (forceImmediate) => {
      const ts = Date.now()
      for (const [route, info] of entries) {
        if (ts - info.startedAt > LOGIN_WATCH_TTL_MS) {
          stopWatchingLogin(route)
          continue
        }
        const meta = loginCheckMetaRef.current[route]
        if (meta?.inFlight) continue
        if (forceImmediate && meta !== undefined && ts - meta.lastAt < 1500) continue
        void checkLoginNow(route, info.distro, { manual: false })
      }
    }
    const timer = setInterval(() => runPoll(false), 4000)
    const onFocus = () => runPoll(true)
    globalThis.addEventListener?.('focus', onFocus)
    return () => {
      clearInterval(timer)
      globalThis.removeEventListener?.('focus', onFocus)
    }
  }, [watchingLoginByRoute, checkLoginNow, stopWatchingLogin])

  const selectDistro = async (distro) => {
    setSelectedDistro(distro)
    if (distro === null) return
    const info = view.wslDistros.find((d) => d.name === distro)
    if (info && !info.probed) {
      setProbingDistro(distro)
      try {
        const body = await request('POST', { action: 'refresh', distro })
        applyStatePayload(body, 'refresh')
        setNow(Date.now())
      } catch (error) {
        setView((current) => ({
          ...current,
          error: error instanceof Error ? error.message : String(error),
          errorKind: 'refresh',
          forbidden: error?.code === 'forbidden',
        }))
      } finally {
        setProbingDistro(null)
      }
    }
  }

  const refresh = async () => {
    setBusy(true)
    try {
      const payload = selectedDistro !== null ? { action: 'refresh', distro: selectedDistro } : { action: 'refresh' }
      const body = await request('POST', payload)
      applyStatePayload(body, 'refresh')
      setNow(Date.now())
    } catch (error) {
      setView((current) => ({
        ...current,
        phase: current.providers.length > 0 ? 'ready' : 'error',
        error: error instanceof Error ? error.message : String(error),
        errorKind: 'refresh',
        forbidden: error?.code === 'forbidden',
      }))
    } finally {
      setBusy(false)
    }
  }

  // First visit: the GET is answered from the Host's warm cache, so versions
  // and discovered models can still be missing while the warmup probe runs.
  // Probe once in the background instead of leaving cards on stale values.
  const autoProbed = React.useRef(false)
  React.useEffect(() => {
    if (autoProbed.current || view.phase !== 'ready') return
    autoProbed.current = true
    if (view.providers.some((provider) => provider.probed === false)) void refresh()
  }, [view.phase, view.providers])

  const toggle = async (route, nextConnected) => {
    const action = nextConnected ? 'connect' : 'disconnect'
    setRoutePending(route, action)
    try {
      const payload = selectedDistro !== null ? { action, route, distro: selectedDistro } : { action, route }
      const body = await request('POST', payload)
      applyStatePayload(body, 'save')
    } catch (error) {
      setView((current) => ({
        ...current,
        error: error instanceof Error ? error.message : String(error),
        errorKind: 'save',
        forbidden: error?.code === 'forbidden',
      }))
    } finally {
      setRoutePending(route, null)
    }
  }

  const runPackageAction = async (route, action) => {
    setRoutePending(route, action)
    setRouteNotice(route, null)
    if (action === 'login') stopWatchingLogin(route)
    const distro = selectedDistro
    try {
      const payload = distro !== null ? { action, route, distro } : { action, route }
      const body = await request('POST', payload)
      applyStatePayload(body, 'save')
      setNow(Date.now())
      if (body.result !== undefined && body.result !== null) {
        setRouteNotice(route, body.result)
        if (action === 'login' && (body.result.status === 'launched' || body.result.status === 'manual')) {
          setWatchingLoginByRoute((current) => ({
            ...current,
            [route]: { distro, startedAt: Date.now() },
          }))
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (error?.code === 'forbidden') {
        setView((current) => ({
          ...current,
          error: message,
          errorKind: 'save',
          forbidden: true,
        }))
      } else {
        setRouteNotice(route, { action, status: 'failed', error: message })
      }
    } finally {
      setRoutePending(route, null)
    }
  }

  const style = h('style', { key: 'style' }, CSS)
  const guestDistro = view.env?.wslDistro ?? null
  const header = h('div', { className: 'clib-head', key: 'head' }, [
    h('div', { key: 'trow', style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } }, [
      h('h2', { className: 'clib-title', key: 't' }, t('sectionTitle')),
      guestDistro !== null
        ? h('span', { className: 'clib-env-badge', key: 'gb' }, t('envWslTag', { distro: guestDistro }))
        : null,
    ]),
    h('p', { className: 'clib-desc', key: 'd' }, guestDistro !== null
      ? t('envGuestDesc', { distro: guestDistro })
      : t('sectionDesc')),
    h('p', { className: 'clib-hint', key: 'hint' }, t('capabilitiesHint')),
  ])

  if (view.phase === 'loading') {
    return h('div', { className: 'clib-page' }, [
      style,
      header,
      h('div', { className: 'clib-loading', key: 'loading', role: 'status' }, t('readingHost')),
    ])
  }

  if (view.phase === 'error' && view.providers.length === 0 && !view.forbidden) {
    return h('div', { className: 'clib-page' }, [
      style,
      header,
      h('div', { className: 'clib-error', key: 'err', role: 'alert' }, [
        h('div', { key: 'msg' }, t('loadFailed')),
        view.error === null || view.error === ''
          ? null
          : h('div', { className: 'clib-detail', key: 'detail', title: view.error }, view.error),
        h('div', { className: 'clib-loading', key: 'hint' }, t('reloadHint')),
        h('button', { type: 'button', className: 'clib-btn', key: 'retry', onClick: () => void load() }, t('retry')),
      ]),
    ])
  }

  const activeProviders = selectedDistro !== null
    ? (view.wslProviders[selectedDistro] ?? [])
    : view.providers

  if (view.phase === 'ready' && view.providers.length === 0) {
    return h('div', { className: 'clib-page' }, [style, header,
      h('div', { className: 'clib-loading', key: 'empty' }, t('emptyHost'))])
  }

  const localConnectedCount = view.providers.filter((provider) => provider.connected).length
  const connectedCount = activeProviders.filter((provider) => provider.connected).length
  const hasPendingAction = Object.keys(pendingByRoute).length > 0
  const hasWslTabs = view.wslDistros.length > 0 && guestDistro === null

  return h('div', { className: 'clib-page' }, [
    style,
    header,
    hasWslTabs
      ? h('div', { className: 'clib-env-bar', key: 'envs', role: 'tablist' }, [
        h('button', {
          key: 'local',
          type: 'button',
          role: 'tab',
          'aria-selected': selectedDistro === null,
          className: 'clib-env-tab',
          'data-active': String(selectedDistro === null),
          onClick: () => void selectDistro(null),
        }, [
          h('span', { key: 'l' }, view.env?.platform === 'win32' ? t('envLocalWin') : t('envLocal')),
          localConnectedCount > 0 ? h('span', { key: 'c', className: 'clib-select-count' }, String(localConnectedCount)) : null,
        ]),
        ...view.wslDistros.map((item) => {
          const distroProviders = view.wslProviders[item.name] ?? []
          const distroConn = distroProviders.filter((p) => p.connected).length
          const distroInstalled = distroProviders.filter((p) => p.status !== 'missing').length
          return h('button', {
            key: `wsl:${item.name}`,
            type: 'button',
            role: 'tab',
            'aria-selected': selectedDistro === item.name,
            className: 'clib-env-tab',
            'data-active': String(selectedDistro === item.name),
            onClick: () => void selectDistro(item.name),
          }, [
            h('span', { key: 'd', className: 'clib-dot', 'data-status': item.running ? 'ready' : 'missing' }),
            h('span', { key: 'n' }, t('envWslTag', { distro: item.name })),
            distroConn > 0
              ? h('span', { key: 'c', className: 'clib-select-count' }, String(distroConn))
              : (distroInstalled > 0
                ? h('span', { key: 'i', className: 'clib-select-count', style: { opacity: 0.7 } }, String(distroInstalled))
                : null),
          ])
        }),
      ])
      : null,
    selectedDistro !== null
      ? h('div', { className: 'clib-env-note', key: 'wslnote' }, t('envWslDesc', { distro: selectedDistro }))
      : null,
    h('div', { className: 'clib-toolbar', key: 'toolbar' }, [
      h('span', { className: 'clib-count', key: 'count', role: 'status' },
        t('connectedCount', { connected: connectedCount, total: activeProviders.length })),
      h('button', {
        type: 'button', className: 'clib-btn', key: 'refresh', disabled: busy || probingDistro !== null || hasPendingAction,
        onClick: () => void refresh(),
      }, busy || probingDistro !== null ? t('refreshing') : t('refresh')),
    ]),
    view.forbidden
      ? h('div', { className: 'clib-error', key: 'forbidden', role: 'alert' }, [
        h('div', { key: 'm' }, t('needReload')),
        h('button', { type: 'button', className: 'clib-btn', key: 'r', onClick: () => void load() }, t('retry')),
      ])
      : null,
    view.error !== null && !view.forbidden
      ? h('div', {
        className: 'clib-error',
        key: 'actionerr',
        role: 'alert',
        title: view.error,
      }, [
        h('div', { key: 'm' }, t(view.errorKind === 'refresh' ? 'refreshFailed' : 'saveFailed')),
      ])
      : null,
    probingDistro === selectedDistro && selectedDistro !== null
      ? h('div', { className: 'clib-loading', key: 'probing', role: 'status' }, t('probingWsl', { distro: selectedDistro }))
      : h('div', { className: 'clib-list', key: 'list' }, activeProviders.map((provider) =>
        h(ProviderCard, {
          key: `${selectedDistro ?? 'local'}:${provider.id}`,
          provider,
          connected: provider.connected,
          pendingAction: pendingByRoute[provider.route] ?? null,
          busy,
          notice: noticesByRoute[provider.route] ?? null,
          checkingLogin: checkingLoginByRoute[provider.route] === true,
          watchingLogin: provider.route in watchingLoginByRoute,
          t,
          now,
          onToggle: (route, next) => void toggle(route, next),
          onInstall: (route) => void runPackageAction(route, 'install'),
          onUpdate: (route) => void runPackageAction(route, 'update'),
          onLogin: (route) => void runPackageAction(route, 'login'),
          onCheckLogin: (route) => void checkLoginNow(route, selectedDistro, { manual: true }),
          onDismissNotice: (route) => dismissNotice(route),
        }))),
  ])
}

function patchProviderHiddenModels(state, route, distro, modelId, visible) {
  const updateList = (list) => (list ?? []).map((provider) => {
    if (provider.route !== route) return provider
    const next = new Set(Array.isArray(provider.hiddenModels) ? provider.hiddenModels : [])
    if (visible) next.delete(modelId)
    else next.add(modelId)
    return { ...provider, hiddenModels: [...next] }
  })
  if (distro !== null && distro !== undefined) {
    return {
      ...state,
      wslProviders: {
        ...state.wslProviders,
        [distro]: updateList(state.wslProviders?.[distro]),
      },
    }
  }
  return { ...state, providers: updateList(state.providers) }
}

function replaceProvidersHiddenModels(state, hiddenByRoute) {
  const updateList = (list) => (list ?? []).map((provider) => {
    if (!hiddenByRoute.has(provider.route)) return provider
    return { ...provider, hiddenModels: [...hiddenByRoute.get(provider.route)] }
  })
  const nextWsl = {}
  for (const [distro, list] of Object.entries(state.wslProviders ?? {})) {
    nextWsl[distro] = updateList(list)
  }
  return {
    ...state,
    providers: updateList(state.providers),
    wslProviders: nextWsl,
  }
}

export function BridgeFooter({ t }) {
  const [state, setState] = React.useState({ phase: 'loading', providers: [], wslProviders: {} })
  const [expandedByRoute, setExpandedByRoute] = React.useState({})
  const [pendingByKey, setPendingByKey] = React.useState({})
  const [pendingByRoute, setPendingByRoute] = React.useState({})
  const [bulkPending, setBulkPending] = React.useState(false)
  const [actionError, setActionError] = React.useState(null)
  const mountedRef = React.useRef(true)

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  React.useEffect(() => {
    let disposed = false
    void (async () => {
      try {
        const body = await request('GET')
        if (!disposed) {
          setState({
            phase: 'ready',
            providers: body.state?.providers ?? [],
            wslProviders: body.state?.wslProviders ?? {},
          })
        }
      } catch {
        if (!disposed) setState({ phase: 'error', providers: [], wslProviders: {} })
      }
    })()
    return () => {
      disposed = true
    }
  }, [])

  const connected = [
    ...state.providers.filter((provider) => provider.connected).map((p) => ({ ...p, label: p.name, distro: null })),
    ...Object.entries(state.wslProviders ?? {}).flatMap(([distro, list]) =>
      (list ?? []).filter((p) => p.connected).map((p) => ({ ...p, label: `${p.name} (WSL: ${distro})`, distro }))),
  ]

  const connectedEntries = connected.map((provider) => {
    const models = provider.availableModels ?? provider.models ?? []
    const hiddenSet = new Set(Array.isArray(provider.hiddenModels) ? provider.hiddenModels : [])
    const totalCount = models.length
    const visibleCount = models.filter((model) => !hiddenSet.has(model.id)).length
    const toggleable = totalCount > 0 && provider.signedIn !== false
    return { provider, models, hiddenSet, totalCount, visibleCount, toggleable }
  })

  const toggleableEntries = connectedEntries.filter((entry) => entry.toggleable)
  const totalModelsAll = toggleableEntries.reduce((sum, entry) => sum + entry.totalCount, 0)
  const visibleModelsAll = toggleableEntries.reduce((sum, entry) => sum + entry.visibleCount, 0)
  const anySinglePending = Object.keys(pendingByKey).length > 0
  const anyRoutePending = Object.keys(pendingByRoute).length > 0
  const globalBusy = bulkPending || anyRoutePending || anySinglePending

  const toggleExpand = (route) => {
    setExpandedByRoute((current) => ({ ...current, [route]: current[route] !== true }))
  }

  const toggleModel = async (provider, modelId, nextVisible) => {
    const key = `${provider.route}\0${modelId}`
    if (bulkPending || pendingByRoute[provider.route] === true || pendingByKey[key] === true) return
    setPendingByKey((current) => ({ ...current, [key]: true }))
    setActionError(null)
    setState((current) => patchProviderHiddenModels(current, provider.route, provider.distro, modelId, nextVisible))
    try {
      const payload = {
        action: 'set-model-visibility',
        route: provider.route,
        modelId,
        visible: nextVisible,
        ...(provider.distro !== null && provider.distro !== undefined ? { distro: provider.distro } : {}),
      }
      const body = await request('POST', payload)
      if (!mountedRef.current) return
      if (body?.state !== undefined && body.state !== null) {
        setState({
          phase: 'ready',
          providers: body.state.providers ?? [],
          wslProviders: body.state.wslProviders ?? {},
        })
      }
    } catch (error) {
      if (!mountedRef.current) return
      setState((current) => patchProviderHiddenModels(current, provider.route, provider.distro, modelId, !nextVisible))
      setActionError(error instanceof Error ? error.message : String(error))
    } finally {
      if (mountedRef.current) {
        setPendingByKey((current) => {
          if (!(key in current)) return current
          const next = { ...current }
          delete next[key]
          return next
        })
      }
    }
  }

  const toggleProviderModels = async (provider, models, nextVisible) => {
    const routePrefix = `${provider.route}\0`
    const hasPendingModel = Object.keys(pendingByKey).some((key) => key.startsWith(routePrefix))
    if (bulkPending || pendingByRoute[provider.route] === true || hasPendingModel || models.length === 0) return
    const prevHidden = Array.isArray(provider.hiddenModels) ? [...provider.hiddenModels] : []
    const modelIds = models.map((model) => model.id)
    const nextHidden = nextVisible ? [] : [...new Set([...prevHidden, ...modelIds])]
    setPendingByRoute((current) => ({ ...current, [provider.route]: true }))
    setActionError(null)
    setState((current) => replaceProvidersHiddenModels(current, new Map([[provider.route, nextHidden]])))
    try {
      const payload = {
        action: 'set-models-visibility',
        route: provider.route,
        visible: nextVisible,
        ...(nextVisible ? {} : { modelIds }),
        ...(provider.distro !== null && provider.distro !== undefined ? { distro: provider.distro } : {}),
      }
      const body = await request('POST', payload)
      if (!mountedRef.current) return
      if (body?.state !== undefined && body.state !== null) {
        setState({
          phase: 'ready',
          providers: body.state.providers ?? [],
          wslProviders: body.state.wslProviders ?? {},
        })
      }
    } catch (error) {
      if (!mountedRef.current) return
      setState((current) => replaceProvidersHiddenModels(current, new Map([[provider.route, prevHidden]])))
      setActionError(error instanceof Error ? error.message : String(error))
    } finally {
      if (mountedRef.current) {
        setPendingByRoute((current) => {
          if (!(provider.route in current)) return current
          const next = { ...current }
          delete next[provider.route]
          return next
        })
      }
    }
  }

  const toggleAllProvidersModels = async (entries, nextVisible) => {
    if (globalBusy || entries.length === 0) return
    const prevMap = new Map()
    const nextMap = new Map()
    const targets = []
    for (const { provider, models } of entries) {
      const prevHidden = Array.isArray(provider.hiddenModels) ? [...provider.hiddenModels] : []
      const modelIds = models.map((model) => model.id)
      prevMap.set(provider.route, prevHidden)
      nextMap.set(provider.route, nextVisible ? [] : [...new Set([...prevHidden, ...modelIds])])
      targets.push({
        route: provider.route,
        ...(provider.distro !== null && provider.distro !== undefined ? { distro: provider.distro } : {}),
        ...(nextVisible ? {} : { modelIds }),
      })
    }
    setBulkPending(true)
    setActionError(null)
    setState((current) => replaceProvidersHiddenModels(current, nextMap))
    try {
      const body = await request('POST', {
        action: 'set-models-visibility',
        visible: nextVisible,
        targets,
      })
      if (!mountedRef.current) return
      if (body?.state !== undefined && body.state !== null) {
        setState({
          phase: 'ready',
          providers: body.state.providers ?? [],
          wslProviders: body.state.wslProviders ?? {},
        })
      }
    } catch (error) {
      if (!mountedRef.current) return
      setState((current) => replaceProvidersHiddenModels(current, prevMap))
      setActionError(error instanceof Error ? error.message : String(error))
    } finally {
      if (mountedRef.current) setBulkPending(false)
    }
  }

  const body = state.phase === 'loading'
    ? h('div', { className: 'clib-loading', key: 'loading', role: 'status' }, t('readingHost'))
    : state.phase === 'error'
      ? h('div', { className: 'clib-loading', key: 'error', role: 'alert' }, t('loadFailed'))
      : connectedEntries.length === 0
        ? h('div', { className: 'clib-loading', key: 'empty' }, t('modelsEmpty'))
        : h('div', { className: 'clib-footer-list', key: 'list' }, connectedEntries.map(({ provider, models, hiddenSet, totalCount, visibleCount, toggleable }) => {
          const expanded = expandedByRoute[provider.route] === true
          const panelId = `clib-footer-models-${provider.route}`
          const routePrefix = `${provider.route}\0`
          const hasPendingModel = Object.keys(pendingByKey).some((key) => key.startsWith(routePrefix))
          const providerBulkBusy = bulkPending || pendingByRoute[provider.route] === true
          const providerActionBusy = providerBulkBusy || hasPendingModel
          const countLabel = totalCount === 0 && provider.probed === false
            ? t('modelsReading')
            : hiddenSet.size > 0 && visibleCount < totalCount
              ? t('modelsVisibleCount', { visible: visibleCount, total: totalCount })
              : t('modelsCount', { count: totalCount })

          const panelBody = totalCount === 0 && provider.probed === false
            ? h('div', { className: 'clib-hint', key: 'reading', role: 'status', style: { padding: '6px 0' } }, t('modelsReading'))
            : provider.signedIn === false
              ? h('div', { className: 'clib-hint', key: 'signin', style: { padding: '6px 0' } }, t('modelsNeedSignIn', { cmd: provider.loginHint ?? provider.name }))
              : totalCount === 0
                ? h('div', { className: 'clib-hint', key: 'empty', style: { padding: '6px 0' } }, t('noModels'))
                : h('div', { className: 'clib-footer-models', key: 'models' }, models.map((model) => {
                  const visible = !hiddenSet.has(model.id)
                  const key = `${provider.route}\0${model.id}`
                  const pending = providerBulkBusy || pendingByKey[key] === true
                  const display = modelName(model)
                  const toggleLabel = t(visible ? 'modelToggleHide' : 'modelToggleShow', { name: display })
                  return h('div', {
                    className: 'clib-footer-model-row',
                    key: model.id,
                    'data-visible': visible ? 'true' : 'false',
                  }, [
                    h('div', { className: 'clib-footer-model-info', key: 'info' }, [
                      h('span', { className: 'clib-footer-model-name', key: 'n' }, display),
                      display === model.id
                        ? null
                        : h('span', { className: 'clib-footer-model-id', key: 'i' }, model.id),
                    ]),
                    h('button', {
                      key: 'switch',
                      type: 'button',
                      role: 'switch',
                      className: 'clib-model-switch',
                      'aria-checked': visible ? 'true' : 'false',
                      'aria-label': toggleLabel,
                      title: toggleLabel,
                      disabled: pending,
                      onClick: () => void toggleModel(provider, model.id, !visible),
                    }, h('span', { className: 'clib-model-switch-thumb', 'aria-hidden': true })),
                  ])
                }))

          return h('div', {
            className: 'clib-footer-group',
            key: provider.route,
            'data-expanded': expanded ? 'true' : 'false',
          }, [
            h('div', { className: 'clib-footer-group-head', key: 'head' }, [
              h('button', {
                key: 'trigger',
                type: 'button',
                className: 'clib-footer-trigger',
                'aria-expanded': expanded ? 'true' : 'false',
                'aria-controls': panelId,
                onClick: () => toggleExpand(provider.route),
              }, [
                h('span', { className: 'clib-footer-provider', key: 'p' }, provider.label),
                h('span', { className: 'clib-footer-trigger-meta', key: 'meta' }, [
                  h('span', { className: 'clib-footer-model', key: 'm' }, countLabel),
                  h('svg', {
                    key: 'caret',
                    className: 'clib-footer-caret',
                    viewBox: '0 0 12 12',
                    'aria-hidden': true,
                    style: { transform: expanded ? 'rotate(180deg)' : 'none' },
                  }, h('path', {
                    d: 'M2.5 4.5L6 8l3.5-3.5',
                    fill: 'none',
                    stroke: 'currentColor',
                    strokeWidth: 1.5,
                    strokeLinecap: 'round',
                    strokeLinejoin: 'round',
                  })),
                ]),
              ]),
              toggleable
                ? h('div', { className: 'clib-footer-group-actions', key: 'actions' }, [
                  visibleCount < totalCount
                    ? h('button', {
                      key: 'show-all',
                      type: 'button',
                      className: 'clib-footer-action',
                      'data-action': 'provider-show-all',
                      'aria-label': t('providerModelsShowAll', { name: provider.label }),
                      title: t('providerModelsShowAll', { name: provider.label }),
                      disabled: providerActionBusy,
                      onClick: () => void toggleProviderModels(provider, models, true),
                    }, t('modelsShowAll'))
                    : null,
                  visibleCount > 0
                    ? h('button', {
                      key: 'hide-all',
                      type: 'button',
                      className: 'clib-footer-action',
                      'data-action': 'provider-hide-all',
                      'aria-label': t('providerModelsHideAll', { name: provider.label }),
                      title: t('providerModelsHideAll', { name: provider.label }),
                      disabled: providerActionBusy,
                      onClick: () => void toggleProviderModels(provider, models, false),
                    }, t('modelsHideAll'))
                    : null,
                ])
                : null,
            ]),
            expanded
              ? h('div', {
                key: 'panel',
                id: panelId,
                className: 'clib-footer-panel',
                role: 'region',
                'aria-label': provider.label,
              }, panelBody)
              : null,
          ])
        }))
  return h('div', { className: 'clib-footer-card' }, [
    h('style', { key: 'style' }, CSS),
    h('div', { className: 'clib-head', key: 'head' }, [
      h('div', { className: 'clib-footer-head-row', key: 'row' }, [
        h('div', { className: 'clib-title', key: 't' }, t('modelsTitle')),
        state.phase === 'ready' && toggleableEntries.length > 1 && totalModelsAll > 0
          ? h('div', { className: 'clib-footer-head-actions', key: 'actions' }, [
            visibleModelsAll < totalModelsAll
              ? h('button', {
                key: 'show-all',
                type: 'button',
                className: 'clib-footer-action',
                'data-action': 'all-show-all',
                'aria-label': t('allCliModelsShowAll'),
                title: t('allCliModelsShowAll'),
                disabled: globalBusy,
                onClick: () => void toggleAllProvidersModels(toggleableEntries, true),
              }, t('modelsShowAll'))
              : null,
            visibleModelsAll > 0
              ? h('button', {
                key: 'hide-all',
                type: 'button',
                className: 'clib-footer-action',
                'data-action': 'all-hide-all',
                'aria-label': t('allCliModelsHideAll'),
                title: t('allCliModelsHideAll'),
                disabled: globalBusy,
                onClick: () => void toggleAllProvidersModels(toggleableEntries, false),
              }, t('modelsHideAll'))
              : null,
          ])
          : null,
      ]),
      h('div', { className: 'clib-desc', key: 'd' }, t('modelsDesc')),
    ]),
    actionError !== null
      ? h('div', { className: 'clib-error', key: 'actionerr', role: 'alert', title: actionError }, [
        h('div', { key: 'm' }, t('saveFailed')),
      ])
      : null,
    body,
  ])
}

export function BridgeIcon({ size }) {
  const edge = Number.isFinite(size) && size > 0 ? size : 16
  return h('svg', {
    viewBox: '0 0 16 16',
    width: edge,
    height: edge,
    'aria-hidden': true,
    focusable: 'false',
    style: { display: 'block' },
  }, [
    h('path', {
      key: 'a',
      d: 'M5.2 1.8v3.1M10.8 1.8v3.1',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.4,
      strokeLinecap: 'round',
    }),
    h('rect', {
      key: 'b',
      x: 1.9, y: 4.9, width: 12.2, height: 9.3, rx: 2.6,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.4,
    }),
    h('path', {
      key: 'c',
      d: 'M4.6 9.4h2.2M9.2 9.4h2.2M6.1 12.2h3.8',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.2,
      strokeLinecap: 'round',
    }),
  ])
}
