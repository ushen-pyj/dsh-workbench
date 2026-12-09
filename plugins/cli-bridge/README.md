# dsh-workbench · CLI bridge

Part of the [`dsh-workbench`](../../README.md) repository
(`@dsh-workbench/cli-bridge`).

Uses the AI vendor CLIs already installed and signed in on this machine as
selectable model providers inside DeepSeek Harness.

Supported out of the box:

| Provider | Command | Headless form | Sign-in hint |
| --- | --- | --- | --- |
| Codex | `codex` | `codex exec [--model M] PROMPT` | `codex login` |
| Google Antigravity | `agy` | `agy [--output-format stream-json] [--effort E] [--model M] -p PROMPT` | `agy` (Google OAuth) |
| Cursor | `cursor-agent` | `cursor-agent [--model M] -p PROMPT` | `cursor-agent login` |
| Grok Build | `grok` | `grok [--model M] -p PROMPT` | `grok` |

## What it does

- **Settings → CLI connections** is a settings section with one card per vendor
  CLI: status dot, name, vendor, detected version, an **Install** button when
  missing or an **Update** button when installed (which updates the CLI when a
  newer version is available or reports that it is already up to date), a
  **Connect** / **Disconnect** control, and a status pill. The connect state is
  stored under `$DSH_HOME/dsh-workbench/cli-bridge.json`.
- **Expandable model list** — the *Models* button on a card expands every model
  that CLI currently reports (`agy models`, or `config.providers.<id>.models`).
- **Quota display** — when the CLI can report account limits, the card shows
  them the way the CLI's own account page does: label, remaining percentage, a
  ring, and a reset countdown computed from the reported reset stamp. For
  Antigravity this comes from `agy usage` (weekly + five-hour limits, per model
  family).
- **A connected CLI becomes an LLM provider route** (`dsh-workbench-codex`,
  `dsh-workbench-antigravity`, `dsh-workbench-cursor`, `dsh-workbench-grok`), so
  its models appear in the composer model picker and in `/model` under their own
  provider group.
- **Image input** for CLIs whose file-reading tool can open images
  (Antigravity/Gemini). The attachment is written to a per-request temporary
  directory and named in the prompt; the CLI reads it with its own tool. Model
  metadata advertises `text` + `image` so the Harness stops projecting images
  away.
- **Process display, one row per step** — Antigravity is driven over **ACP**
  (`agy acp`, JSON-RPC over stdio) instead of one-shot print mode. A vendor CLI
  runs its own tools, so its steps are listed the way the Harness lists a
  first-party model's: every tool call opens its own row the moment it starts
  (`▸ Get-ChildItem -Name`), that row stays live while the tool runs and takes
  the outcome when it finishes (`✓ · Command exited with code 0. …`), and each
  thought summary becomes the next row instead of being appended to one row
  that keeps growing. The answer then streams as real token deltas under those
  rows, and permission prompts are answered automatically. A silent step keeps
  its own row shimmering while the Turn's elapsed timer runs, so nothing looks
  frozen. If the CLI has no `acp` subcommand the plugin falls back to
  `--output-format stream-json`.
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
  request can run for many minutes; the default hard limit is 30 minutes, and in
  fallback mode Antigravity is additionally given `--print-timeout` just under it
  so it ends its own turn cleanly instead of being killed.
- **The prompt goes in on stdin** for Antigravity. A real session transcript
  reaches tens of kilobytes, which overflows the Windows command-line limit when
  passed through `argv`; stdin has no such limit.
- **Real token usage** when the CLI reports it (`input_tokens` /
  `output_tokens` / `thinking_tokens` / `cache_read_tokens`); a character-based
  estimate is used only for CLIs that print no usage.
- **The Models settings page** gets a compact summary card: each connected CLI
  and how many models it advertises.

## What it does not do

- **No tool calls.** The vendor CLI is itself an agent with its own tools; it
  answers with text only, so Harness tools are not forwarded to it.
- **No full private reasoning.** Antigravity reports only how many thinking
  tokens it spent; the rows show the CLI's own thought summaries and tool steps,
  not a first-party reasoning stream.
- **No conversation continuity inside the CLI.** Every request starts a fresh
  vendor-CLI turn; continuity lives in the Harness session transcript.

## Configuration

The plugin row in `cordis.patch.yml` accepts (all optional):

```yaml
- id: dsh-workbench-cli-bridge
  name: '@dsh-workbench/cli-bridge'
  config:
    timeoutMs: 1800000         # per-request CLI timeout (30 min)
    maxPromptChars: 120000     # transcript characters sent to the CLI
    contextWindow: 200000      # advertised context window
    maxOutputTokens: 32000     # advertised output cap
    includeSystemPrompt: true  # forward the Harness system prompt
    estimateUsage: true        # character-based token estimates (real counters win)
    thoughts: true             # read the CLI's on-disk thought summary
    thoughtDir: null           # override ~/.gemini/antigravity-cli/brain
    cwd: null                  # override the spawn directory
    providers:
      antigravity:
        bin: ['agy']           # executable names probed on PATH
        command: null          # absolute executable path override
        install: null          # override Windows install command (installUnix on Unix)
        update: null           # override Windows update command (updateUnix on Unix)
        updateArgs: ['update'] # built-in self-update arguments
        extraArgs: []          # extra argv before the provider arguments
        streamJson: true       # fallback: read --output-format stream-json step events
        acp: true              # primary transport: drive `agy acp`
        images: true           # advertise text + image input
        promptOnStdin: true    # write the prompt to stdin instead of argv
        printTimeout: true     # pass --print-timeout just under timeoutMs
        reasoningEfforts: []   # effort ids; empty for agy (its model ids name the effort)
        quotaArgs: ['usage']   # command that prints the account quota
        models:                # replaces the advertised model list
          - { id: gemini-4-neon-high, name: Gemini 4 Neon (High) }
        credentialPaths: ['.gemini/antigravity-cli/settings.json']
        env: { SOME_VAR: '...' }
      cursor:
        bin: ['cursor-agent']
        extraArgs: ['--force']
```

Antigravity models are discovered from `agy models`; other providers advertise
a `default` entry meaning "let the CLI choose", plus whatever `models` lists.

## Requirements

- The vendor CLI must be installed and signed in with your own account.
- The CLI must be on `PATH` or in a well-known installer directory
  (`~/.local/bin`, `~/.cargo/bin`, `%APPDATA%\npm`, `%LOCALAPPDATA%\Programs\…`),
  or given explicitly through `config.providers.<id>.command`.
