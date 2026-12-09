# dsh-workbench · WSL bridge

Part of the [`dsh-workbench`](../../README.md) repository (`@dsh-workbench/wsl-bridge`).

Implements **Remote-WSL (Scheme C)** for DeepSeek Harness on Windows:

- **Native Linux DSH Host per WSL distro** — One-click bootstrap and lifecycle management (`Deploy`, `Start`, `Stop`, `Restart`, live logs) of a real Linux `@deepseek-ai/dsh --profile web` Host inside any WSL distribution. If a distro lacks Linux Node.js ≥ 20, a portable official Node LTS binary is installed into `~/.dsh-wsl/node` without `sudo`.
- **Automatic `cli-bridge` sync for independent WSL CLIs** — Automatically installs `@dsh-workbench/cli-bridge` and `@dsh-workbench/wsl-bridge` into the WSL distro's `web` profile (`~/.dsh/profiles/web`), so each WSL Host detects and invokes only the native Linux CLIs installed inside that distro (filtering out Windows `/mnt/*` interop binaries).
- **Add WSL workspaces directly from New Workspace** — Shadows DSH's three `directoryFlow` slots (`sidebar.workspaces.directoryFlow`, `conversation.hero.workspace.directoryFlow`, `workspace.picker.directoryFlow`) to offer both native Windows folder selection and a fast WSL distro + Linux directory browser (`~`, `/`, editable path bar, new folder, hidden files).
- **Distinct WSL workspace icon colors & distro badges** — Dynamically tints WSL workspace folder icons in both the Windows sidebar and WSL Guest Host (per-distro palette or unified WSL color, plus toggleable distro badge).
- **Embedded Remote-WSL Workbench** — Adds a `WSL` sidebar panel embedding the running Linux DSH Host directly inside DSH (or opening it in a new tab), plus workspace right-click actions (`Open in WSL Linux Host`).

## Install

Point DSH **Settings → Plugins → Add local plugin** to:

```
D:\workspace\dsh-workbench\plugins\wsl-bridge
```

Or install alongside `plugins/cli-bridge`.
