# WSL connections

Run native Linux DeepSeek Harness Hosts inside your WSL distributions with **one unified Windows sidebar and strict OS execution isolation** — Windows workspaces stay on Windows, while WSL workspaces execute 100% natively inside Linux DSH on ext4 (no 9P UNC file IO or per-command `wsl.exe` wrapping).

## Highlights

- **Native Linux DSH Host per distro**: One-click deployment (portable Node.js ≥ 24.9 without `sudo`, `@deepseek-ai/dsh`, synced plugins) and lifecycle management with optional idle auto-sleep. Full Linux `bash`, Landlock sandboxing, Linux PTY terminal, and fast native ext4 Git/file access.
- **Unified sidebar & frameless keep-alive main view**: WSL workspaces and their sessions appear right inside the Windows left sidebar with per-distro accent colors, badges, and live running dots. Clicking a WSL workspace or session switches immediately to a frameless embedded Linux DSH view (no duplicate sidebar, native file tree/Git/terminal intact) kept alive across workspace switches with zero reload.
- **Direct native WSL workspace registration**: Clicking **Add workspace** lets you pick Windows folders locally or browse WSL Linux directories (routed via the running Guest HTTP endpoint when active) and register them straight into the Linux DSH Host without creating Windows `\\wsl.localhost\...` UNC workspaces.
- **Independent WSL CLIs**: Automatically syncs `@dsh-workbench/cli-bridge` into each WSL Linux DSH Host so each distro invokes only its own native Linux CLIs (Claude Code, Codex, Antigravity, Cursor, Grok Build), isolated from Windows `/mnt/*` interop paths.
- **Distinct WSL icon colors**: Customize per-distro or unified WSL accent colors and distro badges across both the unified Windows sidebar and the Linux Guest Host.
