# SSH 远程连接（Remote SSH）

在本地 DeepSeek Harness 中通过 SSH 连接远程 Linux 服务器，采用与「WSL 连接」完全一致的**原生远程 Linux DSH Host + 本地无壳保活嵌入**架构：所有文件读写、终端命令、Git Diff、沙箱与 AI CLI 调用都在远程 Linux 服务器本地闭环运行。

## 核心能力

- **远程 Linux 一键部署原生 DSH Host**：通过 SSH 自动检测远程环境，缺少 Node.js ≥ 24.9 时免 `sudo` 安装便携版 LTS 至 `~/.dsh-ssh/node`，安装 `@deepseek-ai/dsh` 至 `~/.dsh-ssh/runtime`，通过 SSH 标准输入直接打包同步插件，并经由 `ssh -L` 本地端口转发安全接入，支持配置空闲自动休眠。
- **自动读取 `~/.ssh/config` + 手动主机管理**：自动发现 `~/.ssh/config`（含 `Include`）中的主机别名，也可在设置或「添加工作区」中手动添加/编辑/删除主机，支持直接粘贴 `ssh -p 2222 user@host` 一键解析填充、私钥路径与 `ProxyJump` 跳板机。
- **统一左侧边栏 + 无壳保活主视图**：远程 SSH 工作区与其会话直接展示在本地左侧边栏（带主机配色、徽章与运行状态指示），点击后通过本地同源反向代理无壳嵌入远程 Linux DSH 主视图，切换工作区零刷新。
- **与 WSL 连接无缝共存**：同时安装 `@dsh-workbench/wsl-bridge` 与 `@dsh-workbench/remote-ssh` 时，「添加工作区」与新建会话的工作区选择器会自动合并展示本地、WSL 与 Remote SSH 入口。
- **自动同步设置与远程 CLI 连接**：启动与修改本地设置时自动镜像同步 DSH 通用设置到远程 Host，并自动安装 `@dsh-workbench/cli-bridge` 以独立调用远程 Linux 服务器上的 AI CLI。
