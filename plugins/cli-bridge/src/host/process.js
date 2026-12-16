import { createInterface } from 'node:readline'
import { spawn } from 'node:child_process'
import { accessSync, constants, readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { cleanOutput, isWindowsInteropDir } from '../../../../shared/wsl.js'
import { CURRENT_WSL_DISTRO } from './constants.js'

export function isDefaultModel(model) {
  return model === undefined || model === null || model === '' || model === 'default'
}

export function isFile(path) {
  try {
    if (!statSync(path).isFile()) return false
    if (process.platform !== 'win32') accessSync(path, constants.X_OK)
    return true
  } catch {
    return false
  }
}

export function isAnyFile(path) {
  try {
    return statSync(path).isFile()
  } catch {
    return false
  }
}

export function isDir(path) {
  try {
    return statSync(path).isDirectory()
  } catch {
    return false
  }
}

/** Extra directories worth searching when a CLI is not on PATH (per-platform installers). */
export function extraBinDirs() {
  const home = homedir()
  const dirs = [
    join(home, '.local', 'bin'),
    join(home, '.cargo', 'bin'),
    join(home, '.npm-global', 'bin'),
    join(home, '.bun', 'bin'),
    join(home, '.volta', 'bin'),
    join(home, '.grok', 'bin'),
    join(home, '.gemini', 'bin'),
    join(home, 'bin'),
  ]
  if (process.platform === 'win32') {
    const local = process.env.LOCALAPPDATA ?? join(home, 'AppData', 'Local')
    const roaming = process.env.APPDATA ?? join(home, 'AppData', 'Roaming')
    dirs.push(
      join(roaming, 'npm'),
      join(local, 'Antigravity', 'bin'),
      join(local, 'Antigravity'),
      join(local, 'Programs', 'antigravity-cli'),
      join(local, 'Programs', 'Antigravity', 'bin'),
      join(local, 'Programs', 'codex'),
      join(local, 'Programs', 'grok-build'),
      join(local, 'grok-build'),
      join(local, 'grok'),
      join(local, 'Microsoft', 'WinGet', 'Links'),
    )
  } else {
    dirs.push(
      join(home, '.local', 'share', 'pnpm'),
      join(home, '.pnpm-global', 'bin'),
      join(home, '.claude', 'local'),
      join(home, '.claude', 'bin'),
      join(home, '.opencode', 'bin'),
      join(home, '.asdf', 'shims'),
      join(home, '.local', 'share', 'mise', 'shims'),
      join(home, '.pyenv', 'shims'),
    )
    // Include Codex Desktop WSL runtime directories (active `current` symlink first, then newest mtime).
    for (const codexRoot of [join(home, '.local', 'share', 'codex', 'desktop-cli', 'public'), join(home, '.local', 'share', 'codex')]) {
      const currentDir = join(codexRoot, 'current')
      if (isDir(currentDir)) dirs.push(currentDir)
      try {
        const runtimes = readdirSync(codexRoot)
          .filter((entry) => entry.startsWith('runtime-'))
          .map((entry) => {
            const full = join(codexRoot, entry)
            try {
              const st = statSync(full)
              return st.isDirectory() ? { full, mtimeMs: st.mtimeMs } : null
            } catch {
              return null
            }
          })
          .filter(Boolean)
          .sort((a, b) => b.mtimeMs - a.mtimeMs)
        for (const rt of runtimes) dirs.push(rt.full)
      } catch {
        /* codex desktop runtime not present */
      }
    }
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
    dirs.push('/usr/local/bin', '/opt/homebrew/bin', '/usr/bin', '/snap/bin')
  }
  return dirs
}

/** Resolve one command name against PATH plus the well-known installer directories. */
export function whichSync(names, searchDirs) {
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

export function pathDirs() {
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

export function setDiscoveredPathDirs(next) {
  discoveredPathDirs = Array.isArray(next) ? next : []
}

/**
 * Merge the directories discovered by a post-install PATH refresh into one
 * spawn environment, so a CLI installed during this session is callable
 * without restarting the Host.
 */
export function envWithDiscoveredPath(env) {
  if (discoveredPathDirs.length === 0) return env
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
  return env
}

export function psSingleQuote(value) {
  return `'${String(value ?? '').replace(/'/g, "''")}'`
}

export function shSingleQuote(value) {
  return `'${String(value ?? '').replace(/'/g, "'\\''")}'`
}

export function posixDirname(rawPath) {
  const normalized = String(rawPath ?? '').replace(/\/+$/, '')
  const idx = normalized.lastIndexOf('/')
  if (idx <= 0) return idx === 0 ? '/' : '.'
  return normalized.slice(0, idx)
}

export function sameArgs(a, b) {
  return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i])
}

export function displayLoginCommand(provider, distro = null, binPath = null) {
  const loginArgs = Array.isArray(provider.loginArgs) ? provider.loginArgs : []
  const trimmedBin = typeof binPath === 'string' ? binPath.trim() : ''
  const useExplicitBin = distro !== null
    && trimmedBin !== ''
    && !/^\/usr\/(?:local\/)?bin\/[^/]+$/.test(trimmedBin)
  const exe = useExplicitBin
    ? (/\s/.test(trimmedBin) ? shSingleQuote(trimmedBin) : trimmedBin)
    : provider.bin[0]
  const localCmd = loginArgs.length > 0
    ? `${exe} ${loginArgs.join(' ')}`
    : (useExplicitBin ? exe : (provider.loginHint || provider.bin[0]))
  return distro !== null ? `wsl -d ${distro} -- ${localCmd}` : localCmd
}


/** Build the spawn descriptor, routing Windows batch shims through cmd.exe. */
export function spawnDescriptor(binPath, argv) {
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
export async function* runCli({ binPath, argv, cwd, env, timeoutMs, signal, stdinText, approve, ask, protocol, idleMs = 15_000, controller = null }) {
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
      child.stdin.on('error', () => {})
      if (approve || protocol) child.stdin.write(stdinText, 'utf8')
      else child.stdin.end(stdinText, 'utf8')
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
  let finishTimer
  let finishedCleanly = false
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
  const enqueue = (chunk) => {
    pendingIdle = false
    armIdle()
    queue.push(chunk)
    wake()
  }
  const requests = new Map()
  if (protocol) {
    const scope = new AbortController()
    requests.set('protocol', scope)
    const send = (packet) => {
      if (!settled && !child.stdin.writableEnded) child.stdin.write(JSON.stringify(packet) + '\n')
    }
    const emit = (event) => enqueue(JSON.stringify(event) + '\n')
    createInterface({ input: child.stdout, crlfDelay: Infinity }).on('line', (line) => {
      let packet
      try { packet = JSON.parse(line) } catch { return }
      protocol.handle(packet, send, emit, scope.signal)
      if (protocol.done && !child.stdin.writableEnded) child.stdin.end()
    })
  } else if (!approve) child.stdout.on('data', enqueue)
  else {
    // Claude stream-json multiplexes permission requests and assistant events.
    // Keep stdin open until the terminal result, without blocking cancellation.
    createInterface({ input: child.stdout, crlfDelay: Infinity }).on('line', (line) => {
      let packet
      try { packet = JSON.parse(line) } catch { return enqueue(line + '\n') }
      const id = packet?.request_id
      if (packet?.type === 'control_cancel_request') {
        requests.get(id)?.abort()
        requests.delete(id)
        return
      }
      if (packet?.type === 'control_request' && id) {
        const req = packet.request
        const scope = new AbortController()
        requests.set(id, scope)
        const respond = (allowed, updatedInput = req?.input) => {
          if (scope.signal.aborted || settled || child.stdin.writableEnded) return
          requests.delete(id)
          const response = allowed === true ? { behavior: 'allow', updatedInput }
            : { behavior: 'deny', message: 'Permission not granted by DSH.' }
          child.stdin.write(JSON.stringify({ type: 'control_response', response: { subtype: 'success', request_id: id, response } }) + '\n')
        }
        if (req?.subtype !== 'can_use_tool') respond(false)
        else if (req.tool_name === 'AskUserQuestion') {
          const questions = req.input?.questions
          Promise.resolve().then(() => ask?.(questions, scope.signal)).then(values => {
            if (!values) return respond(false)
            const answers = Object.fromEntries(questions.map((q, i) => [q.question, values[i].join(', ')]))
            respond(true, { questions, answers })
          }).catch(() => respond(false))
        }
        else Promise.resolve().then(() => approve(req.tool_name, req.input, scope.signal)).then(respond, () => respond(false))
        return
      }
      if (packet?.type === 'result') child.stdin.end()
      enqueue(line + '\n')
    })
  }
  child.stderr.setEncoding('utf8')
  child.stderr.on('data', (chunk) => {
    stderr = (stderr + chunk).slice(-16_000)
  })

  let timer
  const settle = (next) => {
    if (settled) return
    settled = true
    for (const req of requests.values()) req.abort()
    requests.clear()
    outcome = next
    if (timer !== undefined) clearTimeout(timer)
    if (idleTimer !== undefined) clearTimeout(idleTimer)
    if (finishTimer !== undefined) clearTimeout(finishTimer)
    wake()
  }

  if (controller !== null && typeof controller === 'object') {
    /**
     * Some CLIs (e.g. Codex when an unreachable MCP server is configured) emit a
     * terminal JSON event (`turn.completed`) and then wait tens of seconds for
     * background MCP cleanup. Allowing a brief natural exit window before
     * terminating keeps turns snappy and avoids spurious non-zero exit errors.
     */
    controller.finishSoon = (graceMs = 1500) => {
      if (settled || finishedCleanly) return
      finishedCleanly = true
      finishTimer = setTimeout(() => {
        settle({ kind: 'exit', code: 0, signalName: null, stderr })
        try {
          child.kill()
        } catch {
          /* the child already exited */
        }
      }, graceMs)
      if (typeof finishTimer.unref === 'function') finishTimer.unref()
    }
  }

  child.on('error', (error) => settle({ kind: 'error', error }))
  child.on('close', (code, signalName) => settle({
    kind: 'exit',
    code: finishedCleanly ? 0 : code,
    signalName: finishedCleanly ? null : signalName,
    stderr,
  }))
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
    if (finishTimer !== undefined) clearTimeout(finishTimer)
    if (signal !== undefined) signal.removeEventListener('abort', onAbort)
    for (const req of requests.values()) req.abort()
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

/** Platform-appropriate shell command to install a CLI. */
export function installCommandFor(provider) {
  return process.platform === 'win32'
    ? (provider.install ?? null)
    : (provider.installUnix ?? provider.install ?? null)
}

/** Platform-appropriate shell command to update a CLI when self-update is unavailable. */
export function updateCommandFor(provider) {
  return process.platform === 'win32'
    ? (provider.update ?? provider.install ?? null)
    : (provider.updateUnix ?? provider.installUnix ?? null)
}

/** Extract the first non-empty line from `--version` output. */
export function parseVersionLine(text) {
  return cleanOutput(text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line !== '')
    ?.slice(0, 120) ?? null
}

/** Extract a semantic version string (e.g. "1.2.3" or "1.2.3-beta.1") when present. */
export function extractSemver(text) {
  if (typeof text !== 'string') return null
  const match = /\bv?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\b/.exec(text)
  return match !== null ? match[1] : null
}

/**
 * Compare two semver strings: returns -1 if a < b, 0 if equal, 1 if a > b,
 * or null if either string cannot be parsed.
 */
export function compareSemver(a, b) {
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

/** Windows npm puts a global package next to its command shim. */
export function isNpmManaged(binPath, npmPackage) {
  return /\.cmd$/i.test(binPath)
    && isAnyFile(join(dirname(binPath), 'node_modules', npmPackage, 'package.json'))
}

/** Pull a concise, readable error summary from multi-line installer/updater output. */
export function conciseError(text, fallback) {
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

export const UP_TO_DATE_RE = /already\s+(?:up[- ]to[- ]date|on\s+the\s+latest|at\s+the\s+latest|the\s+latest|latest\s+version|newest)|no\s+updates?\s+(?:available|found)|up[- ]to[- ]date|is\s+the\s+latest\s+version|已经是最新|已是最新|无需更新/i
export const UPDATED_RE = /updated\s+to|upgraded\s+to|successfully\s+updated|installed\s+version|new\s+version\s+installed|更新成功|已更新/i
export const UNKNOWN_UPDATE_CMD_RE = /unknown\s+(?:sub)?command|unrecognized\s+(?:sub)?command|invalid\s+(?:sub)?command|no\s+such\s+(?:sub)?command|unexpected\s+argument\s+['"`]?update\b/i

/** Decide whether a successful update run changed the CLI or confirmed it was already latest. */
export function classifyUpdateOutcome({ beforeVersion, afterVersion, output }) {
  if (beforeVersion !== null && afterVersion !== null) {
    return beforeVersion === afterVersion ? 'up-to-date' : 'updated'
  }
  if (UP_TO_DATE_RE.test(output)) return 'up-to-date'
  if (UPDATED_RE.test(output)) return 'updated'
  return 'up-to-date'
}
