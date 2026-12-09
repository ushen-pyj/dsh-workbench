/**
 * dsh-workbench · CLI bridge — Client half.
 *
 * Registers one Settings section (connect/disconnect the locally signed-in
 * vendor CLIs), its navigation icon, and a summary card on the Models page.
 * Everything talks to the Host half through the exact route the Host
 * registers at `/plugin/dsh-workbench/cli-bridge`.
 *
 * The section is deliberately quiet: one row per CLI with its name, vendor and
 * status, an expandable list of the models that CLI offers, and — when the CLI
 * reports one — the account quota with a reset countdown.
 */

window.__ModuleLoader__.load({
  id: '@dsh-workbench/cli-bridge',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const EN = {
      sectionTitle: 'CLI connections',
      sectionDesc:
        'Use the AI CLIs already signed in on this machine as models. A connected CLI appears in the composer model picker.',
      iconLabel: 'CLI connections',
      refresh: 'Refresh',
      refreshing: 'Checking…',
      connect: 'Connect',
      disconnect: 'Disconnect',
      connecting: 'Connecting…',
      disconnecting: 'Disconnecting…',
      install: 'Install',
      installing: 'Installing…',
      update: 'Update',
      updating: 'Updating…',
      upToDate: 'Already up to date.',
      upToDateVersion: 'Already up to date ({version}).',
      updatedGeneric: 'Updated to the latest version.',
      updatedTo: 'Updated to {after}.',
      updatedFromTo: 'Updated: {before} → {after}.',
      installed: 'Installed.',
      installedVersion: 'Installed ({version}).',
      installedSignIn: 'Installed. Run `{cmd}` in your terminal to sign in.',
      installedVersionSignIn: 'Installed ({version}). Run `{cmd}` in your terminal to sign in.',
      alreadyInstalled: 'This CLI is already installed.',
      installedRestartNeeded: 'Installer finished, but the CLI was not detected yet. Click Refresh or restart DSH.',
      updateNotInstalled: 'This CLI is not installed yet.',
      installFailed: 'Install failed: {error}',
      updateFailed: 'Update failed: {error}',
      dismiss: 'Dismiss',
      connected: 'Connected',
      notConnected: 'Not connected',
      missing: 'Not installed',
      found: 'Installed, no sign-in detected',
      ready: 'Installed and signed in',
      models: 'Models',
      modelsExpand: 'Models',
      modelsCollapse: 'Hide',
      noModels: 'This CLI reports no models yet.',
      modelsNotConnected: 'Connect this CLI to use these models.',
      cliDefault: 'CLI default',
      quotaUnlimited: 'Unused — no reset scheduled.',
      quotaUnknown: 'Reset time unknown.',
      usedGeneric: 'Part of this limit is used; it resets in {time}.',
      limitGeneric: 'Limit remaining',
      lessThanMinute: '<1m',
      unitDay: '{n}d',
      unitHour: '{n}h',
      unitMinute: '{n}m',
      unitSeparator: ' ',
      loadFailed: 'Could not read the CLI state.',
      refreshFailed: 'Could not refresh the CLI state.',
      reloadHint: 'Reload the page, then open Settings again.',
      retry: 'Retry',
      readingHost: 'Reading state…',
      emptyHost: 'CLI connections are not available in this environment.',
      saveFailed: 'The change did not apply.',
      needReload: 'Reload the page to finish connecting.',
      modelsTitle: 'CLI connections',
      modelsDesc: 'Models provided by the AI CLIs signed in on this machine.',
      modelsEmpty: 'No CLI is connected yet. Open Settings → CLI connections to connect one.',
      modelsCount: '{count} models',
      connectedCount: '{connected} of {total} connected',
      scopeGemini: 'Gemini models',
      scopeClaude: 'Claude and GPT models',
      limitWeekly: 'Weekly limit remaining',
      limitFiveHour: 'Five-hour limit remaining',
      usedWeekly: 'Part of the weekly limit is used; it resets in {time}.',
      usedFiveHour: 'Part of the five-hour limit is used; it resets in {time}.',
      envLocalWin: 'Windows Local',
      envLocal: 'This Machine',
      envWslTag: 'WSL · {distro}',
      envWslDesc: 'Showing CLIs installed natively inside WSL "{distro}". Connecting one syncs with that distro\'s Linux DSH Host and also adds a WSL model route here.',
      envGuestDesc: 'Running natively inside WSL "{distro}". Only Linux CLIs installed inside this distro are shown.',
      probingWsl: 'Detecting CLIs inside WSL "{distro}"…',
    }

    const ZH = {
      sectionTitle: 'CLI 连接',
      sectionDesc: '把本机已登录的 AI 命令行工具当作模型使用。连接后，它的模型会出现在输入框的模型选择器里。',
      iconLabel: 'CLI 连接',
      refresh: '重新检测',
      refreshing: '检测中…',
      connect: '连接',
      disconnect: '断开',
      connecting: '连接中…',
      disconnecting: '断开中…',
      install: '安装',
      installing: '安装中…',
      update: '更新',
      updating: '更新中…',
      upToDate: '已经是最新版本。',
      upToDateVersion: '已经是最新版本（{version}）。',
      updatedGeneric: '已更新至最新版本。',
      updatedTo: '已更新至 {after}。',
      updatedFromTo: '已更新：{before} → {after}。',
      installed: '安装完成。',
      installedVersion: '安装完成（{version}）。',
      installedSignIn: '安装完成。如需登录，请在终端运行 {cmd}。',
      installedVersionSignIn: '安装完成（{version}）。如需登录，请在终端运行 {cmd}。',
      alreadyInstalled: '该 CLI 已安装。',
      installedRestartNeeded: '安装已完成，但暂未检测到可执行文件，请稍后点击「重新检测」或重启 DSH。',
      updateNotInstalled: '该 CLI 尚未安装。',
      installFailed: '安装失败：{error}',
      updateFailed: '更新失败：{error}',
      dismiss: '关闭提示',
      connected: '已连接',
      notConnected: '未连接',
      missing: '未安装',
      found: '已安装，未检测到登录',
      ready: '已安装并已登录',
      models: '模型',
      modelsExpand: '模型',
      modelsCollapse: '收起',
      noModels: '这个 CLI 还没有回报任何模型。',
      modelsNotConnected: '连接这个 CLI 后即可使用这些模型。',
      cliDefault: 'CLI 默认',
      quotaUnlimited: '额度未使用，暂无刷新时间。',
      quotaUnknown: '刷新时间未知。',
      usedGeneric: '已用掉部分额度，将在 {time}后完全刷新。',
      limitGeneric: '额度剩余',
      lessThanMinute: '不到 1 分钟',
      unitDay: '{n} 天',
      unitHour: '{n} 小时',
      unitMinute: '{n} 分钟',
      unitSeparator: ' ',
      loadFailed: '无法读取 CLI 状态。',
      refreshFailed: '刷新 CLI 状态失败。',
      reloadHint: '请刷新页面后重新打开设置。',
      retry: '重试',
      readingHost: '正在读取状态…',
      emptyHost: '此环境未启用 CLI 连接。',
      saveFailed: '修改没有生效。',
      needReload: '请刷新页面后再连接。',
      modelsTitle: 'CLI 连接',
      modelsDesc: '由本机已登录的 AI CLI 提供的模型。',
      modelsEmpty: '还没有连接任何 CLI。到「设置 → CLI 连接」中连接一个。',
      modelsCount: '{count} 个模型',
      connectedCount: '{total} 个 CLI 中已连接 {connected} 个',
      scopeGemini: 'Gemini 模型',
      scopeClaude: 'Claude 与 GPT 模型',
      limitWeekly: '周额度剩余',
      limitFiveHour: '5 小时额度剩余',
      usedWeekly: '已用掉部分周额度，将在 {time}后完全刷新。',
      usedFiveHour: '已用掉部分 5 小时额度，将在 {time}后完全刷新。',
      envLocalWin: 'Windows 本机',
      envLocal: '本机环境',
      envWslTag: 'WSL · {distro}',
      envWslDesc: '当前显示 WSL「{distro}」内部原生安装的 CLI。连接后会自动同步到该发行版的 Linux DSH Host，同时在当前窗口也可直接选用。',
      envGuestDesc: '当前原生运行于 WSL「{distro}」内，仅检测并连接此 WSL 发行版内部安装的 Linux CLI。',
      probingWsl: '正在检测 WSL「{distro}」内安装的 CLI…',
    }

    const CSS = `
.clib-page { display: flex; flex-direction: column; gap: 14px; max-width: 760px; }
.clib-head { display: flex; flex-direction: column; gap: 6px; }
.clib-title { margin: 0; font-size: 16px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.clib-desc { margin: 0; font-size: 14px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.clib-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.clib-count { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.clib-list { display: flex; flex-direction: column; gap: 10px; }
.clib-card {
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  border-radius: 12px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.clib-card[data-connected="true"] { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 40%, var(--dsw-alias-border-l2)); }
.clib-card-top { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px 12px; }
.clib-id { display: flex; align-items: center; gap: 8px; min-width: 0; }
.clib-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; background: var(--dsw-alias-state-idle-primary); }
.clib-dot[data-status="found"] { background: var(--dsw-alias-state-warn-primary); }
.clib-dot[data-status="ready"] { background: var(--dsw-alias-state-success-primary); }
.clib-name { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.clib-vendor-row { display: flex; align-items: baseline; flex-wrap: wrap; gap: 2px 8px; margin-top: 1px; }
.clib-vendor { font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
.clib-version {
  font-size: 11.5px; color: var(--dsw-alias-label-secondary); opacity: .85;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow-wrap: anywhere;
}
.clib-side { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; flex: none; }
.clib-notice {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;
  font-size: 12.5px; line-height: 1.45;
  padding: 8px 10px; border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.clib-notice[data-tone="success"] {
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l2));
  color: var(--dsw-alias-state-success-primary);
}
.clib-notice[data-tone="warn"] {
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l2));
  color: var(--dsw-alias-state-warn-primary);
}
.clib-notice[data-tone="error"] {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2));
  color: var(--dsw-alias-state-error-primary);
}
.clib-notice-close {
  flex: none; border: none; background: transparent; color: inherit; opacity: .7;
  cursor: pointer; font: inherit; font-size: 14px; line-height: 1; padding: 0 2px;
}
@media (hover: hover) { .clib-notice-close:hover { opacity: 1; } }
.clib-notice-close:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 4px; }
.clib-pill {
  font-size: 11.5px; padding: 2px 9px; border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary);
}
.clib-pill[data-on="true"] {
  color: var(--dsw-alias-state-success-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l1));
}
.clib-btn {
  font: inherit; font-size: 12.5px; line-height: 1;
  padding: 6px 11px; border-radius: 8px; cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
@media (hover: hover) { .clib-btn:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); } }
.clib-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.clib-btn:disabled { opacity: .55; cursor: default; }
.clib-btn[data-primary="true"] {
  background: var(--dsw-alias-brand-primary);
  border-color: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-bg-base);
}
.clib-select {
  display: flex; align-items: center; gap: 8px; width: 100%;
  font: inherit; font-size: 12.5px; text-align: left;
  padding: 7px 10px; border-radius: 8px; cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
@media (hover: hover) { .clib-select:hover { border-color: var(--dsw-alias-brand-primary); } }
.clib-select:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.clib-select-label { color: var(--dsw-alias-label-secondary); }
.clib-select-count {
  font-size: 11.5px; padding: 1px 7px; border-radius: 999px;
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
}
.clib-select-caret { margin-left: auto; width: 10px; height: 10px; color: var(--dsw-alias-label-secondary); }
.clib-picker { display: flex; flex-direction: column; gap: 8px; }
.clib-models {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 4px; padding: 2px;
}
.clib-model { display: flex; flex-direction: column; gap: 1px; padding: 3px 6px; border-radius: 6px; }
.clib-model-name { font-size: 12.5px; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.clib-model-id { font-size: 11px; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; overflow-wrap: anywhere; }
.clib-hint { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.clib-quota {
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  border-radius: 10px;
  padding: 2px 12px;
}
.clib-quota-scope { font-size: 11px; letter-spacing: .04em; color: var(--dsw-alias-label-secondary); padding-top: 8px; }
.clib-quota-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 9px 0; }
.clib-quota-row + .clib-quota-row { border-top: 1px solid var(--dsw-alias-border-l1); }
.clib-quota-text { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.clib-quota-label { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.clib-quota-detail { font-size: 12px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.clib-quota-meter { display: flex; align-items: center; gap: 10px; flex: none; }
.clib-quota-percent { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; }
.clib-ring { display: block; }
.clib-error {
  font-size: 12.5px; color: var(--dsw-alias-state-error-primary);
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l2));
  background: var(--dsw-alias-bg-layer-1);
  border-radius: 10px; padding: 10px 12px;
  display: flex; flex-direction: column; gap: 8px; align-items: flex-start;
}
.clib-loading { font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
.clib-detail {
  font-size: 11.5px; color: var(--dsw-alias-label-secondary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow-wrap: anywhere;
}
.clib-footer-card {
  margin-top: 14px; border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1); border-radius: 12px; padding: 12px 14px;
  display: flex; flex-direction: column; gap: 8px; max-width: 760px;
}
.clib-footer-list { display: flex; flex-direction: column; gap: 6px; }
.clib-footer-row { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: baseline; font-size: 12.5px; }
.clib-footer-provider { font-weight: 600; color: var(--dsw-alias-label-primary); }
.clib-footer-model { color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.clib-env-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.clib-env-tab {
  display: inline-flex; align-items: center; gap: 6px;
  font: inherit; font-size: 12.5px; line-height: 1;
  padding: 6px 11px; border-radius: 999px; cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
}
@media (hover: hover) { .clib-env-tab:hover { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); } }
.clib-env-tab[data-active="true"] {
  border-color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.clib-env-badge {
  font-size: 11px; padding: 1px 7px; border-radius: 999px;
  color: #10B981;
  background: color-mix(in srgb, #10B981 14%, transparent);
  border: 1px solid color-mix(in srgb, #10B981 36%, transparent);
}
.clib-env-note {
  font-size: 12.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary);
  padding: 8px 11px; border-radius: 9px;
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l1);
}
`

    function dictFor(context) {
      try {
        const locale = context?.locale?.getLocale?.()
        const id = String(locale?.active ?? locale?.id ?? 'en')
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
      return (key, values) => {
        let text
        if (typeof bound === 'function') {
          try {
            const translated = bound(key)
            text = typeof translated === 'string' && translated !== '' && translated !== key ? translated : undefined
          } catch {
            text = undefined
          }
        }
        if (text === undefined) text = fallback[key] ?? EN[key] ?? key
        if (values !== undefined) {
          for (const [name, value] of Object.entries(values)) {
            text = text.split(`{${name}}`).join(String(value))
          }
        }
        return text
      }
    }

    /** Exact route the Host registers; a relative URL is same-origin by construction. */
    const ROUTE_PATH = '/plugin/dsh-workbench/cli-bridge'

    /**
     * The Host injects `{ endpoint, nonce }` as a page global, and the nonce is
     * what a write needs. The absolute endpoint is deliberately NOT used: the
     * desktop app listens on a fresh port after every restart, and a page kept
     * from a previous instance would then call a dead origin forever. Only the
     * nonce is taken from that global, and a GET refreshes it.
     */
    let requestNonce = (() => {
      const injected = globalThis.__DSH_WORKBENCH_CLI_BRIDGE__
      return injected !== null && typeof injected === 'object' && typeof injected.nonce === 'string'
        ? injected.nonce
        : null
    })()

    async function send(method, payload, nonce) {
      const headers = { 'x-dsh-workbench-cli-bridge': nonce ?? '', accept: 'application/json' }
      if (method === 'POST') headers['content-type'] = 'application/json'
      const response = await fetch(ROUTE_PATH, {
        method,
        headers,
        credentials: 'same-origin',
        cache: 'no-store',
        body: method === 'POST' ? JSON.stringify(payload ?? {}) : undefined,
      })
      return response
    }

    async function request(method, payload) {
      let response = await send(method, payload, requestNonce)
      if (response.status === 403 && method === 'POST') {
        // The nonce rotates with the Host process; one GET picks up the new one.
        const probe = await send('GET', undefined, requestNonce)
        const probeBody = await probe.json().catch(() => null)
        if (typeof probeBody?.nonce === 'string') {
          requestNonce = probeBody.nonce
          response = await send(method, payload, requestNonce)
        }
      }
      if (response.status === 403) {
        const error = new Error('forbidden')
        error.code = 'forbidden'
        throw error
      }
      const body = await response.json().catch(() => null)
      if (typeof body?.nonce === 'string') requestNonce = body.nonce
      if (body === null || body.ok !== true) {
        const error = new Error(body?.error ?? `HTTP ${response.status}`)
        error.code = 'refused'
        throw error
      }
      return body
    }

    const QUOTA_SCOPES = {
      'Gemini Models': 'scopeGemini',
      'Claude and GPT models': 'scopeClaude',
    }

    function scopeLabel(scope, t) {
      const key = QUOTA_SCOPES[scope]
      if (key !== undefined) return t(key)
      if (/gemini/i.test(scope)) return t('scopeGemini')
      if (/claude|gpt/i.test(scope)) return t('scopeClaude')
      return scope
    }

    /** Which limit a row describes, independent of the CLI's exact wording. */
    function quotaKind(label) {
      if (/five|5[\s-]*hour/i.test(label)) return 'fiveHour'
      if (/week/i.test(label)) return 'weekly'
      return 'generic'
    }

    function quotaLabel(row, t) {
      if (typeof row.label !== 'string' || row.label.trim() === '') return t('limitGeneric')
      const kind = quotaKind(row.label)
      if (kind === 'fiveHour') return t('limitFiveHour')
      if (kind === 'weekly') return t('limitWeekly')
      return row.label
    }

    /** Whole-unit countdown for one quota reset, in the reader's own words. */
    function formatRemaining(milliseconds, t) {
      const totalMinutes = Math.max(0, Math.round(milliseconds / 60_000))
      if (totalMinutes < 1) return t('lessThanMinute')
      const days = Math.floor(totalMinutes / 1440)
      const hours = Math.floor((totalMinutes % 1440) / 60)
      const minutes = totalMinutes % 60
      const parts = []
      if (days > 0) parts.push(t('unitDay', { n: days }))
      if (hours > 0) parts.push(t('unitHour', { n: hours }))
      if (days === 0 && minutes > 0) parts.push(t('unitMinute', { n: minutes }))
      return parts.join(t('unitSeparator'))
    }

    function quotaDetail(row, t, now) {
      if (row.resetAt === null) return t('quotaUnlimited')
      const resetAt = Date.parse(row.resetAt)
      if (!Number.isFinite(resetAt)) return t('quotaUnknown')
      const time = formatRemaining(resetAt - now, t)
      const kind = quotaKind(row.label)
      const key = kind === 'fiveHour' ? 'usedFiveHour' : kind === 'weekly' ? 'usedWeekly' : 'usedGeneric'
      return t(key, { time })
    }

    /** Display name for one advertised model, with the CLI's English default suffix localized. */
    function modelName(model, t) {
      const name = typeof model.name === 'string' && model.name !== '' ? model.name : model.id
      return name.replace('(CLI default)', `(${t('cliDefault')})`)
    }

    function QuotaRing({ percent }) {
      const radius = 14
      const circumference = 2 * Math.PI * radius
      const filled = Math.max(0, Math.min(100, percent)) / 100 * circumference
      const tone = percent <= 10
        ? 'var(--dsw-alias-state-error-primary)'
        : percent <= 25
          ? 'var(--dsw-alias-state-warn-primary)'
          : 'var(--dsw-alias-state-success-primary)'
      return h('svg', { className: 'clib-ring', width: 36, height: 36, viewBox: '0 0 36 36', 'aria-hidden': true }, [
        h('circle', {
          key: 'track',
          cx: 18, cy: 18, r: radius, fill: 'none',
          stroke: 'var(--dsw-alias-border-l2)', strokeWidth: 3.5,
        }),
        h('circle', {
          key: 'value',
          cx: 18, cy: 18, r: radius, fill: 'none',
          stroke: tone, strokeWidth: 3.5, strokeLinecap: 'round',
          strokeDasharray: `${filled} ${circumference}`,
          transform: 'rotate(-90 18 18)',
        }),
      ])
    }

    function quotaGroups(quota) {
      const groups = []
      const index = new Map()
      for (const row of quota) {
        if (!index.has(row.scope)) {
          index.set(row.scope, groups.length)
          groups.push({ scope: row.scope, rows: [] })
        }
        groups[index.get(row.scope)].rows.push(row)
      }
      return groups
    }

    function QuotaBlock({ quota, t, now }) {
      const groups = quotaGroups(quota)
      const showScope = groups.length > 1
      return h('div', { className: 'clib-quota' }, groups.map((group) => h('div', { key: group.scope },
        showScope
          ? h('div', { className: 'clib-quota-scope' }, scopeLabel(group.scope, t))
          : null,
        group.rows.map((row) => h('div', { className: 'clib-quota-row', key: `${group.scope}:${row.label}` }, [
          h('div', { className: 'clib-quota-text', key: 'text' }, [
            h('div', { className: 'clib-quota-label', key: 'label' }, quotaLabel(row, t)),
            h('div', { className: 'clib-quota-detail', key: 'detail' }, quotaDetail(row, t, now)),
          ]),
          h('div', { className: 'clib-quota-meter', key: 'meter' }, [
            h('span', { className: 'clib-quota-percent', key: 'p' }, `${Math.round(row.percent)}%`),
            h(QuotaRing, { key: 'r', percent: row.percent }),
          ]),
        ])))))
    }

    function StatusDot({ status, t }) {
      const label = t(status)
      return h('span', {
        className: 'clib-dot',
        'data-status': status,
        role: 'img',
        'aria-label': label,
        title: label,
      })
    }

    function ModelPicker({ provider, models, t }) {
      const [open, setOpen] = React.useState(false)
      const panelId = `clib-models-${provider.id}`
      const count = models.length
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
                h('span', { className: 'clib-model-name', key: 'n' }, modelName(model, t)),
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

    function describeNotice(notice, provider, t) {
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
      return null
    }

    function ProviderCard({ provider, connected, pendingAction, busy, notice, t, now, onToggle, onInstall, onUpdate, onDismissNotice }) {
      const models = provider.availableModels ?? provider.models ?? []
      const missing = provider.status === 'missing'
      const pillText = connected ? t('connected') : missing ? t('missing') : t('notConnected')
      const showToggle = !missing || connected
      const activeAction = pendingAction ?? provider.busyAction ?? null
      const disabled = activeAction !== null || busy
      const formattedNotice = describeNotice(notice, provider, t)
      return h('div', {
        className: 'clib-card',
        'data-status': provider.status,
        'data-connected': connected ? 'true' : 'false',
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
            ]),
          ]),
          h('div', { className: 'clib-side', key: 'side' }, [
            h('span', { className: 'clib-pill', 'data-on': connected ? 'true' : 'false', key: 'pill' }, pillText),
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
                'data-primary': connected ? 'false' : 'true',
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
        formattedNotice !== null
          ? h('div', {
            className: 'clib-notice',
            key: 'notice',
            'data-tone': formattedNotice.tone,
            role: formattedNotice.tone === 'error' ? 'alert' : 'status',
          }, [
            h('span', { key: 'msg' }, formattedNotice.text),
            h('button', {
              key: 'close',
              type: 'button',
              className: 'clib-notice-close',
              'aria-label': t('dismiss'),
              onClick: () => onDismissNotice(provider.route),
            }, '×'),
          ])
          : null,
        missing
          ? null
          : h(ModelPicker, { key: 'picker', provider, models, t }),
        Array.isArray(provider.quota) && provider.quota.length > 0
          ? h(QuotaBlock, { key: 'quota', quota: provider.quota, t, now })
          : null,
      ])
    }

    function BridgePage({ t: tProp }) {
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
      const [busy, setBusy] = React.useState(false)
      const [now, setNow] = React.useState(() => Date.now())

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
        try {
          const payload = selectedDistro !== null ? { action, route, distro: selectedDistro } : { action, route }
          const body = await request('POST', payload)
          applyStatePayload(body, 'save')
          setNow(Date.now())
          if (body.result !== undefined && body.result !== null) {
            setRouteNotice(route, body.result)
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
                distroConn > 0 ? h('span', { key: 'c', className: 'clib-select-count' }, String(distroConn)) : null,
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
              t,
              now,
              onToggle: (route, next) => void toggle(route, next),
              onInstall: (route) => void runPackageAction(route, 'install'),
              onUpdate: (route) => void runPackageAction(route, 'update'),
              onDismissNotice: (route) => setRouteNotice(route, null),
            }))),
      ])
    }

    function BridgeFooter({ t }) {
      const [state, setState] = React.useState({ phase: 'loading', providers: [], wslProviders: {} })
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
        ...state.providers.filter((provider) => provider.connected).map((p) => ({ ...p, label: p.name })),
        ...Object.entries(state.wslProviders ?? {}).flatMap(([distro, list]) =>
          (list ?? []).filter((p) => p.connected).map((p) => ({ ...p, label: `${p.name} (WSL: ${distro})` }))),
      ]
      const body = state.phase === 'loading'
        ? h('div', { className: 'clib-loading', key: 'loading', role: 'status' }, t('readingHost'))
        : state.phase === 'error'
          ? h('div', { className: 'clib-loading', key: 'error', role: 'alert' }, t('loadFailed'))
          : connected.length === 0
            ? h('div', { className: 'clib-loading', key: 'empty' }, t('modelsEmpty'))
            : h('div', { className: 'clib-footer-list', key: 'list' }, connected.map((provider) => {
              const models = provider.availableModels ?? provider.models ?? []
              return h('div', { className: 'clib-footer-row', key: provider.route }, [
                h('span', { className: 'clib-footer-provider', key: 'p' }, provider.label),
                h('span', { className: 'clib-footer-model', key: 'm' },
                  t('modelsCount', { count: models.length })),
              ])
            }))
      return h('div', { className: 'clib-footer-card' }, [
        h('style', { key: 'style' }, CSS),
        h('div', { className: 'clib-head', key: 'head' }, [
          h('div', { className: 'clib-title', key: 't' }, t('modelsTitle')),
          h('div', { className: 'clib-desc', key: 'd' }, t('modelsDesc')),
        ]),
        body,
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
