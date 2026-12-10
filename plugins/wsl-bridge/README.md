# dsh-workbench · WSL bridge

Part of the [`dsh-workbench`](../../README.md) repository (`@dsh-workbench/wsl-bridge`).

Connects DeepSeek Harness on Windows to WSL with clean OS execution isolation — **Windows workspaces stay on Windows, and WSL workspaces run 100% natively inside each distro's Linux DSH Host**:

- **Native Linux DSH Host per WSL distro** — One-click bootstrap and lifecycle management (`Deploy`, `Start`, `Stop`, `Restart`, live logs, optional idle auto-sleep) of a real Linux `@deepseek-ai/dsh --profile web` Host inside any WSL distribution. The portable Node.js LTS fallback is Node 24, because current `@deepseek-ai/dsh` releases require Node.js ≥ 24.9; a distro with an older Node is upgraded automatically without `sudo`.
- **Zero 9P file IO or per-command `wsl.exe` wrapping** — Adding a WSL workspace registers it directly inside that distro's Linux DSH Host (`workspaceRegistry.create`), not as a Windows `\\wsl.localhost\...` UNC path. Directory browsing and folder creation also route through the running Linux Guest HTTP endpoint (falling back to `wsl.exe` only before the Host is started).
- **Unified left sidebar + frameless keep-alive main view** — WSL workspaces and their sessions appear right inside the Windows left sidebar with per-distro colors, distro badges, and live running indicators. Clicking any WSL workspace or session opens a frameless embedded Linux DSH view (hiding the duplicate left sidebar inside WSL while keeping its native conversation, ext4 file tree, Git diff, and Linux PTY terminal). Each running distro's embedded view is kept alive in `shell.overlay` so switching between WSL workspaces, Windows workspaces, or Settings is instant with zero reloads.
- **Automatic Windows → WSL DSH settings sync** — Automatically mirrors Windows DSH settings (theme, fonts, locale, chat display, developer tools, permission presets, agent presets, default model, etc.) into each WSL Linux DSH Host on startup and live whenever settings change in Windows, while keeping OS-specific shell/MCP and per-distro CLI settings isolated.
- **Automatic `cli-bridge` sync for independent WSL CLIs** — Automatically installs `@dsh-workbench/cli-bridge` and `@dsh-workbench/wsl-bridge` into the WSL distro's `web` profile (`~/.dsh/profiles/web`), so each WSL Host detects and invokes only the native Linux CLIs installed inside that distro (filtering out Windows `/mnt/*` interop binaries).
- **Deployment gate before directory selection** — Shadows DSH's three `directoryFlow` slots to offer both native Windows folder selection and a WSL Linux directory browser. A distribution that has not deployed the Linux DSH Host is guided through deployment before browsing or adding a workspace.

## Install

Point DSH **Settings → Plugins → Add local plugin** to:

```
D:\workspace\dsh-workbench\plugins\wsl-bridge
```

Or install alongside `plugins/cli-bridge`.
