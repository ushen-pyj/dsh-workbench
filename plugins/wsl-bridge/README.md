# dsh-workbench · WSL bridge

Part of the [`dsh-workbench`](../../README.md) repository (`@dsh-workbench/wsl-bridge`).

Connects DeepSeek Harness on Windows to WSL:

- **Native Linux DSH Host per WSL distro** — One-click bootstrap and lifecycle management (`Deploy`, `Start`, `Stop`, `Restart`, live logs) of a real Linux `@deepseek-ai/dsh --profile web` Host inside any WSL distribution. The portable Node.js LTS fallback is Node 24, because current `@deepseek-ai/dsh` releases require Node.js ≥ 24.9 (on Node 22 the CLI installs and then exits silently); a distro with an older Node is upgraded automatically without `sudo`.
- **Automatic `cli-bridge` sync for independent WSL CLIs** — Automatically installs `@dsh-workbench/cli-bridge` and `@dsh-workbench/wsl-bridge` into the WSL distro's `web` profile (`~/.dsh/profiles/web`), so each WSL Host detects and invokes only the native Linux CLIs installed inside that distro (filtering out Windows `/mnt/*` interop binaries).
- **Add WSL workspaces directly from New Workspace** — Shadows DSH's three `directoryFlow` slots (`sidebar.workspaces.directoryFlow`, `conversation.hero.workspace.directoryFlow`, `workspace.picker.directoryFlow`) to offer both native Windows folder selection and a fast WSL distro + Linux directory browser (`~`, `/`, editable path bar, new folder, hidden files).
- **Deployment gate before directory selection** — A distribution that has not deployed the Linux DSH Host cannot be browsed or added as a workspace. The picker probes that distro on open, shows its Node / DSH / CLI-bridge state, and offers a one-click **Deploy & Start Linux Host** action; the Add button stays disabled until the Host is installed.
- **Distinct WSL workspace icon colors & distro badges** — Dynamically tints WSL workspace folder icons in both the Windows sidebar and WSL Guest Host (per-distro palette or unified WSL color, plus toggleable distro badge).
- **Embedded WSL Workbench** — From **Settings → WSL 连接**, open the running Linux DSH Host embedded inside DSH (or in a new tab); workspace right-click actions (`Open in WSL Linux Host`) remain available. No extra sidebar panel is added.

## Install

Point DSH **Settings → Plugins → Add local plugin** to:

```
D:\workspace\dsh-workbench\plugins\wsl-bridge
```

Or install alongside `plugins/cli-bridge`.
