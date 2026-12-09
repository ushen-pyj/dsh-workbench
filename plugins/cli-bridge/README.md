# dsh-workbench · CLI bridge

Part of the [`dsh-workbench`](../../README.md) repository
(`@dsh-workbench/cli-bridge`).

Uses the AI vendor CLIs already installed and signed in on this machine as
selectable model providers inside DeepSeek Harness.

Supported out of the box:

| Provider | Command | Headless form | Sign-in hint |
| --- | --- | --- | --- |
| Codex | `codex` | `codex exec [--model M] PROMPT` | `codex login` |
| Google Antigravity | `agy` | `agy [--model M] -p PROMPT` | `agy` (Google OAuth) |
| Cursor | `cursor-agent` | `cursor-agent [--model M] -p PROMPT` | `cursor-agent login` |
| Grok Build | `grok` | `grok [--model M] -p PROMPT` | `grok` |

## What it does

- **Settings → Workbench · CLI bridge** is a new settings section that lists each
  vendor CLI, whether its executable was found, whether the account is signed in
  (a known credential file, or a probe such as `agy usage`), and the models it
  offers. **Connect** / **Disconnect** toggles are stored under
  `$DSH_HOME/dsh-workbench/cli-bridge.json`.
- **A connected CLI becomes an LLM provider route** (`dsh-workbench-codex`,
  `dsh-workbench-antigravity`, `dsh-workbench-cursor`, `dsh-workbench-grok`), so
  its models appear in the composer model picker and in `/model` under their own
  provider group.
- **The Models settings page** gets a summary card listing every connected CLI
  and the models it currently advertises.
- Each request flattens the session transcript into one prompt and runs the
  vendor CLI inside the session's workspace directory. Streaming stdout is
  forwarded as text deltas, so the answer streams into the conversation as it
  is produced.

## What it does not do

- **No tool calls.** The vendor CLI is itself an agent with its own tools; it
  answers with text only, so Harness tools are not forwarded to it.
- **No images.** These routes advertise text input only.
- **No conversation continuity inside the CLI.** Every request starts a fresh
  vendor-CLI turn; continuity lives in the Harness session transcript.

## Configuration

The plugin row in `cordis.patch.yml` accepts (all optional):

```yaml
- id: dsh-workbench-cli-bridge
  name: '@dsh-workbench/cli-bridge'
  config:
    timeoutMs: 600000          # per-request CLI timeout
    maxPromptChars: 120000     # transcript characters sent to the CLI
    contextWindow: 200000      # advertised context window
    maxOutputTokens: 32000     # advertised output cap
    includeSystemPrompt: true  # forward the Harness system prompt
    estimateUsage: true        # character-based token estimates
    cwd: null                  # override the spawn directory
    providers:
      cursor:
        bin: ['cursor-agent']  # executable names probed on PATH
        command: null          # absolute executable path override
        extraArgs: ['--force'] # extra argv before the provider arguments
        models:                # replaces the advertised model list
          - { id: composer-1, name: Composer 1 }
        credentialPaths: ['.cursor/cli-config.json']
        env: { CURSOR_API_KEY: '...' }
```

Antigravity models are discovered from `agy models`; other providers advertise
a `default` entry meaning "let the CLI choose", plus whatever `models` lists.

## Requirements

- The vendor CLI must be installed and signed in with your own account.
- The CLI must be on `PATH` or in a well-known installer directory
  (`~/.local/bin`, `~/.cargo/bin`, `%APPDATA%\npm`, `%LOCALAPPDATA%\Programs\…`),
  or given explicitly through `config.providers.<id>.command`.
