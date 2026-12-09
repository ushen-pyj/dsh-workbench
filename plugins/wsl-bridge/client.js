/**
 * dsh-workbench · WSL bridge — Client half.
 *
 * - Shadows the three `directoryFlow` single slots on Windows so "Add workspace"
 *   offers both native Windows folder picking and a fast WSL distro + Linux
 *   directory browser.
 * - Styles every WSL workspace folder icon (sidebar + workspace picker) with
 *   customizable accent colors and an optional distro badge, in both Windows
 *   Controller mode and WSL Guest mode.
 * - Registers a global `WSL` sidebar panel embedding the running Linux DSH Host
 *   (Scheme C / Remote-WSL) plus workspace right-click actions to jump straight
 *   into a distro's Linux DSH Host.
 * - Registers a Settings → WSL connections section to deploy, start, stop,
 *   inspect logs, and customize workspace icon colors.
 */

window.__ModuleLoader__.load({
  id: '@dsh-workbench/wsl-bridge',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement

    const ROUTE_PATH = '/plugin/dsh-workbench/wsl-bridge'
    const PANEL_ID = 'dsh-workbench-wsl-bridge'
    const STYLE_TAG_ID = 'dsh-workbench-wsl-bridge-icons'

    const PRESET_COLORS = [
      '#10B981',
      '#14B8A6',
      '#E95420',
      '#0EA5E9',
      '#8B5CF6',
      '#D70A53',
      '#F59E0B',
      '#22C55E',
    ]

    const EN = {
      sectionTitle: 'WSL connections',
      sectionDesc: 'Run native Linux DSH Hosts inside WSL (Remote-WSL), add WSL workspaces directly, and distinguish WSL workspace icons from Windows.',
      panelLabel: 'WSL',
      refresh: 'Refresh',
      refreshing: 'Checking…',
      distrosHeading: 'WSL Distributions & Linux DSH Hosts',
      distrosEmpty: 'No WSL distributions detected on this machine.',
      guestTitle: 'Running inside WSL ({distro})',
      guestDesc: 'This DeepSeek Harness Host is running natively inside WSL. Workspace icons use your WSL accent style, and CLI connections manage the CLIs installed inside this distro.',
      statusRunning: 'WSL Running',
      statusStopped: 'WSL Stopped',
      hostRunning: 'Host Running',
      hostStarting: 'Starting…',
      hostDeploying: 'Deploying…',
      hostStopped: 'Host Stopped',
      hostError: 'Host Error',
      hostNotDeployed: 'Not Deployed',
      defaultBadge: 'Default',
      btnDeploy: 'Deploy Linux Host',
      btnRedeploy: 'Redeploy',
      btnStart: 'Start Host',
      btnStop: 'Stop',
      btnRestart: 'Restart',
      btnOpenEmbedded: 'Open Workbench',
      btnOpenTab: 'Open in Tab',
      btnLogs: 'Logs',
      btnHideLogs: 'Hide Logs',
      btnInspect: 'Inspect',
      envNode: 'Linux Node',
      envDsh: 'Linux DSH',
      envCliBridge: 'CLI Bridge',
      envClis: 'WSL CLIs',
      envMissing: 'Not installed',
      envInstalled: 'Installed',
      envNone: 'None detected',
      appearanceHeading: 'Workspace Icon Colors',
      appearanceDesc: 'Give WSL workspaces a distinct folder icon color in the sidebar and workspace picker.',
      colorModeLabel: 'Color strategy',
      colorModePerDistro: 'Per distribution',
      colorModeUnified: 'Unified WSL color',
      unifiedColorLabel: 'WSL icon color',
      showBadgeLabel: 'Show distribution badge next to WSL workspace titles',
      pickerHeading: 'Add Workspace & Sync Options',
      defaultTabLabel: 'Default Add Workspace tab',
      tabRemember: 'Remember last choice',
      tabWsl: 'WSL directory',
      tabWindows: 'Windows local folder',
      syncCliBridgeLabel: 'Auto-install CLI Connections (@dsh-workbench/cli-bridge) into WSL Hosts so each distro uses its own CLIs',
      syncCredsLabel: 'Copy Windows DeepSeek credentials to WSL on first deploy (when missing)',
      hiddenDistrosLabel: 'Hidden system distributions (comma-separated)',
      saveHidden: 'Save',
      // Directory flow modal
      addTitle: 'Add Workspace',
      modeWindows: 'Windows Local',
      modeWsl: 'WSL Linux',
      winPromptTitle: 'Choose a local Windows folder',
      winPromptDesc: 'Opens the native Windows directory chooser dialog.',
      winPickBtn: 'Choose Windows Folder…',
      winPicking: 'Waiting for folder selection…',
      wslDistroLabel: 'Distribution',
      wslPathPlaceholder: '/home/user/project',
      wslGo: 'Go',
      wslHome: 'Home (~)',
      wslRoot: 'Root (/)',
      wslUp: 'Up',
      wslNewFolder: 'New folder',
      wslFolderNamePlaceholder: 'Folder name',
      wslCreate: 'Create',
      wslCancel: 'Cancel',
      wslShowHidden: 'Show hidden',
      wslLoadingDir: 'Loading directories…',
      wslEmptyDir: 'No subdirectories in this folder.',
      wslAddBtn: 'Add WSL Workspace',
      wslAdding: 'Adding…',
      wslOpenHostAfter: 'Also open in WSL Linux Host',
      wslUncPreview: 'Windows path: {path}',
      // Workbench panel
      wbTitle: 'WSL Remote Workbench',
      wbNoDistros: 'No WSL distributions were found. Ensure WSL is installed on Windows.',
      wbSetupTitle: 'Linux DSH Host is not running for {distro}',
      wbSetupDesc: 'Scheme C runs a full native Linux DeepSeek Harness Host inside WSL — giving you native Linux bash, Landlock sandbox, Linux PTY terminal, fast Git diff, and the CLIs installed specifically inside {distro}.',
      wbDeployAndStart: 'Deploy & Start Linux Host',
      wbStartingHint: 'Starting Linux DSH Host inside {distro}…',
      wbDeployingHint: 'Deploying Linux Node / @deepseek-ai/dsh / plugins inside {distro}…',
      wbReloadFrame: 'Reload View',
      // Context menu
      ctxOpenEmbedded: 'Open in WSL Linux Host',
      ctxOpenTab: 'Open WSL Host in New Tab',
      loadFailed: 'Could not reach the WSL bridge host.',
      retry: 'Retry',
      readingHost: 'Reading WSL state…',
      unsupportedHost: 'WSL connections require Windows (or a WSL Linux Guest Host).',
    }

    const ZH = {
      sectionTitle: 'WSL 连接',
      sectionDesc: '在 WSL 内运行原生 Linux DSH Host（方案 C / Remote-WSL），支持新加工作区直选 WSL 目录，并用不同图标颜色区分 WSL 与 Windows 工作区。',
      panelLabel: 'WSL',
      refresh: '刷新检测',
      refreshing: '检测中…',
      distrosHeading: 'WSL 发行版与 Linux DSH Host',
      distrosEmpty: '当前未检测到已安装的 WSL 发行版。',
      guestTitle: '当前运行于 WSL（{distro}）',
      guestDesc: '此 DeepSeek Harness Host 正原生运行在 WSL Linux 环境内。工作区图标已应用 WSL 专属配色，且「CLI 连接」仅管理此 WSL 发行版内安装的 CLI。',
      statusRunning: 'WSL 运行中',
      statusStopped: 'WSL 已停止',
      hostRunning: 'Host 运行中',
      hostStarting: '启动中…',
      hostDeploying: '部署中…',
      hostStopped: 'Host 未启动',
      hostError: 'Host 异常',
      hostNotDeployed: '未部署',
      defaultBadge: '默认',
      btnDeploy: '一键部署 Linux Host',
      btnRedeploy: '重新部署',
      btnStart: '启动 Host',
      btnStop: '停止',
      btnRestart: '重启',
      btnOpenEmbedded: '进入工作台',
      btnOpenTab: '新标签页打开',
      btnLogs: '日志',
      btnHideLogs: '收起日志',
      btnInspect: '检测环境',
      envNode: 'Linux Node',
      envDsh: 'Linux DSH',
      envCliBridge: 'CLI 连接插件',
      envClis: 'WSL 内 CLI',
      envMissing: '未安装',
      envInstalled: '已安装',
      envNone: '未检测到',
      appearanceHeading: '工作区图标配色',
      appearanceDesc: '让侧边栏与工作区选择器里的 WSL 工作区文件夹图标呈现与 Windows 不同的颜色。',
      colorModeLabel: '着色模式',
      colorModePerDistro: '按发行版区分颜色',
      colorModeUnified: '统一 WSL 颜色',
      unifiedColorLabel: 'WSL 统一图标色',
      showBadgeLabel: '在侧边栏 WSL 工作区名称旁显示发行版徽章',
      pickerHeading: '新加工作区与同步策略',
      defaultTabLabel: '点击「新加工作区」默认模式',
      tabRemember: '记住上次选择',
      tabWsl: 'WSL Linux 目录',
      tabWindows: 'Windows 本地目录',
      syncCliBridgeLabel: '部署 WSL Host 时自动安装「CLI 连接（@dsh-workbench/cli-bridge）」，独立调用该发行版内的 CLI',
      syncCredsLabel: '首次部署时若 WSL 无凭据，自动复制 Windows 的 DeepSeek 凭据',
      hiddenDistrosLabel: '默认隐藏的系统发行版（英文逗号分隔）',
      saveHidden: '保存',
      // Directory flow modal
      addTitle: '添加工作区',
      modeWindows: 'Windows 本地目录',
      modeWsl: 'WSL Linux 目录',
      winPromptTitle: '选择本机 Windows 目录',
      winPromptDesc: '调用系统原生的 Windows 文件夹选择对话框。',
      winPickBtn: '选择 Windows 文件夹…',
      winPicking: '等待选择目录…',
      wslDistroLabel: '发行版',
      wslPathPlaceholder: '/home/user/project',
      wslGo: '前往',
      wslHome: '主目录 (~)',
      wslRoot: '根目录 (/)',
      wslUp: '上级',
      wslNewFolder: '新建目录',
      wslFolderNamePlaceholder: '输入目录名称',
      wslCreate: '创建',
      wslCancel: '取消',
      wslShowHidden: '显示隐藏目录',
      wslLoadingDir: '正在读取目录…',
      wslEmptyDir: '当前目录下没有子文件夹。',
      wslAddBtn: '添加 WSL 工作区',
      wslAdding: '正在添加…',
      wslOpenHostAfter: '添加后在 WSL Linux Host 中打开',
      wslUncPreview: 'Windows 映射路径：{path}',
      // Workbench panel
      wbTitle: 'WSL 远程工作台',
      wbNoDistros: '未检测到任何 WSL 发行版，请确认 Windows 已启用 WSL。',
      wbSetupTitle: '{distro} 的 Linux DSH Host 尚未运行',
      wbSetupDesc: '方案 C 会在 WSL 内部运行完整的原生 Linux DeepSeek Harness Host：具备原生 Linux bash、Landlock 沙箱、Linux PTY 终端、高性能 Git Diff，并直接调用 {distro} 内独立安装的 AI CLI。',
      wbDeployAndStart: '部署并启动 Linux Host',
      wbStartingHint: '正在 {distro} 内启动 Linux DSH Host…',
      wbDeployingHint: '正在 {distro} 内自动部署 Node / @deepseek-ai/dsh / 插件…',
      wbReloadFrame: '刷新视图',
      // Context menu
      ctxOpenEmbedded: '在 WSL Linux Host 中打开',
      ctxOpenTab: '在新标签页打开 WSL Host',
      loadFailed: '无法读取 WSL 连接状态。',
      retry: '重试',
      readingHost: '正在读取 WSL 状态…',
      unsupportedHost: 'WSL 连接仅在 Windows Host 或 WSL Linux Guest 环境下可用。',
    }

    const CSS = `
.wslb-page { display: flex; flex-direction: column; gap: 16px; max-width: 820px; }
.wslb-head { display: flex; flex-direction: column; gap: 6px; }
.wslb-title { margin: 0; font-size: 16px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.wslb-desc { margin: 0; font-size: 13.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.wslb-section { display: flex; flex-direction: column; gap: 10px; }
.wslb-section-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.wslb-section-title { font-size: 13.5px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.wslb-card {
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  border-radius: 12px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.wslb-card[data-running="true"] {
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 42%, var(--dsw-alias-border-l2));
}
.wslb-row { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; }
.wslb-row-left { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }
.wslb-row-right { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.wslb-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; background: var(--dsw-alias-state-idle-primary); }
.wslb-dot[data-state="running"] { background: var(--dsw-alias-state-success-primary); }
.wslb-dot[data-state="starting"], .wslb-dot[data-state="deploying"] { background: var(--dsw-alias-state-warn-primary); }
.wslb-dot[data-state="error"] { background: var(--dsw-alias-state-error-primary); }
.wslb-distro-name { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.wslb-pill {
  font-size: 11px; line-height: 16px; padding: 1px 8px; border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-layer-2);
}
.wslb-pill[data-tone="ok"] {
  color: var(--dsw-alias-state-success-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l2));
}
.wslb-pill[data-tone="warn"] {
  color: var(--dsw-alias-state-warn-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l2));
}
.wslb-pill[data-tone="err"] {
  color: var(--dsw-alias-state-error-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2));
}
.wslb-meta-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 6px 12px;
  padding: 8px 10px; border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l1);
  font-size: 12px;
}
.wslb-meta-item { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.wslb-meta-k { font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.wslb-meta-v { color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; overflow-wrap: anywhere; }
.wslb-btn {
  font: inherit; font-size: 12.5px; line-height: 1;
  padding: 6px 11px; border-radius: 8px; cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  display: inline-flex; align-items: center; gap: 6px;
}
@media (hover: hover) { .wslb-btn:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); } }
.wslb-btn:disabled { opacity: .55; cursor: default; }
.wslb-btn[data-primary="true"] {
  background: var(--dsw-alias-brand-primary);
  border-color: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-bg-base);
}
.wslb-btn[data-danger="true"] {
  color: var(--dsw-alias-state-error-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l2));
}
.wslb-logs {
  max-height: 220px; overflow: auto; margin: 0; padding: 8px 10px; border-radius: 8px;
  background: #0d1117; color: #c9d1d9;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px; line-height: 1.45; white-space: pre-wrap; word-break: break-word;
}
.wslb-swatches { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.wslb-swatch {
  width: 22px; height: 22px; border-radius: 999px; border: 2px solid transparent; cursor: pointer; padding: 0;
}
.wslb-swatch[data-active="true"] {
  border-color: var(--dsw-alias-label-primary);
  box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-1) inset;
}
.wslb-color-input {
  width: 26px; height: 24px; padding: 0; border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 6px; background: transparent; cursor: pointer;
}
.wslb-check {
  display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--dsw-alias-label-primary); cursor: pointer;
}
.wslb-input {
  font: inherit; font-size: 13px; padding: 6px 10px; border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  outline: none;
}
.wslb-input:focus { border-color: var(--dsw-alias-brand-primary); }
.wslb-seg {
  display: inline-flex; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; overflow: hidden;
  background: var(--dsw-alias-bg-layer-2);
}
.wslb-seg-btn {
  font: inherit; font-size: 12.5px; padding: 5px 12px; border: none; background: transparent;
  color: var(--dsw-alias-label-secondary); cursor: pointer;
}
.wslb-seg-btn[data-active="true"] {
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-bg-base);
}
.wslb-error {
  font-size: 12.5px; color: var(--dsw-alias-state-error-primary);
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l2));
  background: var(--dsw-alias-bg-layer-1); border-radius: 10px; padding: 10px 12px;
}

/* Directory Flow Modal */
.wslb-backdrop {
  position: fixed; inset: 0; z-index: 1200;
  background: rgba(0, 0, 0, 0.48);
  display: flex; align-items: center; justify-content: center; padding: 16px;
}
.wslb-modal {
  width: min(680px, 100%); max-height: min(600px, calc(100dvh - 32px));
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 14px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);
  display: flex; flex-direction: column; overflow: hidden;
  color: var(--dsw-alias-label-primary);
}
.wslb-modal-head {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 18px; border-bottom: 1px solid var(--dsw-alias-border-l2);
}
.wslb-modal-title { font-size: 15px; font-weight: 600; margin: 0; }
.wslb-modal-body {
  padding: 14px 18px; display: flex; flex-direction: column; gap: 12px;
  flex: 1 1 auto; min-height: 0; overflow: hidden;
}
.wslb-modal-foot {
  padding: 12px 18px; border-top: 1px solid var(--dsw-alias-border-l2);
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
}
.wslb-distro-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.wslb-distro-chip {
  display: inline-flex; align-items: center; gap: 6px;
  font: inherit; font-size: 12.5px; padding: 5px 10px; border-radius: 999px; cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
.wslb-distro-chip[data-active="true"] {
  border-color: var(--wslb-accent, var(--dsw-alias-brand-primary));
  background: color-mix(in srgb, var(--wslb-accent, var(--dsw-alias-brand-primary)) 15%, var(--dsw-alias-bg-layer-2));
}
.wslb-path-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.wslb-path-input { flex: 1 1 220px; min-width: 140px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.wslb-dir-list {
  flex: 1 1 220px; min-height: 180px; max-height: 280px; overflow: auto;
  border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2); padding: 4px;
  display: flex; flex-direction: column; gap: 2px;
}
.wslb-dir-item {
  display: flex; align-items: center; gap: 8px; width: 100%; text-align: left;
  font: inherit; font-size: 13px; padding: 6px 10px; border-radius: 7px; border: none;
  background: transparent; color: var(--dsw-alias-label-primary); cursor: pointer;
}
@media (hover: hover) { .wslb-dir-item:hover { background: var(--dsw-alias-interactive-bg-hover); } }
.wslb-dir-empty { padding: 24px 12px; text-align: center; font-size: 13px; color: var(--dsw-alias-label-secondary); }
.wslb-unc {
  font-size: 11.5px; color: var(--dsw-alias-label-secondary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow-wrap: anywhere;
}
.wslb-win-box {
  padding: 28px 18px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 12px;
  background: var(--dsw-alias-bg-layer-2);
  display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px;
}

/* Remote-WSL Embedded Workbench Panel */
.wslb-wb {
  display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 0;
  background: var(--dsw-alias-bg-base);
}
.wslb-wb-bar {
  flex: none; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 8px 14px; border-bottom: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
}
.wslb-wb-body {
  flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; position: relative;
}
.wslb-wb-frame {
  width: 100%; height: 100%; border: none; flex: 1 1 auto; background: var(--dsw-alias-bg-base);
}
.wslb-wb-empty {
  flex: 1 1 auto; display: flex; flex-direction: column; align-items: center; justify-content: center;
  padding: 28px; gap: 14px; text-align: center; max-width: 580px; margin: 0 auto;
}
.wslb-wb-drawer {
  flex: none; border-top: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1); padding: 8px 14px;
}
`

    // ------------------------------------------------------------------ i18n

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
      return (key, values) => {
        let text = fallback[key] ?? EN[key] ?? key
        if (values !== undefined) {
          for (const [name, value] of Object.entries(values)) {
            text = text.split(`{${name}}`).join(String(value))
          }
        }
        return text
      }
    }

    // --------------------------------------------------------- Host transport

    const bootInfo = (() => {
      const raw = globalThis.__DSH_WORKBENCH_WSL_BRIDGE__
      return raw !== null && typeof raw === 'object' ? raw : {}
    })()

    let requestNonce = typeof bootInfo.nonce === 'string' ? bootInfo.nonce : null

    async function send(method, payload, nonce) {
      const headers = { 'x-dsh-workbench-wsl-bridge': nonce ?? '', accept: 'application/json' }
      if (method === 'POST') headers['content-type'] = 'application/json'
      return fetch(ROUTE_PATH, {
        method,
        headers,
        credentials: 'same-origin',
        cache: 'no-store',
        body: method === 'POST' ? JSON.stringify(payload ?? {}) : undefined,
      })
    }

    async function api(method, payload) {
      let response = await send(method, payload, requestNonce)
      if (response.status === 403 && method === 'POST') {
        const probe = await send('GET', undefined, requestNonce)
        const probeBody = await probe.json().catch(() => null)
        if (typeof probeBody?.nonce === 'string') {
          requestNonce = probeBody.nonce
          response = await send(method, payload, requestNonce)
        }
      }
      const body = await response.json().catch(() => null)
      if (typeof body?.nonce === 'string') requestNonce = body.nonce
      if (!response.ok || body === null || body.ok === false) {
        throw new Error(body?.error ?? `HTTP ${response.status}`)
      }
      return body
    }

    // ----------------------------------------------------- Shared client store

    const storeListeners = new Set()
    let sharedState = {
      loaded: false,
      error: null,
      data: null,
      selectedDistro: null,
      frameTick: 0,
    }

    function notifyStore() {
      for (const listener of storeListeners) {
        try { listener() } catch { /* ignore */ }
      }
    }

    function setSharedState(patch) {
      sharedState = { ...sharedState, ...patch }
      notifyStore()
    }

    function useSharedState() {
      const [, setTick] = React.useState(0)
      React.useEffect(() => {
        const listener = () => setTick((n) => n + 1)
        storeListeners.add(listener)
        return () => { storeListeners.delete(listener) }
      }, [])
      return sharedState
    }

    async function refreshState({ deep = false } = {}) {
      try {
        const body = deep ? await api('POST', { action: 'refresh', deep: true }) : await api('GET')
        const data = body.state ?? null
        const visible = (data?.distros ?? []).filter((d) => !d.hidden)
        let selected = sharedState.selectedDistro
        if (!selected || !visible.some((d) => d.name === selected)) {
          selected = data?.settings?.lastDistro && visible.some((d) => d.name === data.settings.lastDistro)
            ? data.settings.lastDistro
            : (visible.find((d) => d.isDefault)?.name ?? visible[0]?.name ?? null)
        }
        setSharedState({ loaded: true, error: null, data, selectedDistro: selected })
        return data
      } catch (error) {
        setSharedState({ loaded: true, error: error instanceof Error ? error.message : String(error) })
        return null
      }
    }

    // --------------------------------------------------- Workspace icon styler

    const WSL_PATH_RE = /^(?:\\\\|\/\/)wsl(?:\.localhost|\$)(?:\\|\/)([^\\/]+)/i

    function extractWslDistroFromPath(rawPath) {
      if (typeof rawPath !== 'string') return null
      const match = WSL_PATH_RE.exec(rawPath.trim())
      return match !== null ? match[1] : null
    }

    function fallbackColorForDistro(name) {
      const n = String(name ?? '').toLowerCase()
      if (n.includes('ubuntu')) return '#E95420'
      if (n.includes('debian')) return '#D70A53'
      if (n.includes('arch') || n.includes('manjaro')) return '#1793D1'
      if (n.includes('fedora')) return '#3C6EB4'
      if (n.includes('suse')) return '#73BA25'
      if (n.includes('claude')) return '#D97757'
      const palette = ['#10B981', '#14B8A6', '#0EA5E9', '#8B5CF6', '#F59E0B', '#EC4899']
      let hash = 0
      for (let i = 0; i < n.length; i += 1) hash = ((hash << 5) - hash + n.charCodeAt(i)) | 0
      return palette[Math.abs(hash) % palette.length]
    }

    function colorForDistro(data, distro) {
      const settings = data?.settings
      if (settings?.iconColorMode === 'unified' && typeof settings.iconColor === 'string') {
        return settings.iconColor
      }
      const listed = (data?.distros ?? []).find((d) => d.name.toLowerCase() === String(distro).toLowerCase())
      if (typeof listed?.color === 'string') return listed.color
      const custom = settings?.distroColors?.[distro]
      if (typeof custom === 'string' && custom !== '') return custom
      if (data?.mode === 'guest' && typeof settings?.iconColor === 'string') return settings.iconColor
      return fallbackColorForDistro(distro)
    }

    function escapeCssAttr(value) {
      return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')
    }

    function escapeCssContent(value) {
      return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')
    }

    function installWorkspaceIconStyler(context) {
      let styleEl = document.getElementById(STYLE_TAG_ID)
      if (styleEl === null) {
        styleEl = document.createElement('style')
        styleEl.id = STYLE_TAG_ID
        document.head.appendChild(styleEl)
      }

      let wslByTitle = new Map()
      let wslByPath = new Map()

      const rebuildStyles = () => {
        const data = sharedState.data
        const isGuest = data?.mode === 'guest' || bootInfo.mode === 'guest'
        const guestDistro = data?.guestDistro ?? bootInfo.guestDistro ?? 'WSL'
        const showBadge = data?.settings?.showDistroBadge !== false
        const items = context?.workspaces?.list?.getSnapshot?.()?.items ?? []

        wslByTitle = new Map()
        wslByPath = new Map()

        const rules = []
        for (const ws of items) {
          const distro = isGuest ? guestDistro : extractWslDistroFromPath(ws.path)
          if (distro === null) continue
          const color = colorForDistro(data, distro)
          const rowKey = escapeCssAttr(`workspace:${ws.workspaceId}`)
          wslByPath.set(String(ws.path).toLowerCase(), { distro, color })
          if (typeof ws.title === 'string' && ws.title !== '') {
            wslByTitle.set(ws.title, { distro, color })
          }
          rules.push(
            `div[data-row-key="${rowKey}"] > span:first-child { color: color-mix(in srgb, ${color} 82%, var(--dsw-alias-label-secondary)) !important; }`,
            `div[data-row-key="${rowKey}"] > span:first-child[class*="folderActive"] { color: ${color} !important; }`,
          )
          if (showBadge) {
            rules.push(
              `div[data-row-key="${rowKey}"] [class*="title"]::after {`
              + ` content: "${escapeCssContent(distro)}";`
              + ` margin-left: 6px; padding: 0 5px; border-radius: 999px;`
              + ` font-size: 10.5px; font-weight: 500; line-height: 15px;`
              + ` display: inline-flex; align-items: center; vertical-align: 1px;`
              + ` color: ${color};`
              + ` background: color-mix(in srgb, ${color} 14%, transparent);`
              + ` border: 1px solid color-mix(in srgb, ${color} 32%, transparent);`
              + ` }`,
            )
          }
        }
        styleEl.textContent = rules.join('\n')
        tintPickerMenuItems()
      }

      // Also tint WSL folder icons inside WorkspacePicker popover menus.
      let rafId = 0
      const tintPickerMenuItems = () => {
        if (wslByPath.size === 0 && wslByTitle.size === 0) return
        const menuItems = document.querySelectorAll('[role="menuitem"], [role="option"]')
        for (const el of menuItems) {
          const titled = el.querySelector('[title]')
          const titleAttr = titled?.getAttribute('title') ?? el.getAttribute('title') ?? ''
          let hit = titleAttr !== '' ? wslByPath.get(titleAttr.toLowerCase()) : undefined
          if (hit === undefined && titleAttr !== '') {
            const distro = extractWslDistroFromPath(titleAttr)
            if (distro !== null) hit = { distro, color: colorForDistro(sharedState.data, distro) }
          }
          if (hit === undefined) {
            const text = (el.textContent ?? '').trim()
            if (text !== '' && wslByTitle.has(text)) hit = wslByTitle.get(text)
          }
          const svg = el.querySelector('svg')
          if (svg !== null) {
            if (hit !== undefined) {
              svg.style.color = hit.color
            } else if (svg.dataset.wslbTinted === '1') {
              svg.style.color = ''
              delete svg.dataset.wslbTinted
            }
            if (hit !== undefined) svg.dataset.wslbTinted = '1'
          }
        }
      }

      const scheduleTint = () => {
        if (rafId !== 0) return
        rafId = requestAnimationFrame(() => {
          rafId = 0
          tintPickerMenuItems()
        })
      }

      const observer = new MutationObserver(scheduleTint)
      observer.observe(document.body, { childList: true, subtree: true })

      const unsubWorkspaces = context?.workspaces?.list?.subscribe?.(rebuildStyles)
      storeListeners.add(rebuildStyles)
      rebuildStyles()

      return () => {
        observer.disconnect()
        if (rafId !== 0) cancelAnimationFrame(rafId)
        storeListeners.delete(rebuildStyles)
        if (typeof unsubWorkspaces === 'function') unsubWorkspaces()
        if (styleEl.parentNode !== null) styleEl.parentNode.removeChild(styleEl)
      }
    }

    // ------------------------------------------------------------------ Icons

    function WslIcon({ size }) {
      const edge = Number.isFinite(size) && size > 0 ? size : 16
      return h('svg', {
        viewBox: '0 0 16 16',
        width: edge,
        height: edge,
        'aria-hidden': true,
        focusable: 'false',
        style: { display: 'block' },
      }, [
        h('rect', {
          key: 'a',
          x: 1.5, y: 2.2, width: 13, height: 11.6, rx: 2.6,
          fill: 'none', stroke: 'currentColor', strokeWidth: 1.4,
        }),
        h('path', {
          key: 'b',
          d: 'M4.4 6.2 L6.8 8 L4.4 9.8 M7.8 9.8 H11.4',
          fill: 'none', stroke: 'currentColor', strokeWidth: 1.4,
          strokeLinecap: 'round', strokeLinejoin: 'round',
        }),
      ])
    }

    function FolderSvg({ color, size = 15 }) {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: size,
        height: size,
        'aria-hidden': true,
        style: { flex: 'none', color: color ?? 'currentColor' },
      }, [
        h('path', {
          key: 'p',
          d: 'M1.8 4.2A1.4 1.4 0 0 1 3.2 2.8h3.1c.4 0 .78.18 1.04.48l.72.84c.14.16.34.26.56.26h4.18A1.4 1.4 0 0 1 14.2 5.78v6.02a1.4 1.4 0 0 1-1.4 1.4H3.2a1.4 1.4 0 0 1-1.4-1.4V4.2Z',
          fill: 'none', stroke: 'currentColor', strokeWidth: 1.35, strokeLinejoin: 'round',
        }),
      ])
    }

    // -------------------------------------------------- Directory Flow Dialog

    function WslDirectoryFlow({ open, busy, onPicked, onCancel, onError, nativePick, openWorkbenchFor, t }) {
      const store = useSharedState()
      const data = store.data
      const settings = data?.settings ?? {}
      const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden)

      const initialTab = () => {
        if (settings.defaultPickerTab === 'windows') return 'windows'
        if (settings.defaultPickerTab === 'wsl') return 'wsl'
        return settings.lastPickerTab === 'windows' ? 'windows' : 'wsl'
      }

      const [tab, setTab] = React.useState('wsl')
      const [distro, setDistro] = React.useState(null)
      const [pathInput, setPathInput] = React.useState('~')
      const [curPath, setCurPath] = React.useState('~')
      const [parentPath, setParentPath] = React.useState(null)
      const [homePath, setHomePath] = React.useState('~')
      const [uncPreview, setUncPreview] = React.useState('')
      const [entries, setEntries] = React.useState([])
      const [showHidden, setShowHidden] = React.useState(false)
      const [loadingDir, setLoadingDir] = React.useState(false)
      const [dirError, setDirError] = React.useState(null)
      const [creatingFolder, setCreatingFolder] = React.useState(false)
      const [newFolderName, setNewFolderName] = React.useState('')
      const [submitting, setSubmitting] = React.useState(false)
      const [pickingNative, setPickingNative] = React.useState(false)
      const [openHostAfter, setOpenHostAfter] = React.useState(false)

      const loadDirectory = React.useCallback(async (targetDistro, targetPath, hidden) => {
        if (!targetDistro) return
        setLoadingDir(true)
        setDirError(null)
        try {
          const res = await api('POST', {
            action: 'list-dir',
            distro: targetDistro,
            path: targetPath || '~',
            showHidden: hidden,
          })
          setCurPath(res.path)
          setPathInput(res.path)
          setParentPath(res.parent ?? null)
          setHomePath(res.home ?? '~')
          setUncPreview(res.uncPath ?? '')
          setEntries(Array.isArray(res.entries) ? res.entries : [])
        } catch (error) {
          setDirError(error instanceof Error ? error.message : String(error))
          setEntries([])
        } finally {
          setLoadingDir(false)
        }
      }, [])

      React.useEffect(() => {
        if (!open) return
        let alive = true
        setSubmitting(false)
        setPickingNative(false)
        setCreatingFolder(false)
        setNewFolderName('')
        setOpenHostAfter(settings.autoOpenHostOnAdd === true)
        void (async () => {
          const fresh = await refreshState()
          if (!alive) return
          const freshSettings = fresh?.settings ?? settings
          const nextTab = freshSettings.defaultPickerTab === 'windows'
            ? 'windows'
            : freshSettings.defaultPickerTab === 'wsl'
              ? 'wsl'
              : (freshSettings.lastPickerTab === 'windows' ? 'windows' : 'wsl')
          setTab(nextTab)
          const list = (fresh?.distros ?? []).filter((d) => !d.hidden)
          const chosen = freshSettings.lastDistro && list.some((d) => d.name === freshSettings.lastDistro)
            ? freshSettings.lastDistro
            : (list.find((d) => d.isDefault)?.name ?? list[0]?.name ?? null)
          setDistro(chosen)
          if (chosen !== null) {
            const startPath = freshSettings.lastPathByDistro?.[chosen] || '~'
            await loadDirectory(chosen, startPath, false)
          }
        })()
        return () => { alive = false }
      }, [open])

      React.useEffect(() => {
        if (!open) return
        const onKey = (event) => {
          if (event.key === 'Escape' && !busy && !submitting && !pickingNative) {
            event.preventDefault()
            onCancel()
          }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [open, busy, submitting, pickingNative, onCancel])

      if (!open) return null

      const handlePickWindows = async () => {
        if (pickingNative || busy) return
        setPickingNative(true)
        try {
          void api('POST', { action: 'settings', patch: { lastPickerTab: 'windows' } }).catch(() => {})
          const picked = await nativePick()
          setPickingNative(false)
          if (picked === null || picked === undefined) onCancel()
          else onPicked(picked)
        } catch (error) {
          setPickingNative(false)
          onError(error instanceof Error ? error.message : String(error))
        }
      }

      const handleSelectDistro = (name) => {
        setDistro(name)
        setCreatingFolder(false)
        const saved = settings.lastPathByDistro?.[name] || '~'
        void loadDirectory(name, saved, showHidden)
      }

      const handleCreateFolder = async () => {
        const clean = newFolderName.trim()
        if (!clean || !distro) return
        try {
          const created = await api('POST', { action: 'mkdir', distro, parentPath: curPath, name: clean })
          setCreatingFolder(false)
          setNewFolderName('')
          await loadDirectory(distro, created.path, showHidden)
        } catch (error) {
          setDirError(error instanceof Error ? error.message : String(error))
        }
      }

      const handleAddWsl = async () => {
        if (!distro || submitting || busy) return
        setSubmitting(true)
        setDirError(null)
        try {
          const targetPath = pathInput.trim() || curPath || '~'
          const prepared = await api('POST', {
            action: 'prepare-workspace',
            distro,
            linuxPath: targetPath,
          })
          if (prepared.state) setSharedState({ data: prepared.state })
          setSubmitting(false)
          onPicked(prepared.uncPath)
          if (openHostAfter && typeof openWorkbenchFor === 'function') {
            openWorkbenchFor(distro, { autoStart: true })
          }
        } catch (error) {
          setSubmitting(false)
          setDirError(error instanceof Error ? error.message : String(error))
        }
      }

      const selectedColor = distro ? colorForDistro(data, distro) : '#10B981'

      const modal = h('div', {
        className: 'wslb-backdrop',
        onClick: (e) => {
          if (e.target === e.currentTarget && !busy && !submitting && !pickingNative) onCancel()
        },
      }, [
        h('style', { key: 'style' }, CSS),
        h('div', { className: 'wslb-modal', key: 'modal', role: 'dialog', 'aria-modal': true }, [
          h('div', { className: 'wslb-modal-head', key: 'head' }, [
            h('h2', { className: 'wslb-modal-title', key: 't' }, t('addTitle')),
            h('div', { className: 'wslb-seg', key: 'seg' }, [
              h('button', {
                key: 'win',
                type: 'button',
                className: 'wslb-seg-btn',
                'data-active': String(tab === 'windows'),
                onClick: () => setTab('windows'),
              }, t('modeWindows')),
              h('button', {
                key: 'wsl',
                type: 'button',
                className: 'wslb-seg-btn',
                'data-active': String(tab === 'wsl'),
                onClick: () => setTab('wsl'),
              }, t('modeWsl')),
            ]),
          ]),

          tab === 'windows'
            ? h('div', { className: 'wslb-modal-body', key: 'body-win' }, [
              h('div', { className: 'wslb-win-box', key: 'box' }, [
                h(FolderSvg, { key: 'ic', size: 28 }),
                h('div', { key: 'wt', style: { fontSize: '14px', fontWeight: 600 } }, t('winPromptTitle')),
                h('div', { key: 'wd', className: 'wslb-desc' }, t('winPromptDesc')),
                h('button', {
                  key: 'pick',
                  type: 'button',
                  className: 'wslb-btn',
                  'data-primary': 'true',
                  disabled: pickingNative || busy,
                  onClick: () => void handlePickWindows(),
                }, pickingNative ? t('winPicking') : t('winPickBtn')),
              ]),
            ])
            : h('div', { className: 'wslb-modal-body', key: 'body-wsl' }, [
              visibleDistros.length === 0
                ? h('div', { className: 'wslb-dir-empty', key: 'nodistro' }, t('distrosEmpty'))
                : [
                  h('div', { className: 'wslb-distro-bar', key: 'dbar' }, visibleDistros.map((item) => {
                    const accent = colorForDistro(data, item.name)
                    const active = item.name === distro
                    return h('button', {
                      key: item.name,
                      type: 'button',
                      className: 'wslb-distro-chip',
                      'data-active': String(active),
                      style: { '--wslb-accent': accent },
                      onClick: () => handleSelectDistro(item.name),
                    }, [
                      h('span', { key: 'c', className: 'wslb-dot', style: { background: accent } }),
                      h('span', { key: 'n' }, item.name),
                      item.host?.status === 'running'
                        ? h('span', { key: 'h', className: 'wslb-pill', 'data-tone': 'ok', style: { padding: '0 5px', fontSize: '10px' } }, 'Host')
                        : null,
                    ])
                  })),

                  h('form', {
                    key: 'pbar',
                    className: 'wslb-path-bar',
                    onSubmit: (e) => {
                      e.preventDefault()
                      if (distro) void loadDirectory(distro, pathInput, showHidden)
                    },
                  }, [
                    h('button', {
                      key: 'home', type: 'button', className: 'wslb-btn',
                      onClick: () => distro && void loadDirectory(distro, homePath || '~', showHidden),
                    }, '~'),
                    h('button', {
                      key: 'root', type: 'button', className: 'wslb-btn',
                      onClick: () => distro && void loadDirectory(distro, '/', showHidden),
                    }, '/'),
                    h('button', {
                      key: 'up', type: 'button', className: 'wslb-btn',
                      disabled: parentPath === null,
                      onClick: () => distro && parentPath && void loadDirectory(distro, parentPath, showHidden),
                    }, t('wslUp')),
                    h('input', {
                      key: 'inp',
                      type: 'text',
                      className: 'wslb-input wslb-path-input',
                      value: pathInput,
                      placeholder: t('wslPathPlaceholder'),
                      onChange: (e) => setPathInput(e.target.value),
                    }),
                    h('button', { key: 'go', type: 'submit', className: 'wslb-btn' }, t('wslGo')),
                    h('button', {
                      key: 'mk', type: 'button', className: 'wslb-btn',
                      onClick: () => setCreatingFolder((v) => !v),
                    }, `+ ${t('wslNewFolder')}`),
                  ]),

                  creatingFolder
                    ? h('div', { key: 'mkrow', className: 'wslb-path-bar' }, [
                      h('input', {
                        key: 'mki',
                        type: 'text',
                        className: 'wslb-input wslb-path-input',
                        autoFocus: true,
                        value: newFolderName,
                        placeholder: t('wslFolderNamePlaceholder'),
                        onChange: (e) => setNewFolderName(e.target.value),
                        onKeyDown: (e) => {
                          if (e.key === 'Enter') { e.preventDefault(); void handleCreateFolder() }
                        },
                      }),
                      h('button', { key: 'mkok', type: 'button', className: 'wslb-btn', 'data-primary': 'true', onClick: () => void handleCreateFolder() }, t('wslCreate')),
                      h('button', { key: 'mkc', type: 'button', className: 'wslb-btn', onClick: () => setCreatingFolder(false) }, t('wslCancel')),
                    ])
                    : null,

                  dirError ? h('div', { key: 'err', className: 'wslb-error' }, dirError) : null,

                  h('div', { key: 'list', className: 'wslb-dir-list' }, loadingDir
                    ? h('div', { className: 'wslb-dir-empty' }, t('wslLoadingDir'))
                    : entries.length === 0
                      ? h('div', { className: 'wslb-dir-empty' }, t('wslEmptyDir'))
                      : entries.map((entry) => h('button', {
                        key: entry.path,
                        type: 'button',
                        className: 'wslb-dir-item',
                        onClick: () => distro && void loadDirectory(distro, entry.path, showHidden),
                      }, [
                        h(FolderSvg, { key: 'ic', color: selectedColor }),
                        h('span', { key: 'nm', style: { flex: '1 1 auto', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, entry.name),
                        entry.isSymlink ? h('span', { key: 'sl', className: 'wslb-pill' }, '→') : null,
                      ]))),

                  h('div', { key: 'opts', className: 'wslb-row' }, [
                    h('label', { key: 'hid', className: 'wslb-check', style: { fontSize: '12px' } }, [
                      h('input', {
                        key: 'cb', type: 'checkbox', checked: showHidden,
                        onChange: (e) => {
                          const next = e.target.checked
                          setShowHidden(next)
                          if (distro) void loadDirectory(distro, curPath, next)
                        },
                      }),
                      h('span', { key: 'lb' }, t('wslShowHidden')),
                    ]),
                    h('label', { key: 'openhost', className: 'wslb-check', style: { fontSize: '12px' } }, [
                      h('input', {
                        key: 'cb', type: 'checkbox', checked: openHostAfter,
                        onChange: (e) => setOpenHostAfter(e.target.checked),
                      }),
                      h('span', { key: 'lb' }, t('wslOpenHostAfter')),
                    ]),
                  ]),
                  uncPreview ? h('div', { key: 'unc', className: 'wslb-unc' }, t('wslUncPreview', { path: uncPreview })) : null,
                ],
            ]),

          h('div', { className: 'wslb-modal-foot', key: 'foot' }, [
            h('button', {
              key: 'cancel', type: 'button', className: 'wslb-btn',
              disabled: busy || submitting,
              onClick: () => onCancel(),
            }, t('wslCancel')),
            tab === 'wsl'
              ? h('button', {
                key: 'confirm', type: 'button', className: 'wslb-btn', 'data-primary': 'true',
                disabled: !distro || busy || submitting || loadingDir,
                onClick: () => void handleAddWsl(),
              }, submitting ? t('wslAdding') : t('wslAddBtn'))
              : null,
          ]),
        ]),
      ])

      return ReactDOM.createPortal(modal, document.body)
    }

    // ----------------------------------------- Remote-WSL Embedded Workbench

    function WslWorkbenchPanel({ t }) {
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

      // Poll logs & status while deploying or starting.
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

    // --------------------------------------------------------- Settings Page

    function WslSettingsPage({ t, openWorkbenchFor }) {
      const store = useSharedState()
      const data = store.data
      const [refreshing, setRefreshing] = React.useState(false)
      const [busyDistro, setBusyDistro] = React.useState(null)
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

      // Keep polling while any distro is deploying or starting.
      const anyBusy = (data?.distros ?? []).some((d) => d.host?.status === 'deploying' || d.host?.status === 'starting')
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
        try {
          const res = await api('POST', { action, distro })
          if (res.state) setSharedState({ data: res.state })
          else await refreshState()
        } catch (error) {
          setActionError(error instanceof Error ? error.message : String(error))
          await refreshState()
        } finally {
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

        // Distro cards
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
              const probe = item.probe ?? null
              const accent = colorForDistro(data, item.name)
              const logsVisible = openLogs[item.name] === true
              const isBusy = busyDistro?.startsWith(`${item.name}:`) || host.status === 'deploying' || host.status === 'starting'

              const hostLabel = {
                running: t('hostRunning'),
                starting: t('hostStarting'),
                deploying: t('hostDeploying'),
                stopped: probe?.dshReady ? t('hostStopped') : t('hostNotDeployed'),
                error: t('hostError'),
              }[host.status] ?? t('hostStopped')

              const hostTone = host.status === 'running' ? 'ok' : host.status === 'error' ? 'err' : (host.status === 'starting' || host.status === 'deploying' ? 'warn' : undefined)

              return h('div', {
                key: item.name,
                className: 'wslb-card',
                'data-running': String(host.status === 'running'),
                style: item.hidden ? { opacity: 0.6 } : undefined,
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
                    h('span', { key: 'hst', className: 'wslb-pill', 'data-tone': hostTone }, hostLabel),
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
                          onClick: () => window.open(host.url, '_blank', 'noopener'),
                        }, t('btnOpenTab')),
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

                probe
                  ? h('div', { className: 'wslb-meta-grid', key: 'meta' }, [
                    h('div', { key: 'n', className: 'wslb-meta-item' }, [
                      h('span', { key: 'k', className: 'wslb-meta-k' }, t('envNode')),
                      h('span', { key: 'v', className: 'wslb-meta-v' }, probe.nodeVersion || t('envMissing')),
                    ]),
                    h('div', { key: 'd', className: 'wslb-meta-item' }, [
                      h('span', { key: 'k', className: 'wslb-meta-k' }, t('envDsh')),
                      h('span', { key: 'v', className: 'wslb-meta-v' }, probe.dshReady ? (probe.dshVersion || t('envInstalled')) : t('envMissing')),
                    ]),
                    h('div', { key: 'c', className: 'wslb-meta-item' }, [
                      h('span', { key: 'k', className: 'wslb-meta-k' }, t('envCliBridge')),
                      h('span', { key: 'v', className: 'wslb-meta-v' }, probe.hasCliBridge ? t('envInstalled') : t('envMissing')),
                    ]),
                    h('div', { key: 'cl', className: 'wslb-meta-item' }, [
                      h('span', { key: 'k', className: 'wslb-meta-k' }, t('envClis')),
                      h('span', { key: 'v', className: 'wslb-meta-v' }, probe.clis?.length ? probe.clis.map((c) => c.id).join(', ') : t('envNone')),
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

        // Workspace Icon Appearance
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

        // Add Workspace & Sync Settings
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

    function withTranslate(context, Component, extraProps) {
      return function Translated(props) {
        const [tick, setTick] = React.useState(0)
        React.useEffect(() => {
          let dispose
          try {
            dispose = context?.locale?.subscribe?.(() => setTick((n) => n + 1))
          } catch {
            dispose = undefined
          }
          return () => { if (typeof dispose === 'function') dispose() }
        }, [])
        const t = React.useMemo(() => makeTranslate(context), [context, tick])
        return h(Component, { ...extraProps, ...props, t })
      }
    }

    return {
      inject: ['slots', 'locale', 'workspaces', 'uiWorkspace', 'layout', 'contextMenus'],
      apply(context) {
        const isGuest = bootInfo.mode === 'guest'
        const isController = bootInfo.mode === 'controller' || (!isGuest && /win/i.test(navigator?.platform ?? ''))

        // Warm state on boot so icon colors apply immediately.
        void refreshState()

        // 1. Always install dynamic WSL workspace icon styler (works in both Controller & Guest modes).
        context.effect(() => installWorkspaceIconStyler(context), 'dsh-workbench-wsl-bridge: icon styler')

        const openWorkbenchFor = (distro, { autoStart = false, linuxPath = null } = {}) => {
          setSharedState({ selectedDistro: distro })
          try { context.layout?.selectPanel?.(PANEL_ID) } catch { /* ignore */ }
          if (autoStart) {
            void (async () => {
              try {
                const res = await api('POST', { action: 'start-host', distro })
                if (res.state) setSharedState({ data: res.state })
                if (typeof linuxPath === 'string' && linuxPath !== '') {
                  await api('POST', { action: 'sync-workspace', distro, linuxPath }).catch(() => {})
                }
              } catch {
                await refreshState()
              }
            })()
          } else if (typeof linuxPath === 'string' && linuxPath !== '') {
            void api('POST', { action: 'sync-workspace', distro, linuxPath }).catch(() => {})
          }
        }

        // 2. Settings section (Controller & Guest).
        const SettingsPage = withTranslate(context, WslSettingsPage, { openWorkbenchFor })
        context.slots.inject('settings.section', () => context.slots.register({
          name: 'settings.section',
          id: PANEL_ID,
          order: 26,
          label: () => makeTranslate(context)('sectionTitle'),
        }, SettingsPage))

        context.slots.inject('settings.section.icon', () => context.slots.register({
          name: 'settings.section.icon',
          id: PANEL_ID,
          order: 26,
          label: () => makeTranslate(context)('sectionTitle'),
        }, WslIcon))

        if (!isController) return

        // 3. Shadow all three directoryFlow single slots so "Add workspace" directly supports WSL!
        const desktopPicker = globalThis.__DSH_DIRECTORY_PICKER__
        const nativePick = desktopPicker !== undefined && typeof desktopPicker.pick === 'function'
          ? () => desktopPicker.pick()
          : () => context.uiWorkspace.pickDirectory()

        const DirectoryFlow = withTranslate(context, WslDirectoryFlow, { nativePick, openWorkbenchFor })
        context.slots.inject('conversation.hero.workspace.directoryFlow', () =>
          context.slots.inject('sidebar.workspaces.directoryFlow', () =>
            context.slots.inject('workspace.picker.directoryFlow', function* () {
              yield context.slots.register({ name: 'conversation.hero.workspace.directoryFlow' }, DirectoryFlow)
              yield context.slots.register({ name: 'sidebar.workspaces.directoryFlow' }, DirectoryFlow)
              yield context.slots.register({ name: 'workspace.picker.directoryFlow' }, DirectoryFlow)
            }),
          ),
        )

        // 4. Global sidebar panel + main view embedding the running WSL Linux DSH Host (Scheme C).
        const Workbench = withTranslate(context, WslWorkbenchPanel, {})
        context.slots.inject('main', () => context.slots.register({
          name: 'main',
          key: PANEL_ID,
        }, Workbench))

        context.slots.inject('sidebar.panellist', () => context.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 35,
          label: () => makeTranslate(context)('panelLabel'),
        }, WslIcon))

        // 5. Right-click context menu on WSL workspaces to jump straight into their Linux DSH Host.
        context.effect(() => context.contextMenus.register({
          id: 'dsh-workbench-wsl.open-host',
          target: 'workspace',
          order: 150,
          resolve: ({ path }) => {
            const distro = extractWslDistroFromPath(path)
            if (distro === null) return []
            const match = WSL_PATH_RE.exec(String(path ?? '').trim())
            const rest = match ? String(path ?? '').trim().slice(match[0].length).replace(/\\/g, '/') : ''
            const linuxPath = rest === '' ? '/' : (rest.startsWith('/') ? rest : `/${rest}`)
            const t = makeTranslate(context)
            return [
              {
                id: 'open-wsl-embedded',
                label: `${t('ctxOpenEmbedded')} (${distro})`,
                separatorBefore: true,
                run: () => {
                  openWorkbenchFor(distro, { autoStart: true, linuxPath })
                },
              },
              {
                id: 'open-wsl-tab',
                label: t('ctxOpenTab'),
                run: () => {
                  void (async () => {
                    try {
                      const res = await api('POST', { action: 'start-host', distro })
                      if (res.state) setSharedState({ data: res.state })
                      if (res.host?.url) {
                        await api('POST', { action: 'sync-workspace', distro, linuxPath }).catch(() => {})
                        window.open(res.host.url, '_blank', 'noopener')
                      }
                    } catch {
                      openWorkbenchFor(distro, { autoStart: false, linuxPath })
                    }
                  })()
                },
              },
            ]
          },
        }), 'dsh-workbench-wsl-bridge: workspace context menu')
      },
    }
  },
})
