# dsh-workbench

DeepSeek Harness（DSH）插件工作台：一个仓库收纳若干本地开发的 DSH bundle。插件本体放在 `plugins/` 下，每个子目录就是一个可以单独安装的 bundle。

| 插件 | 包名 | 作用 |
| --- | --- | --- |
| [`plugins/cli-bridge`](plugins/cli-bridge/README.md) | `@dsh-workbench/cli-bridge` | 把本机及各 WSL 发行版内已登录的 AI 厂商 CLI（Claude Code、Codex、Google Antigravity、Grok Build）注册为 DSH 可选模型；设置里支持 Windows / WSL 分环境独立管理、查看可用模型、扩展（技能/插件/MCP）与额度，并支持图片输入与过程显示 |
| [`plugins/wsl-bridge`](plugins/wsl-bridge/README.md) | `@dsh-workbench/wsl-bridge` | WSL 连接：在各 WSL 发行版内一键部署并运行原生 Linux DSH Host（自动同步安装 `cli-bridge`，支持空闲自动休眠）；Windows 统一侧边栏直接展示并打开 WSL 工作区与会话，主视图无壳保活嵌入 Linux DSH Host（零 9P 文件 IO 与逐条 `wsl.exe` 转发）；接管「新加工作区」直选 Windows 或原生 WSL 目录 |
| [`plugins/remote-ssh`](plugins/remote-ssh/README.md) | `@dsh-workbench/remote-ssh` | SSH 远程连接：原理与 `wsl-bridge` 一致，通过 SSH 在远程 Linux 服务器一键部署并运行原生 Linux DSH Host（自动同步安装 `cli-bridge`，经由 `ssh -L` 本地端口转发安全接入，支持空闲自动休眠）；自动读取 `~/.ssh/config` 与手动管理主机，在统一侧边栏无壳保活嵌入远程工作区，并与 `wsl-bridge` 无缝共存 |

## 安装到 DSH

每个 `plugins/<name>/` 目录本身就是一个完整的 bundle 包（含 `package.json` 的 `dsh.bundle.patch` 和可选的 `dsh.client`）。两种安装方式：

1. **界面安装**：DSH 中打开「设置 → 插件」，添加本地插件并指向
   `D:\workspace\dsh-workbench\plugins\cli-bridge`。
2. **让 Agent 安装**：在 DSH 会话里把该目录告诉 Agent，由它调用 Plugin Manager 的 `install_bundle` 安装。

> 若某个环境里 `dsh` 已在 `PATH` 上，也可以用 CLI，但子命令名以 `dsh --help` 为准（本仓库未验证）。

安装的是**目录链接**（pnpm `link:` → 一个 Junction），不是拷贝：改本仓库文件就等于改已安装的插件，见下节。

## 开发与构建

仓库根目录使用 `esbuild` 将各插件的模块化源码（`src/host/`、`src/client/` 及共享的 `shared/`）编译为自包含的零运行时依赖入口文件 `index.js` 和 `client.js`：

```bash
pnpm install   # 仅在仓库根目录安装开发依赖 esbuild，各插件目录保持零 node_modules
pnpm build     # 编译全部插件的 index.js 与 client.js（< 100ms）
pnpm dev       # 监听源码变更自动重建
pnpm test      # 运行单元测试与产物冒烟测试（node --test）
```

## 改动何时生效

| 改动的文件 | 生效方式 |
| --- | --- |
| `src/host/*` / `shared/*`（Host 半边） | 执行 `pnpm build`（或开着 `pnpm dev`）生成 `index.js`。Host 模块只在插件激活时加载一次，**不会**热更，在「设置 → 插件」里禁用再启用，或重启 DSH |
| `src/client/*` / `shared/client/*`（浏览器半边） | 执行 `pnpm build`（或开着 `pnpm dev`）生成 `client.js`，**刷新页面**即可 |
| `locale/*.json`、`icon.svg`、`docs/*` | 浏览器按需从磁盘取，**刷新页面**即可 |
| `package.json`、`cordis.patch.yml` | 需要重新安装 / 重新加载插件条目，改包名要重新安装 |

## 目录约定

```
.
├── package.json             # 根开发脚本与 esbuild 依赖
├── scripts/build.mjs        # 统一构建脚本（支持 --watch）
├── shared/                  # 跨插件共享源码（构建期内联进产物，插件保持独立可分发）
│   ├── wsl.js               # WSL 路径/编码/探测通用工具
│   ├── http.js              # Loopback HTTP 鉴权与 JSON 工具
│   └── client/              # 浏览器侧 React / i18n / nonce 请求封装
├── tests/                   # node:test 单元测试与 bundle 冒烟测试
├── plugins/
│   └── <name>/              # 一个 bundle = 一个可独立安装目录
│       ├── package.json     # name + dsh.bundle.patch(+ dsh.client)
│       ├── cordis.patch.yml # Loader 插桩
│       ├── src/
│       │   ├── host/        # Host 半边模块化源码
│       │   └── client/      # 浏览器半边模块化源码（支持 JSX 与独立 .css）
│       ├── index.js         # 构建产物：Host 入口（ESM）
│       ├── client.js        # 构建产物：浏览器入口（window.__ModuleLoader__ 工厂）
│       ├── locale/*.json    # meta.title / meta.description
│       ├── docs/            # 插件详情页文档与配图
│       └── icon.svg
├── .gitattributes
└── .gitignore
```

## 命名约定

所有命名以仓库名 `dsh-workbench` 为根，便于同仓库收纳多个插件且互不冲突：

| 类型 | 形式 | 示例 |
| --- | --- | --- |
| npm 包名 | `@dsh-workbench/<插件>` | `@dsh-workbench/cli-bridge` |
| Loader 条目 id | `dsh-workbench-<插件>` | `dsh-workbench-cli-bridge` |
| 客户端模块 id | 同包名 | `@dsh-workbench/cli-bridge` |
| 设置分区 / 图标 / 模型页卡片 id | 同条目 id | `dsh-workbench-cli-bridge` |
| 本地化命名空间 | 同条目 id | `dsh-workbench-cli-bridge` |
| 模型提供者路由 | `dsh-workbench-<厂商>` | `dsh-workbench-antigravity` |
| HTTP 端点 | `/plugin/dsh-workbench/<插件>` | `/plugin/dsh-workbench/cli-bridge` |
| 运行时状态文件 | `$DSH_HOME/dsh-workbench/<插件>.json` | `$DSH_HOME/dsh-workbench/cli-bridge.json` |
| 页面全局注入 | `__DSH_WORKBENCH_<插件>__` | `__DSH_WORKBENCH_CLI_BRIDGE__` |
| 界面标题 | 直接用功能名，不加仓库前缀 | `CLI 连接` |

## 开发约定

- 新插件放在 `plugins/<kebab-case-name>/`，按上表取包名与各项 id。
- 新增或修改插件时同步更新本 README 的插件表。
- 不要在仓库里提交凭据、token 或 `$DSH_HOME` 下的运行时状态。
