/**
 * dsh-workbench · CLI bridge — Client half.
 *
 * Registers one Settings section (connect/disconnect the locally signed-in
 * vendor CLIs), its navigation icon, and a summary card on the Models page.
 * Everything talks to the Host half through the exact route the Host
 * registers at `/plugin/dsh-workbench/cli-bridge`.
 */

window.__ModuleLoader__.load({
  id: '@dsh-workbench/cli-bridge',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const EN = {
      sectionTitle: 'Workbench · CLI bridge',
      sectionDesc:
        'Use the AI vendor CLIs already signed in on this machine as selectable models. DeepSeek Harness keeps the session, the conversation log, and the model picker; the vendor CLI does the inference in the session workspace.',
      iconLabel: 'Workbench CLI bridge',
      refresh: 'Refresh',
      refreshing: 'Checking…',
      connect: 'Connect',
      disconnect: 'Disconnect',
      connecting: 'Connecting…',
      connected: 'Connected',
      notConnected: 'Not connected',
      status: 'Status',
      missing: 'Not installed',
      found: 'Installed, no sign-in detected',
      ready: 'Installed and signed in',
      binary: 'Executable',
      binaryMissing: 'Not found on PATH',
      credential: 'Sign-in',
      credentialMissing: 'No known credential file',
      signedIn: 'Signed in',
      notSignedIn: 'Not signed in',
      unknownSignIn: 'Sign-in not probed',
      probe: 'probe',
      install: 'Install',
      signIn: 'Sign in',
      models: 'Models',
      noModels: 'Connect this CLI to add its models.',
      pickerHint: 'Connected CLIs appear in the model picker under their own group.',
      loadFailed: 'Could not read the CLI state from the Host.',
      reloadHint: 'Reload the page, then open Settings again.',
      retry: 'Retry',
      readingHost: 'Reading state from the Host…',
      emptyHost: 'The Host half is inactive in this profile: no CLI provider is registered.',
      saveFailed: 'The Host refused the change.',
      saved: 'Saved',
      needReload: 'The Host is reachable but the page predates the plugin. Reload the page to finish connecting.',
      footerNote:
        'The CLI runs with your own account and its own permissions. Prompts are flattened from the session transcript; the vendor CLI keeps its own tools and approval policy.',
      modelsTitle: 'Workbench · CLI bridge',
      modelsDesc: 'Models provided by AI CLIs signed in on this machine.',
      modelsEmpty: 'No CLI is connected yet. Open Settings → Workbench · CLI bridge to connect one.',
      modelsOpen: 'Open Settings → Workbench · CLI bridge',
      modelsShow: 'show',
      modelsHide: 'hide',
    }

    const ZH = {
      sectionTitle: 'Workbench · CLI 桥接',
      sectionDesc:
        '把本机已登录的 AI 厂商 CLI 当作可选模型使用。会话、对话记录和模型选择仍由 DeepSeek Harness 持有，实际推理交给厂商 CLI 在会话工作目录中完成。',
      iconLabel: 'Workbench CLI 桥接',
      refresh: '重新检测',
      refreshing: '检测中…',
      connect: '连接',
      disconnect: '断开',
      connecting: '连接中…',
      connected: '已连接',
      notConnected: '未连接',
      status: '状态',
      missing: '未安装',
      found: '已安装，未检测到登录',
      ready: '已安装并已登录',
      binary: '可执行文件',
      binaryMissing: 'PATH 上未找到',
      credential: '登录状态',
      credentialMissing: '未发现已知凭据文件',
      signedIn: '已登录',
      notSignedIn: '未检测到登录',
      unknownSignIn: '未探测登录状态',
      probe: '探测命令',
      install: '安装命令',
      signIn: '登录命令',
      models: '模型',
      noModels: '连接后即可选择该 CLI 的模型。',
      pickerHint: '已连接的 CLI 会以自己的分组出现在模型选择器中。',
      loadFailed: '无法从 Host 读取 CLI 状态。',
      reloadHint: '请刷新页面后重新打开设置。',
      retry: '重试',
      readingHost: '正在读取 Host 状态…',
      emptyHost: '该 profile 中没有加载 Host 半边，因此没有任何 CLI 提供者被注册。',
      saveFailed: 'Host 拒绝了这次修改。',
      saved: '已保存',
      needReload: 'Host 可访问，但当前页面早于插件加载。刷新页面后再连接。',
      footerNote:
        'CLI 使用你自己的账号和它自身的权限策略运行。提示词由会话记录摊平而来；工具与审批策略仍由厂商 CLI 自己持有。',
      modelsTitle: 'Workbench · CLI 桥接',
      modelsDesc: '由本机已登录的 AI CLI 提供的模型。',
      modelsEmpty: '还没有连接任何 CLI。到「设置 → Workbench · CLI 桥接」中连接一个。',
      modelsOpen: '打开「设置 → Workbench · CLI 桥接」',
      modelsShow: '展开',
      modelsHide: '收起',
    }

    const CSS = `
.clib-page { display: flex; flex-direction: column; gap: 14px; max-width: 760px; }
.clib-head { display: flex; flex-direction: column; gap: 6px; }
.clib-title { margin: 0; font-size: 15px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.clib-desc { margin: 0; font-size: 13px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.clib-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.clib-count { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.clib-list { display: flex; flex-direction: column; gap: 10px; }
.clib-card {
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  border-radius: 10px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.clib-card[data-status="ready"] { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l1)); }
.clib-card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.clib-id { display: flex; align-items: flex-start; gap: 8px; min-width: 0; }
.clib-dot { width: 8px; height: 8px; margin-top: 6px; border-radius: 50%; flex: none; background: var(--dsw-alias-state-idle-primary); }
.clib-dot[data-status="missing"] { background: var(--dsw-alias-state-idle-primary); }
.clib-dot[data-status="found"] { background: var(--dsw-alias-state-warn-primary); }
.clib-dot[data-status="ready"] { background: var(--dsw-alias-state-success-primary); }
.clib-name { font-size: 13.5px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.clib-vendor { font-size: 12px; color: var(--dsw-alias-label-secondary); margin-top: 1px; }
.clib-pill {
  flex: none; font-size: 11.5px; padding: 2px 8px; border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary);
}
.clib-pill[data-on="true"] {
  color: var(--dsw-alias-state-success-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l1));
}
.clib-rows { display: grid; grid-template-columns: 72px 1fr; gap: 4px 10px; font-size: 12.5px; }
.clib-key { color: var(--dsw-alias-label-secondary); }
.clib-val { color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.clib-val[data-muted="true"] { color: var(--dsw-alias-label-secondary); }
.clib-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px; background: var(--dsw-alias-bg-layer-2); border-radius: 6px;
  padding: 1px 6px; user-select: text; overflow-wrap: anywhere;
}
.clib-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.clib-chip {
  font-size: 11.5px; padding: 2px 8px; border-radius: 6px;
  background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary);
  border: 1px solid var(--dsw-alias-border-l1);
}
.clib-actions { display: flex; gap: 8px; align-items: center; }
.clib-btn {
  font: inherit; font-size: 12.5px; line-height: 1;
  padding: 7px 12px; border-radius: 8px; cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
.clib-btn:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); }
.clib-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.clib-btn:disabled { opacity: .55; cursor: default; }
.clib-btn[data-primary="true"] {
  background: var(--dsw-alias-brand-primary);
  border-color: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-bg-base);
}
.clib-note {
  font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-secondary);
  border-top: 1px solid var(--dsw-alias-border-l1); padding-top: 10px;
}
.clib-error {
  font-size: 12.5px; color: var(--dsw-alias-state-error-primary);
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l1));
  background: var(--dsw-alias-bg-layer-1);
  border-radius: 10px; padding: 10px 12px;
  display: flex; flex-direction: column; gap: 8px; align-items: flex-start;
}
.clib-loading { font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
.clib-footer-card {
  margin-top: 14px; border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1); border-radius: 10px; padding: 12px 14px;
  display: flex; flex-direction: column; gap: 8px; max-width: 760px;
}
.clib-footer-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.clib-footer-list { display: flex; flex-direction: column; gap: 6px; }
.clib-footer-row { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: baseline; font-size: 12.5px; }
.clib-footer-provider { font-weight: 600; color: var(--dsw-alias-label-primary); }
.clib-footer-model { color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
`

    function dictFor(context) {
      try {
        const locale = context?.locale?.getLocale?.()
        const id = String(locale?.id ?? locale?.language ?? 'en')
        return id.toLowerCase().startsWith('zh') ? ZH : EN
      } catch {
        return EN
      }
    }

    function makeTranslate(context) {
      const fallback = dictFor(context)
      let bound
      try {
        bound = context?.locale?.bind?.('dsh-workbench-cli-bridge')
      } catch {
        bound = undefined
      }
      if (typeof bound !== 'function') {
        return (key) => fallback[key] ?? EN[key] ?? key
      }
      return (key) => {
        try {
          const text = bound(key)
          return typeof text === 'string' && text !== '' && text !== key ? text : (fallback[key] ?? EN[key] ?? key)
        } catch {
          return fallback[key] ?? EN[key] ?? key
        }
      }
    }

    /** The Host injects `{ endpoint, nonce }` as a page global; without it we fall back to the exact path. */
    function bridgeTarget() {
      const injected = globalThis.__DSH_WORKBENCH_CLI_BRIDGE__
      if (injected !== null && typeof injected === 'object' && typeof injected.endpoint === 'string') {
        return { endpoint: injected.endpoint, nonce: typeof injected.nonce === 'string' ? injected.nonce : null }
      }
      return { endpoint: '/plugin/dsh-workbench/cli-bridge', nonce: null }
    }

    async function request(method, payload) {
      const target = bridgeTarget()
      const headers = { 'x-dsh-workbench-cli-bridge': target.nonce ?? '', accept: 'application/json' }
      if (method === 'POST') headers['content-type'] = 'application/json'
      const response = await fetch(target.endpoint, {
        method,
        headers,
        credentials: 'same-origin',
        cache: 'no-store',
        body: method === 'POST' ? JSON.stringify(payload ?? {}) : undefined,
      })
      if (response.status === 403) {
        const error = new Error('forbidden')
        error.code = 'forbidden'
        throw error
      }
      const body = await response.json().catch(() => null)
      if (body === null || body.ok !== true) {
        const error = new Error(body?.error ?? `HTTP ${response.status}`)
        error.code = 'refused'
        throw error
      }
      return body
    }

    function StatusDot({ status }) {
      return h('span', { className: 'clib-dot', 'data-status': status, 'aria-hidden': true })
    }

    function ProviderCard({ provider, connected, pending, busy, t, onToggle }) {
      const installed = provider.binPath !== null
      const rows = [
        h('span', { className: 'clib-key', key: 'sk' }, t('status')),
        h('span', { className: 'clib-val', key: 'sv' }, t(provider.status)),
        h('span', { className: 'clib-key', key: 'bk' }, t('binary')),
        h('span', { className: 'clib-val', key: 'bv', 'data-muted': installed ? 'false' : 'true' },
          installed
            ? h('code', { className: 'clib-code' }, provider.binPath + (provider.version ? ` · ${provider.version}` : ''))
            : t('binaryMissing')),
      ]
      if (installed) {
        const signInText = provider.signedIn === true
          ? t('signedIn')
          : provider.signedIn === false ? t('notSignedIn') : t('unknownSignIn')
        const signInDetail = provider.credentialPath !== null
          ? provider.credentialPath
          : provider.probeCommand !== null ? `${t('probe')}: ${provider.probeCommand}` : null
        rows.push(h('span', { className: 'clib-key', key: 'ck' }, t('credential')))
        rows.push(h('span', {
          className: 'clib-val',
          key: 'cv',
          'data-muted': provider.signedIn === false ? 'true' : 'false',
        }, [
          h('span', { key: 's' }, signInText),
          signInDetail === null ? null : h('code', { className: 'clib-code', key: 'd' }, signInDetail),
        ]))
        rows.push(h('span', { className: 'clib-key', key: 'mk' }, t('models')))
        rows.push(h('span', { className: 'clib-val', key: 'mv' },
          connected && provider.models.length > 0
            ? h('span', { className: 'clib-chips' }, provider.models.map((model) =>
              h('span', { className: 'clib-chip', key: model.id, title: model.id }, model.name)))
            : t('noModels')))
      }
      rows.push(h('span', { className: 'clib-key', key: 'ik' }, t('install')))
      rows.push(h('span', { className: 'clib-val', key: 'iv' }, h('code', { className: 'clib-code' }, provider.install)))
      rows.push(h('span', { className: 'clib-key', key: 'lk' }, t('signIn')))
      rows.push(h('span', { className: 'clib-val', key: 'lv' }, h('code', { className: 'clib-code' }, provider.loginHint)))

      return h('div', { className: 'clib-card', 'data-status': provider.status }, [
        h('div', { className: 'clib-card-top', key: 'top' }, [
          h('div', { className: 'clib-id', key: 'id' }, [
            h(StatusDot, { status: provider.status, key: 'dot' }),
            h('div', { key: 'text' }, [
              h('div', { className: 'clib-name', key: 'n' }, provider.name),
              h('div', { className: 'clib-vendor', key: 'v' }, provider.vendor),
            ]),
          ]),
          h('span', { className: 'clib-pill', 'data-on': connected ? 'true' : 'false', key: 'pill' },
            connected ? t('connected') : t('notConnected')),
        ]),
        h('div', { className: 'clib-rows', key: 'rows' }, rows),
        h('div', { className: 'clib-actions', key: 'actions' },
          h('button', {
            type: 'button',
            className: 'clib-btn',
            'data-primary': connected ? 'false' : 'true',
            disabled: pending || busy,
            onClick: () => onToggle(provider.route, !connected),
          }, pending ? t('connecting') : connected ? t('disconnect') : t('connect'))),
      ])
    }

    function BridgePage({ t: tProp }) {
      const t = tProp
      const [view, setView] = React.useState({ phase: 'loading', providers: [], error: null, forbidden: false })
      const [pendingRoute, setPendingRoute] = React.useState(null)
      const [busy, setBusy] = React.useState(false)

      const load = React.useCallback(async () => {
        setView((current) => ({ ...current, phase: 'loading', error: null }))
        try {
          const body = await request('GET')
          setView({ phase: 'ready', providers: body.state?.providers ?? [], error: null, forbidden: false })
        } catch (error) {
          setView({
            phase: 'error',
            providers: [],
            error: error instanceof Error ? error.message : String(error),
            forbidden: error?.code === 'forbidden',
          })
        }
      }, [])

      React.useEffect(() => {
        void load()
      }, [load])

      const refresh = async () => {
        setBusy(true)
        try {
          const body = await request('POST', { action: 'refresh' })
          setView({ phase: 'ready', providers: body.state?.providers ?? [], error: null, forbidden: false })
        } catch (error) {
          setView((current) => ({
            ...current,
            phase: current.providers.length > 0 ? 'ready' : 'error',
            error: error instanceof Error ? error.message : String(error),
            forbidden: error?.code === 'forbidden',
          }))
        } finally {
          setBusy(false)
        }
      }

      const toggle = async (route, nextConnected) => {
        setPendingRoute(route)
        try {
          const body = await request('POST', { action: nextConnected ? 'connect' : 'disconnect', route })
          setView({ phase: 'ready', providers: body.state?.providers ?? [], error: null, forbidden: false })
        } catch (error) {
          setView((current) => ({
            ...current,
            error: error instanceof Error ? error.message : String(error),
            forbidden: error?.code === 'forbidden',
          }))
        } finally {
          setPendingRoute(null)
        }
      }

      const style = h('style', { key: 'style' }, CSS)
      const header = h('div', { className: 'clib-head', key: 'head' }, [
        h('h2', { className: 'clib-title', key: 't' }, t('sectionTitle')),
        h('p', { className: 'clib-desc', key: 'd' }, t('sectionDesc')),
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
            h('div', { key: 'msg' }, `${t('loadFailed')} ${view.error ?? ''}`.trim()),
            h('div', { className: 'clib-loading', key: 'hint' }, t('reloadHint')),
            h('button', { type: 'button', className: 'clib-btn', key: 'retry', onClick: () => void load() }, t('retry')),
          ]),
        ])
      }

      if (view.phase === 'ready' && view.providers.length === 0) {
        return h('div', { className: 'clib-page' }, [style, header,
          h('div', { className: 'clib-loading', key: 'empty' }, t('emptyHost'))])
      }

      const connectedCount = view.providers.filter((provider) => provider.connected).length
      return h('div', { className: 'clib-page' }, [
        style,
        header,
        h('div', { className: 'clib-toolbar', key: 'toolbar' }, [
          h('span', { className: 'clib-count', key: 'count', role: 'status' },
            `${connectedCount} / ${view.providers.length} · ${t('pickerHint')}`),
          h('button', {
            type: 'button', className: 'clib-btn', key: 'refresh', disabled: busy,
            onClick: () => void refresh(),
          }, busy ? t('refreshing') : t('refresh')),
        ]),
        view.forbidden
          ? h('div', { className: 'clib-error', key: 'forbidden', role: 'alert' }, [
            h('div', { key: 'm' }, t('needReload')),
            h('button', { type: 'button', className: 'clib-btn', key: 'r', onClick: () => void load() }, t('retry')),
          ])
          : null,
        view.error !== null && !view.forbidden
          ? h('div', { className: 'clib-error', key: 'saveerr', role: 'alert' }, [
            h('div', { key: 'm' }, `${t('saveFailed')} ${view.error}`.trim()),
          ])
          : null,
        h('div', { className: 'clib-list', key: 'list' }, view.providers.map((provider) =>
          h(ProviderCard, {
            key: provider.id,
            provider,
            connected: provider.connected,
            pending: pendingRoute === provider.route,
            busy,
            t,
            onToggle: (route, next) => void toggle(route, next),
          }))),
        h('p', { className: 'clib-note', key: 'note' }, t('footerNote')),
      ])
    }

    function BridgeFooter({ t }) {
      const [state, setState] = React.useState({ phase: 'loading', providers: [] })
      React.useEffect(() => {
        let disposed = false
        void (async () => {
          try {
            const body = await request('GET')
            if (!disposed) setState({ phase: 'ready', providers: body.state?.providers ?? [] })
          } catch {
            if (!disposed) setState({ phase: 'error', providers: [] })
          }
        })()
        return () => {
          disposed = true
        }
      }, [])
      const connected = state.providers.filter((provider) => provider.connected)
      return h('div', { className: 'clib-footer-card' }, [
        h('style', { key: 'style' }, CSS),
        h('div', { className: 'clib-footer-head', key: 'head' }, [
          h('div', { key: 'text' }, [
            h('div', { className: 'clib-title', key: 't' }, t('modelsTitle')),
            h('div', { className: 'clib-desc', key: 'd' }, t('modelsDesc')),
          ]),
        ]),
        connected.length === 0
          ? h('div', { className: 'clib-loading', key: 'empty' }, t('modelsEmpty'))
          : h('div', { className: 'clib-footer-list', key: 'list' }, connected.map((provider) =>
            h('div', { className: 'clib-footer-row', key: provider.id }, [
              h('span', { className: 'clib-footer-provider', key: 'p' }, `${provider.name} (CLI)`),
              h('span', { className: 'clib-footer-model', key: 'm' },
                provider.models.map((model) => model.name).join(' · ')),
            ]))),
      ])
    }

    function BridgeIcon({ size }) {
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

    /** Wrap a section component so locale changes re-render it and `t` is injected. */
    function withTranslate(context, Component, props) {
      return function Translated(props_) {
        const merged = { ...props, ...props_ }
        const [tick, setTick] = React.useState(0)
        React.useEffect(() => {
          let dispose
          try {
            dispose = context?.locale?.subscribe?.(() => setTick((value) => value + 1))
          } catch {
            dispose = undefined
          }
          return () => {
            if (typeof dispose === 'function') dispose()
          }
        }, [])
        const t = React.useMemo(() => makeTranslate(context), [context, tick])
        return h(Component, { ...merged, t })
      }
    }

    return {
      inject: ['slots', 'locale'],
      apply(context) {
        try {
          context.effect(
            () => context.locale.register('dsh-workbench-cli-bridge', { zh: ZH, en: EN }),
            'dsh-workbench: dictionary',
          )
        } catch {
          /* the page still renders through the local fallback dictionary */
        }

        const Page = withTranslate(context, BridgePage, {})
        const Footer = withTranslate(context, BridgeFooter, {})
        const t = makeTranslate(context)

        context.slots.inject('settings.section', () => context.slots.register({
          name: 'settings.section',
          id: 'dsh-workbench-cli-bridge',
          order: 25,
          label: () => makeTranslate(context)('sectionTitle'),
        }, Page))

        context.slots.inject('settings.section.icon', () => context.slots.register({
          name: 'settings.section.icon',
          id: 'dsh-workbench-cli-bridge',
          order: 25,
          label: () => t('iconLabel'),
        }, BridgeIcon))

        context.slots.inject('settings.models.footer', () => context.slots.register({
          name: 'settings.models.footer',
          id: 'dsh-workbench-cli-bridge',
          order: 40,
          label: () => t('modelsTitle'),
        }, Footer))
      },
    }
  },
})
