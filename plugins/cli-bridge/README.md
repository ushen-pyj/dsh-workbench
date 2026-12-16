# dsh-workbench · CLI bridge

Part of the [`dsh-workbench`](../../README.md) repository
(`@dsh-workbench/cli-bridge`).

Uses the AI vendor CLIs already installed and signed in on this machine as
selectable model providers inside DeepSeek Harness.

Supported out of the box:

| Provider | Command | Headless / ACP form | Sign-in hint |
| --- | --- | --- | --- |
| Claude Code | `claude` | `claude -p [--resume ID] --output-format stream-json` | `claude auth login` |
| Codex | `codex` | `codex exec [--json] -` / `codex exec resume ID --json -` | `codex login` |
| Google Antigravity | `agy` | `agy acp` (pooled, fallback: `agy [--resume ID] --output-format stream-json`) | `agy` (Google OAuth) |
| Grok Build | `grok` | `grok --no-auto-update agent stdio` (pooled, fallback: `grok --output-format streaming-json -p PROMPT`) | `grok login` |

## What it does

- **Settings → CLI connections** is a settings section with one card per vendor
  CLI: status dot, name, vendor, detected version, an **Install** button when
  missing or an **Update** button when installed (which updates the CLI when a
  newer version is available or reports that it is already up to date), a
  **Connect** / **Disconnect** control, and a status pill. The connect state is
  stored under `$DSH_HOME/dsh-workbench/cli-bridge.json`.
- **Expandable model list** — the *Models* button on a card expands every model
  that CLI currently reports (`agy models`, or `config.providers.<id>.models`).
- **Quota display** — when the CLI can report account limits, both the settings
  card and compact circular progress rings immediately to the left of the
  composer model selector display them (showing whichever limit windows the
  active vendor/model reports — e.g. 5-hour, daily, weekly, and/or monthly —
  together). Hovering a ring opens a tooltip with remaining percentage,
  countdown, and exact next reset time; clicking refreshes quota on demand, and
  completed turns refresh automatically. For Antigravity this comes from
  `agy usage` (weekly + five-hour limits, per model family), and for Codex from
  `codex app-server` JSON-RPC `account/rateLimits/read` (both Windows local and
  WSL).
- **A connected CLI becomes an LLM provider route** (`dsh-workbench-claude`,
  `dsh-workbench-codex`, `dsh-workbench-antigravity`,
  `dsh-workbench-grok`), so its models appear in the composer model picker and
  in `/model` under their own provider group.
- **The Session's permission mode reaches the CLI's own sandbox.** A vendor CLI
  runs its own tools, so the Harness sandbox does not wrap them. Instead the
  composer's permission mode is forwarded to the switches each vendor exposes:
  Claude Code `--permission-mode` (`plan` / `acceptEdits` /
  `bypassPermissions`), Codex `--sandbox` (`read-only` / `workspace-write` /
  `danger-full-access`) with `approval_policy="never"`, Antigravity `--mode` +
  `--sandbox` / `--dangerously-skip-permissions` plus ACP `session/set_mode` and
  rejected permission requests when read-only, and Grok Build `--sandbox`
  (`read-only` / `workspace` / `off`) + `--always-approve` plus ACP permission
  handling. Set `respectPermissionPresets: false` to keep every CLI at full
  access.
- **CLI prompts** omit the Harness system and developer instructions, automatic
  reminders (including the skill catalog), and bridge reply rules by default.
  The CLI still receives conversation history, explicitly invoked skills,
  attachments, workspace and permission context. Set `includeSystemPrompt: true`
  to restore forwarding for all CLI Bridge routes. Other Harness providers
  are unaffected.
- **Capability chips per CLI.** Each card shows what that vendor actually
  supports (images, live steps, streaming, usage, permission mapping), and the
  settings page states plainly that skills, plugins and MCP servers belong to
  the CLI: they run exactly as that CLI is configured, not through Harness.
- **The model picker & active selection follow the workspace.** The Host-wide
  catalog is filtered per Session: a Windows workspace lists only the Windows
  CLI models, a `\\wsl.localhost\<distro>` workspace lists only that
  distribution's models, and the page inside a WSL Host is left unfiltered.
  In addition, each workspace and environment remembers its last selected
  model (`localStorage`), and switching to a workspace whose blank/active
  session would otherwise inherit a cross-environment CLI model (or another
  workspace's default) automatically switches the session to the matching
  workspace/environment model. Set `envFilter: false`, or run
  `localStorage.setItem('dsh-workbench-cli-env-filter', '0')` in the page
  console, to turn the scoping off without reloading the Host.
- **CLI & WSL skills surface in the `/` menu.** The Host half registers a DSH
  `ctx.skills` provider (`dsh-workbench-cli-bridge`) that discovers custom
  user and project `SKILL.md` skills for the session's workspace environment
  (`~/.codex/skills`, `~/.claude/skills`, `~/.gemini/config/skills`,
  `~/.gemini/skills`, `~/.gemini/antigravity/skills`, `~/.grok/skills`, plus
  project `.codex`/`.claude`/`.gemini`/`.grok`/`.agents`/`.dsh` roots). For
  WSL workspaces (`\\wsl.localhost\<distro>\...`), scanning runs inside WSL so
  Linux symlinks (such as `.agents -> GameLogic/.agents`) resolve properly,
  with full YAML block-scalar (`>-`, `|`) frontmatter parsing and Linux base
  directories passed to the CLI. Set `exposeSkills: false` to disable.
- **A signed-out CLI helps you sign in.** An installed CLI whose probe cannot
  authenticate shows a **Not signed in** pill and a **Sign in** button. Clicking
  **Sign in** opens an interactive terminal window running that CLI's sign-in
  command (for both Windows local and WSL distros), shows the exact command with
  a one-click copy action and manual check button, and automatically detects
  completion once sign-in finishes. Its model area also names the login command
  (`agy`, `codex login`, `claude auth login`, …) instead of offering a fallback
  model that could never run.
- **CLI extension inventory (read-only).** Antigravity, Codex, and Grok Build
  cards include **Skills & plugins**, which inspect each CLI's own plugins, MCP
  servers, and `SKILL.md` directories (Antigravity: `agy plugin list --json`,
  `agy mcp list`, `~/.gemini`; Codex: `codex mcp list --json`,
  `~/.codex/plugins/cache`, `~/.codex/skills`; Grok Build: `grok inspect --json`
  / `grok plugin list` / `grok mcp list`, `~/.grok/skills`, `~/.agents/skills`)
  — for both Windows local and each WSL distro.
- **Codex Fast Mode** — reads each model's advertised `service_tiers` /
  `additional_speed_tiers` from `~/.codex/models_cache.json` and top-level
  `service_tier` from `~/.codex/config.toml` (both Windows local and WSL).
  When a Codex model is selected in the composer, a one-click **⚡ Fast** pill
  appears beside the model picker and a **Fast mode** switch appears inside the
  Model & Effort menu. Enabling it forwards `-c service_tier="priority"` (or the
  model's advertised fast tier id, falling back to `"fast"`) to `codex exec`;
  disabling it sends `-c service_tier="default"` so an existing fast setting in
  `~/.codex/config.toml` does not silently stay active.
- **Image input** for Claude Code, Antigravity, Codex (via native `-i <file>`
  plus inline file path references), and Grok Build. Attached images are written
  to a per-request temporary directory (translated to Linux paths inside WSL)
  and referenced inline at their originating turn. Model metadata advertises
  `text` + `image` so the Harness stops projecting images away.
- **Hybrid native session reuse & cross-vendor handoff** — Each DSH session
  maintains per-vendor native CLI session bindings guarded by strict message
  prefix & assistant-text hashing plus workspace/permission/system checks:
  - **Same-vendor continuation & model switches**: Antigravity and Grok Build
    reuse pooled idle-TTL ACP subprocesses (`session/set_model` when switching
    models), Codex resumes via `codex exec resume <thread_id> --model ...`, and
    Claude Code resumes via `claude -p --resume <session_id> --model ...`,
    sending only incremental delta prompts.
  - **Cross-vendor switching (`A → B` and `A → B → A`)**: Switching to a
    different vendor injects a structured `### HANDOFF CONTEXT` notice,
    preserves concise prior CLI tool action ledgers (`▸ …`, omitting private
    `✻` thoughts), trims long transcripts along message boundaries, and keeps
    vendor A's native session available so switching back (`A → B → A`) injects
    only the intervening turns as a delta.
  - **Automatic safety fallback**: Editing history, retrying a turn, running
    `/compact`, changing workspace/permission mode, or a stale/failed native
    resume automatically invalidates the native binding and rebuilds cleanly
    from DSH's transcript. Set `nativeSessions: false` to disable native
    session reuse globally (or per provider under `providers.<id>.nativeSession`).
- **Process display, one row per step** — Antigravity (`agy acp`) and Grok Build
  (`grok --no-auto-update agent stdio`) are driven over **ACP** (JSON-RPC over
  stdio) on both Windows and WSL, selecting the chosen model via
  `session/set_model` and syncing mode via `session/set_mode`. Codex is driven
  over `codex exec --json` (JSONL event stream). Every tool call opens its own
  row the moment it starts (`▸ …`), stays live while running, and takes the
  outcome when it finishes (`✓ · …`), while thought summaries become their own
  rows. If ACP is unavailable the plugin falls back to headless streaming JSON.
- **The real thought summary** (`✻ …`). Neither headless transport carries it:
  stream-json's step events only include `text_delta`, and ACP never emits
  `agent_thought_chunk`. The CLI does write it, per planner step, into
  `~/.gemini/antigravity-cli/brain/<conversation>/​.system_generated/logs/transcript.jsonl`.
  The plugin follows that file while the turn runs and gives each `thinking`
  entry its own row in the message, so the list reads step by step: what the
  model was thinking, then the tool it ran, then the next thought. It is an
  internal file, read best-effort: if a CLI version moves it, the turn simply
  shows no thoughts instead of failing. A thought that lands while a tool row is
  still waiting for its result is held and listed right after that row, so a
  tool call and its outcome never split into two rows.
  Set `thoughts: false` to turn the reading off, or `thoughtDir` to point at a
  different data directory.
- **Cache hits and a context figure that means something** — ACP reports
  `inputTokens` (uncached), `cachedReadTokens`, `cachedWriteTokens`,
  `thoughtTokens` and `totalTokens`, but those counters sum every internal step
  of the CLI's turn: one 25-step turn billed 1.8M tokens while the request the
  Harness had made was about 24k. The assistant message therefore carries the
  request the Harness sent — the same four-characters-per-token figure used when
  a CLI prints no counters — split by the CLI's observed cache-hit share, plus
  the whole turn's output. The occupancy ring then follows this conversation's
  request instead of the CLI's private step ledger, and the footer keeps showing
  the cache-hit percentage. Occupancy is a reference figure for the Harness
  request, not a copy of the CLI's own billing counters.
- **Long turns are allowed to finish.** A vendor CLI is a full agent, so one
  request can run for as long as needed; per-turn timeout is disabled by default
  (`timeoutMs: 0`), and stopping a turn in DSH immediately kills the subprocess.
  If a positive `timeoutMs` is explicitly configured, fallback mode also passes
  `--print-timeout` just under it for Antigravity.
- **The prompt goes in on stdin** for Antigravity. A real session transcript
  reaches tens of kilobytes, which overflows the Windows command-line limit when
  passed through `argv`; stdin has no such limit.
- **Real token usage** when the CLI reports it (`input_tokens` /
  `output_tokens` / `thinking_tokens` / `cache_read_tokens`); a character-based
  estimate is used only for CLIs that print no usage.
- **The Models settings page** gets a compact summary card: each connected CLI
  and how many models it advertises.

## What it does not do

- **No Harness tools.** The vendor CLI is itself an agent with its own tools; it
  answers with text only, so Harness tools are not forwarded to it.
- **Plugins and MCP servers belong to each CLI.** Custom CLI and workspace
  skills are surfaced in DSH's `/` menu and injected into the prompt when
  invoked, while plugins and MCP servers continue to run as each CLI is
  configured.
- **No Harness plan mode or approval prompts.** Plan mode depends on the Harness
  exit tool, which a CLI model cannot call; the CLI's own permission prompts are
  answered by the bridge according to the mapped mode instead.
- **No full private reasoning.** Antigravity reports only how many thinking
  tokens it spent; the rows show the CLI's own thought summaries and tool steps,
  not a first-party reasoning stream.
- **No cross-vendor native session sharing.** Vendor CLIs keep separate
  native session formats, so same-vendor turns reuse native sessions while
  cross-vendor switches transfer context through DSH's transcript and inline
  tool action ledger.

## Configuration

The plugin row in `cordis.patch.yml` accepts (all optional):

```yaml
- id: dsh-workbench-cli-bridge
  name: '@dsh-workbench/cli-bridge'
  config:
    timeoutMs: 0               # per-request CLI timeout in ms (0 = no timeout)
    maxPromptChars: 120000     # transcript characters sent to the CLI
    contextWindow: 200000      # advertised context window
    maxOutputTokens: 32000     # advertised output cap
    includeSystemPrompt: false # opt in to Harness prompts and automatic reminders
    estimateUsage: true        # character-based token estimates (real counters win)
    thoughts: true             # read the CLI's on-disk thought summary
    thoughtDir: null           # override ~/.gemini/antigravity-cli/brain
    respectPermissionPresets: true # forward the Session permission mode to the CLI
    nativeSessions: true       # reuse same-vendor native CLI sessions (pooled ACP / --resume)
    acpIdleTtlMs: 600000       # idle TTL (10 min) for pooled ACP subprocesses
    maxAcpPoolSize: 8          # maximum concurrent idle ACP subprocesses
    preserveToolLedger: true   # include concise prior CLI tool steps on handoff/rebuild
    envFilter: true            # scope & auto-switch the model picker per workspace
    exposeSkills: true         # expose CLI & WSL workspace skills to DSH's `/` menu
    cwd: null                  # override the spawn directory
    providers:
      antigravity:
        bin: ['agy']           # executable names probed on PATH
        command: null          # absolute executable path override
        install: null          # override Windows install command (installUnix on Unix)
        update: null           # override Windows update command (updateUnix on Unix)
        updateArgs: ['update'] # built-in self-update arguments
        loginArgs: []          # arguments passed to the CLI when clicking Sign in
        extraArgs: []          # extra argv before the provider arguments
        streamJson: true       # fallback: read --output-format stream-json step events
        acp: true              # primary transport: drive `agy acp`
        images: true           # advertise text + image input
        promptOnStdin: true    # write the prompt to stdin instead of argv
        printTimeout: true     # pass --print-timeout just under timeoutMs
        collapseEffortVariants: true # group effort-suffixed models into Model + Effort
        reasoningEfforts: []   # fallback effort ids when not grouped per model
        quotaArgs: ['usage']   # command that prints the account quota
        models:                # replaces the advertised model list
          - { id: gemini-4-neon-high, name: Gemini 4 Neon (High) }
        credentialPaths: ['.gemini/antigravity-cli/settings.json']
        env: { SOME_VAR: '...' }
      codex:
        bin: ['codex']
        fastMode: false        # optional default for Codex Fast mode (overridden by UI toggle)
        reasoningEfforts: ['low', 'medium', 'high', 'xhigh']
      grok:
        bin: ['grok']
        acp: true
        reasoningEfforts: ['low', 'medium', 'high', 'xhigh']
```

Antigravity models are discovered from `agy models`, Codex models (including
reasoning efforts and context windows) from `~/.codex/models_cache.json`, and
Grok Build models from `grok models`; only concrete discovered or configured
models are advertised (no synthetic `default` entry).

## Requirements

- The vendor CLI must be installed and signed in with your own account.
- The CLI must be on `PATH` or in a well-known installer directory
  (`~/.local/bin`, `~/.cargo/bin`, `%APPDATA%\npm`, `%LOCALAPPDATA%\Programs\…`),
  or given explicitly through `config.providers.<id>.command`.
