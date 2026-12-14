import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, posix, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { cleanOutput } from './wsl.js'

/** Detect whether the current Host process is running inside a Remote SSH Linux Guest. */
export function detectCurrentSshHost() {
  if (process.platform !== 'linux') return null
  const raw = process.env.DSH_WORKBENCH_SSH_HOST
  if (typeof raw === 'string' && raw.trim() !== '') return raw.trim()
  return null
}

/** Detect the human-friendly label for the current Remote SSH Linux Guest. */
export function detectCurrentSshHostLabel() {
  const host = detectCurrentSshHost()
  if (host === null) return null
  const label = process.env.DSH_WORKBENCH_SSH_HOST_LABEL
  if (typeof label === 'string' && label.trim() !== '') return label.trim()
  return host
}

/** Convert an SSH host id/alias into a safe lowercase slug. */
export function sshHostSlug(hostId) {
  return String(hostId ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'ssh'
}

/**
 * Build a POSIX shell prologue executed on a remote Linux host to assemble a
 * rich PATH containing our portable Node.js / DSH runtime plus common user tool
 * directories (nvm, fnm, volta, bun, cargo, claude, codex, etc.).
 */
export function buildRemoteLinuxPathSh(extraBins) {
  return `
_extra="${extraBins.join(':')}"
[ -d "$HOME/.local/share/codex/desktop-cli/public/current" ] && _extra="$_extra:$HOME/.local/share/codex/desktop-cli/public/current"
for _codex_rt in $(ls -1dt "$HOME"/.local/share/codex/desktop-cli/public/runtime-* "$HOME"/.local/share/codex/runtime-* 2>/dev/null); do
  [ -d "$_codex_rt" ] && _extra="$_extra:$_codex_rt"
done
for _nvm in $(ls -1dt "$HOME"/.nvm/versions/node/*/bin "$HOME"/.fnm/node-versions/*/installation/bin 2>/dev/null); do
  [ -d "$_nvm" ] && _extra="$_extra:$_nvm"
done
export PATH="$_extra:/usr/local/bin:/usr/bin:/bin:/snap/bin\${PATH:+:$PATH}"
`
}

export const SSH_CLEAN_PATH_SH = buildRemoteLinuxPathSh([
  '$HOME/.dsh-ssh/node/bin',
  '$HOME/.dsh-ssh/runtime/node_modules/.bin',
  '$HOME/.local/bin',
  '$HOME/.volta/bin',
  '$HOME/.bun/bin',
  '$HOME/.npm-global/bin',
  '$HOME/.local/share/pnpm',
  '$HOME/.pnpm-global/bin',
  '$HOME/.cargo/bin',
  '$HOME/.gemini/bin',
  '$HOME/.claude/local',
  '$HOME/.claude/bin',
  '$HOME/.cursor/bin',
  '$HOME/.grok/bin',
  '$HOME/.opencode/bin',
  '$HOME/.asdf/shims',
  '$HOME/.local/share/mise/shims',
  '$HOME/.pyenv/shims',
  '$HOME/bin',
])

/** Tokenize a line of SSH config or extra SSH arguments honoring single/double quotes. */
export function splitShellTokens(raw) {
  const text = String(raw ?? '').trim()
  if (text === '') return []
  const tokens = []
  let current = ''
  let quote = null
  let escaped = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (escaped) {
      current += ch
      escaped = false
      continue
    }
    if (ch === '\\' && quote !== "'") {
      escaped = true
      continue
    }
    if (quote !== null) {
      if (ch === quote) quote = null
      else current += ch
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    if (/\s/.test(ch)) {
      if (current !== '') {
        tokens.push(current)
        current = ''
      }
      continue
    }
    current += ch
  }
  if (current !== '') tokens.push(current)
  return tokens
}

function stripSshComment(line) {
  let quote = null
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (quote !== null) {
      if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    if (ch === '#') return line.slice(0, i)
  }
  return line
}

function splitConfigDirective(line) {
  const trimmed = stripSshComment(line).trim()
  if (trimmed === '') return null
  const match = /^([A-Za-z0-9_-]+)(?:\s*=\s*|\s+)(.*)$/.exec(trimmed)
  if (match === null) return null
  return { key: match[1].toLowerCase(), value: match[2].trim() }
}

function expandGlobFiles(pattern, baseDir) {
  const expanded = pattern.startsWith('~/')
    ? join(homedir(), pattern.slice(2))
    : (isAbsolute(pattern) ? pattern : resolve(baseDir, pattern))
  if (!/[*?]/.test(expanded)) {
    return existsSync(expanded) ? [expanded] : []
  }
  const dir = dirname(expanded)
  const filePattern = expanded.slice(dir.length + 1)
  if (!existsSync(dir)) return []
  const re = new RegExp(
    `^${filePattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`,
    process.platform === 'win32' ? 'i' : '',
  )
  try {
    return readdirSync(dir)
      .filter((name) => re.test(name))
      .sort()
      .map((name) => join(dir, name))
      .filter((full) => {
        try { return statSync(full).isFile() } catch { return false }
      })
  } catch {
    return []
  }
}

/**
 * Parse OpenSSH `~/.ssh/config` content into concrete host entries.
 * Ignores wildcard patterns (`*`, `?`) and negated patterns (`!host`), while
 * honoring `Include` directives with recursion guards.
 */
export function parseSshConfig(text, {
  baseDir = join(homedir(), '.ssh'),
  readFile = (filePath) => readFileSync(filePath, 'utf8'),
  resolveIncludes = true,
  _seen = new Set(),
  _depth = 0,
} = {}) {
  if (typeof text !== 'string' || text.trim() === '' || _depth > 6) return []
  const entriesByAlias = new Map()
  const order = []
  let activeAliases = []
  let inMatch = false

  const ensureEntry = (alias) => {
    let entry = entriesByAlias.get(alias)
    if (entry === undefined) {
      entry = {
        id: alias,
        label: alias,
        host: alias,
        port: 22,
        user: null,
        identityFile: null,
        proxyJump: null,
        extraArgs: '',
        source: 'ssh-config',
      }
      entriesByAlias.set(alias, entry)
      order.push(alias)
    }
    return entry
  }

  for (const rawLine of cleanOutput(text).split('\n')) {
    const directive = splitConfigDirective(rawLine)
    if (directive === null) continue
    const { key, value } = directive

    if (key === 'include') {
      if (!resolveIncludes) continue
      for (const token of splitShellTokens(value)) {
        for (const incPath of expandGlobFiles(token, baseDir)) {
          const canon = resolve(incPath)
          if (_seen.has(canon)) continue
          _seen.add(canon)
          try {
            const incText = readFile(canon)
            const nested = parseSshConfig(incText, {
              baseDir: dirname(canon),
              readFile,
              resolveIncludes,
              _seen,
              _depth: _depth + 1,
            })
            for (const item of nested) {
              if (!entriesByAlias.has(item.id)) {
                entriesByAlias.set(item.id, item)
                order.push(item.id)
              }
            }
          } catch {
            /* ignore unreadable included file */
          }
        }
      }
      continue
    }

    if (key === 'match') {
      inMatch = true
      activeAliases = []
      continue
    }

    if (key === 'host') {
      inMatch = false
      const patterns = splitShellTokens(value)
      activeAliases = []
      for (const pat of patterns) {
        if (pat === '' || pat.startsWith('!') || /[*?]/.test(pat)) continue
        ensureEntry(pat)
        activeAliases.push(pat)
      }
      continue
    }

    if (inMatch || activeAliases.length === 0) continue

    const firstToken = splitShellTokens(value)[0] ?? value.replace(/^["']|["']$/g, '')
    for (const alias of activeAliases) {
      const entry = entriesByAlias.get(alias)
      if (entry === undefined) continue
      if (key === 'hostname' && entry.host === alias && firstToken !== '') {
        entry.host = firstToken
      } else if (key === 'user' && entry.user === null && firstToken !== '') {
        entry.user = firstToken
      } else if (key === 'port' && entry.port === 22) {
        const parsedPort = Number(firstToken)
        if (Number.isInteger(parsedPort) && parsedPort >= 1 && parsedPort <= 65535) {
          entry.port = parsedPort
        }
      } else if (key === 'identityfile' && entry.identityFile === null && firstToken !== '') {
        entry.identityFile = firstToken
      } else if (key === 'proxyjump' && entry.proxyJump === null && value !== '') {
        entry.proxyJump = value.replace(/^["']|["']$/g, '')
      }
    }
  }

  return order.map((alias) => entriesByAlias.get(alias)).filter(Boolean)
}

/**
 * Parse a quick SSH target string such as:
 * - `ssh -p 2222 -i ~/.ssh/dev user@192.168.1.50`
 * - `user@dev.example.com:2222`
 * - `10.0.0.12`
 * - `my-gpu-box`
 */
export function parseSshTargetInput(rawInput) {
  const raw = String(rawInput ?? '').trim()
  if (raw === '') return null

  const tokens = splitShellTokens(raw)
  if (tokens.length === 0) return null

  let idx = 0
  if (tokens[0].toLowerCase() === 'ssh' || tokens[0].toLowerCase() === 'ssh.exe') {
    idx = 1
  }

  let host = ''
  let user = null
  let port = 22
  let identityFile = null
  let proxyJump = null
  const extraTokens = []

  for (let i = idx; i < tokens.length; i += 1) {
    const tok = tokens[i]
    if (tok === '-p' && i + 1 < tokens.length) {
      const p = Number(tokens[++i])
      if (Number.isInteger(p) && p >= 1 && p <= 65535) port = p
      continue
    }
    if (tok.startsWith('-p') && tok.length > 2) {
      const p = Number(tok.slice(2))
      if (Number.isInteger(p) && p >= 1 && p <= 65535) port = p
      continue
    }
    if (tok === '-l' && i + 1 < tokens.length) {
      user = tokens[++i] || null
      continue
    }
    if (tok === '-i' && i + 1 < tokens.length) {
      identityFile = tokens[++i] || null
      continue
    }
    if (tok === '-J' && i + 1 < tokens.length) {
      proxyJump = tokens[++i] || null
      continue
    }
    if (tok === '-o' && i + 1 < tokens.length) {
      extraTokens.push('-o', tokens[++i])
      continue
    }
    if (tok.startsWith('-')) {
      extraTokens.push(tok)
      continue
    }
    if (host === '') {
      host = tok
    }
  }

  if (host === '') return null

  // Handle optional `ssh://user@host:port`
  if (/^ssh:\/\//i.test(host)) {
    try {
      const parsed = new URL(host)
      if (parsed.username) user = decodeURIComponent(parsed.username)
      if (parsed.port) {
        const p = Number(parsed.port)
        if (Number.isInteger(p) && p >= 1 && p <= 65535) port = p
      }
      host = parsed.hostname
    } catch {
      /* keep raw */
    }
  } else {
    const atIdx = host.lastIndexOf('@')
    if (atIdx > 0) {
      if (user === null) user = host.slice(0, atIdx)
      host = host.slice(atIdx + 1)
    }
    // Handle `[ipv6]:port` or `hostname:port`
    const bracketMatch = /^\[([^\]]+)\]:(\d+)$/.exec(host)
    if (bracketMatch !== null) {
      host = bracketMatch[1]
      const p = Number(bracketMatch[2])
      if (Number.isInteger(p) && p >= 1 && p <= 65535) port = p
    } else {
      const colonIdx = host.indexOf(':')
      if (colonIdx > 0 && colonIdx === host.lastIndexOf(':')) {
        const maybePort = Number(host.slice(colonIdx + 1))
        if (Number.isInteger(maybePort) && maybePort >= 1 && maybePort <= 65535) {
          port = maybePort
          host = host.slice(0, colonIdx)
        }
      }
    }
  }

  host = host.trim()
  if (host === '') return null

  return {
    host,
    user: user && user.trim() !== '' ? user.trim() : null,
    port,
    identityFile: identityFile && identityFile.trim() !== '' ? identityFile.trim() : null,
    proxyJump: proxyJump && proxyJump.trim() !== '' ? proxyJump.trim() : null,
    extraArgs: extraTokens.join(' '),
  }
}

/**
 * Construct safe OpenSSH CLI arguments for one host descriptor.
 * When `hostSpec.source === 'ssh-config'`, delegates host/port/user/key resolution
 * to OpenSSH via its alias (`hostSpec.id`) while still applying non-interactive
 * keep-alive and optional local port forwarding flags.
 */
export function buildSshArgs(hostSpec, {
  strictHostKeyChecking = 'accept-new',
  forwardLocalPort = null,
  forwardRemotePort = null,
  batchMode = true,
  connectTimeout = 15,
  serverAliveInterval = 15,
  serverAliveCountMax = 3,
} = {}) {
  const args = ['-T']
  if (batchMode) args.push('-o', 'BatchMode=yes')
  if (strictHostKeyChecking === 'yes' || strictHostKeyChecking === 'no' || strictHostKeyChecking === 'accept-new') {
    args.push('-o', `StrictHostKeyChecking=${strictHostKeyChecking}`)
  }
  if (Number.isInteger(connectTimeout) && connectTimeout > 0) {
    args.push('-o', `ConnectTimeout=${connectTimeout}`)
  }
  if (Number.isInteger(serverAliveInterval) && serverAliveInterval > 0) {
    args.push('-o', `ServerAliveInterval=${serverAliveInterval}`)
    args.push('-o', `ServerAliveCountMax=${serverAliveCountMax}`)
  }
  if (Number.isInteger(forwardLocalPort) && Number.isInteger(forwardRemotePort)) {
    args.push('-o', 'ExitOnForwardFailure=yes')
    args.push('-L', `127.0.0.1:${forwardLocalPort}:127.0.0.1:${forwardRemotePort}`)
  }

  const isConfigAlias = hostSpec?.source === 'ssh-config'
  if (!isConfigAlias) {
    if (Number.isInteger(hostSpec?.port) && hostSpec.port > 0 && hostSpec.port !== 22) {
      args.push('-p', String(hostSpec.port))
    }
    if (typeof hostSpec?.identityFile === 'string' && hostSpec.identityFile.trim() !== '') {
      args.push('-i', hostSpec.identityFile.trim())
    }
    if (typeof hostSpec?.proxyJump === 'string' && hostSpec.proxyJump.trim() !== '') {
      args.push('-J', hostSpec.proxyJump.trim())
    }
  }

  if (typeof hostSpec?.extraArgs === 'string' && hostSpec.extraArgs.trim() !== '') {
    args.push(...splitShellTokens(hostSpec.extraArgs))
  }

  const target = isConfigAlias
    ? String(hostSpec.id)
    : (typeof hostSpec?.user === 'string' && hostSpec.user.trim() !== ''
      ? `${hostSpec.user.trim()}@${hostSpec.host}`
      : String(hostSpec?.host ?? hostSpec?.id ?? ''))

  args.push('--', target)
  return args
}

// ----------------------------------------------------- Pure-JS POSIX ustar .tar.gz builder

function writeOctal(buf, offset, length, value) {
  const str = Math.max(0, Math.floor(value)).toString(8)
  const padded = str.padStart(length - 1, '0').slice(-(length - 1))
  buf.write(padded, offset, length - 1, 'ascii')
  buf[offset + length - 1] = 0
}

function splitUstarName(relPath) {
  const bytes = Buffer.from(relPath, 'utf8')
  if (bytes.length <= 100) return { name: relPath, prefix: '' }
  const slash = relPath.lastIndexOf('/')
  if (slash > 0) {
    const prefix = relPath.slice(0, slash)
    const name = relPath.slice(slash + 1)
    if (Buffer.byteLength(prefix, 'utf8') <= 155 && Buffer.byteLength(name, 'utf8') <= 100) {
      return { name, prefix }
    }
  }
  throw new Error(`Tar path too long for ustar header: ${relPath}`)
}

function makeUstarHeader(relPath, { size, mode, mtime, typeflag }) {
  const header = Buffer.alloc(512, 0)
  const { name, prefix } = splitUstarName(relPath)
  header.write(name, 0, 100, 'utf8')
  writeOctal(header, 100, 8, mode)
  writeOctal(header, 108, 8, 0)
  writeOctal(header, 116, 8, 0)
  writeOctal(header, 124, 12, size)
  writeOctal(header, 136, 12, mtime)
  header.fill(0x20, 148, 156) // checksum placeholder spaces
  header.write(typeflag, 156, 1, 'ascii')
  header.write('ustar\0', 257, 6, 'ascii')
  header.write('00', 263, 2, 'ascii')
  if (prefix !== '') header.write(prefix, 345, 155, 'utf8')

  let sum = 0
  for (let i = 0; i < 512; i += 1) sum += header[i]
  const chk = sum.toString(8).padStart(6, '0')
  header.write(chk, 148, 6, 'ascii')
  header[154] = 0
  header[155] = 0x20
  return header
}

function collectTarFiles(rootDir, relEntries) {
  const collected = []
  const walk = (absPath, relPosix) => {
    const st = statSync(absPath)
    const mtime = Math.floor(st.mtimeMs / 1000)
    if (st.isDirectory()) {
      collected.push({ type: 'dir', rel: `${relPosix}/`, mode: 0o755, mtime })
      for (const name of readdirSync(absPath).sort()) {
        if (name === 'node_modules' || name === '.git') continue
        walk(join(absPath, name), posix.join(relPosix, name))
      }
      return
    }
    if (st.isFile()) {
      collected.push({
        type: 'file',
        rel: relPosix,
        mode: 0o644,
        mtime,
        data: readFileSync(absPath),
      })
    }
  }
  for (const entry of relEntries) {
    const abs = join(rootDir, entry)
    if (!existsSync(abs)) continue
    walk(abs, entry.replace(/\\/g, '/'))
  }
  return collected
}

/**
 * Package selected relative files/directories under `rootDir` into a gzipped
 * POSIX ustar archive Buffer in pure Node.js (zero external `tar`/`scp` deps).
 */
export function createTarGzBuffer(rootDir, entries) {
  const items = collectTarFiles(rootDir, entries)
  const chunks = []
  for (const item of items) {
    if (item.type === 'dir') {
      chunks.push(makeUstarHeader(item.rel, { size: 0, mode: item.mode, mtime: item.mtime, typeflag: '5' }))
      continue
    }
    chunks.push(makeUstarHeader(item.rel, { size: item.data.length, mode: item.mode, mtime: item.mtime, typeflag: '0' }))
    chunks.push(item.data)
    const rem = item.data.length % 512
    if (rem !== 0) chunks.push(Buffer.alloc(512 - rem, 0))
  }
  chunks.push(Buffer.alloc(1024, 0))
  return gzipSync(Buffer.concat(chunks))
}
