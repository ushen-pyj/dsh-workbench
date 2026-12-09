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
import { accessSync, constants, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'

/** Detect if the current Host process itself is running inside Linux WSL. */
function detectCurrentWslDistro() {
  if (process.platform !== 'linux') return null
  if (typeof process.env.DSH_WORKBENCH_WSL_DISTRO === 'string' && process.env.DSH_WORKBENCH_WSL_DISTRO.trim() !== '') {
    return process.env.DSH_WORKBENCH_WSL_DISTRO.trim()
  }
  if (typeof process.env.WSL_DISTRO_NAME === 'string' && process.env.WSL_DISTRO_NAME.trim() !== '') {
    return process.env.WSL_DISTRO_NAME.trim()
  }
  try {
    const version = readFileSync('/proc/version', 'utf8')
    if (/microsoft|wsl/i.test(version)) return 'WSL'
  } catch {
    /* not WSL */
  }
  return null
}

const CURRENT_WSL_DISTRO = detectCurrentWslDistro()
const HIDDEN_WSL_DISTROS = new Set(['docker-desktop', 'docker-desktop-data', 'rancher-desktop', 'rancher-desktop-data'])

function isWindowsInteropDir(dir) {
  return /^\/mnt\/[a-z](?:\/|$)/i.test(String(dir ?? ''))
}

function wslDistroSlug(distro) {
  return String(distro ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'wsl'
}

function decodeWslBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length === 0) return ''
  let nul = 0
  const len = Math.min(buf.length, 256)
  for (let i = 0; i < len; i += 1) {
    if (buf[i] === 0) nul += 1
  }
  const text = nul > len / 6 ? buf.toString('utf16le') : buf.toString('utf8')
  return text.replace(/^\uFEFF/, '').replace(/\u0000/g, '')
}

function parseWslUncPath(rawPath) {
  if (typeof rawPath !== 'string' || rawPath.trim() === '') return null
  const normalized = rawPath.replace(/\//g, '\\')
  const match = /^\\\\wsl(?:\.localhost|\$)\\([^\\]+)(?:\\(.*))?$/i.exec(normalized)
  if (match === null) return null
  const distro = match[1]
  const rest = (match[2] ?? '').replace(/\\+/g, '/').replace(/^\/+|\/+$/g, '')
  return { distro, linuxPath: rest === '' ? '/' : `/${rest}` }
}

function toWslLinuxPath(distro, rawCwd) {
  const unc = parseWslUncPath(rawCwd)
  if (unc !== null && unc.distro.toLowerCase() === String(distro).toLowerCase()) {
    return unc.linuxPath
  }
  const normalized = String(rawCwd ?? '').replace(/\\/g, '/')
  const drive = /^([A-Za-z]):\/(.*)$/.exec(normalized)
  if (drive !== null) return `/mnt/${drive[1].toLowerCase()}/${drive[2]}`
  if (normalized.startsWith('/')) return normalized
  return '~'
}

const WSL_CLEAN_PATH_SH = `
_clean=""
IFS=':'
for _p in $PATH; do
  case "$_p" in
    /mnt/[a-zA-Z]/*|/mnt/[a-zA-Z]) continue ;;
    "") continue ;;
    *) _clean="\${_clean:+$_clean:}$_p" ;;
  esac
done
unset IFS
_extra="$HOME/.local/bin:$HOME/.npm-global/bin:$HOME/.bun/bin:$HOME/.volta/bin:$HOME/.cargo/bin:$HOME/.grok/bin:$HOME/.cursor/bin:$HOME/.gemini/bin:$HOME/bin"
for _nvm in "$HOME"/.nvm/versions/node/*/bin "$HOME"/.fnm/node-versions/*/installation/bin; do
  [ -d "$_nvm" ] && _extra="$_extra:$_nvm"
done
export PATH="$_extra:/usr/local/bin:/usr/bin:/bin\${_clean:+:$_clean}"
`

/** Every route this plugin owns is prefixed with the repository name, so it cannot collide with an adapter's own routes. */
const ROUTE_PREFIX = 'dsh-workbench-'

/** Durable state (which CLIs the user connected) survives a plugin reload and a restart. */
const STATE_FILE = join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), 'dsh-workbench', 'cli-bridge.json')

/** HTTP surface used by the Client half. An exact route wins over `/api` and the SPA fallback. */
const ROUTE_PATH = '/plugin/dsh-workbench/cli-bridge'

/**
 * A vendor CLI is a full agent: a real coding request can take many minutes and
 * dozens of steps, so the default hard limit is generous. The provider's own
 * `--print-timeout` ends the turn just before this, which keeps the CLI in
 * control of its own shutdown.
 */
const DEFAULT_TIMEOUT_MS = 30 * 60_000
const INSTALL_TIMEOUT_MS = 5 * 60_000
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
    loginHint: 'claude',
    docs: 'https://docs.anthropic.com/en/docs/claude-code',
    credentialPaths: ['.claude/.credentials.json', '.claude/credentials.json'],
    probeArgs: ['auth', 'status'],
    streamJson: true,
    promptOnStdin: true,
    models: [
      { id: 'default', name: 'Claude Code (CLI default)' },
      { id: 'sonnet', name: 'Claude Sonnet' },
      { id: 'opus', name: 'Claude Opus' },
      { id: 'haiku', name: 'Claude Haiku' },
    ],
    args: (model) => {
      const argv = ['-p', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'bypassPermissions']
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
    blurb: 'Google Antigravity 终端智能体（agy -p）',
    blurbEn: 'Google Antigravity terminal agent (agy -p).',
    bin: ['agy'],
    install: 'irm https://antigravity.google/cli/install.ps1 | iex',
    installUnix: 'curl -fsSL https://antigravity.google/cli/install.sh | bash',
    updateArgs: ['update'],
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
     * No `--effort` here: `agy` bakes the reasoning effort into the model id
     * (`gemini-4-neon-high`), and passing both is rejected as a conflict. The
     * effort is therefore chosen by picking the model.
     */
    reasoningEfforts: [],
    models: [{ id: 'default', name: 'Antigravity (CLI default)' }],
    args: (model, prompt, options) => {
      const argv = ['--output-format', 'stream-json']
      if (typeof options?.printTimeout === 'string' && options.printTimeout !== '') {
        argv.push('--print-timeout', options.printTimeout)
      }
      // Deliberately no `--effort`: the model id already names the effort level.
      if (!isDefaultModel(model)) argv.push('--model', model)
      // With no `-p`, the CLI reads the prompt from stdin.
      return argv
    },
  },
  {
    id: 'cursor',
    name: 'Cursor',
    vendor: 'Cursor Agent CLI',
    blurb: 'Cursor · Agent CLI（cursor-agent -p）',
    blurbEn: 'Cursor Agent CLI (cursor-agent -p).',
    bin: ['cursor-agent', 'agent'],
    install: "irm 'https://cursor.com/install?win32=true' | iex",
    installUnix: 'curl https://cursor.com/install -fsS | bash',
    updateArgs: ['update'],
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
    blurb: 'xAI · Grok Build 终端智能体（grok -p）',
    blurbEn: 'xAI Grok Build terminal agent (grok -p).',
    bin: ['grok'],
    install: 'irm https://x.ai/cli/install.ps1 | iex',
    installUnix: 'curl -fsSL https://x.ai/cli/install.sh | bash',
    updateArgs: ['update'],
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
    if (!statSync(path).isFile()) return false
    if (process.platform !== 'win32') accessSync(path, constants.X_OK)
    return true
  } catch {
    return false
  }
}

function isAnyFile(path) {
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
      join(local, 'cursor-agent'),
      join(local, 'Antigravity', 'bin'),
      join(local, 'Antigravity'),
      join(local, 'Programs', 'antigravity-cli'),
      join(local, 'Programs', 'Antigravity', 'bin'),
      join(local, 'Programs', 'codex'),
      join(local, 'Programs', 'cursor-agent'),
      join(local, 'Programs', 'grok-build'),
      join(local, 'grok-build'),
      join(local, 'grok'),
      join(local, 'Microsoft', 'WinGet', 'Links'),
    )
  } else {
    // Include nvm / fnm Linux Node bin directories so globally installed CLIs are found without an interactive shell.
    for (const root of [join(home, '.nvm', 'versions', 'node'), join(home, '.fnm', 'node-versions')]) {
      try {
        for (const entry of readdirSync(root)) {
          const cand1 = join(root, entry, 'bin')
          const cand2 = join(root, entry, 'installation', 'bin')
          if (isDir(cand1)) dirs.push(cand1)
          if (isDir(cand2)) dirs.push(cand2)
        }
      } catch {
        /* version manager not installed */
      }
    }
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

/** Extra PATH entries discovered after running a Windows installer in this session. */
let discoveredPathDirs = []

function pathDirs() {
  const raw = process.env.PATH ?? process.env.Path ?? ''
  const fromPath = raw
    .split(delimiter)
    .filter((entry) => entry.trim() !== '')
    // Inside WSL Linux, strip Windows /mnt/<drive> interop paths so we only detect CLIs installed inside THIS WSL distro.
    .filter((entry) => CURRENT_WSL_DISTRO === null || !isWindowsInteropDir(entry))
  const seen = new Set()
  const out = []
  for (const dir of [...fromPath, ...discoveredPathDirs, ...extraBinDirs()]) {
    if (CURRENT_WSL_DISTRO !== null && isWindowsInteropDir(dir)) continue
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

/** The plugin's own durable state: which local & WSL routes the user connected. */
function readState() {
  const raw = readJson(STATE_FILE)
  const state = { connected: {}, wslConnected: {} }
  const connected = raw?.connected
  if (connected !== null && typeof connected === 'object') {
    for (const [route, value] of Object.entries(connected)) {
      if (value === true) state.connected[route] = true
    }
  }
  const wslConnected = raw?.wslConnected
  if (wslConnected !== null && typeof wslConnected === 'object') {
    for (const [distro, map] of Object.entries(wslConnected)) {
      if (map === null || typeof map !== 'object') continue
      const clean = {}
      for (const [providerId, value] of Object.entries(map)) {
        if (value === true) clean[providerId] = true
      }
      if (Object.keys(clean).length > 0) state.wslConnected[distro] = clean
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
      install: typeof extra.install === 'string' && extra.install.trim() !== '' ? extra.install.trim() : base.install,
      installUnix: typeof extra.installUnix === 'string' && extra.installUnix.trim() !== '' ? extra.installUnix.trim() : base.installUnix,
      update: typeof extra.update === 'string' && extra.update.trim() !== '' ? extra.update.trim() : base.update,
      updateUnix: typeof extra.updateUnix === 'string' && extra.updateUnix.trim() !== '' ? extra.updateUnix.trim() : base.updateUnix,
      customUpdate: (typeof extra.update === 'string' && extra.update.trim() !== '')
        || (typeof extra.updateUnix === 'string' && extra.updateUnix.trim() !== ''),
      updateArgs: Array.isArray(extra.updateArgs)
        ? extra.updateArgs.filter((arg) => typeof arg === 'string' && arg !== '')
        : base.updateArgs,
      npmPackage: typeof extra.npmPackage === 'string' && extra.npmPackage.trim() !== '' ? extra.npmPackage.trim() : base.npmPackage,
      command: typeof extra.command === 'string' && extra.command !== '' ? extra.command : undefined,
      extraArgs: Array.isArray(extra.extraArgs) ? extra.extraArgs.filter((arg) => typeof arg === 'string') : [],
      credentialPaths: Array.isArray(extra.credentialPaths) ? extra.credentialPaths : base.credentialPaths,
      env: extra.env !== null && typeof extra.env === 'object' ? extra.env : {},
      supportsImages: typeof extra.images === 'boolean' ? extra.images : base.supportsImages === true,
      streamJson: typeof extra.streamJson === 'boolean' ? extra.streamJson : base.streamJson === true,
      acp: typeof extra.acp === 'boolean' ? extra.acp : base.acp === true,
      promptOnStdin: typeof extra.promptOnStdin === 'boolean' ? extra.promptOnStdin : base.promptOnStdin === true,
      printTimeout: typeof extra.printTimeout === 'boolean' ? extra.printTimeout : base.printTimeout === true,
      quotaArgs: Array.isArray(extra.quotaArgs) ? extra.quotaArgs.filter((arg) => typeof arg === 'string') : base.quotaArgs,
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
function quickDetect(provider) {
  const binPath = provider.command !== undefined ? provider.command : whichSync(provider.bin, pathDirs())
  const home = homedir()
  const credentialPath = (provider.credentialPaths ?? [])
    .map((entry) => (isAnyFile(entry) || isDir(entry) ? entry : join(home, entry)))
    .find((candidate) => existsSync(candidate))
  return { binPath: binPath ?? null, credentialPath: credentialPath ?? null }
}

const BROKEN_STUB_RE = /binary is not installed|not installed at|cannot execute binary/i

function parseSignInProbe(probe) {
  const rawOut = cleanOutput(probe.out ?? '').trim()
  if (rawOut.startsWith('{')) {
    try {
      const parsed = JSON.parse(rawOut)
      if (typeof parsed?.loggedIn === 'boolean') return parsed.loggedIn
      if (typeof parsed?.authenticated === 'boolean') return parsed.authenticated
    } catch {
      /* not JSON */
    }
  }
  const text = cleanOutput(`${probe.out}\n${probe.err}`)
  return probe.ok && !/not signed in|sign in|log ?in required|unauthorized|no account|"loggedIn"\s*:\s*false/i.test(text)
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
 * Yields `{ kind: 'data' | 'idle' | 'exit' | 'error' | ... }` in arrival order and
 * always settles exactly once, so the caller can close the model stream even
 * when the child never starts. `idle` events prove the child is still alive
 * while it works without printing anything.
 */
async function* runCli({ binPath, argv, cwd, env, timeoutMs, signal, stdinText, idleMs = 15_000 }) {
  let child
  const stdio = stdinText === undefined ? ['ignore', 'pipe', 'pipe'] : ['pipe', 'pipe', 'pipe']
  try {
    const descriptor = spawnDescriptor(binPath, argv)
    child = descriptor.shell
      ? spawn(descriptor.command, { cwd, env, stdio, windowsHide: true, shell: true })
      : spawn(descriptor.file, descriptor.args, { cwd, env, stdio, windowsHide: true })
  } catch (error) {
    yield { kind: 'error', error }
    return
  }

  if (stdinText !== undefined && child.stdin !== null) {
    try {
      // The whole prompt goes in one write and stdin closes, so the CLI reads it
      // as a single non-interactive prompt.
      child.stdin.on('error', () => {})
      child.stdin.end(stdinText, 'utf8')
    } catch {
      /* a CLI that ignores stdin simply never reads it */
    }
  }

  const queue = []
  let notify = null
  let settled = false
  let outcome
  let stderr = ''
  let idleTimer
  let pendingIdle = false
  const startedAt = Date.now()

  const wake = () => {
    if (notify !== null) {
      const resolveWait = notify
      notify = null
      resolveWait()
    }
  }
  const armIdle = () => {
    if (!(idleMs > 0)) return
    if (idleTimer !== undefined) clearTimeout(idleTimer)
    idleTimer = setTimeout(() => {
      pendingIdle = true
      wake()
    }, idleMs)
    if (typeof idleTimer.unref === 'function') idleTimer.unref()
  }

  child.stdout.setEncoding('utf8')
  child.stdout.on('data', (chunk) => {
    pendingIdle = false
    armIdle()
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
    if (idleTimer !== undefined) clearTimeout(idleTimer)
    wake()
  }

  child.on('error', (error) => settle({ kind: 'error', error }))
  child.on('close', (code, signalName) => settle({ kind: 'exit', code, signalName, stderr }))
  armIdle()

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
      if (pendingIdle) {
        pendingIdle = false
        armIdle()
        yield { kind: 'idle', elapsedMs: Date.now() - startedAt }
        continue
      }
      await new Promise((resolveWait) => {
        notify = resolveWait
      })
    }
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    if (idleTimer !== undefined) clearTimeout(idleTimer)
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

/**
 * Where the Antigravity CLI keeps its per-conversation brain directory. It is
 * the only place the model's thought summary is written: neither
 * `--output-format stream-json` nor ACP carries the thought text, only a token
 * count.
 */
const DEFAULT_THOUGHT_ROOT = join(
  process.env.ANTIGRAVITY_GEMINI_DIR ?? join(homedir(), '.gemini'),
  'antigravity-cli',
  'brain',
)

/**
 * Follow one conversation's transcript and return the thought summaries that
 * appeared since the previous call.
 *
 * The CLI appends a JSON line per step while the turn runs, and each planner
 * step carries a `thinking` string. This is best effort over an internal file:
 * when a CLI version moves or drops it, `read()` reports `null` once and the
 * caller stops asking, so a turn simply shows no thoughts.
 */
function createThoughtTailer(conversationId, root) {
  if (typeof conversationId !== 'string' || conversationId === '' || typeof root !== 'string') return null
  const file = join(root, conversationId, '.system_generated', 'logs', 'transcript.jsonl')
  let processed = 0
  let misses = 0
  return {
    file,
    read() {
      let text
      try {
        text = readFileSync(file, 'utf8')
      } catch {
        misses += 1
        // A brain directory can appear a second or two after the session does.
        return misses > 90 ? null : []
      }
      const lines = text.split('\n')
      if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop()
      if (lines.length <= processed) return []
      const thoughts = []
      for (let index = processed; index < lines.length; index += 1) {
        const raw = lines[index].trim()
        if (raw === '') continue
        let entry
        try {
          entry = JSON.parse(raw)
        } catch {
          continue
        }
        if (typeof entry.thinking === 'string' && entry.thinking.trim() !== '') {
          thoughts.push(entry.thinking.trim())
        }
      }
      processed = lines.length
      return thoughts
    },
  }
}

/** Map one `agy acp` usage object: its `inputTokens` already excludes cached reads. */
function mapAcpUsage(raw) {
  if (raw === null || typeof raw !== 'object') return undefined
  const input = Number(raw.inputTokens ?? 0)
  const output = Number(raw.outputTokens ?? 0)
  const cacheRead = Number(raw.cachedReadTokens ?? 0)
  const cacheWrite = Number(raw.cachedWriteTokens ?? 0)
  const thought = Number(raw.thoughtTokens ?? 0)
  const total = Number(raw.totalTokens ?? (input + output + cacheRead + cacheWrite))
  if (!Number.isFinite(input) && !Number.isFinite(output)) return undefined
  const round = (value) => Math.max(0, Math.round(Number.isFinite(value) ? value : 0))
  const usage = {
    inputTokens: round(input),
    outputTokens: round(output),
    totalTokens: round(total),
  }
  if (round(cacheRead) > 0) usage.cacheReadTokens = round(cacheRead)
  if (round(cacheWrite) > 0) usage.cacheWriteTokens = round(cacheWrite)
  if (round(thought) > 0) usage.reasoningTokens = round(thought)
  return usage
}

/**
 * Usage for one Harness assistant message.
 *
 * A vendor CLI is an agent: one Harness request can run dozens of internal model
 * calls, and the CLI's own counters sum every one of them. The Harness reads one
 * assistant message as one model call — it divides the prompt side by the
 * advertised context window to show occupancy — so a summed turn reported 1.8M
 * tokens for a turn whose Harness request was about 24k. This maps the CLI's
 * counters onto the request the Harness made:
 *
 * - prompt side: the request this plugin sent (the same four-characters-per-token
 *   figure the estimate fallback uses);
 * - cache read: the CLI's observed cache-hit share applied to that prompt, so the
 *   footer keeps showing how much of the turn ran from cache;
 * - output: the whole turn's output, because that is what this request produced.
 *
 * @param cumulative - the CLI's summed usage for the turn, when it reports one.
 * @param promptTokens - estimated tokens of the prompt this route sent.
 * @returns usage with disjoint buckets, or undefined when nothing is known.
 */
function messageUsageFor(cumulative, promptTokens) {
  if (cumulative === undefined) return undefined
  const prompt = Math.max(1, Math.round(promptTokens))
  const cached = Math.max(0, Math.round(cumulative.cacheReadTokens ?? 0))
  const written = Math.max(0, Math.round(cumulative.cacheWriteTokens ?? 0))
  const uncached = Math.max(0, Math.round(cumulative.inputTokens ?? 0))
  const served = uncached + cached + written
  const hit = served > 0 ? Math.min(1, cached / served) : 0
  const cacheReadTokens = Math.round(prompt * hit)
  const output = Math.max(0, Math.round(cumulative.outputTokens ?? 0))
  const usage = {
    inputTokens: prompt - cacheReadTokens,
    outputTokens: output,
    totalTokens: prompt + output,
  }
  if (cacheReadTokens > 0) usage.cacheReadTokens = cacheReadTokens
  if (Number.isFinite(cumulative.reasoningTokens) && cumulative.reasoningTokens > 0) {
    usage.reasoningTokens = cumulative.reasoningTokens
  }
  return usage
}

/** Read one tool-call payload out of an ACP `session/update`. */
function acpToolLine(update) {
  if (typeof update.title === 'string' && update.title !== '') return `▸ ${update.title}`
  const name = typeof update.name === 'string' && update.name !== '' ? update.name : 'tool'
  const params = update.args !== null && typeof update.args === 'object'
    ? Object.values(update.args).map(shortValue).filter((value) => value !== '')
    : []
  const detail = params.length === 0 ? '' : ` ${params.slice(0, 2).join(' · ')}`
  return `▸ ${name}${detail}`
}

/** Collapse an ACP tool result into one short line. */
function acpToolOutput(rawOutput) {
  if (rawOutput === undefined || rawOutput === null) return ''
  const text = typeof rawOutput === 'string'
    ? rawOutput
    : typeof rawOutput.output === 'string' ? rawOutput.output : ''
  return describeToolOutput(text)
}

/**
 * One `agy acp` session over newline-delimited JSON-RPC 2.0.
 *
 * ACP is a much better fit than headless `--print` mode: the answer arrives as
 * `agent_message_chunk`s (real token streaming), every tool call is announced
 * when it starts and updated when it finishes, permission prompts can be
 * answered programmatically, and the final usage carries cached-read tokens, so
 * the Harness can show a cache-hit rate.
 *
 * Yields `{ kind: 'acp-text' | 'acp-tool-start' | 'acp-tool-end' | 'acp-note' | 'acp-usage' | 'idle' | 'abort' | 'timeout' | 'error' | 'exit' }`.
 */
async function* runAcp({ binPath, cwd, env, prompt, timeoutMs, signal, idleMs = 15_000, thoughtRoot = DEFAULT_THOUGHT_ROOT }) {
  let child
  try {
    child = spawn(binPath, ['acp'], { cwd, env, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true })
  } catch (error) {
    yield { kind: 'error', error }
    return
  }

  const inbox = []
  let waiter = null
  let closed = null
  let stderr = ''
  let buffer = ''
  let nextId = 1
  let initId = null
  let newId = null
  let promptId = null
  let sessionReady = false
  let conversationId = null
  let tailer = null
  let lastActivity = Date.now()
  let usage
  let done = false
  let failure
  let timedOut = false
  let aborted = false
  const startedAt = Date.now()

  const wake = () => {
    const resume = waiter
    waiter = null
    if (resume !== null) resume()
  }

  child.stdout.setEncoding('utf8')
  child.stdout.on('data', (chunk) => {
    buffer += chunk
    let index
    while ((index = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, index).trim()
      buffer = buffer.slice(index + 1)
      if (line === '') continue
      try {
        inbox.push(JSON.parse(line))
      } catch {
        /* a non-JSON line on the protocol stream is not fatal */
      }
    }
    wake()
  })
  child.stderr.setEncoding('utf8')
  child.stderr.on('data', (chunk) => {
    stderr = (stderr + chunk).slice(-8000)
  })
  child.on('error', (error) => {
    closed = { error }
    wake()
  })
  child.on('close', (code, signalName) => {
    closed = { code, signalName }
    wake()
  })

  const kill = () => {
    try {
      child.kill()
    } catch {
      /* the child already exited */
    }
  }
  const onAbort = () => {
    aborted = true
    kill()
    wake()
  }
  if (signal !== undefined) {
    if (signal.aborted) onAbort()
    else signal.addEventListener('abort', onAbort, { once: true })
  }
  let timer
  if (timeoutMs > 0) {
    timer = setTimeout(() => {
      timedOut = true
      kill()
      wake()
    }, timeoutMs)
    if (typeof timer.unref === 'function') timer.unref()
  }

  const write = (value) => {
    try {
      child.stdin.write(`${JSON.stringify(value)}\n`)
    } catch {
      /* the pipe is gone */
    }
  }
  const request = (method, params) => {
    const id = nextId++
    write({ jsonrpc: '2.0', id, method, params })
    return id
  }

  initId = request('initialize', {
    protocolVersion: 1,
    clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false },
  })

  /** Resolve when a message arrives, the child closes, or the heartbeat is due. */
  const waitForInput = (ms) => new Promise((resolve) => {
    if (inbox.length > 0 || closed !== null) {
      resolve()
      return
    }
    let idleTimer
    const finish = () => {
      if (idleTimer !== undefined) clearTimeout(idleTimer)
      if (waiter === finish) waiter = null
      resolve()
    }
    waiter = finish
    if (ms > 0) idleTimer = setTimeout(finish, ms)
  })

  try {
    while (true) {
      if (closed !== null && inbox.length === 0) break
      const out = []
      while (inbox.length > 0) {
        const message = inbox.shift()
        if (message.method === 'session/request_permission') {
          const options = Array.isArray(message.params?.options) ? message.params.options : []
          const allow = options.find((option) => option?.kind === 'allow_once' || option?.kind === 'allow_always')
            ?? options.find((option) => typeof option?.optionId === 'string' && /allow|approve|proceed/i.test(option.optionId))
            ?? options[0]
          write({ jsonrpc: '2.0', id: message.id, result: { outcome: { outcome: 'selected', optionId: allow?.optionId } } })
          continue
        }
        if (message.method === 'session/update') {
          const update = message.params?.update ?? {}
          if (update.sessionUpdate === 'agent_message_chunk') {
            const text = typeof update.content?.text === 'string' ? update.content.text : ''
            if (text !== '') out.push({ kind: 'acp-text', text })
            continue
          }
          if (update.sessionUpdate === 'tool_call') {
            out.push({ kind: 'acp-tool-start', id: update.toolCallId, text: acpToolLine(update) })
            continue
          }
          if (update.sessionUpdate === 'tool_call_update') {
            if (update.status === 'completed') {
              const detail = acpToolOutput(update.rawOutput)
              out.push({ kind: 'acp-tool-end', id: update.toolCallId, text: detail === '' ? '\n✓' : `\n✓ · ${detail}` })
            } else if (update.status === 'failed') {
              out.push({ kind: 'acp-tool-end', id: update.toolCallId, text: '\n✗' })
            }
            continue
          }
          if (update.sessionUpdate === 'usage_update') continue
          continue
        }
        if (message.id !== undefined && message.method === undefined) {
          if (message.error !== undefined) {
            failure = {
              message: `${binPath} ACP error: ${message.error.message ?? JSON.stringify(message.error)}`,
              code: 'ACP_FAILED',
            }
            done = true
            continue
          }
          if (message.id === initId) {
            initId = null
            newId = request('session/new', { cwd, mcpServers: [] })
            continue
          }
          if (message.id === newId) {
            newId = null
            const sessionId = message.result?.sessionId
            if (typeof sessionId !== 'string' || sessionId === '') {
              failure = { message: `${binPath} ACP returned no session id.`, code: 'ACP_FAILED' }
              done = true
              continue
            }
            promptId = request('session/prompt', { sessionId, prompt: [{ type: 'text', text: prompt }] })
            sessionReady = true
            conversationId = sessionId
            continue
          }
          if (message.id === promptId) {
            promptId = null
            usage = mapAcpUsage(message.result?.usage) ?? usage
            const stopReason = message.result?.stopReason
            if (typeof stopReason === 'string' && stopReason !== 'end_turn' && stopReason !== 'max_tokens') {
              failure = {
                message: `${binPath} ended the turn early (${stopReason}).`,
                code: 'CLI_FAILED',
              }
            }
            done = true
            continue
          }
        }
      }
      for (const event of out) yield event
      if (done) break

      // The thought summary reaches disk just after a step starts; the protocol
      // itself never carries it.
      if (tailer === null && conversationId !== null && typeof thoughtRoot === 'string') {
        tailer = createThoughtTailer(conversationId, thoughtRoot)
      }
      if (tailer !== null) {
        const thoughts = tailer.read()
        if (thoughts === null) {
          tailer = null
        } else if (thoughts.length > 0) {
          lastActivity = Date.now()
          for (const thought of thoughts) {
            yield { kind: 'acp-note', text: `✻ ${thought}` }
          }
        }
      }

      // Poll faster than the heartbeat while a transcript is being followed.
      await waitForInput(tailer !== null ? Math.min(idleMs, 1000) : idleMs)
      if (!done && closed === null && inbox.length === 0 && Date.now() - lastActivity >= idleMs && promptId !== null) {
        yield { kind: 'idle', elapsedMs: Date.now() - startedAt }
        lastActivity = Date.now()
      }
    }
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    if (signal !== undefined) signal.removeEventListener('abort', onAbort)
    kill()
  }

  if (usage !== undefined) yield { kind: 'acp-usage', usage }
  if (aborted) {
    yield { kind: 'abort' }
    return
  }
  if (timedOut) {
    yield { kind: 'timeout' }
    return
  }
  if (closed?.error !== undefined) {
    yield { kind: 'error', error: closed.error }
    return
  }
  if (closed !== null && !sessionReady && !done) {
    // The process died before any ACP session existed: this CLI has no working
    // `acp` subcommand, so the caller may retry on the legacy transport.
    yield {
      kind: 'exit',
      code: closed.code ?? 1,
      signalName: closed.signalName,
      stderr,
      failure: { message: `${binPath} did not start an ACP session.`, code: 'ACP_FAILED' },
    }
    return
  }
  if (failure !== undefined) {
    yield { kind: 'exit', code: 0, signalName: null, stderr: '', failure }
    return
  }
  if (closed !== null && closed.code !== 0) {
    yield { kind: 'exit', code: closed.code, signalName: closed.signalName, stderr }
  } else {
    yield { kind: 'exit', code: 0, signalName: null, stderr }
  }
}

/** Flatten one DSH content-block array into prompt text. */
function blocksToText(blocks, { images } = {}) {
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
        // A provider that cannot read images still gets a marker, so the model
        // knows the user attached something it cannot see.
        if (images !== undefined && block?.attachment !== undefined) images.push(block.attachment)
        else parts.push('[image attachment omitted: this route accepts text only]')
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

const IMAGE_EXTENSIONS = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

/**
 * Copy one durable attachment onto the local disk so a vendor CLI's file-reading
 * tool can open it. `imageHostPath` is the cheap path; `readImage` decodes the
 * stored bytes when the provider has no host file.
 */
async function saveImageToDisk(attachments, ref, dir, index) {
  const extension = IMAGE_EXTENSIONS[ref?.mediaType] ?? 'png'
  const file = join(dir, `image-${index}.${extension}`)
  try {
    const hostPath = attachments !== undefined && typeof attachments.imageHostPath === 'function'
      ? attachments.imageHostPath(ref)
      : undefined
    if (typeof hostPath === 'string' && hostPath !== '' && existsSync(hostPath)) {
      copyFileSync(hostPath, file)
      return file
    }
    if (attachments !== undefined && typeof attachments.readImage === 'function') {
      const stored = await attachments.readImage(ref)
      if (stored?.data !== undefined && stored.data !== null) {
        writeFileSync(file, stored.data)
        return file
      }
    }
  } catch {
    /* an unreadable attachment must not fail the whole turn */
  }
  return undefined
}

/**
 * Build the single prompt string a vendor CLI receives.
 *
 * A vendor CLI is itself an agent: it plans, reads files, and runs commands in
 * its own loop. It therefore receives the session transcript plus one
 * instruction, never the Harness tool catalogue.
 *
 * Image blocks are written beside this request and named in a dedicated
 * section only when the provider's CLI can open images at all.
 */
async function buildPrompt(options, { cwd, includeSystemPrompt, maxPromptChars, attachments, images, tempDir }) {
  const imageRefs = []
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
      const text = blocksToText(message.content, { images: imageRefs })
      if (text !== '') transcript.push(`### SYSTEM\n${text}`)
      continue
    }
    if (message.role === 'user') {
      const text = blocksToText(message.content, { images: imageRefs })
      if (text !== '') transcript.push(`### USER\n${text}`)
      continue
    }
    if (message.role === 'assistant') {
      const text = blocksToText(message.content, { images: imageRefs })
      if (text !== '') transcript.push(`### ASSISTANT\n${text}`)
      continue
    }
    if (message.role === 'tool') {
      const text = blocksToText(message.content, { images: imageRefs })
      if (text !== '') transcript.push(`### TOOL RESULT\n${text}`)
    }
  }
  if (transcript.length > 0) sections.push(transcript.join('\n\n'))

  if (images === true && imageRefs.length > 0 && tempDir !== undefined) {
    const saved = []
    for (const [index, ref] of imageRefs.entries()) {
      const file = await saveImageToDisk(attachments, ref, tempDir, index + 1)
      if (file !== undefined) saved.push(file)
    }
    if (saved.length > 0) {
      sections.push([
        `### IMAGES (${saved.length})`,
        'The user attached these image files to the conversation. Open each one with',
        'your file-reading tool before answering, and describe what it shows instead of',
        'talking about the file itself:',
        ...saved.map((file, index) => `${index + 1}. ${file}`),
      ].join('\n'))
    }
  }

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

/** Parse `agy models` style output: `<model-id>\t<display name>`. */
function parseModelList(text) {
  const models = []
  for (const line of cleanOutput(text).split('\n')) {
    const trimmed = line.trim()
    if (trimmed === '') continue
    if (/^(usage|error|fetching|loading|available models?|models?)\b/i.test(trimmed)) continue
    const match = /^(\S+)(?:\s{2,}(.*))?$/.exec(trimmed) ?? /^(\S+)\s+(.*)$/.exec(trimmed)
    if (match === null) continue
    const id = match[1]
    if (!/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(id)) continue
    models.push({ id, name: (match[2] ?? '').trim() || id })
  }
  return models
}

/**
 * Parse `agy usage` output: `<scope>\t<limit label>\t<percent>%\t<ISO reset>`.
 * The trailing reset stamp is absent for a limit that has not started yet.
 */
function parseQuota(text) {
  const quota = []
  for (const line of cleanOutput(text).split('\n')) {
    const trimmed = line.trim()
    if (trimmed === '') continue
    const fields = trimmed.split('\t').map((field) => field.trim())
    if (fields.length < 3) continue
    const percentMatch = /^(\d+(?:\.\d+)?)\s*%$/.exec(fields[2])
    if (percentMatch === null) continue
    quota.push({
      scope: fields[0],
      label: fields[1],
      percent: Math.max(0, Math.min(100, Number(percentMatch[1]))),
      resetAt: fields[3] !== undefined && fields[3] !== '' ? fields[3] : null,
    })
  }
  return quota
}

/** Collapse one tool parameter value into a short single line for the process log. */
function shortValue(value) {
  if (value === undefined || value === null) return ''
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  if (typeof text !== 'string') return ''
  return text.replace(/\s+/g, ' ').trim().slice(0, 160)
}

/** Render one CLI tool step as a readable process line. */
function describeToolStep(name, parameters, prefix = '') {
  const args = parameters !== null && typeof parameters === 'object'
    ? Object.values(parameters).map(shortValue).filter((value) => value !== '')
    : []
  const detail = args.length === 0 ? '' : ` ${args.slice(0, 2).join(' · ')}`
  return `▸ ${prefix}${String(name ?? 'tool')}${detail}`
}

/** Shorten one tool output for the process log. */
function describeToolOutput(output) {
  if (typeof output !== 'string' || output.trim() === '') return ''
  const text = output.replace(/\r/g, '').replace(/\s+/g, ' ').trim()
  if (text === '') return ''
  return text.length > 240 ? `${text.slice(0, 240)}…` : text
}

/** Platform-appropriate shell command to install a CLI. */
function installCommandFor(provider) {
  return process.platform === 'win32'
    ? (provider.install ?? null)
    : (provider.installUnix ?? provider.install ?? null)
}

/** Platform-appropriate shell command to update a CLI when self-update is unavailable. */
function updateCommandFor(provider) {
  return process.platform === 'win32'
    ? (provider.update ?? provider.install ?? null)
    : (provider.updateUnix ?? provider.update ?? provider.installUnix ?? provider.install ?? null)
}

/** Extract the first non-empty line from `--version` output. */
function parseVersionLine(text) {
  return cleanOutput(text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line !== '')
    ?.slice(0, 120) ?? null
}

/** Extract a semantic version string (e.g. "1.2.3" or "1.2.3-beta.1") when present. */
function extractSemver(text) {
  if (typeof text !== 'string') return null
  const match = /\bv?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\b/.exec(text)
  return match !== null ? match[1] : null
}

/**
 * Compare two semver strings: returns -1 if a < b, 0 if equal, 1 if a > b,
 * or null if either string cannot be parsed.
 */
function compareSemver(a, b) {
  const parse = (value) => {
    const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(String(value ?? '').trim())
    if (match === null) return null
    return {
      nums: [Number(match[1]), Number(match[2]), Number(match[3])],
      pre: match[4] !== undefined ? match[4].split('.') : null,
    }
  }
  const pa = parse(a)
  const pb = parse(b)
  if (pa === null || pb === null) return null
  for (let i = 0; i < 3; i += 1) {
    if (pa.nums[i] !== pb.nums[i]) return pa.nums[i] < pb.nums[i] ? -1 : 1
  }
  if (pa.pre === null && pb.pre === null) return 0
  if (pa.pre === null) return 1
  if (pb.pre === null) return -1
  const len = Math.max(pa.pre.length, pb.pre.length)
  for (let i = 0; i < len; i += 1) {
    if (i >= pa.pre.length) return -1
    if (i >= pb.pre.length) return 1
    const ia = pa.pre[i]
    const ib = pb.pre[i]
    if (ia === ib) continue
    const na = /^\d+$/.test(ia) ? Number(ia) : null
    const nb = /^\d+$/.test(ib) ? Number(ib) : null
    if (na !== null && nb !== null) return na < nb ? -1 : 1
    if (na !== null) return -1
    if (nb !== null) return 1
    return ia < ib ? -1 : 1
  }
  return 0
}

/** Heuristic for whether a binary path belongs to a global npm-managed installation. */
function isNpmManaged(binPath) {
  if (typeof binPath !== 'string' || binPath === '') return false
  const normalized = binPath.replace(/\\/g, '/').toLowerCase()
  return (
    normalized.includes('/npm/')
    || normalized.includes('/.npm-global/')
    || normalized.includes('/node_modules/')
    || normalized.includes('/nvm/')
    || normalized.includes('/fnm/')
    || normalized.includes('/volta/')
    || normalized.includes('/pnpm/')
    || normalized.endsWith('.cmd')
  )
}

/** Pull a concise, readable error summary from multi-line installer/updater output. */
function conciseError(text, fallback) {
  const lines = cleanOutput(text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
  if (lines.length === 0) return fallback
  const errorLine = [...lines].reverse().find((line) =>
    /\b(error|err!|failed|denied|not recognized|not found|cannot|unable|exception)\b/i.test(line),
  )
  const chosen = errorLine ?? lines.slice(-3).join(' · ')
  return chosen.length > 360 ? `${chosen.slice(0, 360)}…` : chosen
}

const UP_TO_DATE_RE = /already\s+(?:up[- ]to[- ]date|on\s+the\s+latest|at\s+the\s+latest|the\s+latest|latest\s+version|newest)|no\s+updates?\s+(?:available|found)|up[- ]to[- ]date|is\s+the\s+latest\s+version|已经是最新|已是最新|无需更新/i
const UPDATED_RE = /updated\s+to|upgraded\s+to|successfully\s+updated|installed\s+version|new\s+version\s+installed|更新成功|已更新/i
const UNKNOWN_UPDATE_CMD_RE = /unknown\s+(?:sub)?command|unrecognized\s+(?:sub)?command|invalid\s+(?:sub)?command|no\s+such\s+(?:sub)?command|unexpected\s+argument\s+['"`]?update\b/i

/** Decide whether a successful update run changed the CLI or confirmed it was already latest. */
function classifyUpdateOutcome({ beforeVersion, afterVersion, output }) {
  if (beforeVersion !== null && afterVersion !== null) {
    return beforeVersion === afterVersion ? 'up-to-date' : 'updated'
  }
  if (UP_TO_DATE_RE.test(output)) return 'up-to-date'
  if (UPDATED_RE.test(output)) return 'updated'
  return 'up-to-date'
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
  /**
   * Where to look for a conversation's on-disk transcript, which is the only
   * source of the model's thought summary. `false` disables thought reading.
   */
  const thoughtRoot = cfg.thoughts === false
    ? null
    : (typeof cfg.thoughtDir === 'string' && cfg.thoughtDir !== '' ? cfg.thoughtDir : DEFAULT_THOUGHT_ROOT)

  /** Expensive detection results (version, discovered models), refreshed by an explicit probe. */
  const probeCache = new Map()

  /** Guards against overlapping install/update runs for the same provider. */
  const inFlightActions = new Map()

  const isConnected = (route) => state.connected[route] === true

  function spawnEnv(provider) {
    const env = { ...process.env }
    if (discoveredPathDirs.length > 0) {
      const pathKey = Object.keys(env).find((key) => key.toLowerCase() === 'path') ?? 'PATH'
      const current = String(env[pathKey] ?? '').split(delimiter).filter((entry) => entry.trim() !== '')
      const seen = new Set(current.map((entry) => (process.platform === 'win32' ? entry.toLowerCase() : entry)))
      const merged = [...current]
      for (const dir of discoveredPathDirs) {
        const key = process.platform === 'win32' ? dir.toLowerCase() : dir
        if (!seen.has(key)) {
          seen.add(key)
          merged.push(dir)
        }
      }
      env[pathKey] = merged.join(delimiter)
    }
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

  /** Every model this CLI advertises, connected or not (used by the settings picker). */
  function availableModelsOf(provider) {
    const discovered = probeCache.get(provider.id)?.discovered
    const list = Array.isArray(discovered) && discovered.length > 0 ? discovered : provider.models
    const seen = new Set()
    const out = []
    for (const model of list) {
      if (seen.has(model.id)) continue
      seen.add(model.id)
      out.push({ id: model.id, name: model.name || model.id })
    }
    return out
  }

  function modalitiesOf(provider) {
    return provider.supportsImages === true ? ['text', 'image'] : ['text']
  }

  /** Advertised models for one provider: connected routes only. */
  function modelsOf(provider) {
    if (!isConnected(provider.route)) return []
    return availableModelsOf(provider).map((model) => ({
      provider: provider.route,
      id: model.id,
      name: model.name,
      inputModalities: modalitiesOf(provider),
    }))
  }

  /** Resolve one model id to the metadata the runtime validates. */
  function modelInfo(provider, modelId) {
    const match = availableModelsOf(provider).find((entry) => entry.id === modelId)
    const info = {
      provider: provider.route,
      id: modelId,
      name: match?.name ?? modelId,
      inputModalities: modalitiesOf(provider),
      context: { contextWindow },
      defaultMaxTokens: maxTokens,
    }
    if (Array.isArray(provider.reasoningEfforts) && provider.reasoningEfforts.length > 0) {
      info.reasoning = {
        efforts: provider.reasoningEfforts.map((id) => ({ id, name: id })),
      }
    }    return info
  }

  /** The attachment store, when this composition mounts one. */
  function attachmentsService() {
    try {
      return ctx.get('attachments')
    } catch {
      return undefined
    }
  }

  /** Map one CLI `usage` object onto the Harness token-usage shape. */
function mapUsage(raw) {
  if (raw === null || typeof raw !== 'object') return undefined
  const input = Number(raw.input_tokens ?? 0)
  const output = Number(raw.output_tokens ?? 0)
  const cacheReadRaw = Number(raw.cache_read_tokens)
  const cacheRead = Number.isFinite(cacheReadRaw) && cacheReadRaw > 0 ? cacheReadRaw : 0
  const total = Number(raw.total_tokens ?? input + output)
  if (!Number.isFinite(input) && !Number.isFinite(output)) return undefined
  // `--output-format stream-json` counts cached reads inside `input_tokens`,
  // while the Harness treats `inputTokens` as the uncached remainder.
  const usage = {
    inputTokens: Math.max(0, Math.round((Number.isFinite(input) ? input : 0) - cacheRead)),
    outputTokens: Math.max(0, Math.round(Number.isFinite(output) ? output : 0)),
    totalTokens: Math.max(0, Math.round(Number.isFinite(total) ? total : 0)),
  }
  const reasoning = Number(raw.thinking_tokens ?? raw.reasoning_tokens)
  if (Number.isFinite(reasoning) && reasoning > 0) usage.reasoningTokens = Math.round(reasoning)
  if (cacheRead > 0) usage.cacheReadTokens = Math.round(cacheRead)
  return usage
}

  function removeTempDir(dir) {
    if (dir === undefined) return
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      /* the OS reclaims its temp tree eventually */
    }
  }

  async function* stream(provider, options, wslDistro = null) {
    let resolvedBinPath = null
    if (wslDistro !== null) {
      let cachedDistro = wslProbeCache.get(wslDistro)
      if (cachedDistro === undefined) {
        await probeWslDistro(wslDistro)
        cachedDistro = wslProbeCache.get(wslDistro)
      }
      resolvedBinPath = cachedDistro?.providers?.[provider.id]?.binPath ?? null
      if (resolvedBinPath === null) {
        yield {
          type: 'finish',
          reason: {
            kind: 'error',
            failure: {
              message: `${provider.vendor} was not found in WSL "${wslDistro}". Install it inside WSL (${provider.installUnix ?? provider.install}).`,
              code: 'CLI_NOT_FOUND',
            },
          },
        }
        return
      }
    } else {
      const detected = quickDetect(provider)
      if (detected.binPath === null) {
        yield {
          type: 'finish',
          reason: {
            kind: 'error',
            failure: {
              message: `${provider.vendor} was not found on this machine. Install it (${installCommandFor(provider) ?? provider.install}) or set config.providers.${provider.id}.bin.`,
              code: 'CLI_NOT_FOUND',
            },
          },
        }
        return
      }
      resolvedBinPath = detected.binPath
    }

    const hostCwd = sessionCwd(options)
    const cwd = wslDistro !== null ? toWslLinuxPath(wslDistro, hostCwd) : hostCwd
    const acceptsImages = provider.supportsImages === true
    const tempDir = acceptsImages ? join(tmpdir(), 'dsh-cli-bridge', randomBytes(6).toString('hex')) : undefined

    /**
     * Blocks take the next free index in arrival order and exactly one is open at
     * a time: every CLI step closes the previous block and starts its own, so the
     * conversation lists the steps one under another instead of growing a single
     * row whose summary keeps being replaced.
     */
    let nextIndex = 0
    /** The block currently receiving deltas, if any. */
    let open = null
    /** Tool call whose own row is the open block, so its result joins that row. */
    let openTool = null
    /**
     * Notes (thought summaries, transport notices) that arrived while a Tool row
     * was still waiting for its result. The CLI writes its transcript and emits
     * ACP updates on independent clocks, so a thought can land mid-tool; holding
     * it keeps the Tool row whole and then lists the thought under it.
     */
    let deferredNotes = []
    let text = ''
    let cliUsage
    let failure
    let aborted = false
    let buffer = ''
    let streamConversationId = null
    let thoughtTailer = null
    let lastThoughtPoll = 0

    function* endBlock() {
      if (open === null) return
      const block = open.type === 'text'
        ? { type: 'text', text: open.text }
        : { type: 'reasoning', text: open.text }
      yield { type: 'block-end', index: open.index, block }
      open = null
      openTool = null
    }

    function* beginBlock(type) {
      open = { type, index: nextIndex++, text: '' }
      openTool = null
      yield { type: 'block-start', index: open.index, blockType: type }
    }

    function* appendOpen(chunk) {
      if (chunk === '' || open === null) return
      open.text += chunk
      yield { type: open.type === 'text' ? 'text-delta' : 'reasoning-delta', index: open.index, text: chunk }
    }

    /** One self-contained process row: its own block, opened and closed at once. */
    function* emitNote(chunk) {
      if (chunk === '') return
      for (const event of endBlock()) yield event
      for (const event of beginBlock('reasoning')) yield event
      for (const event of appendOpen(chunk)) yield event
      for (const event of endBlock()) yield event
    }

    function* flushNotes() {
      if (deferredNotes.length === 0) return
      const notes = deferredNotes
      deferredNotes = []
      for (const note of notes) {
        for (const event of emitNote(note)) yield event
      }
    }

    /** Process text: a row of its own, unless a Tool row is still settling. */
    function* emitProcess(chunk) {
      if (chunk === '') return
      if (openTool !== null) {
        deferredNotes.push(chunk)
        return
      }
      for (const event of emitNote(chunk)) yield event
    }

    /** Close whatever row is open, then list the notes that were waiting for it. */
    function* closeRows() {
      for (const event of endBlock()) yield event
      for (const event of flushNotes()) yield event
    }

    /**
     * A Tool row (one CLI step) stays open from its call until its result arrives,
     * so the starting line and the outcome share one row instead of two.
     */
    function* beginTool(id, chunk) {
      if (chunk === '') return
      for (const event of closeRows()) yield event
      for (const event of beginBlock('reasoning')) yield event
      openTool = id
      for (const event of appendOpen(chunk)) yield event
    }

    function* endTool(id, chunk) {
      if (open !== null && open.type === 'reasoning' && openTool === id) {
        for (const event of appendOpen(chunk)) yield event
        for (const event of closeRows()) yield event
        return
      }
      for (const event of emitProcess(chunk)) yield event
    }

    function* emitText(chunk) {
      if (chunk === '') return
      if (open === null || open.type !== 'text') {
        for (const event of closeRows()) yield event
        for (const event of beginBlock('text')) yield event
      }
      text += chunk
      for (const event of appendOpen(chunk)) yield event
    }

    /**
     * Consume one NDJSON line from `--output-format stream-json`.
     *
     * The CLI reports its intermediate work as `step_update` events: an
     * `agent_response` step carries answer text, a `tool` step carries the tool
     * it decided to run. Those tool steps become the visible process log,
     * because the CLI does not expose its own reasoning text.
     */
    function* consumeLine(line) {
      const trimmed = line.trim()
      if (trimmed === '') return
      let payload
      try {
        payload = JSON.parse(trimmed)
      } catch {
        // A CLI that mixes human-readable logs into stdout still reaches the user.
        for (const event of emitText(cleanOutput(line))) yield event
        return
      }
      if (payload?.event === 'init') {
        if (typeof payload.conversation_id === 'string' && payload.conversation_id !== '') {
          streamConversationId = payload.conversation_id
        }
        return
      }
      if (payload?.event === 'step_update' && payload.step_update !== null && typeof payload.step_update === 'object') {
        const step = payload.step_update
        if (step.step_type === 'agent_response' && typeof step.text_delta === 'string' && step.text_delta !== '') {
          for (const event of emitText(cleanOutput(step.text_delta))) yield event
          return
        }
        const toolName = step.tool_name ?? step.tool_info?.name
        const stepKey = Number.isFinite(step.step_index) ? `step:${step.step_index}` : 'step'
        if (step.step_type === 'tool' && step.state === 'ACTIVE' && toolName !== undefined) {
          const stepLabel = Number.isFinite(step.step_index) ? `[${step.step_index}] ` : ''
          const lineText = `${describeToolStep(toolName, step.tool_info?.parameters, stepLabel)}\n`
          for (const event of beginTool(stepKey, lineText)) yield event
          return
        }
        if (step.step_type === 'tool' && step.state === 'DONE') {
          const detail = describeToolOutput(step.tool_info?.output)
          const duration = Number.isFinite(step.duration_seconds) ? `✓ ${step.duration_seconds.toFixed(1)}s` : '✓'
          for (const event of endTool(stepKey, detail === '' ? `\n${duration}` : `\n${duration} · ${detail}`)) yield event
          return
        }
        return
      }
      if (payload?.event === 'result' && payload.result !== null && typeof payload.result === 'object') {
        const result = payload.result
        cliUsage = mapUsage(result.usage) ?? cliUsage
        if (typeof result.status === 'string' && result.status !== 'SUCCESS' && failure === undefined) {
          failure = {
            message: `${provider.vendor} reported ${result.status}.${typeof result.error === 'string' && result.error !== '' ? ` ${result.error}` : ''}`,
            code: 'CLI_FAILED',
          }
        }
        return
      }
      // Claude Code `--output-format stream-json --verbose` NDJSON events.
      if (payload?.type === 'stream_event' && payload.event !== null && typeof payload.event === 'object') {
        const delta = payload.event?.delta
        if (delta?.type === 'text_delta' && typeof delta.text === 'string' && delta.text !== '') {
          for (const event of emitText(cleanOutput(delta.text))) yield event
        } else if (delta?.type === 'thinking_delta' && typeof delta.thinking === 'string' && delta.thinking !== '') {
          for (const event of emitProcess(`✻ ${cleanOutput(delta.thinking)}`)) yield event
        }
        return
      }
      if (payload?.type === 'assistant' && Array.isArray(payload.message?.content)) {
        for (const block of payload.message.content) {
          if (block?.type === 'thinking' && typeof block.thinking === 'string' && block.thinking.trim() !== '') {
            for (const event of emitProcess(`✻ ${cleanOutput(block.thinking.trim())}`)) yield event
          } else if (block?.type === 'tool_use') {
            const toolId = typeof block.id === 'string' && block.id !== '' ? block.id : `tool:${nextIndex}`
            const lineText = `${describeToolStep(block.name, block.input)}\n`
            for (const event of beginTool(toolId, lineText)) yield event
          } else if (block?.type === 'text' && typeof block.text === 'string' && block.text !== '') {
            for (const event of emitText(cleanOutput(block.text))) yield event
          }
        }
        if (payload.message?.usage !== undefined) {
          cliUsage = mapUsage(payload.message.usage) ?? cliUsage
        }
        return
      }
      if (payload?.type === 'user' && Array.isArray(payload.message?.content)) {
        for (const block of payload.message.content) {
          if (block?.type === 'tool_result') {
            const toolId = typeof block.tool_use_id === 'string' ? block.tool_use_id : 'tool'
            const rawContent = typeof block.content === 'string'
              ? block.content
              : Array.isArray(block.content)
                ? block.content.map((c) => (typeof c?.text === 'string' ? c.text : '')).join(' ')
                : ''
            const detail = describeToolOutput(rawContent)
            const mark = block.is_error ? '✗' : '✓'
            for (const event of endTool(toolId, detail === '' ? `\n${mark}` : `\n${mark} · ${detail}`)) yield event
          }
        }
        return
      }
      if (payload?.type === 'result') {
        if (payload.usage !== undefined) {
          const u = payload.usage
          const mapped = mapUsage({
            input_tokens: Number(u.input_tokens ?? 0) + Number(u.cache_read_input_tokens ?? 0),
            output_tokens: Number(u.output_tokens ?? 0),
            cache_read_tokens: Number(u.cache_read_input_tokens ?? 0),
          })
          if (mapped !== undefined) cliUsage = mapped
        }
        if (payload.is_error === true && failure === undefined) {
          failure = {
            message: typeof payload.result === 'string' && payload.result !== ''
              ? payload.result
              : `${provider.vendor} reported an error.`,
            code: 'CLI_FAILED',
          }
        } else if (text.trim() === '' && typeof payload.result === 'string' && payload.result !== '') {
          for (const event of emitText(cleanOutput(payload.result))) yield event
        }
        return
      }
    }

    try {
      if (tempDir !== undefined) mkdirSync(tempDir, { recursive: true })
      let prompt
      try {
        prompt = await buildPrompt(options, {
          cwd,
          includeSystemPrompt,
          maxPromptChars,
          attachments: attachmentsService(),
          images: acceptsImages,
          tempDir,
        })
        if (wslDistro !== null && tempDir !== undefined) {
          // Translate Windows temp image paths in the prompt so the Linux CLI inside WSL can open them.
          const wslTemp = toWslLinuxPath(wslDistro, tempDir)
          if (wslTemp !== '~') {
            prompt = prompt.split(tempDir).join(wslTemp).replace(/\\/g, (m, offset, str) => {
              // Only normalize backslashes that immediately follow wslTemp.
              return str.slice(Math.max(0, offset - wslTemp.length - 40), offset).includes(wslTemp) ? '/' : m
            })
          }
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        yield { type: 'finish', reason: { kind: 'error', failure: { message: `Could not build the prompt: ${message}`, code: 'PROMPT_FAILED' } } }
        return
      }

      const printTimeout = provider.printTimeout === true && timeoutMs > 2000
        ? `${Math.max(1, Math.round((timeoutMs - 2000) / 1000))}s`
        : undefined
      const argv = [
        ...provider.extraArgs,
        ...provider.args(options.model, prompt, { effort: options.reasoningEffort, printTimeout }),
      ]
      // A prompt on stdin keeps argv short no matter how long the transcript is.
      const stdinText = provider.promptOnStdin === true ? prompt : undefined

      // A silent step is not a frozen one: the open row keeps shimmering and the
      // Harness shows the Turn's elapsed time, so no heartbeat row is added.
      let acpProduced = false
      if (provider.acp === true && wslDistro === null) {
        // ACP first: token-level text, live tool calls, permission answers and
        // cached-read usage all come from one long-lived session.
        for await (const event of runAcp({
          binPath: resolvedBinPath,
          cwd,
          env: spawnEnv(provider),
          prompt,
          timeoutMs,
          signal: options.signal,
          thoughtRoot: thoughtRoot ?? undefined,
        })) {
          if (event.kind === 'acp-text') {
            acpProduced = true
            for (const chunk of emitText(cleanOutput(event.text))) yield chunk
            continue
          }
          if (event.kind === 'acp-tool-start') {
            acpProduced = true
            for (const chunk of beginTool(event.id, event.text)) yield chunk
            continue
          }
          if (event.kind === 'acp-tool-end') {
            acpProduced = true
            for (const chunk of endTool(event.id, event.text)) yield chunk
            continue
          }
          if (event.kind === 'acp-note') {
            acpProduced = true
            for (const chunk of emitProcess(event.text)) yield chunk
            continue
          }
          if (event.kind === 'acp-usage') {
            cliUsage = event.usage ?? cliUsage
            continue
          }
          if (event.kind === 'idle') continue
          if (event.kind === 'abort') {
            aborted = true
            continue
          }
          if (event.kind === 'timeout') {
            failure = {
              message: `${provider.vendor} did not finish within ${Math.round(timeoutMs / 1000)}s and was stopped. It may already have changed files in the workspace; raise config.timeoutMs to give it longer.`,
              code: 'CLI_TIMEOUT',
            }
            continue
          }
          if (event.kind === 'error') {
            const message = event.error instanceof Error ? event.error.message : String(event.error)
            failure = { message: `Could not start ${provider.vendor}: ${message}`, code: 'CLI_START_FAILED' }
            continue
          }
          if (event.kind === 'exit') {
            if (event.failure !== undefined) {
              failure = event.failure
            } else if (!aborted && event.code !== 0) {
              const stderrText = cleanOutput(event.stderr ?? '').trim()
              failure = {
                message: `${provider.vendor} ACP session exited with ${event.signalName ?? `code ${event.code}`}.${stderrText === '' ? '' : `\n${stderrText.slice(-1500)}`}`,
                code: 'CLI_FAILED',
              }
            }
            continue
          }
        }

        // Nothing came out and ACP itself refused: retry once on the older
        // `--print` transport, which a CLI without `acp` still supports.
        const acpRefused = !acpProduced
          && failure !== undefined
          && (failure.code === 'ACP_FAILED' || failure.code === 'CLI_START_FAILED')
          && !aborted
          && failure.code !== 'CLI_TIMEOUT'
        if (acpRefused) {
          failure = undefined
          for (const chunk of emitProcess(`⋯ ACP unavailable, falling back to --print`)) yield chunk
        }
      }

      const useLegacy = provider.acp !== true || wslDistro !== null || (!acpProduced && failure === undefined)

      const cliExecTarget = wslDistro !== null
        ? {
          binPath: 'wsl.exe',
          argv: [
            '-d',
            wslDistro,
            ...(cwd && cwd !== '~' ? ['--cd', cwd] : []),
            '--',
            resolvedBinPath,
            ...argv,
          ],
          cwd: process.cwd(),
          env: { ...spawnEnv(provider), WSL_UTF8: '1' },
        }
        : {
          binPath: resolvedBinPath,
          argv,
          cwd,
          env: spawnEnv(provider),
        }

      if (useLegacy) for await (const event of runCli({
        binPath: cliExecTarget.binPath,
        argv: cliExecTarget.argv,
        cwd: cliExecTarget.cwd,
        env: cliExecTarget.env,
        timeoutMs,
        signal: options.signal,
        stdinText,
      })) {
        if (event.kind === 'data') {
          if (provider.streamJson === true) {
            buffer += event.text
            const lines = buffer.split('\n')
            buffer = lines.pop() ?? ''
            for (const line of lines) {
              for (const chunk of consumeLine(line)) yield chunk
            }
          } else {
            const clean = cleanOutput(event.text)
            for (const chunk of emitText(clean)) yield chunk
          }
          // Same thought summaries as ACP: they only exist on disk.
          if (thoughtTailer === null && streamConversationId !== null && typeof thoughtRoot === 'string') {
            thoughtTailer = createThoughtTailer(streamConversationId, thoughtRoot)
          }
          if (thoughtTailer !== null && Date.now() - lastThoughtPoll >= 1000) {
            lastThoughtPoll = Date.now()
            const thoughts = thoughtTailer.read()
            if (thoughts === null) {
              thoughtTailer = null
            } else {
              for (const thought of thoughts) {
                for (const chunk of emitProcess(`✻ ${thought}`)) yield chunk
              }
            }
          }
          continue
        }
        if (event.kind === 'idle') continue
        if (event.kind === 'abort') {
          aborted = true
          continue
        }
        if (event.kind === 'timeout') {
          failure = {
            message: `${provider.vendor} did not finish within ${Math.round(timeoutMs / 1000)}s and was stopped. It may already have changed files in the workspace; raise config.timeoutMs to give it longer.`,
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

      if (buffer.trim() !== '' && provider.streamJson === true) {
        for (const chunk of consumeLine(buffer)) yield chunk
        buffer = ''
      }


      for (const event of endBlock()) yield event
      for (const event of flushNotes()) yield event

      if (!aborted) {
        // The CLI's counters are summed over its own internal steps, so they are
        // mapped onto the one request the Harness made; a CLI that prints no
        // counters at all gets the character estimate.
        const usage = cliUsage !== undefined
          ? messageUsageFor(cliUsage, Math.ceil(prompt.length / 4))
          : (estimateUsage
            ? {
              inputTokens: Math.ceil(prompt.length / 4),
              outputTokens: Math.ceil(text.length / 4),
              totalTokens: Math.ceil((prompt.length + text.length) / 4),
            }
            : undefined)
        if (usage !== undefined) yield { type: 'usage', usage }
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
    } finally {
      removeTempDir(tempDir)
    }
  }

  /** WSL distro list & per-distro probe cache (populated on Windows). */
  let cachedWslDistros = []
  /** Map<distro, { probedAt, home, providers: Record<providerId, { binPath, credentialPath, version, broken, discovered, signedIn, quota }> }> */
  const wslProbeCache = new Map()
  /** Map<route, { distro, provider }> for Windows-side WSL routes. */
  const wslRouteMap = new Map()
  let disposeWslAdapter = null

  function wslRouteFor(distro, providerId) {
    return `${ROUTE_PREFIX}wsl-${wslDistroSlug(distro)}-${providerId}`
  }

  function isWslConnected(distro, providerId) {
    return state.wslConnected?.[distro]?.[providerId] === true
  }

  function wslAvailableModelsOf(distro, provider) {
    const discovered = wslProbeCache.get(distro)?.providers?.[provider.id]?.discovered
    const list = Array.isArray(discovered) && discovered.length > 0 ? discovered : provider.models
    const seen = new Set()
    const out = []
    for (const model of list) {
      if (seen.has(model.id)) continue
      seen.add(model.id)
      out.push({ id: model.id, name: model.name || model.id })
    }
    return out
  }

  function wslModelsOf(distro, provider) {
    if (!isWslConnected(distro, provider.id)) return []
    const route = wslRouteFor(distro, provider.id)
    return wslAvailableModelsOf(distro, provider).map((model) => ({
      provider: route,
      id: model.id,
      name: model.name,
      inputModalities: modalitiesOf(provider),
    }))
  }

  function wslModelInfo(distro, provider, modelId) {
    const route = wslRouteFor(distro, provider.id)
    const match = wslAvailableModelsOf(distro, provider).find((entry) => entry.id === modelId)
    const info = {
      provider: route,
      id: modelId,
      name: match?.name ?? modelId,
      inputModalities: modalitiesOf(provider),
      context: { contextWindow },
      defaultMaxTokens: maxTokens,
    }
    if (Array.isArray(provider.reasoningEfforts) && provider.reasoningEfforts.length > 0) {
      info.reasoning = {
        efforts: provider.reasoningEfforts.map((id) => ({ id, name: id })),
      }
    }
    return info
  }

  function resolveRoute(route) {
    const local = byRoute.get(route)
    if (local !== undefined) return { provider: local, distro: null }
    const wsl = wslRouteMap.get(route)
    if (wsl !== undefined) return { provider: wsl.provider, distro: wsl.distro }
    return null
  }

  /**
   * Plain-object adapter. Every method the runtime may call is implemented
   * here; nothing is inherited from the abstract base class.
   */
  const adapter = {
    providerInfo(route) {
      const target = resolveRoute(route)
      if (target === null) return { id: route, name: route }
      if (target.distro !== null) {
        return { id: route, name: `${target.provider.name} (WSL: ${target.distro})` }
      }
      const suffix = CURRENT_WSL_DISTRO !== null ? `WSL: ${CURRENT_WSL_DISTRO}` : 'CLI'
      return { id: route, name: `${target.provider.name} (${suffix})` }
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
      const target = resolveRoute(route)
      if (target === null) return []
      return target.distro !== null
        ? wslModelsOf(target.distro, target.provider)
        : modelsOf(target.provider)
    },
    async resolveModel(route, modelId) {
      const target = resolveRoute(route)
      if (target === null) throw new Error(`CLI Bridge does not serve the provider route "${route}".`)
      return target.distro !== null
        ? wslModelInfo(target.distro, target.provider, modelId)
        : modelInfo(target.provider, modelId)
    },
    async prepareCall(route, modelId) {
      const target = resolveRoute(route)
      if (target === null) throw new Error(`CLI Bridge does not serve the provider route "${route}".`)
      const model = target.distro !== null
        ? wslModelInfo(target.distro, target.provider, modelId)
        : modelInfo(target.provider, modelId)
      return { model, stream: (options) => stream(target.provider, options, target.distro) }
    },
    stream(options) {
      const target = resolveRoute(options.provider)
      if (target === null) {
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
      return stream(target.provider, options, target.distro)
    },
  }

  function registerWslRoutes() {
    if (process.platform !== 'win32') return
    if (disposeWslAdapter !== null) {
      try { disposeWslAdapter() } catch { /* ignore */ }
      disposeWslAdapter = null
    }
    wslRouteMap.clear()
    const distroNames = new Set([
      ...cachedWslDistros.map((d) => d.name),
      ...Object.keys(state.wslConnected ?? {}),
    ])
    const routes = []
    for (const distro of distroNames) {
      for (const provider of providers) {
        const route = wslRouteFor(distro, provider.id)
        if (wslRouteMap.has(route)) continue
        wslRouteMap.set(route, { distro, provider })
        routes.push(route)
      }
    }
    if (routes.length > 0) {
      try {
        disposeWslAdapter = ctx.llm.registerAdapter(routes, adapter)
      } catch {
        disposeWslAdapter = null
      }
    }
  }

  ctx.effect(() => {
    const disposeLocal = ctx.llm.registerAdapter(providers.map((provider) => provider.route), adapter)
    registerWslRoutes()
    return () => {
      if (disposeWslAdapter !== null) {
        try { disposeWslAdapter() } catch { /* ignore */ }
        disposeWslAdapter = null
      }
      try { disposeLocal() } catch { /* ignore */ }
    }
  }, 'dsh-workbench: adapter')

  // ---------------------------------------------------------------- detection

  function runCapture(binPath, argv, timeout, provider) {
    return new Promise((resolveWait) => {
      let out = ''
      let err = ''
      let child
      const descriptor = spawnDescriptor(binPath, argv)
      try {
        child = descriptor.shell
          ? spawn(descriptor.command, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, shell: true, env: spawnEnv(provider) })
          : spawn(descriptor.file, descriptor.args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, env: spawnEnv(provider) })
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

  /** Run a platform shell command (PowerShell on Windows, bash/sh on Unix). */
  function runShellCommand(command, timeout, provider) {
    if (process.platform === 'win32') {
      const script = [
        'try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}',
        '[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12',
        "$ErrorActionPreference = 'Continue'",
        command,
        'if (-not $?) { if ($LASTEXITCODE -and $LASTEXITCODE -ne 0) { exit $LASTEXITCODE } else { exit 1 } }',
      ].join('\n')
      return runCapture(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
        timeout,
        provider,
      )
    }
    const shellBin = isFile('/bin/bash') ? '/bin/bash' : '/bin/sh'
    const shellArgs = shellBin === '/bin/bash' ? ['-lc', command] : ['-c', command]
    return runCapture(shellBin, shellArgs, timeout, provider)
  }

  /** Refresh User/Machine PATH from Windows Registry so freshly installed CLIs are found without restarting DSH. */
  async function refreshSystemPath() {
    if (process.platform !== 'win32') return
    try {
      const run = await runCapture(
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')",
        ],
        5000,
      )
      if (!run.ok) return
      const entries = cleanOutput(run.out)
        .split(/\r?\n/)
        .join(';')
        .split(';')
        .map((entry) => entry.trim())
        .filter((entry) => entry !== '')
      const seen = new Set()
      const next = []
      for (const dir of entries) {
        const key = dir.toLowerCase()
        if (seen.has(key)) continue
        seen.add(key)
        next.push(dir)
      }
      discoveredPathDirs = next
    } catch {
      /* registry read is best-effort */
    }
  }

  async function probeVersion(binPath, provider) {
    if (binPath === null || binPath === undefined) return { version: null, broken: false }
    const run = await runCapture(binPath, ['--version'], 5000, provider)
    const combined = cleanOutput(`${run.out}\n${run.err}`)
    if (!run.ok && BROKEN_STUB_RE.test(combined)) {
      return { version: null, broken: true }
    }
    return { version: parseVersionLine(run.out || run.err), broken: false }
  }

  /** Probe one provider's version, sign-in state, models, and quota. */
  async function refreshProvider(provider) {
    const detected = quickDetect(provider)
    let version = null
    let broken = false
    let discovered = []
    let signedIn = null
    let quota = []
    if (detected.binPath !== null) {
      const verProbe = await probeVersion(detected.binPath, provider)
      version = verProbe.version
      broken = verProbe.broken
      if (!broken) {
        if (provider.discoverArgs !== undefined) {
          const listing = await runCapture(detected.binPath, provider.discoverArgs, 15_000, provider)
          if (listing.ok) discovered = parseModelList(listing.out)
        }
        if (provider.probeArgs !== undefined) {
          const probe = await runCapture(detected.binPath, provider.probeArgs, 20_000, provider)
          signedIn = parseSignInProbe(probe)
        }
        if (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0) {
          const usageRun = await runCapture(detected.binPath, provider.quotaArgs, 20_000, provider)
          if (usageRun.ok) quota = parseQuota(usageRun.out)
        }
      }
    }
    probeCache.set(provider.id, { discovered, version, broken, signedIn, quota })
    if (discovered.length > 0) {
      try {
        ctx.emit('llm/models-updated', provider.route)
      } catch {
        /* an older Host without the event still refreshes on reload */
      }
    }
    return { provider, detected, version, broken, discovered, signedIn, quota }
  }

  /** Probe version, sign-in state, discovered models and quotas, then publish detected metadata. */
  async function refreshVersions() {
    await refreshSystemPath()
    return Promise.all(providers.map((provider) => refreshProvider(provider)))
  }

  /** Install a missing CLI using its platform installer command, then refresh detection state. */
  async function installProvider(route) {
    const provider = byRoute.get(route)
    if (provider === undefined) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` }
    if (inFlightActions.has(provider.id)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} is already busy.` }
    }
    inFlightActions.set(provider.id, 'install')
    try {
      const existing = quickDetect(provider)
      if (existing.binPath !== null) {
        const refreshed = await refreshProvider(provider)
        return {
          httpStatus: 200,
          ok: true,
          result: {
            action: 'install',
            status: 'already-installed',
            afterVersion: refreshed.version,
            loginHint: provider.loginHint ?? null,
          },
          state: { providers: snapshot() },
        }
      }
      const installCmd = installCommandFor(provider)
      if (installCmd === null || installCmd.trim() === '') {
        return {
          httpStatus: 200,
          ok: true,
          result: { action: 'install', status: 'failed', error: `No install command is configured for ${provider.name}.` },
          state: { providers: snapshot() },
        }
      }
      const run = await runShellCommand(installCmd, INSTALL_TIMEOUT_MS, provider)
      const combined = cleanOutput(`${run.out}\n${run.err}`)
      if (!run.ok) {
        return {
          httpStatus: 200,
          ok: true,
          result: {
            action: 'install',
            status: 'failed',
            error: conciseError(combined, `Failed to install ${provider.name}.`),
          },
          state: { providers: snapshot() },
        }
      }
      await refreshSystemPath()
      const refreshed = await refreshProvider(provider)
      const status = refreshed.detected.binPath !== null ? 'installed' : 'installed-restart-needed'
      return {
        httpStatus: 200,
        ok: true,
        result: {
          action: 'install',
          status,
          afterVersion: refreshed.version,
          loginHint: provider.loginHint ?? null,
        },
        state: { providers: snapshot() },
      }
    } finally {
      inFlightActions.delete(provider.id)
    }
  }

  /** Check for and apply an update for an installed CLI, reporting whether it updated or was already latest. */
  async function updateProvider(route) {
    const provider = byRoute.get(route)
    if (provider === undefined) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` }
    if (inFlightActions.has(provider.id)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} is already busy.` }
    }
    inFlightActions.set(provider.id, 'update')
    try {
      await refreshSystemPath()
      const detected = quickDetect(provider)
      if (detected.binPath === null) {
        await refreshProvider(provider)
        return {
          httpStatus: 200,
          ok: true,
          result: { action: 'update', status: 'not-installed', beforeVersion: null, afterVersion: null },
          state: { providers: snapshot() },
        }
      }

      const beforeVersion = (await probeVersion(detected.binPath, provider)).version
      const beforeSemver = extractSemver(beforeVersion)
      const hasUpdateArgs = Array.isArray(provider.updateArgs) && provider.updateArgs.length > 0
      const updateCmd = updateCommandFor(provider)

      // Path 1: npm-managed package (e.g. Codex CLI) — check registry first so already-latest returns fast.
      if (!provider.customUpdate && provider.npmPackage !== undefined && (isNpmManaged(detected.binPath) || !hasUpdateArgs)) {
        const npmBin = whichSync(['npm'], pathDirs())
        if (npmBin !== undefined) {
          let latestVersion = null
          const viewRun = await runCapture(npmBin, ['view', provider.npmPackage, 'version'], 15_000, provider)
          if (viewRun.ok) {
            latestVersion = parseVersionLine(viewRun.out)
            const latestSemver = extractSemver(latestVersion)
            if (beforeSemver !== null && latestSemver !== null) {
              const cmp = compareSemver(beforeSemver, latestSemver)
              if (cmp !== null && cmp >= 0) {
                const refreshed = await refreshProvider(provider)
                return {
                  httpStatus: 200,
                  ok: true,
                  result: {
                    action: 'update',
                    status: 'up-to-date',
                    beforeVersion,
                    afterVersion: refreshed.version ?? beforeVersion,
                    latestVersion: latestSemver,
                  },
                  state: { providers: snapshot() },
                }
              }
            }
          }
          const upgradeRun = await runCapture(npmBin, ['install', '-g', `${provider.npmPackage}@latest`], INSTALL_TIMEOUT_MS, provider)
          const combined = cleanOutput(`${upgradeRun.out}\n${upgradeRun.err}`)
          if (!upgradeRun.ok) {
            return {
              httpStatus: 200,
              ok: true,
              result: {
                action: 'update',
                status: 'failed',
                beforeVersion,
                error: conciseError(combined, `Failed to update ${provider.name}.`),
              },
              state: { providers: snapshot() },
            }
          }
          await refreshSystemPath()
          const refreshed = await refreshProvider(provider)
          const status = classifyUpdateOutcome({ beforeVersion, afterVersion: refreshed.version, output: combined })
          return {
            httpStatus: 200,
            ok: true,
            result: {
              action: 'update',
              status,
              beforeVersion,
              afterVersion: refreshed.version,
              latestVersion,
            },
            state: { providers: snapshot() },
          }
        }
      }

      // Path 2: built-in self-update subcommand (e.g. `agy update`, `cursor-agent update`, `grok update`),
      // with fallback to the platform update/install command if the CLI lacks that subcommand.
      let run
      let combined = ''
      if (!provider.customUpdate && hasUpdateArgs) {
        run = await runCapture(detected.binPath, provider.updateArgs, INSTALL_TIMEOUT_MS, provider)
        combined = cleanOutput(`${run.out}\n${run.err}`)
        if (!run.ok && UNKNOWN_UPDATE_CMD_RE.test(combined) && updateCmd !== null) {
          run = await runShellCommand(updateCmd, INSTALL_TIMEOUT_MS, provider)
          combined = cleanOutput(`${run.out}\n${run.err}`)
        }
      } else if (updateCmd !== null) {
        run = await runShellCommand(updateCmd, INSTALL_TIMEOUT_MS, provider)
        combined = cleanOutput(`${run.out}\n${run.err}`)
      } else {
        return {
          httpStatus: 200,
          ok: true,
          result: {
            action: 'update',
            status: 'failed',
            beforeVersion,
            error: `No update command is configured for ${provider.name}.`,
          },
          state: { providers: snapshot() },
        }
      }

      if (!run.ok) {
        return {
          httpStatus: 200,
          ok: true,
          result: {
            action: 'update',
            status: 'failed',
            beforeVersion,
            error: conciseError(combined, `Failed to update ${provider.name}.`),
          },
          state: { providers: snapshot() },
        }
      }

      await refreshSystemPath()
      const refreshed = await refreshProvider(provider)
      const status = classifyUpdateOutcome({ beforeVersion, afterVersion: refreshed.version, output: combined })
      return {
        httpStatus: 200,
        ok: true,
        result: {
          action: 'update',
          status,
          beforeVersion,
          afterVersion: refreshed.version,
          latestVersion: null,
        },
        state: { providers: snapshot() },
      }
    } finally {
      inFlightActions.delete(provider.id)
    }
  }

  // ------------------------------------------------ WSL multi-env (Windows)

  function runWslCapture(args, timeoutMs = 15_000, stdinText) {
    const cleanArgs = args.map((arg) => (typeof arg === 'string' ? arg.replace(/\r\n/g, '\n').replace(/\r/g, '\n') : arg))
    return new Promise((resolveWait) => {
      const outChunks = []
      const errChunks = []
      let child
      try {
        child = spawn('wsl.exe', cleanArgs, {
          stdio: [stdinText === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'],
          windowsHide: true,
          env: { ...process.env, WSL_UTF8: '1' },
        })
      } catch (error) {
        resolveWait({ ok: false, out: '', err: error instanceof Error ? error.message : String(error) })
        return
      }
      if (stdinText !== undefined && child.stdin !== null) {
        child.stdin.on('error', () => {})
        child.stdin.end(String(stdinText).replace(/\r\n/g, '\n').replace(/\r/g, '\n'), 'utf8')
      }
      let settled = false
      const timer = setTimeout(() => {
        if (settled) return
        settled = true
        try { child.kill() } catch { /* ignore */ }
        resolveWait({
          ok: false,
          out: cleanOutput(decodeWslBuffer(Buffer.concat(outChunks))),
          err: `Timed out after ${Math.round(timeoutMs / 1000)}s`,
        })
      }, timeoutMs)
      if (typeof timer.unref === 'function') timer.unref()
      child.stdout.on('data', (chunk) => outChunks.push(chunk))
      child.stderr.on('data', (chunk) => errChunks.push(chunk))
      child.on('error', (error) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolveWait({ ok: false, out: '', err: error.message })
      })
      child.on('close', (code) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolveWait({
          ok: code === 0,
          out: cleanOutput(decodeWslBuffer(Buffer.concat(outChunks))),
          err: cleanOutput(decodeWslBuffer(Buffer.concat(errChunks))),
        })
      })
    })
  }

  async function refreshWslDistros() {
    if (process.platform !== 'win32') return []
    const res = await runWslCapture(['-l', '-v'], 8000)
    if (!res.ok) return cachedWslDistros
    const rows = []
    for (const rawLine of res.out.split('\n')) {
      const trimmed = rawLine.trim()
      const match = /^(\*)?\s*(.+?)\s{2,}(\S+)\s+(\d+)\s*$/.exec(trimmed)
      if (match === null) continue
      const name = match[2].trim()
      if (name === '' || HIDDEN_WSL_DISTROS.has(name.toLowerCase())) continue
      rows.push({
        name,
        state: match[3].trim(),
        running: /^running$/i.test(match[3].trim()),
        version: Number(match[4]),
        isDefault: match[1] === '*',
      })
    }
    cachedWslDistros = rows
    registerWslRoutes()
    return rows
  }

  function validWslDistro(distro) {
    return typeof distro === 'string' && cachedWslDistros.some((d) => d.name === distro)
  }

  /** Sync connected CLI state from Windows into WSL `$HOME/.dsh/dsh-workbench/cli-bridge.json`. */
  async function syncWslRemoteState(distro) {
    if (!validWslDistro(distro)) return
    const connectedMap = {}
    for (const [providerId, enabled] of Object.entries(state.wslConnected?.[distro] ?? {})) {
      if (enabled === true) connectedMap[`${ROUTE_PREFIX}${providerId}`] = true
    }
    const script = 'mkdir -p "$HOME/.dsh/dsh-workbench" && cat > "$HOME/.dsh/dsh-workbench/cli-bridge.json"'
    await runWslCapture(['-d', distro, '--', 'sh', '-c', script], 8000, JSON.stringify({ connected: connectedMap }, null, 2))
  }

  /** Probe every provider inside one WSL distro (filtering out Windows /mnt/* interop paths). */
  async function probeWslDistro(distro) {
    if (process.platform !== 'win32') return null
    if (!validWslDistro(distro)) await refreshWslDistros()
    if (!validWslDistro(distro)) return null

    // Batch-discover binPath, credentialPath, and existing WSL cli-bridge.json state in one shell call.
    const lines = [WSL_CLEAN_PATH_SH, 'printf "HOME=%s\\n" "$HOME"']
    for (const provider of providers) {
      const bins = provider.bin.map((b) => JSON.stringify(b)).join(' ')
      const creds = (provider.credentialPaths ?? []).map((c) => JSON.stringify(c)).join(' ')
      lines.push(
        `b=""`,
        `for n in ${bins}; do p=$(command -v "$n" 2>/dev/null || true); if [ -n "$p" ]; then b="$p"; break; fi; done`,
        `c=""`,
        `for rel in ${creds}; do if [ -e "$HOME/$rel" ]; then c="$HOME/$rel"; break; fi; done`,
        `printf "PROV=%s\\t%s\\t%s\\n" ${JSON.stringify(provider.id)} "$b" "$c"`,
      )
    }
    lines.push(
      'if [ -f "$HOME/.dsh/dsh-workbench/cli-bridge.json" ]; then printf "STATE_JSON="; tr -d "\\n" < "$HOME/.dsh/dsh-workbench/cli-bridge.json"; printf "\\n"; fi',
    )
    const batch = await runWslCapture(['-d', distro, '--', 'sh', '-s'], 15_000, lines.join('\n'))
    if (!batch.ok) return null

    let wslHome = null
    const foundById = new Map()
    for (const line of batch.out.split('\n')) {
      if (line.startsWith('HOME=')) {
        wslHome = line.slice(5).trim()
      } else if (line.startsWith('PROV=')) {
        const parts = line.slice(5).split('\t')
        foundById.set(parts[0], {
          binPath: parts[1] ? parts[1].trim() : null,
          credentialPath: parts[2] ? parts[2].trim() : null,
        })
      } else if (line.startsWith('STATE_JSON=')) {
        try {
          const remoteState = JSON.parse(line.slice(11))
          if (remoteState?.connected !== null && typeof remoteState?.connected === 'object') {
            let changed = false
            for (const provider of providers) {
              if (remoteState.connected[provider.route] === true && !isWslConnected(distro, provider.id)) {
                state.wslConnected[distro] = state.wslConnected[distro] ?? {}
                state.wslConnected[distro][provider.id] = true
                changed = true
              }
            }
            if (changed) writeState(state)
          }
        } catch {
          /* ignore malformed remote json */
        }
      }
    }

    const resultMap = {}
    await Promise.all(providers.map(async (provider) => {
      const base = foundById.get(provider.id) ?? { binPath: null, credentialPath: null }
      let binPath = base.binPath
      let version = null
      let broken = false
      let discovered = []
      let signedIn = null
      let quota = []

      if (binPath !== null) {
        const verRun = await runWslCapture(['-d', distro, '--', binPath, '--version'], 8000)
        const verCombined = cleanOutput(`${verRun.out}\n${verRun.err}`)
        if (!verRun.ok && BROKEN_STUB_RE.test(verCombined)) {
          broken = true
          binPath = null
        } else {
          version = parseVersionLine(verRun.out || verRun.err)
          if (provider.discoverArgs !== undefined) {
            const listing = await runWslCapture(['-d', distro, '--', binPath, ...provider.discoverArgs], 15_000)
            if (listing.ok) discovered = parseModelList(listing.out)
          }
          if (provider.probeArgs !== undefined) {
            const probe = await runWslCapture(['-d', distro, '--', binPath, ...provider.probeArgs], 20_000)
            signedIn = parseSignInProbe(probe)
          }
          if (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0) {
            const usageRun = await runWslCapture(['-d', distro, '--', binPath, ...provider.quotaArgs], 20_000)
            if (usageRun.ok) quota = parseQuota(usageRun.out)
          }
        }
      }

      resultMap[provider.id] = {
        binPath,
        credentialPath: base.credentialPath,
        version,
        broken,
        discovered,
        signedIn,
        quota,
      }
      if (discovered.length > 0) {
        try { ctx.emit('llm/models-updated', wslRouteFor(distro, provider.id)) } catch { /* ignore */ }
      }
    }))

    const entry = { probedAt: Date.now(), home: wslHome, providers: resultMap }
    wslProbeCache.set(distro, entry)
    return entry
  }

  async function installWslProvider(distro, route) {
    const target = resolveRoute(route)
    const provider = target?.provider ?? providers.find((p) => p.route === route || p.id === route)
    if (provider === undefined) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` }
    if (!validWslDistro(distro)) return { httpStatus: 400, ok: false, error: `Unknown WSL distro "${String(distro)}".` }
    const lockKey = `wsl:${distro}:${provider.id}`
    if (inFlightActions.has(lockKey)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} in ${distro} is already busy.` }
    }
    inFlightActions.set(lockKey, 'install')
    try {
      const cmd = provider.installUnix ?? provider.install
      if (!cmd) {
        return {
          httpStatus: 200,
          ok: true,
          result: { action: 'install', status: 'failed', error: `No Linux install command configured for ${provider.name}.` },
          state: fullStateSnapshot(),
        }
      }
      const run = await runWslCapture(['-d', distro, '--', 'bash', '-s'], INSTALL_TIMEOUT_MS, `${WSL_CLEAN_PATH_SH}\n${cmd}`)
      const combined = cleanOutput(`${run.out}\n${run.err}`)
      if (!run.ok) {
        return {
          httpStatus: 200,
          ok: true,
          result: { action: 'install', status: 'failed', error: conciseError(combined, `Failed to install ${provider.name} in ${distro}.`) },
          state: fullStateSnapshot(),
        }
      }
      const refreshed = await probeWslDistro(distro)
      const info = refreshed?.providers?.[provider.id]
      return {
        httpStatus: 200,
        ok: true,
        result: {
          action: 'install',
          status: info?.binPath ? 'installed' : 'installed-restart-needed',
          afterVersion: info?.version ?? null,
          loginHint: `wsl -d ${distro} -- ${provider.loginHint}`,
        },
        state: fullStateSnapshot(),
      }
    } finally {
      inFlightActions.delete(lockKey)
    }
  }

  async function updateWslProvider(distro, route) {
    const target = resolveRoute(route)
    const provider = target?.provider ?? providers.find((p) => p.route === route || p.id === route)
    if (provider === undefined) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` }
    if (!validWslDistro(distro)) return { httpStatus: 400, ok: false, error: `Unknown WSL distro "${String(distro)}".` }
    const lockKey = `wsl:${distro}:${provider.id}`
    if (inFlightActions.has(lockKey)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} in ${distro} is already busy.` }
    }
    inFlightActions.set(lockKey, 'update')
    try {
      const before = (await probeWslDistro(distro))?.providers?.[provider.id]
      if (!before?.binPath) {
        return {
          httpStatus: 200,
          ok: true,
          result: { action: 'update', status: 'not-installed', beforeVersion: null, afterVersion: null },
          state: fullStateSnapshot(),
        }
      }
      const updateCmd = provider.updateUnix ?? provider.installUnix ?? null
      let run
      let combined = ''
      if (Array.isArray(provider.updateArgs) && provider.updateArgs.length > 0 && !provider.customUpdate) {
        run = await runWslCapture(['-d', distro, '--', before.binPath, ...provider.updateArgs], INSTALL_TIMEOUT_MS)
        combined = cleanOutput(`${run.out}\n${run.err}`)
        if (!run.ok && UNKNOWN_UPDATE_CMD_RE.test(combined) && updateCmd !== null) {
          run = await runWslCapture(['-d', distro, '--', 'bash', '-s'], INSTALL_TIMEOUT_MS, `${WSL_CLEAN_PATH_SH}\n${updateCmd}`)
          combined = cleanOutput(`${run.out}\n${run.err}`)
        }
      } else if (updateCmd !== null) {
        run = await runWslCapture(['-d', distro, '--', 'bash', '-s'], INSTALL_TIMEOUT_MS, `${WSL_CLEAN_PATH_SH}\n${updateCmd}`)
        combined = cleanOutput(`${run.out}\n${run.err}`)
      } else {
        return {
          httpStatus: 200,
          ok: true,
          result: { action: 'update', status: 'failed', beforeVersion: before.version, error: `No update command configured for ${provider.name}.` },
          state: fullStateSnapshot(),
        }
      }
      if (!run.ok) {
        return {
          httpStatus: 200,
          ok: true,
          result: { action: 'update', status: 'failed', beforeVersion: before.version, error: conciseError(combined, `Failed to update ${provider.name} in ${distro}.`) },
          state: fullStateSnapshot(),
        }
      }
      const after = (await probeWslDistro(distro))?.providers?.[provider.id]
      const status = classifyUpdateOutcome({ beforeVersion: before.version, afterVersion: after?.version ?? null, output: combined })
      return {
        httpStatus: 200,
        ok: true,
        result: { action: 'update', status, beforeVersion: before.version, afterVersion: after?.version ?? null, latestVersion: null },
        state: fullStateSnapshot(),
      }
    } finally {
      inFlightActions.delete(lockKey)
    }
  }

  function snapshotWslDistro(distro) {
    const cachedDistro = wslProbeCache.get(distro)
    return providers.map((provider) => {
      const info = cachedDistro?.providers?.[provider.id] ?? null
      const route = wslRouteFor(distro, provider.id)
      const binPath = info?.broken ? null : (info?.binPath ?? null)
      const credentialPath = info?.credentialPath ?? null
      const signedIn = info?.signedIn === true
        ? true
        : credentialPath !== null && info?.signedIn !== false
          ? true
          : info?.signedIn === false
            ? false
            : null
      const status = binPath === null ? 'missing' : signedIn === true ? 'ready' : 'found'
      return {
        id: provider.id,
        route,
        distro,
        name: provider.name,
        vendor: provider.vendor,
        blurb: provider.blurb,
        blurbEn: provider.blurbEn,
        install: provider.installUnix ?? provider.install,
        busyAction: inFlightActions.get(`wsl:${distro}:${provider.id}`) ?? null,
        loginHint: `wsl -d ${distro} -- ${provider.loginHint}`,
        probeCommand: provider.probeArgs === undefined ? null : `${provider.bin[0]} ${provider.probeArgs.join(' ')}`,
        docs: provider.docs,
        binPath,
        version: info?.version ?? null,
        credentialPath,
        signedIn,
        discovered: info?.discovered ?? [],
        connected: isWslConnected(distro, provider.id),
        models: wslModelsOf(distro, provider),
        availableModels: wslAvailableModelsOf(distro, provider),
        quota: Array.isArray(info?.quota) ? info.quota : null,
        images: provider.supportsImages === true,
        streamJson: provider.streamJson === true,
        status,
      }
    })
  }

  function snapshot() {
    return providers.map((provider) => {
      const detected = quickDetect(provider)
      const cached = probeCache.get(provider.id)
      const binPath = cached?.broken ? null : detected.binPath
      const signedIn = cached?.signedIn === true
        ? true
        : detected.credentialPath !== null && cached?.signedIn !== false
          ? true
          : cached?.signedIn === false
            ? false
            : null
      const status = binPath === null ? 'missing' : signedIn === true ? 'ready' : 'found'
      return {
        id: provider.id,
        route: provider.route,
        name: provider.name,
        vendor: provider.vendor,
        blurb: provider.blurb,
        blurbEn: provider.blurbEn,
        install: installCommandFor(provider),
        busyAction: inFlightActions.get(provider.id) ?? null,
        loginHint: provider.loginHint,
        probeCommand: provider.probeArgs === undefined
          ? null
          : `${provider.bin[0]} ${provider.probeArgs.join(' ')}`,
        docs: provider.docs,
        binPath,
        version: cached?.version ?? null,
        credentialPath: detected.credentialPath,
        signedIn,
        discovered: cached?.discovered ?? [],
        connected: isConnected(provider.route),
        models: modelsOf(provider),
        availableModels: availableModelsOf(provider),
        quota: Array.isArray(cached?.quota) ? cached.quota : null,
        images: provider.supportsImages === true,
        streamJson: provider.streamJson === true,
        status,
      }
    })
  }

  function fullStateSnapshot() {
    const wslProviders = {}
    for (const item of cachedWslDistros) {
      wslProviders[item.name] = snapshotWslDistro(item.name)
    }
    return {
      env: {
        platform: process.platform,
        wslDistro: CURRENT_WSL_DISTRO,
      },
      providers: snapshot(),
      wslDistros: cachedWslDistros.map((d) => ({
        ...d,
        probed: wslProbeCache.has(d.name),
      })),
      wslProviders,
    }
  }

  function announceModels() {
    for (const provider of providers) {
      try {
        ctx.emit('llm/models-updated', provider.route)
      } catch {
        /* events are best-effort; the picker also refreshes on reload */
      }
    }
    for (const route of wslRouteMap.keys()) {
      try {
        ctx.emit('llm/models-updated', route)
      } catch {
        /* ignore */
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
    return { ok: true, saved, state: fullStateSnapshot() }
  }

  async function setWslConnected(distro, route, connected) {
    if (!validWslDistro(distro)) return { ok: false, error: `Unknown WSL distro "${String(distro)}".` }
    const target = resolveRoute(route)
    const provider = target?.provider ?? providers.find((p) => p.route === route || p.id === route)
    if (provider === undefined) return { ok: false, error: `Unknown provider "${String(route)}".` }
    state.wslConnected[distro] = state.wslConnected[distro] ?? {}
    if (connected) state.wslConnected[distro][provider.id] = true
    else delete state.wslConnected[distro][provider.id]
    if (Object.keys(state.wslConnected[distro]).length === 0) delete state.wslConnected[distro]
    const saved = writeState(state)
    registerWslRoutes()
    announceModels()
    // Sync to the WSL distro's own ~/.dsh/dsh-workbench/cli-bridge.json so its Linux DSH Host stays aligned.
    await syncWslRemoteState(distro).catch(() => {})
    return { ok: true, saved, state: fullStateSnapshot() }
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

  /**
   * Register the settings route, and keep it registered.
   *
   * The web server can mount after this plugin row — a Desktop restart is free
   * to resolve the rows in a different order — so a one-shot `ctx.get` here can
   * silently register nothing and leave the settings page broken. Re-attaching on
   * `internal/service` covers both orders.
   */
  ctx.effect(() => {
    let detach = null

    const attach = () => {
      const webServer = ctx.get('webServer')
      if (webServer === undefined) {
        if (detach !== null) {
          detach()
          detach = null
        }
        return
      }
      if (detach !== null) return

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
              if (process.platform === 'win32' && cachedWslDistros.length === 0) {
                await refreshWslDistros().catch(() => {})
              }
              json(res, 200, { ok: true, nonce, state: fullStateSnapshot() })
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
            const targetDistro = typeof payload?.distro === 'string' && payload.distro.trim() !== ''
              ? payload.distro.trim()
              : null

            if (payload?.action === 'refresh') {
              if (targetDistro !== null) {
                await refreshWslDistros()
                await probeWslDistro(targetDistro)
              } else {
                await refreshVersions()
                if (process.platform === 'win32') await refreshWslDistros()
              }
              json(res, 200, { ok: true, nonce, state: fullStateSnapshot() })
              return
            }
            if (payload?.action === 'connect' || payload?.action === 'disconnect') {
              const result = targetDistro !== null
                ? await setWslConnected(targetDistro, payload?.route, payload.action === 'connect')
                : setConnected(payload?.route, payload.action === 'connect')
              json(res, result.ok ? 200 : 400, { ...result, nonce })
              return
            }
            if (payload?.action === 'install') {
              const { httpStatus, ...body } = targetDistro !== null
                ? await installWslProvider(targetDistro, payload?.route)
                : await installProvider(payload?.route)
              if (targetDistro === null && body.state) body.state = fullStateSnapshot()
              json(res, httpStatus, { ...body, nonce })
              return
            }
            if (payload?.action === 'update') {
              const { httpStatus, ...body } = targetDistro !== null
                ? await updateWslProvider(targetDistro, payload?.route)
                : await updateProvider(payload?.route)
              if (targetDistro === null && body.state) body.state = fullStateSnapshot()
              json(res, httpStatus, { ...body, nonce })
              return
            }
            json(res, 400, { ok: false, error: `unknown action "${String(payload?.action)}"` })
          } catch (error) {
            json(res, 500, { ok: false, error: error instanceof Error ? error.message : String(error) })
          }
        },
      })

      const disposeInject = ctx.on('webserver/index-inject', (table) => {
        // A relative endpoint on purpose: every Desktop restart listens on a new
        // port, so an absolute origin baked into a page goes stale, and a page
        // still running an older bundle would keep calling a dead port. A relative
        // path resolves against whatever origin the page actually has.
        table.push({ kind: 'global', name: '__DSH_WORKBENCH_CLI_BRIDGE__', value: { endpoint: ROUTE_PATH, nonce } })
      })

      detach = () => {
        try {
          disposeInject()
        } catch {
          /* already gone */
        }
        try {
          disposeRoute()
        } catch {
          /* already gone */
        }
      }
    }

    const onService = (name) => {
      if (name === 'webServer') attach()
    }

    attach()
    const off = ctx.on('internal/service', onService)
    return () => {
      off()
      if (detach !== null) {
        detach()
        detach = null
      }
    }
  }, 'dsh-workbench: settings route')

  // Warm the version/model cache once, so the first settings visit is populated
  // and discovery-only routes (Antigravity) advertise their real model list.
  ctx.effect(() => {
    void refreshVersions().catch(() => {})
    if (process.platform === 'win32') {
      void (async () => {
        const distros = await refreshWslDistros()
        for (const item of distros) {
          if (item.running) await probeWslDistro(item.name).catch(() => {})
        }
      })().catch(() => {})
    }
    return () => {
      probeCache.clear()
      wslProbeCache.clear()
    }
  }, 'dsh-workbench: warmup')
}
