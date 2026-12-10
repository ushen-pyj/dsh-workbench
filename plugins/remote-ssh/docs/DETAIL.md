# Remote SSH

Connect DeepSeek Harness to remote Linux servers over SSH using the exact same **native remote Linux DSH Host + frameless keep-alive embed** architecture as WSL Bridge: every file read/write, shell command, Git diff, sandbox, and AI CLI runs natively on the remote Linux server.

## Highlights

- **One-click Remote Linux DSH Host**: Inspects the remote Linux host over SSH, installs portable Node.js ≥ 24.9 into `~/.dsh-ssh/node` without `sudo` when needed, installs `@deepseek-ai/dsh` into `~/.dsh-ssh/runtime`, streams workbench plugins over SSH stdin, and connects via `ssh -L` local port forwarding with optional idle auto-sleep.
- **`~/.ssh/config` Discovery + Custom Hosts**: Automatically loads concrete hosts from `~/.ssh/config` (including `Include` directives) and supports adding/editing/removing custom SSH hosts with quick command parsing (`ssh -p 2222 user@host`), `IdentityFile`, and `ProxyJump`.
- **Unified Left Sidebar & Frameless Keep-Alive Views**: Remote SSH workspaces and sessions appear right inside the local left sidebar with per-host colors, badges, and live running indicators, opening into a frameless keep-alive embedded view via the local same-origin reverse proxy.
- **Coexists with WSL Bridge**: When both `@dsh-workbench/wsl-bridge` and `@dsh-workbench/remote-ssh` are installed, the Add Workspace modal and Hero Workspace Picker automatically show Local, WSL, and Remote SSH together.
- **Automatic Settings & `cli-bridge` Sync**: Mirrors local DSH settings to running remote Linux DSH Hosts and installs `@dsh-workbench/cli-bridge` so each remote server runs its own Linux CLIs.
