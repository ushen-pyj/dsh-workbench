# WSL 连接

在 Windows 端 DeepSeek Harness 中无缝连接并管理各个 WSL 发行版：每个 WSL 发行版内部运行原生 Linux DSH Host，同时在 Windows 端保留统一的工作区列表与鲜明的视觉区分。

## 核心能力

- **WSL 内原生 Linux DSH Host**：一键在任意 WSL 发行版内自动部署（缺 Node.js ≥ 20 时免 `sudo` 安装便携版 LTS、安装 `@deepseek-ai/dsh`）并启停原生 Linux DSH Host，获得完整 Linux `bash`、Landlock 沙箱、Linux PTY 终端与原生 ext4 高性能文件/Git 体验。发行版尚未部署时，「新加工作区」会先引导完成安装，再允许选择 Linux 目录。
- **新加工作区直选 WSL 目录**：接管侧边栏、空白会话页与工作区选择器的「新加工作区」入口，支持在 **Windows 本地目录**（原生系统对话框）与 **WSL Linux 目录**（发行版切换、Linux 目录树浏览、路径直达与新建文件夹）间自由切换。
- **WSL 工作区图标独立配色**：WSL 工作区文件夹图标默认使用区别于 Windows 的主题色（支持「按发行版区分颜色」或「统一 WSL 颜色」自定义色板）并可选显示发行版徽章，在 Windows 端与 WSL Linux Host 内一致生效。
- **WSL 独立 CLI 连接**：部署 WSL Host 时自动同步安装 `@dsh-workbench/cli-bridge`，并在 WSL 侧严格过滤 Windows `/mnt/*` 互操作路径，让每个 WSL 发行版独立识别并调用自身安装的 CLI（如 Claude Code、Codex、Antigravity、Cursor、Grok Build）。
- **设置内嵌入式 WSL 工作台**：在「设置 → WSL 连接」中点击「进入工作台」或右键任意 WSL 工作区选择「在 WSL Linux Host 中打开」，即可在当前窗口内直接嵌入使用该发行版的 Linux DSH Host，或一键在新标签页中打开（不再占用侧边栏面板）。
