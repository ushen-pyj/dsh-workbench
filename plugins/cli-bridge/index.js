/**
 * dsh-workbench · CLI bridge — Host half.
 *
 * Borrows locally installed, already signed-in vendor CLIs (Codex, Google
 * Antigravity, Cursor, Grok Build) and exposes each one as an LLM provider
 * route inside DeepSeek Harness. The Harness shell keeps owning the session,
 * the model picker, and the conversation log; the vendor CLI does the actual
 * inference inside the session workspace.
 *
 * Design notes
 * - No DSH package is imported: the adapter is a plain object implementing the
 *   documented `LlmAdapter` contract, so this bundle has zero dependencies and
 *   loads from a profile without a build step.
 * - Routes are always registered; `listModels()` advertises models only for the
 *   CLIs the user connected, so the composer picker follows the settings page.
 * - The Client half reads and writes state through one exact HTTP route on
 *   `ctx.webServer`, because a dynamically loaded bundle has no generated
 *   Remote descriptors.
 */

import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'

/** Every route this plugin owns is prefixed with the repository name, so it cannot collide with an adapter's own routes. */
const ROUTE_PREFIX = 'dsh-workbench-'

/** Durable state (which CLIs the user connected) survives a plugin reload and a restart. */
const STATE_FILE = join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), 'dsh-workbench', 'cli-bridge.json')

/** HTTP surface used by the Client half. An exact route wins over `/api` and the SPA fallback. */
const ROUTE_PATH = '/plugin/dsh-workbench/cli-bridge'

const DEFAULT_TIMEOUT_MS = 10 * 60_000
const DEFAULT_CONTEXT_WINDOW = 200_000
const DEFAULT_MAX_TOKENS = 32_000
const DEFAULT_MAX_PROMPT_CHARS = 120_000

/**
 * Built-in provider table: sane defaults for each vendor's published headless
 * interface. The plugin row's `config.providers` can override `bin`, `models`,
 * `extraArgs`, `command`, `credentialPaths`, and `env` per provider.
 */
const BUILTIN = [
  {
    id: 'codex',
    name: 'Codex',
    vendor: 'OpenAI Codex CLI',
    blurb: 'OpenAI 的 Codex 终端智能体（codex exec）。',
    blurbEn: 'OpenAI Codex terminal agent (codex exec).',
    bin: ['codex'],
    install: 'npm install -g @openai/codex',
    loginHint: 'codex login',
    docs: 'https://github.com/openai/codex',
    credentialPaths: ['.codex/auth.json'],
    probeArgs: ['login', 'status'],
    models: [{ id: 'default', name: 'Codex (CLI default)' }],
    args: (model, prompt) => (isDefaultModel(model) ? ['exec', prompt] : ['exec', '--model', model, prompt]),
  },
  {
    id: 'antigravity',
    name: 'Antigravity',
    vendor: 'Google Antigravity CLI',
    blurb: 'Google Antigravity 终端智能体（agy -p）。',
    blurbEn: 'Google Antigravity terminal agent (agy -p).',
    bin: ['agy'],
    install: 'irm https://antigravity.google/cli/install.ps1 | iex',
    installUnix: 'curl -fsSL https://antigravity.google/cli/install.sh | bash',
    loginHint: 'agy',
    docs: 'https://antigravity.google/product/antigravity-cli',
    credentialPaths: ['.gemini/antigravity-cli/settings.json', '.gemini/antigravity-cli/auth.json'],
    probeArgs: ['usage'],
    discoverArgs: ['models'],
    models: [{ id: 'default', name: 'Antigravity (CLI default)' }],
    args: (model, prompt) => (isDefaultModel(model) ? ['-p', prompt] : ['--model', model, '-p', prompt]),
  },
  {
    id: 'cursor',
    name: 'Cursor',
    vendor: 'Cursor Agent CLI',
    blurb: 'Cursor 的 Agent CLI（cursor-agent -p）。',
    blurbEn: 'Cursor Agent CLI (cursor-agent -p).',
    bin: ['cursor-agent', 'agent'],
    install: 'curl https://cursor.com/install -fsS | bash',
    installUnix: 'curl https://cursor.com/install -fsS | bash',
    loginHint: 'cursor-agent login',
    docs: 'https://cursor.com/docs/cli/headless',
    credentialPaths: ['.cursor/cli-config.json', '.cursor/auth.json', '.local/share/cursor-agent'],
    probeArgs: ['status'],
    models: [{ id: 'default', name: 'Cursor (CLI default)' }],
    args: (model, prompt) => (isDefaultModel(model) ? ['-p', prompt] : ['--model', model, '-p', prompt]),
  },
  {
    id: 'grok',
    name: 'Grok Build',
    vendor: 'xAI Grok Build CLI',
    blurb: 'xAI 的 Grok Build 终端智能体（grok -p）。',
    blurbEn: 'xAI Grok Build terminal agent (grok -p).',
    bin: ['grok'],
    install: 'irm https://x.ai/cli/install.ps1 | iex',
    installUnix: 'curl -fsSL https://x.ai/cli/install.sh | bash',
    loginHint: 'grok',
    docs: 'https://docs.grok.com/build/cli/reference',
    credentialPaths: ['.grok/auth.json', '.grok/credentials.json', '.config/grok/auth.json'],
    models: [{ id: 'default', name: 'Grok (CLI default)' }],
    args: (model, prompt) => (isDefaultModel(model) ? ['-p', prompt] : ['--model', model, '-p', prompt]),
  },
]

function isDefaultModel(model) {
  return model === undefined || model === null || model === '' || model === 'default'
}

function isFile(path) {
  try {
    return statSync(path).isFile()
  } catch {
    return false
  }
}

function isDir(path) {
  try {
    return statSync(path).isDirectory()
  } catch {
    return false
  }
}

/** Extra directories worth searching when a CLI is not on PATH (per-platform installers). */
function extraBinDirs() {
  const home = homedir()
  const dirs = [
    join(home, '.local', 'bin'),
    join(home, '.cargo', 'bin'),
    join(home, '.npm-global', 'bin'),
    join(home, '.bun', 'bin'),
    join(home, '.volta', 'bin'),
    join(home, '.grok', 'bin'),
    join(home, '.cursor', 'bin'),
    join(home, '.gemini', 'bin'),
    join(home, 'bin'),
  ]
  if (process.platform === 'win32') {
    const local = process.env.LOCALAPPDATA ?? join(home, 'AppData', 'Local')
    const roaming = process.env.APPDATA ?? join(home, 'AppData', 'Roaming')
    dirs.push(
      join(roaming, 'npm'),
      join(local, 'Programs', 'codex'),
      join(local, 'Programs', 'cursor-agent'),
      join(local, 'Programs', 'grok-build'),
      join(local, 'Microsoft', 'WinGet', 'Links'),
    )
  } else {
    dirs.push('/usr/local/bin', '/opt/homebrew/bin', '/usr/bin')
  }
  return dirs
}

/** Resolve one command name against PATH plus the well-known installer directories. */
function whichSync(names, searchDirs) {
  const exts = process.platform === 'win32'
    ? (process.env.PATHEXT ?? '.EXE;.CMD;.BAT;.COM').split(';').filter(Boolean)
    : ['']
  for (const dir of searchDirs) {
    for (const name of names) {
      for (const ext of exts) {
        const candidate = join(dir, name + ext)
        if (isFile(candidate)) return candidate
      }
    }
  }
  return undefined
}

function pathDirs() {
  const raw = process.env.PATH ?? process.env.Path ?? ''
  const fromPath = raw.split(delimiter).filter((entry) => entry.trim() !== '')
  const seen = new Set()
  const out = []
  for (const dir of [...fromPath, ...extraBinDirs()]) {
    const key = process.platform === 'win32' ? dir.toLowerCase() : dir
    if (seen.has(key)) continue
    seen.add(key)
    if (isDir(dir)) out.push(dir)
  }
  return out
}

/** Read a JSON file, returning undefined for a missing or malformed file. Tolerates a UTF-8 BOM. */
function readJson(path) {
  try {
    const raw = readFileSync(path, 'utf8')
    return JSON.parse(raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw)
  } catch {
    return undefined
  }
}

/** The plugin's own durable state: which routes the user connected. */
function readState() {
  const raw = readJson(STATE_FILE)
  const state = { connected: {} }
  const connected = raw?.connected
  if (connected !== null && typeof connected === 'object') {
    for (const [route, value] of Object.entries(connected)) {
      if (value === true) state.connected[route] = true
    }
  }
  return state
}

function writeState(state) {
  try {
    mkdirSync(join(STATE_FILE, '..'), { recursive: true })
    writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8')
    return true
  } catch {
    return false
  }
}

/** Merge the built-in table with the row's configuration. */
function buildProviders(config) {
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
        if (typeof entry === 'string' && entry !== '') parsed.push({ id: entry, name: entry })
        else if (entry !== null && typeof entry === 'object' && typeof entry.id === 'string' && entry.id !== '') {
          parsed.push({ id: entry.id, name: typeof entry.name === 'string' && entry.name !== '' ? entry.name : entry.id })
        }
      }
      if (parsed.length > 0) models = parsed
    }
    return {
      ...base,
      bin,
      models,
      command: typeof extra.command === 'string' && extra.command !== '' ? extra.command : undefined,
      extraArgs: Array.isArray(extra.extraArgs) ? extra.extraArgs.filter((arg) => typeof arg === 'string') : [],
      credentialPaths: Array.isArray(extra.credentialPaths) ? extra.credentialPaths : base.credentialPaths,
      env: extra.env !== null && typeof extra.env === 'object' ? extra.env : {},
      route: ROUTE_PREFIX + base.id,
    }
  })
}

/**
 * Cheap detection: filesystem reads only. `listModels()` runs on every model
 * picker refresh, so it must never spawn a process.
 */
function quickDetect(provider) {
  const binPath = provider.command !== undefined ? provider.command : whichSync(provider.bin, pathDirs())
  const home = homedir()
  const credentialPath = (provider.credentialPaths ?? [])
    .map((entry) => (isFile(entry) || isDir(entry) ? entry : join(home, entry)))
    .find((candidate) => existsSync(candidate))
  return { binPath: binPath ?? null, credentialPath: credentialPath ?? null }
}

/** Strip ANSI escapes and carriage-return repaints from CLI output. */
function cleanOutput(text) {
  return String(text)
    .replace(/\u001B\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/\r(?!\n)/g, '\n')
}

/** Build the spawn descriptor, routing Windows batch shims through cmd.exe. */
function spawnDescriptor(binPath, argv) {
  if (process.platform === 'win32' && /\.(cmd|bat)$/i.test(binPath)) {
    const quote = (value) => `"${String(value).replace(/"/g, '""')}"`
    return { command: [binPath, ...argv].map(quote).join(' '), shell: true }
  }
  return { file: binPath, args: argv, shell: false }
}

/**
 * One-shot CLI invocation with streaming stdout.
 * Yields `{ kind: 'data' | 'exit' | 'error' | ... }` in arrival order and always
 * settles exactly once, so the caller can close the model stream even when the
 * child never starts.
 */
async function* runCli({ binPath, argv, cwd, env, timeoutMs, signal }) {
  let child
  try {
    const descriptor = spawnDescriptor(binPath, argv)
    child = descriptor.shell
      ? spawn(descriptor.command, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, shell: true })
      : spawn(descriptor.file, descriptor.args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
  } catch (error) {
    yield { kind: 'error', error }
    return
  }

  const queue = []
  let notify = null
  let settled = false
  let outcome
  let stderr = ''

  const wake = () => {
    if (notify !== null) {
      const resolveWait = notify
      notify = null
      resolveWait()
    }
  }

  child.stdout.setEncoding('utf8')
  child.stdout.on('data', (chunk) => {
    queue.push(chunk)
    wake()
  })
  child.stderr.setEncoding('utf8')
  child.stderr.on('data', (chunk) => {
    stderr = (stderr + chunk).slice(-16_000)
  })

  let timer
  const settle = (next) => {
    if (settled) return
    settled = true
    outcome = next
    if (timer !== undefined) clearTimeout(timer)
    wake()
  }

  child.on('error', (error) => settle({ kind: 'error', error }))
  child.on('close', (code, signalName) => settle({ kind: 'exit', code, signalName, stderr }))

  const onAbort = () => {
    settle({ kind: 'abort' })
    try {
      child.kill()
    } catch {
      /* the child already exited */
    }
  }
  if (signal !== undefined) {
    if (signal.aborted) onAbort()
    else signal.addEventListener('abort', onAbort, { once: true })
  }
  if (timeoutMs > 0) {
    timer = setTimeout(() => {
      settle({ kind: 'timeout' })
      try {
        child.kill()
      } catch {
        /* the child already exited */
      }
    }, timeoutMs)
    if (typeof timer.unref === 'function') timer.unref()
  }

  try {
    while (true) {
      if (queue.length > 0) {
        yield { kind: 'data', text: queue.shift() }
        continue
      }
      if (settled) {
        while (queue.length > 0) yield { kind: 'data', text: queue.shift() }
        yield outcome
        return
      }
      await new Promise((resolveWait) => {
        notify = resolveWait
      })
    }
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    if (signal !== undefined) signal.removeEventListener('abort', onAbort)
    if (!settled) {
      // The consumer stopped iterating before the child settled: never leak it.
      try {
        child.kill()
      } catch {
        /* the child already exited */
      }
    }
  }
}

/** Flatten one DSH content-block array into prompt text. */
function blocksToText(blocks) {
  if (!Array.isArray(blocks)) return ''
  const parts = []
  for (const block of blocks) {
    switch (block?.type) {
      case 'text':
        parts.push(String(block.text ?? ''))
        break
      case 'tool-call':
        parts.push(`[assistant called tool "${block.name}" with ${String(block.arguments ?? '').slice(0, 2000)}]`)
        break
      case 'image':
        parts.push('[image attachment omitted: this route accepts text only]')
        break
      case 'file':
        parts.push(`[file attachment: ${String(block.attachment?.name ?? 'unnamed')}]`)
        break
      default:
        // Reasoning blocks stay out: vendor CLIs reason on their own, and
        // replaying prior reasoning would only spend tokens.
        break
    }
  }
  return parts.filter((part) => part.trim() !== '').join('\n').trim()
}

/**
 * Build the single prompt string a vendor CLI receives.
 *
 * A vendor CLI is itself an agent: it plans, reads files, and runs commands in
 * its own loop. It therefore receives the session transcript plus one
 * instruction, never the Harness tool catalogue.
 */
function buildPrompt(options, { cwd, includeSystemPrompt, maxPromptChars }) {
  const sections = []
  const systemText = typeof options.system === 'string' ? options.system.trim() : ''
  if (includeSystemPrompt && systemText !== '') {
    sections.push(`<harness_system_prompt>\n${systemText}\n</harness_system_prompt>`)
  }

  const transcript = []
  for (const message of options.messages ?? []) {
    if (message === null || typeof message !== 'object') continue
    if (message.role === 'system' || message.role === 'developer') {
      if (!includeSystemPrompt) continue
      const text = blocksToText(message.content)
      if (text !== '') transcript.push(`### SYSTEM\n${text}`)
      continue
    }
    if (message.role === 'user') {
      const text = blocksToText(message.content)
      if (text !== '') transcript.push(`### USER\n${text}`)
      continue
    }
    if (message.role === 'assistant') {
      const text = blocksToText(message.content)
      if (text !== '') transcript.push(`### ASSISTANT\n${text}`)
      continue
    }
    if (message.role === 'tool') {
      const text = blocksToText(message.content)
      if (text !== '') transcript.push(`### TOOL RESULT\n${text}`)
    }
  }
  if (transcript.length > 0) sections.push(transcript.join('\n\n'))

  sections.push([
    'DeepSeek Harness is routing one model turn to you.',
    `Session workspace: ${cwd}`,
    'Reply with the assistant message for this session, in the language of the last USER message.',
    'Do not echo the transcript, do not print section headers, and do not ask interactive follow-up questions.',
    'If the request needs file edits or commands, do them in the session workspace.',
  ].join('\n'))

  let prompt = sections.join('\n\n')
  const limit = Number.isFinite(maxPromptChars) && maxPromptChars > 0 ? maxPromptChars : DEFAULT_MAX_PROMPT_CHARS
  if (prompt.length > limit) {
    const headSize = Math.floor(limit * 0.3)
    const tailSize = Math.max(0, limit - headSize - 200)
    prompt = `${prompt.slice(0, headSize)}\n\n[... transcript trimmed by CLI Bridge: ${prompt.length - headSize - tailSize} characters omitted ...]\n\n${prompt.slice(prompt.length - tailSize)}`
  }
  return prompt
}

/** Parse `agy models` style output: `<model-id> <display name>`. */
function parseModelList(text) {
  const models = []
  for (const line of cleanOutput(text).split('\n')) {
    const trimmed = line.trim()
    if (trimmed === '') continue
    if (/^(usage|error|available models?|models?)\b/i.test(trimmed)) continue
    const match = /^(\S+)(?:\s{2,}(.*))?$/.exec(trimmed) ?? /^(\S+)\s+(.*)$/.exec(trimmed)
    if (match === null) continue
    const id = match[1]
    if (!/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(id)) continue
    models.push({ id, name: (match[2] ?? '').trim() || id })
  }
  return models
}

export const inject = ['llm']

export function apply(ctx, config) {
  const cfg = config !== null && typeof config === 'object' ? config : {}
  const providers = buildProviders(cfg)
  const byRoute = new Map(providers.map((provider) => [provider.route, provider]))
  const state = readState()

  const includeSystemPrompt = cfg.includeSystemPrompt !== false
  const timeoutMs = Number.isFinite(cfg.timeoutMs) ? cfg.timeoutMs : DEFAULT_TIMEOUT_MS
  const maxPromptChars = Number.isFinite(cfg.maxPromptChars) ? cfg.maxPromptChars : DEFAULT_MAX_PROMPT_CHARS
  const contextWindow = Number.isFinite(cfg.contextWindow) ? cfg.contextWindow : DEFAULT_CONTEXT_WINDOW
  const maxTokens = Number.isFinite(cfg.maxOutputTokens) ? cfg.maxOutputTokens : DEFAULT_MAX_TOKENS
  const estimateUsage = cfg.estimateUsage !== false

  /** Expensive detection results (version, discovered models), refreshed by an explicit probe. */
  const probeCache = new Map()

  const isConnected = (route) => state.connected[route] === true

  function spawnEnv(provider) {
    const env = { ...process.env }
    for (const [key, value] of Object.entries(provider?.env ?? {})) {
      if (typeof value === 'string') env[key] = value
    }
    // Keep non-interactive CLIs from waiting on a TTY prompt.
    env.CI = env.CI ?? '1'
    env.NO_COLOR = env.NO_COLOR ?? '1'
    env.FORCE_COLOR = '0'
    return env
  }

  function sessionCwd(options) {
    if (typeof cfg.cwd === 'string' && cfg.cwd.trim() !== '') return cfg.cwd
    try {
      const sessions = ctx.get('sessions')
      const session = options?.sessionId !== undefined && sessions !== undefined
        ? sessions.get(options.sessionId)
        : undefined
      const cwd = session?.header?.cwd
      if (typeof cwd === 'string' && cwd !== '') return cwd
    } catch {
      /* a session that is not live falls through to the default directory */
    }
    try {
      const directory = ctx.get('workingDirectory')
      if (typeof directory?.defaultDirectory === 'string') return directory.defaultDirectory
    } catch {
      /* no directory service in this composition */
    }
    return process.cwd()
  }

  /** Advertised models for one provider: connected routes only. */
  function modelsOf(provider) {
    if (!isConnected(provider.route)) return []
    const discovered = probeCache.get(provider.id)?.discovered
    const list = Array.isArray(discovered) && discovered.length > 0 ? discovered : provider.models
    const seen = new Set()
    const out = []
    for (const model of list) {
      if (seen.has(model.id)) continue
      seen.add(model.id)
      out.push({ provider: provider.route, id: model.id, name: model.name || model.id })
    }
    return out
  }

  /** Resolve one model id to the metadata the runtime validates. */
  function modelInfo(provider, modelId) {
    const match = provider.models.find((entry) => entry.id === modelId)
      ?? probeCache.get(provider.id)?.discovered?.find((entry) => entry.id === modelId)
    return {
      provider: provider.route,
      id: modelId,
      name: match?.name ?? modelId,
      inputModalities: ['text'],
      context: { contextWindow },
      defaultMaxTokens: maxTokens,
    }
  }

  async function* stream(provider, options) {
    const detected = quickDetect(provider)
    if (detected.binPath === null) {
      yield {
        type: 'finish',
        reason: {
          kind: 'error',
          failure: {
            message: `${provider.vendor} was not found on this machine. Install it (${provider.install}) or set config.providers.${provider.id}.bin.`,
            code: 'CLI_NOT_FOUND',
          },
        },
      }
      return
    }

    const cwd = sessionCwd(options)
    const prompt = buildPrompt(options, { cwd, includeSystemPrompt, maxPromptChars })
    const argv = [...provider.extraArgs, ...provider.args(options.model, prompt)]

    yield { type: 'block-start', index: 0, blockType: 'text' }
    let text = ''
    let failure
    let aborted = false

    for await (const event of runCli({
      binPath: detected.binPath,
      argv,
      cwd,
      env: spawnEnv(provider),
      timeoutMs,
      signal: options.signal,
    })) {
      if (event.kind === 'data') {
        const clean = cleanOutput(event.text)
        if (clean === '') continue
        text += clean
        yield { type: 'text-delta', index: 0, text: clean }
        continue
      }
      if (event.kind === 'abort') {
        aborted = true
        continue
      }
      if (event.kind === 'timeout') {
        failure = {
          message: `${provider.vendor} did not finish within ${Math.round(timeoutMs / 1000)}s. Raise config.timeoutMs or send a smaller prompt.`,
          code: 'CLI_TIMEOUT',
        }
        continue
      }
      if (event.kind === 'error') {
        const message = event.error instanceof Error ? event.error.message : String(event.error)
        failure = { message: `Could not start ${provider.vendor}: ${message}`, code: 'CLI_START_FAILED' }
        continue
      }
      if (event.kind === 'exit' && !aborted && event.code !== 0) {
        const stderr = cleanOutput(event.stderr ?? '').trim()
        failure = {
          message: `${provider.vendor} exited with ${event.signalName ?? `code ${event.code}`}.${stderr === '' ? '' : `\n${stderr.slice(-1500)}`}`,
          code: 'CLI_FAILED',
        }
      }
    }

    yield { type: 'block-end', index: 0, block: { type: 'text', text } }

    if (estimateUsage && !aborted) {
      yield {
        type: 'usage',
        usage: {
          inputTokens: Math.ceil(prompt.length / 4),
          outputTokens: Math.ceil(text.length / 4),
          totalTokens: Math.ceil((prompt.length + text.length) / 4),
        },
      }
    }

    if (aborted) {
      yield { type: 'finish', reason: { kind: 'aborted', failure: { message: 'Request aborted.', code: 'ABORTED' } } }
      return
    }
    if (failure !== undefined) {
      yield { type: 'finish', reason: { kind: 'error', failure } }
      return
    }
    if (text.trim() === '') {
      yield {
        type: 'finish',
        reason: {
          kind: 'error',
          failure: {
            message: `${provider.vendor} returned no output. Check that the CLI is signed in (${provider.loginHint}).`,
            code: 'CLI_NO_OUTPUT',
          },
        },
      }
      return
    }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }

  /**
   * Plain-object adapter. Every method the runtime may call is implemented
   * here; nothing is inherited from the abstract base class.
   */
  const adapter = {
    providerInfo(route) {
      const provider = byRoute.get(route)
      return { id: route, name: provider === undefined ? route : `${provider.name} (CLI)` }
    },
    providerRetryPolicy() {
      return undefined
    },
    imageRequestPricing() {
      return undefined
    },
    imageRequestTarget(_route, _model, image) {
      return { width: image.width, height: image.height, maxBytes: 4 * 1024 * 1024 }
    },
    async listModels(route) {
      const provider = byRoute.get(route)
      return provider === undefined ? [] : modelsOf(provider)
    },
    async resolveModel(route, modelId) {
      const provider = byRoute.get(route)
      if (provider === undefined) throw new Error(`CLI Bridge does not serve the provider route "${route}".`)
      return modelInfo(provider, modelId)
    },
    async prepareCall(route, modelId) {
      const provider = byRoute.get(route)
      if (provider === undefined) throw new Error(`CLI Bridge does not serve the provider route "${route}".`)
      return { model: modelInfo(provider, modelId), stream: (options) => stream(provider, options) }
    },
    stream(options) {
      const provider = byRoute.get(options.provider)
      if (provider === undefined) {
        return (async function* unknownRoute() {
          yield {
            type: 'finish',
            reason: {
              kind: 'error',
              failure: { message: `Unknown provider route "${options.provider}".`, code: 'NO_ADAPTER' },
            },
          }
        })()
      }
      return stream(provider, options)
    },
  }

  ctx.effect(
    () => ctx.llm.registerAdapter(providers.map((provider) => provider.route), adapter),
    'dsh-workbench: adapter',
  )

  // ---------------------------------------------------------------- detection

  function runCapture(binPath, argv, timeout) {
    return new Promise((resolveWait) => {
      let out = ''
      let err = ''
      let child
      const descriptor = spawnDescriptor(binPath, argv)
      try {
        child = descriptor.shell
          ? spawn(descriptor.command, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, shell: true, env: spawnEnv() })
          : spawn(descriptor.file, descriptor.args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, env: spawnEnv() })
      } catch (error) {
        resolveWait({ ok: false, out: '', err: error instanceof Error ? error.message : String(error) })
        return
      }
      const timer = setTimeout(() => {
        try {
          child.kill()
        } catch {
          /* already gone */
        }
      }, timeout)
      if (typeof timer.unref === 'function') timer.unref()
      child.stdout.setEncoding('utf8')
      child.stdout.on('data', (chunk) => {
        out = (out + chunk).slice(-64_000)
      })
      child.stderr.setEncoding('utf8')
      child.stderr.on('data', (chunk) => {
        err = (err + chunk).slice(-16_000)
      })
      child.on('error', (error) => {
        clearTimeout(timer)
        resolveWait({ ok: false, out, err: error.message })
      })
      child.on('close', (code) => {
        clearTimeout(timer)
        resolveWait({ ok: code === 0, out, err })
      })
    })
  }

  /** Probe version, sign-in state, and discovered models, then publish detected metadata. */
  async function refreshVersions() {
    const results = await Promise.all(providers.map(async (provider) => {
      const detected = quickDetect(provider)
      let version
      let discovered = []
      let signedIn = null
      if (detected.binPath !== null) {
        const versionRun = await runCapture(detected.binPath, ['--version'], 5000)
        version = cleanOutput(versionRun.out || versionRun.err)
          .split('\n')
          .map((line) => line.trim())
          .find((line) => line !== '')
          ?.slice(0, 120)
        if (provider.discoverArgs !== undefined) {
          const listing = await runCapture(detected.binPath, provider.discoverArgs, 15_000)
          if (listing.ok) discovered = parseModelList(listing.out)
        }
        if (provider.probeArgs !== undefined) {
          const probe = await runCapture(detected.binPath, provider.probeArgs, 20_000)
          const text = cleanOutput(`${probe.out}\n${probe.err}`)
          // A zero exit with no "please sign in" wording means the CLI reached the account.
          signedIn = probe.ok && !/not signed in|sign in|log ?in required|unauthorized|no account/i.test(text)
        }
      }
      probeCache.set(provider.id, { discovered, version, signedIn })
      return { provider, discovered }
    }))
    for (const result of results) {
      if (result.discovered.length > 0) {
        try {
          ctx.emit('llm/models-updated', result.provider.route)
        } catch {
          /* an older Host without the event still refreshes on reload */
        }
      }
    }
    return results
  }

  function snapshot() {
    return providers.map((provider) => {
      const detected = quickDetect(provider)
      const cached = probeCache.get(provider.id)
      const signedIn = cached?.signedIn === true
        ? true
        : detected.credentialPath !== null && cached?.signedIn !== false
          ? true
          : cached?.signedIn === false
            ? false
            : null
      const status = detected.binPath === null ? 'missing' : signedIn === true ? 'ready' : 'found'
      return {
        id: provider.id,
        route: provider.route,
        name: provider.name,
        vendor: provider.vendor,
        blurb: provider.blurb,
        blurbEn: provider.blurbEn,
        install: process.platform === 'win32' ? provider.install : (provider.installUnix ?? provider.install),
        loginHint: provider.loginHint,
        probeCommand: provider.probeArgs === undefined
          ? null
          : `${provider.bin[0]} ${provider.probeArgs.join(' ')}`,
        docs: provider.docs,
        binPath: detected.binPath,
        version: cached?.version ?? null,
        credentialPath: detected.credentialPath,
        signedIn,
        discovered: cached?.discovered ?? [],
        connected: isConnected(provider.route),
        models: modelsOf(provider),
        status,
      }
    })
  }

  function announceModels() {
    for (const provider of providers) {
      try {
        ctx.emit('llm/models-updated', provider.route)
      } catch {
        /* events are best-effort; the picker also refreshes on reload */
      }
    }
  }

  function setConnected(route, connected) {
    const provider = byRoute.get(route)
    if (provider === undefined) return { ok: false, error: `Unknown provider "${String(route)}".` }
    if (connected) state.connected[route] = true
    else delete state.connected[route]
    const saved = writeState(state)
    announceModels()
    return { ok: true, saved, state: { providers: snapshot() } }
  }

  // ------------------------------------------------------------- HTTP surface

  const nonce = randomBytes(16).toString('hex')

  function json(res, status, value) {
    const body = JSON.stringify(value)
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'content-length': Buffer.byteLength(body),
    })
    res.end(body)
  }

  /**
   * Reads are open on the loopback listener; a write needs either the page
   * nonce or a same-origin `Origin`, so another site cannot toggle a route.
   */
  function requestAllowed(req) {
    if (req.method === 'GET') return true
    const header = req.headers['x-dsh-workbench-cli-bridge']
    if (typeof header === 'string' && header === nonce) return true
    const origin = req.headers.origin
    if (typeof origin !== 'string') return false
    try {
      const webServer = ctx.get('webServer')
      return webServer !== undefined && origin === webServer.getOrigin()
    } catch {
      return false
    }
  }

  function readBody(req) {
    return new Promise((resolveWait, reject) => {
      let raw = ''
      req.setEncoding('utf8')
      req.on('data', (chunk) => {
        raw += chunk
        if (raw.length > 64_000) {
          reject(new Error('request body too large'))
          req.destroy()
        }
      })
      req.on('end', () => resolveWait(raw))
      req.on('error', reject)
    })
  }

  ctx.effect(() => {
    const webServer = ctx.get('webServer')
    if (webServer === undefined) return () => {}

    const disposeRoute = webServer.register({
      kind: 'exact',
      path: ROUTE_PATH,
      handler: async (req, res) => {
        if (!requestAllowed(req)) {
          json(res, 403, { ok: false, error: 'forbidden' })
          return
        }
        try {
          if (req.method === 'GET') {
            json(res, 200, { ok: true, nonce, state: { providers: snapshot() } })
            return
          }
          if (req.method !== 'POST') {
            json(res, 405, { ok: false, error: 'method not allowed' })
            return
          }
          const raw = await readBody(req)
          let payload
          try {
            payload = raw === '' ? {} : JSON.parse(raw)
          } catch {
            json(res, 400, { ok: false, error: 'invalid JSON body' })
            return
          }
          if (payload?.action === 'refresh') {
            await refreshVersions()
            json(res, 200, { ok: true, nonce, state: { providers: snapshot() } })
            return
          }
          if (payload?.action === 'connect' || payload?.action === 'disconnect') {
            const result = setConnected(payload?.route, payload.action === 'connect')
            json(res, result.ok ? 200 : 400, { ...result, nonce })
            return
          }
          json(res, 400, { ok: false, error: `unknown action "${String(payload?.action)}"` })
        } catch (error) {
          json(res, 500, { ok: false, error: error instanceof Error ? error.message : String(error) })
        }
      },
    })

    const disposeInject = ctx.on('webserver/index-inject', (table) => {
      let endpoint
      try {
        endpoint = webServer.getOrigin() + ROUTE_PATH
      } catch {
        endpoint = ROUTE_PATH
      }
      table.push({ kind: 'global', name: '__DSH_WORKBENCH_CLI_BRIDGE__', value: { endpoint, nonce } })
    })

    return () => {
      disposeInject()
      disposeRoute()
    }
  }, 'dsh-workbench: settings route')

  // Warm the version/model cache once, so the first settings visit is populated
  // and discovery-only routes (Antigravity) advertise their real model list.
  ctx.effect(() => {
    void refreshVersions().catch(() => {})
    return () => {
      probeCache.clear()
    }
  }, 'dsh-workbench: warmup')
}
