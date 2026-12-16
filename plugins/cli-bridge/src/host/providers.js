import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { cleanOutput } from '../../../../shared/wsl.js'
import { CLAUDE_PERMISSION_MODE, effectiveSandboxMode, ROUTE_PREFIX } from './constants.js'
import { isAnyFile, isDefaultModel, isDir, pathDirs, whichSync } from './process.js'

export function claudeFastModel(id) {
  return /^(?:opus|claude-opus-5(?:-5)?|claude-fable-5-2)(?:\[1m\])?$/i.test(id)
}

/**
 * Built-in provider table: sane defaults for each vendor's published headless
 * interface. The plugin row's `config.providers` can override `bin`, `models`,
 * `extraArgs`, `command`, `credentialPaths`, and `env` per provider.
 */
export const BUILTIN = [
  {
    id: 'claude',
    name: 'Claude Code',
    vendor: 'Anthropic Claude Code CLI',
    blurb: 'Anthropic 的 Claude Code 终端智能体（claude -p）。',
    blurbEn: 'Anthropic Claude Code terminal agent (claude -p).',
    bin: ['claude'],
    install: 'npm install -g @anthropic-ai/claude-code',
    installUnix: 'npm install -g @anthropic-ai/claude-code',
    update: 'npm install -g @anthropic-ai/claude-code@latest',
    updateUnix: 'npm install -g @anthropic-ai/claude-code@latest',
    updateArgs: ['update'],
    npmPackage: '@anthropic-ai/claude-code',
    loginArgs: ['auth', 'login'],
    loginHint: 'claude auth login',
    docs: 'https://docs.anthropic.com/en/docs/claude-code',
    credentialPaths: ['.claude/.credentials.json', '.claude/credentials.json'],
    probeArgs: ['auth', 'status'],
    streamJson: true,
    supportsFastMode: true,
    reasoningEfforts: ['low', 'medium', 'high', 'xhigh', 'max'],
    supportsImages: true,
    /** Supports `claude -p --resume <session_id>` for same-vendor continuation and model switches. */
    nativeSession: true,
    promptOnStdin: true,
    /** Its `--permission-mode` mirrors the Session's DSH permission preset. */
    permissionAware: true,
    /** `~/.claude/skills` and `~/.agents/skills`. */
    extensions: true,
    models: [
      { id: 'sonnet', name: 'Claude Sonnet' },
      { id: 'opus', name: 'Claude Opus' },
      { id: 'haiku', name: 'Claude Haiku' },
    ],
    args: (model, prompt, options) => {
      const permissionMode = CLAUDE_PERMISSION_MODE[effectiveSandboxMode(options?.permissionMode)]
      const argv = ['-p', '--output-format', 'stream-json', '--verbose', '--permission-mode', permissionMode]
      if (options?.streamInput) argv.push('--input-format', 'stream-json')
      if (options?.approvalStdio) argv.push('--permission-prompt-tool', 'stdio')
      if (options?.effort && !/haiku/i.test(model)) argv.push('--effort', options.effort)
      if (options?.serviceTier && claudeFastModel(model)) {
        argv.push('--settings', JSON.stringify({ fastMode: options.serviceTier === 'fast' }))
      }
      if (typeof options?.resumeSessionId === 'string' && options.resumeSessionId !== '') {
        argv.push('--resume', options.resumeSessionId)
      }
      if (!isDefaultModel(model)) argv.push('--model', model)
      return argv
    },
  },
  {
    id: 'codex',
    name: 'Codex',
    vendor: 'OpenAI Codex CLI',
    blurb: 'OpenAI · Codex 终端智能体（codex exec）',
    blurbEn: 'OpenAI Codex terminal agent (codex exec).',
    bin: ['codex'],
    install: 'npm install -g @openai/codex',
    installUnix: 'npm install -g @openai/codex',
    update: 'npm install -g @openai/codex@latest',
    updateUnix: 'npm install -g @openai/codex@latest',
    updateArgs: ['update'],
    npmPackage: '@openai/codex',
    loginArgs: ['login'],
    loginHint: 'codex login',
    docs: 'https://github.com/openai/codex',
    credentialPaths: ['.codex/auth.json'],
    envCredentials: ['OPENAI_API_KEY'],
    modelsCachePath: '.codex/models_cache.json',
    probeArgs: ['login', 'status'],
    /** `codex app-server` JSON-RPC `account/rateLimits/read` returns account rate-limit windows. */
    quotaSource: 'codex-app-server',
    streamJson: true,
    supportsImages: true,
    supportsFastMode: true,
    /** Supports `codex exec resume <thread_id>` for same-vendor continuation and model/effort switches. */
    nativeSession: true,
    promptOnStdin: true,
    reasoningEfforts: ['low', 'medium', 'high', 'xhigh'],
    /** Its `--sandbox` flag mirrors the Session's DSH permission preset. */
    permissionAware: true,
    /** `codex mcp list --json`, `~/.codex/plugins/cache`, and `~/.codex/skills`. */
    extensions: true,
    models: [],
    args: (model, prompt, options) => {
      const sandbox = effectiveSandboxMode(options?.permissionMode)
      const resumeId = typeof options?.resumeSessionId === 'string' && options.resumeSessionId !== ''
        ? options.resumeSessionId
        : null
      const argv = resumeId !== null
        ? [
          'exec',
          'resume',
          '--skip-git-repo-check',
          '-c', `sandbox_mode="${sandbox}"`,
          '-c', 'approval_policy="never"',
          '--json',
        ]
        : [
          'exec',
          '--skip-git-repo-check',
          ...(options?.persistSession === true ? [] : ['--ephemeral']),
          '--sandbox', sandbox,
          '-c', 'approval_policy="never"',
          '--color', 'never',
          '--json',
        ]
      if (!isDefaultModel(model)) argv.push('--model', model)
      if (typeof options?.effort === 'string' && options.effort !== '') {
        argv.push('-c', `model_reasoning_effort="${options.effort}"`)
      }
      if (typeof options?.serviceTier === 'string' && options.serviceTier !== '') {
        argv.push('-c', `service_tier="${options.serviceTier}"`)
      }
      if (Array.isArray(options?.imageFiles)) {
        for (const file of options.imageFiles) argv.push('-i', file)
      }
      if (resumeId !== null) argv.push(resumeId)
      argv.push('-')
      return argv
    },
  },
  {
    id: 'antigravity',
    name: 'Antigravity',
    vendor: 'Google Antigravity CLI',
    blurb: 'Google Antigravity 终端智能体（agy -p）',
    blurbEn: 'Google Antigravity terminal agent (agy -p).',
    bin: ['agy'],
    install: 'irm https://antigravity.google/cli/install.ps1 | iex',
    installUnix: 'curl -fsSL https://antigravity.google/cli/install.sh | bash',
    updateArgs: ['update'],
    loginArgs: [],
    loginHint: 'agy',
    docs: 'https://antigravity.google/product/antigravity-cli',
    credentialPaths: ['.gemini/antigravity-cli/settings.json', '.gemini/antigravity-cli/auth.json'],
    probeArgs: ['usage'],
    discoverArgs: ['models'],
    /** `agy usage` prints one tab-separated quota row per limit. */
    quotaArgs: ['usage'],
    /** `--output-format stream-json` falls back when the ACP transport is unavailable. */
    streamJson: true,
    /** `agy acp` streams answer text, tool calls, permissions and real usage. */
    acp: true,
    /** Supports pooled ACP sessions (`session/set_model`) and `--resume <conversation_id>` fallback. */
    nativeSession: true,
    acpArgs: (options) => {
      const argv = ['acp']
      const mode = effectiveSandboxMode(options?.permissionMode)
      if (mode === 'read-only' || mode === 'workspace-write') argv.push('--sandbox')
      else argv.push('--dangerously-skip-permissions')
      return argv
    },
    /** Read on-disk thought summaries from `~/.gemini/antigravity-cli/brain`. */
    thoughtSummaries: true,
    /** Its file-reading tool accepts images, so image blocks become real files. */
    supportsImages: true,
    /**
     * The prompt goes to stdin instead of argv: a real session transcript easily
     * exceeds the Windows command-line limit, and that limit killed every turn
     * once the conversation grew.
     */
    promptOnStdin: true,
    /** Let the CLI end its own turn just before the Host's hard timeout. */
    printTimeout: true,
    /**
     * `agy` bakes the reasoning effort into its concrete model ids
     * (`gemini-4-neon-high`, `gemini-4-neon-xhigh`, …) and rejects passing both
     * `--model` and `--effort`. Collapsing those variants lets DSH present a
     * two-level Model + Effort picker while resolving back to the concrete
     * variant id for ACP `session/set_model` and `--model`.
     */
    collapseEffortVariants: true,
    reasoningEfforts: [],
    /** Its `--mode` / `--sandbox` flags mirror the Session's DSH permission preset. */
    permissionAware: true,
    /** `agy plugin` / `agy mcp` / `~/.gemini` inventory can be read into the UI. */
    extensions: true,
    models: [],
    args: (model, prompt, options) => {
      const argv = ['--output-format', 'stream-json']
      const mode = effectiveSandboxMode(options?.permissionMode)
      if (mode === 'read-only') argv.push('--mode', 'plan', '--sandbox')
      else if (mode === 'workspace-write') argv.push('--mode', 'accept-edits', '--sandbox')
      else argv.push('--dangerously-skip-permissions')
      if (typeof options?.printTimeout === 'string' && options.printTimeout !== '') {
        argv.push('--print-timeout', options.printTimeout)
      }
      if (typeof options?.resumeSessionId === 'string' && options.resumeSessionId !== '') {
        argv.push('--resume', options.resumeSessionId)
      }
      // Deliberately no `--effort`: the model id already names the effort level.
      if (!isDefaultModel(model)) argv.push('--model', model)
      // With no `-p`, the CLI reads the prompt from stdin.
      return argv
    },
  },
  {
    id: 'grok',
    name: 'Grok Build',
    vendor: 'xAI Grok Build CLI',
    blurb: 'xAI · Grok Build 终端智能体（grok -p / ACP）',
    blurbEn: 'xAI Grok Build terminal agent (grok -p / ACP).',
    bin: ['grok'],
    install: 'irm https://x.ai/cli/unified/install.ps1 | iex',
    installUnix: 'curl -fsSL https://x.ai/cli/unified/install.sh | bash',
    updateArgs: ['update'],
    loginArgs: ['login'],
    loginHint: 'grok login',
    docs: 'https://docs.grok.com/build/cli/reference',
    credentialPaths: ['.grok/auth.json', '.grok/credentials.json', '.grok/session.json', '.config/grok/auth.json'],
    envCredentials: ['XAI_API_KEY'],
    probeArgs: ['whoami', '--format', 'json'],
    discoverArgs: ['models'],
    /** `grok usage --json` prints the account's plan usage limit as JSON. */
    quotaArgs: ['usage', '--json'],
    /** Primary transport: `grok agent stdio` ACP JSON-RPC over stdio (no argv length limit). */
    acp: true,
    acpAuth: true,
    /** Supports pooled ACP sessions with `session/set_model` for same-vendor continuation. */
    nativeSession: true,
    acpArgs: (options) => {
      const argv = ['--no-auto-update']
      const mode = effectiveSandboxMode(options?.permissionMode)
      if (mode === 'read-only') argv.push('--sandbox', 'read-only')
      else if (mode === 'workspace-write') argv.push('--sandbox', 'workspace')
      else argv.push('--sandbox', 'off', '--always-approve')
      if (options?.effort) argv.push('--reasoning-effort', options.effort)
      argv.push('agent', 'stdio')
      return argv
    },
    /** Fallback headless transport: `--output-format streaming-json`. */
    streamJson: true,
    /** Its file-reading tool accepts image files written to the request temp dir. */
    supportsImages: true,
    reasoningEfforts: ['low', 'medium', 'high', 'xhigh'],
    /** Its `--sandbox` and `--always-approve` flags mirror the Session's DSH permission preset. */
    permissionAware: true,
    /** `grok inspect --json`, `grok plugin list`, `grok mcp list`, and `~/.grok/skills`. */
    extensions: true,
    models: [],
    args: (model, prompt, options) => {
      const argv = ['--no-auto-update', '--no-alt-screen', '--output-format', 'streaming-json']
      const mode = effectiveSandboxMode(options?.permissionMode)
      if (mode === 'read-only') argv.push('--sandbox', 'read-only')
      else if (mode === 'workspace-write') argv.push('--sandbox', 'workspace')
      else argv.push('--sandbox', 'off', '--always-approve')
      if (!isDefaultModel(model)) argv.push('--model', model)
      if (typeof options?.effort === 'string' && options.effort !== '') argv.push('--effort', options.effort)
      if (options?.promptFile) argv.push('--prompt-file', options.promptFile)
      else argv.push('-p', prompt)
      return argv
    },
  },
]

/** Merge the built-in table with the row's configuration. */
export function buildProviders(config) {
  const overrides = config?.providers !== null && typeof config?.providers === 'object' ? config.providers : {}
  return BUILTIN.map((base) => {
    const extra = overrides[base.id] !== null && typeof overrides[base.id] === 'object' ? overrides[base.id] : {}
    const bin = Array.isArray(extra.bin) && extra.bin.length > 0
      ? extra.bin.filter((name) => typeof name === 'string' && name !== '')
      : base.bin
    let models = base.models
    if (Array.isArray(extra.models) && extra.models.length > 0) {
      const parsed = []
      for (const entry of extra.models) {
        if (typeof entry === 'string' && !isDefaultModel(entry)) parsed.push({ id: entry, name: entry })
        else if (entry !== null && typeof entry === 'object' && typeof entry.id === 'string' && !isDefaultModel(entry.id)) {
          parsed.push({ id: entry.id, name: typeof entry.name === 'string' && entry.name !== '' ? entry.name : entry.id })
        }
      }
      if (parsed.length > 0) models = parsed
    }
    return {
      ...base,
      bin,
      models,
      install: typeof extra.install === 'string' && extra.install.trim() !== '' ? extra.install.trim() : base.install,
      installUnix: typeof extra.installUnix === 'string' && extra.installUnix.trim() !== '' ? extra.installUnix.trim() : base.installUnix,
      update: typeof extra.update === 'string' && extra.update.trim() !== '' ? extra.update.trim() : base.update,
      updateUnix: typeof extra.updateUnix === 'string' && extra.updateUnix.trim() !== '' ? extra.updateUnix.trim() : base.updateUnix,
      customUpdate: typeof extra.update === 'string' && extra.update.trim() !== '',
      customUpdateUnix: typeof extra.updateUnix === 'string' && extra.updateUnix.trim() !== '',
      updateArgs: Array.isArray(extra.updateArgs)
        ? extra.updateArgs.filter((arg) => typeof arg === 'string' && arg !== '')
        : base.updateArgs,
      loginArgs: Array.isArray(extra.loginArgs)
        ? extra.loginArgs.filter((arg) => typeof arg === 'string')
        : (base.loginArgs ?? []),
      probeArgs: Array.isArray(extra.probeArgs)
        ? extra.probeArgs.filter((arg) => typeof arg === 'string' && arg !== '')
        : base.probeArgs,
      npmPackage: typeof extra.npmPackage === 'string' && extra.npmPackage.trim() !== '' ? extra.npmPackage.trim() : base.npmPackage,
      command: typeof extra.command === 'string' && extra.command !== '' ? extra.command : undefined,
      extraArgs: Array.isArray(extra.extraArgs) ? extra.extraArgs.filter((arg) => typeof arg === 'string') : [],
      credentialPaths: Array.isArray(extra.credentialPaths) ? extra.credentialPaths : base.credentialPaths,
      env: extra.env !== null && typeof extra.env === 'object' ? extra.env : {},
      supportsImages: typeof extra.images === 'boolean' ? extra.images : base.supportsImages === true,
      supportsFastMode: base.supportsFastMode === true,
      defaultFastMode: typeof extra.fastMode === 'boolean' ? extra.fastMode : undefined,
      streamJson: typeof extra.streamJson === 'boolean' ? extra.streamJson : base.streamJson === true,
      acp: typeof extra.acp === 'boolean' ? extra.acp : base.acp === true,
      nativeSession: typeof extra.nativeSession === 'boolean' ? extra.nativeSession : base.nativeSession === true,
      promptOnStdin: typeof extra.promptOnStdin === 'boolean' ? extra.promptOnStdin : base.promptOnStdin === true,
      printTimeout: typeof extra.printTimeout === 'boolean' ? extra.printTimeout : base.printTimeout === true,
      quotaArgs: Array.isArray(extra.quotaArgs) ? extra.quotaArgs.filter((arg) => typeof arg === 'string') : base.quotaArgs,
      collapseEffortVariants: typeof extra.collapseEffortVariants === 'boolean'
        ? extra.collapseEffortVariants
        : base.collapseEffortVariants === true,
      reasoningEfforts: Array.isArray(extra.reasoningEfforts)
        ? extra.reasoningEfforts.filter((id) => typeof id === 'string' && id !== '')
        : (base.reasoningEfforts ?? []),
      route: ROUTE_PREFIX + base.id,
    }
  })
}

/**
 * Cheap detection: filesystem reads only. `listModels()` runs on every model
 * picker refresh, so it must never spawn a process.
 */
export function hasEnvCredential(provider) {
  return Array.isArray(provider?.envCredentials) && provider.envCredentials.some((name) => {
    const val = provider.env?.[name] ?? process.env[name]
    return typeof val === 'string' && val.trim() !== ''
  })
}

export function quickDetect(provider) {
  const binPath = provider.command !== undefined ? provider.command : whichSync(provider.bin, pathDirs())
  const home = homedir()
  let credentialPath = (provider.credentialPaths ?? [])
    .map((entry) => (isAnyFile(entry) || isDir(entry) ? entry : join(home, entry)))
    .find((candidate) => existsSync(candidate))
  if (credentialPath === undefined && Array.isArray(provider.envCredentials)) {
    const envVar = provider.envCredentials.find((name) => {
      const val = provider.env?.[name] ?? process.env[name]
      return typeof val === 'string' && val.trim() !== ''
    })
    if (envVar !== undefined) credentialPath = `env:${envVar}`
  }
  return { binPath: binPath ?? null, credentialPath: credentialPath ?? null }
}

export const BROKEN_STUB_RE = /binary is not installed|not installed at|cannot execute binary/i

const UNAUTH_STRICT_RE = /not (?:signed|logged) in|not authenticated|\bunauthenticated\b|please (?:sign|log) ?in|log ?in (?:required|first|to continue)|sign in required|authentication required|unauthorized|no account/i
const UNAUTH_FAILURE_RE = /not (?:signed|logged) in|not authenticated|\bunauthenticated\b|sign in|log ?in|unauthorized|api[_ ]key|authenticate|no account/i

export function parseSignInProbe(probe) {
  const rawOut = cleanOutput(probe.out ?? '').trim()
  if (rawOut.startsWith('{')) {
    try {
      const parsed = JSON.parse(rawOut)
      if (typeof parsed?.loggedIn === 'boolean') return parsed.loggedIn
      if (typeof parsed?.authenticated === 'boolean') return parsed.authenticated
      if (typeof parsed?.isAuthenticated === 'boolean') return parsed.isAuthenticated
      if (typeof parsed?.status === 'string') {
        const status = parsed.status.trim().toLowerCase()
        if (status === 'unauthenticated' || status === 'logged_out' || status === 'signed_out') return false
        if (status === 'authenticated' || status === 'logged_in' || status === 'signed_in') return true
      }
    } catch {
      /* not JSON */
    }
  }
  const text = cleanOutput(`${probe.out ?? ''}\n${probe.err ?? ''}`)
  return probe.ok && !/not (?:signed|logged) in|not authenticated|\bunauthenticated\b|sign in|please log ?in|log ?in (?:required|first|to continue)|unauthorized|no account|authentication required|"(?:loggedIn|authenticated|isAuthenticated)"\s*:\s*false/i.test(text)
}

export function inferSignInFromDiscover(discoverRun, discovered) {
  if (discoverRun === null || discoverRun === undefined) return null
  const discoverText = cleanOutput(`${discoverRun.out ?? ''}\n${discoverRun.err ?? ''}`)
  if (UNAUTH_STRICT_RE.test(discoverText)) return false
  if (!discoverRun.ok && UNAUTH_FAILURE_RE.test(discoverText)) return false
  const concrete = Array.isArray(discovered)
    ? discovered.filter((model) => !isDefaultModel(model?.id))
    : []
  if (discoverRun.ok && concrete.length > 0) return true
  return null
}
