# DSH Workbench

DeepSeek Harness（DSH）插件工作台：一个仓库收纳若干本地开发的 DSH bundle，插件本体放在 `plugins/` 下，每个子目录就是一个可以单独安装的 bundle。

| 插件 | 作用 |
| --- | --- |
| [`plugins/cli-bridge`](plugins/cli-bridge/README.md) | 把本机已登录的 AI 厂商 CLI（Codex、Google Antigravity、Cursor、Grok Build）注册为 DSH 可选模型 |

## 安装到 DSH

每个 `plugins/<name>/` 目录本身就是一个完整的 bundle 包（含 `package.json` 的 `dsh.bundle.patch` 和可选的 `dsh.client`）。三种安装方式任选其一：

1. **界面安装**：DSH 中打开「设置 → 插件」，选择添加本地插件并指向 `D:\workspace\dsh-workbench\plugins\cli-bridge`。
2. **CLI 安装**：
   ```powershell
   dsh --profile desktop plugin add D:\workspace\dsh-workbench\plugins\cli-bridge
   ```
   具体子命令以 `dsh --help` 为准。
3. **让 Agent 安装**：把该目录告诉 DSH 会话里的 Agent，由它调用 Plugin Manager 安装。

安装后是**目录链接**，不是拷贝：直接修改本仓库中的文件即可，Host 半边的改动需要重新加载插件（禁用再启用）或重启 DSH，浏览器半边的改动刷新页面即可。

## 目录约定

```
.
├── plugins/
│   └── cli-bridge/          # 一个 bundle = 一个可安装目录
│       ├── package.json     # name + dsh.bundle.patch(+ dsh.client)
│       ├── cordis.patch.yml # Loader 插桩
│       ├── index.js         # Host 半边
│       ├── client.js        # 浏览器半边（window.__ModuleLoader__ 工厂）
│       ├── locale/*.json    # meta.title / meta.description
│       ├── docs/            # 插件详情页文档与配图
│       └── icon.svg
├── .gitattributes
└── .gitignore
```

## 开发约定

- 新插件放在 `plugins/<kebab-case-name>/`，包名统一使用 `@local/<name>`。
- 新增或修改插件时同步更新本 README 的插件表。
- 不要在仓库里提交凭据、token 或 `$DSH_HOME` 下的运行时状态。
