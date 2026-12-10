# WSL 连接

在 Windows 端 DeepSeek Harness 中实现**单界面统一管理 + 按操作系统彻底隔离执行**：Windows 工作区保留在 Windows Host 运行，WSL 工作区全部在对应发行版的原生 Linux DSH Host 内部闭环运行，彻底告别 9P 跨系统慢 IO 与逐条 `wsl.exe` 转发。

## 核心能力

- **WSL 内原生 Linux DSH Host**：一键在任意 WSL 发行版内自动部署（缺 Node.js ≥ 24.9 时免 `sudo` 安装便携版 LTS、安装 `@deepseek-ai/dsh`）并启停原生 Linux DSH Host，支持配置空闲自动休眠。获得完整 Linux `bash`、Landlock 沙箱、Linux PTY 终端与原生 ext4 高性能文件/Git 体验。
- **统一左侧边栏 + 无壳保活主视图**：WSL 工作区与其会话列表直接呈现在 Windows 左侧边栏中（带发行版配色、徽章与运行状态点）。点击任意 WSL 工作区或会话，立即在主视图中无壳嵌入对应的 Linux DSH Host（隐藏重复左侧栏，完整保留对话区、右侧原生文件树/Git 变更与 Linux 终端），并在后台保活复用视图，切换工作区零刷新。
- **新加工作区直连 Linux Host**：接管侧边栏、空白会话页与工作区选择器的「新加工作区」入口。选择 WSL 目录时不再以 `\\wsl.localhost\...` UNC 路径注册进 Windows，而是直接注册到对应发行版的 Linux DSH Host，目录浏览与新建文件夹也优先走常驻 Guest HTTP 接口。
- **WSL 独立 CLI 连接**：部署 WSL Host 时自动同步安装 `@dsh-workbench/cli-bridge`，并在 WSL 侧严格过滤 Windows `/mnt/*` 互操作路径，让每个 WSL 发行版原生调用自身安装的 Linux CLI（如 Claude Code、Codex、Antigravity、Cursor、Grok Build）。
- **WSL 工作区图标独立配色**：支持「按发行版区分颜色」或「统一 WSL 颜色」自定义色板及发行版徽章，在 Windows 统一侧边栏与 WSL Linux Host 内一致生效。
