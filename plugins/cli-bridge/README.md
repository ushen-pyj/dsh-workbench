# dsh-workbench · CLI bridge

Part of the [`dsh-workbench`](../../README.md) repository
(`@dsh-workbench/cli-bridge`).

Uses the AI vendor CLIs already installed and signed in on this machine as
selectable model providers inside DeepSeek Harness.

## CLI controls in the composer

After rebuilding an already linked bundle, restart the DSH host when its
active tasks finish. A refreshed Web client can still be talking to an old
host. In that case Activity displays a restart notice.

Select a bridge model and open **Activity** above the composer. It shows the
latest provider step for this session and local or WSL route. Tool rows expand
to show the output supplied by the CLI, including multiline logs, ACP resources
and images, file changes, tasks and plan progress. Codex app-server also streams
command output, reasoning summaries and the cumulative diff. The inspector
keeps up to 256 rows and 4,194,304 text characters in memory per step, marks
truncation and evicts older inactive sessions. It does not recover data the CLI
omitted. The usual compact transcript remains available after restart.

Codex and Claude questions appear above the composer. Choose answers, enter
custom text where offered or skip. The bridge sends replies to the requesting
process only. **Steer** sends text directly to the running Codex turn and waits
for its acknowledgement. Use the normal DSH inbox for follow-ups that must
remain in the DSH transcript. ACP subagents appear separately when announced.
Only a running child with cancellation support has a stop button.

Type `/` at the start of a message. The CLI group uses a prefix to avoid
collisions with DSH commands and skills. Send each command as its own message.

| Command | Effect |
| --- | --- |
| `/cli-review` | Review uncommitted changes in Codex |
| `/cli-review base main` | Review against a branch |
| `/cli-review commit abc1234` | Review a commit |
| `/cli-fork` | Switch this DSH session to a fork of its resumable Codex thread |
| `/cli-model MODEL PROMPT` | Select a listed Antigravity model for this request |
| `/cli-NAME arguments` | Send a command advertised by the current ACP or Claude session |

Start with a normal message for discovery. Dynamic commands require a live or
resumable session and depend on the installed CLI. The bridge refuses stale
commands and avoids replaying them through another transport. Codex review
and fork require app-server. A DSH plan or a cross-provider handoff must finish
before native commands can run.

**Native terminal** waits for a running reply to finish, then launches the
detected CLI in the center pane with the matching native conversation ID.
A blank chat starts a new conversation. If the bridge cannot verify a match,
complete a normal chat turn with the selected CLI and try again.
The host stores the ID and an answer hash under `cli-bridge.json.terminals`
in the plugin state directory. Older local Antigravity chats can also be
recovered from a native tool output link and a matching transcript.

The CLI handles its own workspace trust and permissions. Terminal messages
stay in the native conversation. Avoid concurrent writes from chat and the
terminal. Restoring a snapshot can overwrite local changes.

The terminal entries provide commands and key hints for Claude shell mode,
rewind and background jobs, Antigravity swarm, artifact review, teams and
voice, and Grok workflows, messaging, dashboard and cloud handoff. Grok
workflow and agent suggestions use filenames in project and user directories.
Selecting a terminal suggestion opens the helper. Execute it inside the native
CLI. These panels and shortcuts depend on the vendor version and terminal.

Supported out of the box:

| Provider | Command | Headless / ACP form | Sign-in hint |
| --- | --- | --- | --- |
| Claude Code | `claude` | `claude -p [--resume ID] --output-format stream-json` | `claude auth login` |
| Codex | `codex` | `codex exec` or `codex app-server --listen stdio://` | `codex login` |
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
- **Permissions and approvals.** Each CLI runs its own sandbox. The bridge
  maps the resolved session preset to the closest supported mode. Unknown
  presets and missing policy services default to read-only. An explicit
  `respectPermissionPresets: false` keeps the existing full-access override.
  Plan mode always requests read-only. A CLI mode such as Claude's `plan`
  is a behavioral restriction and may differ from the file policy in DSH.
  Interactive Web sessions and workspace-write sessions with a DSH approver
  use Codex app-server or Claude stream-json permission requests. Grok and
  Antigravity use ACP. Workspace-write accepts only explicit one-time grants.
  Read-only denies approval requests. In full-access Web sessions, an ACP
  request offering persistent choices requires an explicit selection before
  saving a rule. The headless fallback cannot display ACP approval prompts.
- **Tools and plan review.** Each CLI uses its own tools by default. Set
  `harnessTools: true` to append DSH tool instructions and the current step's
  declarations, including exposed MCP tools, custom tools and subagents.
  A CLI can return one structured request as its entire answer, marked with
  a fresh per-step identifier. The adapter emits a DSH tool call only for
  an offered name. DSH validates arguments, runs the tool under its normal
  policy, and supplies the result to the next step. Large catalogs use a
  temporary schema file. In plan mode, only the offered plan review and
  question tools are available through this channel. DSH handles approval
  of the plan through `exit_plan_mode`.
- **Steering.** A direct user insertion into the active session's
  `next-step` inbox stops the running CLI step. DSH claims the new input
  once and rebuilds context on the next step. Existing file edits remain.
  Normal queued follow-ups and messages from other sessions do not interrupt.
- **CLI input.** A new conversation or ordinary native resume sends just
  the new request by default. The CLI receives the working directory and
  permissions through its launch options or protocol. History rebuilds and
  provider switches still include the relevant transcript.
  Enter `/name` in DSH for every CLI, including Codex.
  The bridge converts resolved skill references to `$name` only in the outgoing
  Codex request. The DSH transcript and other routes keep `/name`.
  The bridge includes the loaded instructions and
  resource directory even when the target CLI has no copy of the skill.
  Set `includeSkillCatalog: true` for a bounded skill summary on new sessions
  or `includeSessionInstructions: true` for DSH system and project instructions.
  The broader `includeSystemPrompt: true` option forwards all automatic context,
  including reminders, workspace and permission guidance. These options add
  text to the CLI's saved messages. Tool bridging is a separate opt-in.
- **File references** retain their read-only paths. Windows paths in uploaded
  file handles, explicit @ mentions and skill directories are mapped for WSL.
  ACP also receives file resource links. A CLI still needs permission to open
  the referenced files. When the current request alone exceeds the text
  budget, the bridge puts oversized skill instructions or the full request in
  temporary Markdown files and sends their paths. These files last one turn.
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
- **Reasoning effort follows the model.** Switching models in the composer
  or `/model` restores the last accepted effort for each provider and model
  across workspaces, even with workspace filtering off. Choosing Default
  clears that override. If a saved level is unavailable, the picker uses
  the model's current default.
- **Effort and speed.** Claude Code receives `--effort` for non-Haiku
  models. Compatible Opus and Fable models can receive the session-level
  `fastMode` setting. Actual availability depends on the CLI and account.
  Grok receives the reasoning effort on both transports and resets its ACP
  process when effort changes. Antigravity uses concrete model variants.
- **Codex Fast Mode** — reads each model's advertised `service_tiers` /
  `additional_speed_tiers` from `~/.codex/models_cache.json` and top-level
  `service_tier` from `~/.codex/config.toml` (both Windows local and WSL).
  When a Codex model is selected in the composer, a one-click **⚡ Fast** pill
  appears beside the model picker and a **Fast mode** switch appears inside the
  Model & Effort menu. Enabling it forwards `-c service_tier="priority"` (or the
  model's advertised fast tier id, falling back to `"fast"`) to `codex exec`;
  disabling it sends `-c service_tier="default"` so an existing fast setting in
  `~/.codex/config.toml` does not silently stay active.
- **Image input** uses Codex `-i` or app-server `localImage`, Claude Code `--input-format stream-json`
  with base64 image blocks, and ACP image blocks for Antigravity and Grok
  Build when the agent advertises image support. Text-only ACP sessions and
  headless fallbacks receive temporary paths. Grok uses `--prompt-file` for
  long headless prompts. Resume checks compare DSH attachment IDs so
  replacing an earlier image with a same-name image rebuilds the session.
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
  over `codex exec --json` or the app-server event stream. Every tool call opens its own
  row the moment it starts (`▸ …`), stays live while running, and takes the
  outcome when it finishes (`✓ · …`), while thought summaries become their own
  rows. If ACP is unavailable the plugin falls back to headless streaming JSON.
- **Antigravity thought summaries** (`✻ …`). Some versions omit
  `agent_thought_chunk`. Antigravity also writes planner step summaries into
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

- **No credential or plugin synchronization.** Each CLI keeps its own plugins
  and MCP configuration. DSH tool requests rely on the CLI following the
  response format. The bridge never copies MCP credentials to a CLI or
  directly executes commands embedded in model output.
- **No automatic rollback.** Normal DSH steering interrupts and continues
  via the inbox. Codex Activity can also send a live instruction with
  `turn/steer`. Neither path rewinds a partially completed native command.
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
    includeSkillCatalog: false # bounded skill names and descriptions on fresh sessions
    includeSessionInstructions: false # typed DSH system and project messages
    harnessTools: false        # request tools through the DSH agent loop
    interruptOnSteer: true     # end the CLI step on new next-step user input
    codexAppServer: true       # interactive Web sessions or workspace-write with a DSH approver
    # includeSystemPrompt: true  # additionally include automatic context and reminders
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
