# WSL connections

Run native Linux DeepSeek Harness Hosts inside your WSL distributions while keeping a unified workspace list and distinct visual styling on Windows.

## Highlights

- **Native Linux DSH Host per distro**: Each WSL distribution runs its own Linux `dsh --profile web` Host with native Linux `bash`, Landlock sandboxing, Linux PTY terminal, and fast native ext4 Git/file access. A distribution that has not been deployed is guided through installation before any Linux directory can be picked.
- **Direct WSL workspace creation**: Clicking **Add workspace** opens a unified picker for **Windows Local** folders and **WSL Linux** directories across all detected distros.
- **Distinct WSL icon colors**: WSL workspaces stand out from Windows folders with customizable per-distro or unified accent colors and an optional distro badge.
- **Independent WSL CLIs**: Automatically syncs `@dsh-workbench/cli-bridge` into each WSL Linux DSH Host so each distro connects to the CLIs installed inside that distro (e.g. Claude Code, Codex, Antigravity, Cursor, Grok Build), completely isolated from Windows `/mnt/*` paths.
- **Embedded WSL Workbench**: From **Settings → WSL 连接** choose **Open workbench** (or right-click any WSL workspace → **Open in WSL Linux Host**) to use the running Linux Host directly inside DSH or open it in a browser tab. No sidebar panel is added.
