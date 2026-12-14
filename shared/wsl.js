import { readFileSync } from 'node:fs'

export const DEFAULT_HIDDEN_WSL_DISTROS = [
  'docker-desktop',
  'docker-desktop-data',
  'rancher-desktop',
  'rancher-desktop-data',
]

export const HIDDEN_WSL_DISTROS = new Set(DEFAULT_HIDDEN_WSL_DISTROS)

/** Detect whether the current Host process itself is running inside Linux WSL. */
export function detectCurrentWslDistro() {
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

export function isWindowsInteropDir(dir) {
  return /^\/mnt\/[a-z](?:\/|$)/i.test(String(dir ?? ''))
}

export function wslDistroSlug(distro) {
  return String(distro ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'wsl'
}

/** Decode `wsl.exe` output safely regardless of UTF-8 vs UTF-16LE encoding. */
export function decodeWslBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length === 0) return ''
  let nulCount = 0
  const sampleLen = Math.min(buf.length, 256)
  for (let i = 0; i < sampleLen; i += 1) {
    if (buf[i] === 0) nulCount += 1
  }
  const text = nulCount > sampleLen / 6 ? buf.toString('utf16le') : buf.toString('utf8')
  return text.replace(/^\uFEFF/, '').replace(/\u0000/g, '')
}

/** Parse a Windows UNC WSL path into `{ distro, linuxPath }` or `null`. */
export function parseWslUncPath(rawPath) {
  if (typeof rawPath !== 'string' || rawPath.trim() === '') return null
  const normalized = rawPath.replace(/\//g, '\\')
  const match = /^\\\\wsl(?:\.localhost|\$)\\([^\\]+)(?:\\(.*))?$/i.exec(normalized)
  if (match === null) return null
  const distro = match[1]
  const rest = (match[2] ?? '').replace(/\\+/g, '/').replace(/^\/+|\/+$/g, '')
  return { distro, linuxPath: rest === '' ? '/' : `/${rest}` }
}

/** Convert a distro + POSIX path into the canonical Windows `\\wsl.localhost\<distro>\...` path. */
export function toWslUncPath(distro, linuxPath) {
  const clean = String(linuxPath ?? '/').replace(/\\/g, '/').replace(/\/+/g, '/')
  const trimmed = clean.replace(/^\/+|\/+$/g, '')
  if (trimmed === '') return `\\\\wsl.localhost\\${distro}\\`
  return `\\\\wsl.localhost\\${distro}\\${trimmed.split('/').join('\\')}`
}

/** Convert a Windows UNC WSL path or drive path to a POSIX path inside `distro`. */
export function toWslLinuxPath(distro, rawCwd) {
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

/** Convert a Windows drive path `D:\a\b` to its WSL mount `/mnt/d/a/b`, or `null`. */
export function toWslMountPath(winPath) {
  const normalized = String(winPath ?? '').replace(/\\/g, '/')
  const match = /^([A-Za-z]):\/(.*)$/.exec(normalized)
  if (match === null) return null
  return `/mnt/${match[1].toLowerCase()}/${match[2]}`
}

/** Strip ANSI escape sequences and carriage-return repaints from CLI output. */
export function cleanOutput(text) {
  return String(text ?? '')
    .replace(/\u001B\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
}

/** Read a JSON file safely, returning `undefined` for missing/malformed files. Tolerates UTF-8 BOM. */
export function readJson(path) {
  try {
    const raw = readFileSync(path, 'utf8')
    return JSON.parse(raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw)
  } catch {
    return undefined
  }
}

/**
 * Build a POSIX shell prologue executed inside WSL to assemble a clean Linux-only PATH
 * (filtering out Windows `/mnt/<drive>/...` interop entries so Linux probes and hosts
 * never accidentally invoke Windows `.exe` / `.cmd` shims).
 */
export function buildCleanWslPathSh(extraBins) {
  return `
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
_extra="${extraBins.join(':')}"
[ -d "$HOME/.local/share/codex/desktop-cli/public/current" ] && _extra="$_extra:$HOME/.local/share/codex/desktop-cli/public/current"
for _codex_rt in $(ls -1dt "$HOME"/.local/share/codex/desktop-cli/public/runtime-* "$HOME"/.local/share/codex/runtime-* 2>/dev/null); do
  [ -d "$_codex_rt" ] && _extra="$_extra:$_codex_rt"
done
for _nvm in $(ls -1dt "$HOME"/.nvm/versions/node/*/bin "$HOME"/.fnm/node-versions/*/installation/bin 2>/dev/null); do
  [ -d "$_nvm" ] && _extra="$_extra:$_nvm"
done
export PATH="$_extra:/usr/local/bin:/usr/bin:/bin:/snap/bin\${_clean:+:$_clean}"
`
}

export const WSL_CLEAN_PATH_SH = buildCleanWslPathSh([
  '$HOME/.local/bin',
  '$HOME/.npm-global/bin',
  '$HOME/.local/share/pnpm',
  '$HOME/.pnpm-global/bin',
  '$HOME/.bun/bin',
  '$HOME/.volta/bin',
  '$HOME/.cargo/bin',
  '$HOME/.grok/bin',
  '$HOME/.gemini/bin',
  '$HOME/.claude/local',
  '$HOME/.claude/bin',
  '$HOME/.opencode/bin',
  '$HOME/.asdf/shims',
  '$HOME/.local/share/mise/shims',
  '$HOME/.pyenv/shims',
  '$HOME/bin',
])

export const LINUX_CLEAN_PATH_SH = buildCleanWslPathSh([
  '$HOME/.dsh-wsl/node/bin',
  '$HOME/.dsh-wsl/runtime/node_modules/.bin',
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
