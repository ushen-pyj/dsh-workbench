# dsh-workbench · Remote SSH

Part of the [`dsh-workbench`](../../README.md) repository (`@dsh-workbench/remote-ssh`).

Connects DeepSeek Harness to remote Linux servers over SSH with the exact same native-Host architecture as `@dsh-workbench/wsl-bridge` — **local workspaces stay local, and Remote SSH workspaces run 100% natively inside each remote Linux server's DSH Host, securely tunneled via SSH local port forwarding (`ssh -L`)**:

- **Native Linux DSH Host per SSH server** — One-click bootstrap and lifecycle management (`Deploy`, `Connect & Start`, `Disconnect`, `Restart`, live logs, optional idle auto-sleep) of a real Linux `@deepseek-ai/dsh --profile web` Host on any remote Linux server. Automatically installs portable Node.js ≥ 24.9 LTS into `~/.dsh-ssh/node` without `sudo`, uploads plugins via pure-JS `.tar.gz` over SSH stdin (no external `scp` dependency), and tunnels `127.0.0.1:<localPort> -> 127.0.0.1:<remotePort>` over a single SSH session.
- **Auto-discovery (`~/.ssh/config`) + Manual Host Management** — Automatically discovers hosts from `~/.ssh/config` (including `Include` directives) and lets you add, edit, or delete custom hosts (with quick-paste parsing for `ssh -p 2222 user@host` commands, `IdentityFile`, `ProxyJump`, and extra SSH options).
- **Unified left sidebar + frameless keep-alive main view** — Remote SSH workspaces and their sessions appear right inside the local left sidebar with per-host colors, host badges, and live running indicators. Clicking any Remote SSH workspace or session opens a frameless embedded Linux DSH view via the local same-origin reverse proxy (with HTTP + WebSocket `/api/remote.mux` forwarding and automatic cookie refresh). Each running remote host's embedded view stays alive in `shell.overlay` for instant zero-reload switching.
- **Seamless coexistence with `wsl-bridge`** — Shares the "Add Workspace" modal tabs (`Local | WSL Linux | Remote SSH`) and Hero Workspace Picker seamlessly when both `@dsh-workbench/wsl-bridge` and `@dsh-workbench/remote-ssh` are installed.
- **Automatic local → remote DSH settings & `cli-bridge` sync** — Automatically mirrors local DSH settings (theme, fonts, locale, chat display, developer tools, permission presets, default model, etc.) into every running remote Linux DSH Host and auto-installs `@dsh-workbench/cli-bridge` so each remote server runs its own Linux CLIs.

## Prerequisites

- OpenSSH `ssh` available on `PATH` (built into Windows 10/11, macOS, and Linux).
- Non-interactive SSH key authentication configured for target hosts (e.g. `~/.ssh/id_ed25519` or `ssh-agent`).

## Install

Point DSH **Settings → Plugins → Add local plugin** to:

```
D:\workspace\dsh-workbench\plugins\remote-ssh
```

Can be installed standalone or alongside `plugins/cli-bridge` and `plugins/wsl-bridge`.
