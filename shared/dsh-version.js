import { readFileSync as fsReadFileSync, realpathSync as fsRealpathSync } from 'node:fs'
import { dirname, join } from 'node:path'

export const DEFAULT_DSH_VERSION = 'auto'

/**
 * Legacy hardcoded defaults previously persisted into user state JSON files
 * when no explicit version pin was configured. Treated as `'auto'` on load so
 * existing installations automatically track the running Windows DSH version.
 */
export const LEGACY_DEFAULT_DSH_VERSIONS = new Set(['0.2.2-rc.5'])

const EXACT_SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/

const DSH_HOST_PACKAGE_NAMES = new Set([
  '@deepseek-ai/dsh',
  '@deepseek-ai/dsh-desktop-host',
  '@deepseek-ai/dsh-desktop-runtime',
])

export function normalizeDshVersion(value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (trimmed === '') return null
  const withoutV = /^v\d+\.\d+\.\d+/i.test(trimmed) ? trimmed.slice(1) : trimmed
  return withoutV
}

export function isExactDshVersion(value) {
  const normalized = normalizeDshVersion(value)
  return normalized !== null && EXACT_SEMVER_RE.test(normalized)
}

function parseSemver(value) {
  const normalized = normalizeDshVersion(value)
  if (normalized === null) return null
  const match = EXACT_SEMVER_RE.exec(normalized)
  if (match === null) return null
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ? match[4].split('.') : [],
  }
}

/**
 * Standard SemVer 2.0 comparison (`-1`, `0`, `1`), or `null` if either input is
 * not an exact semver string.
 */
export function compareDshVersions(a, b) {
  const pa = parseSemver(a)
  const pb = parseSemver(b)
  if (pa === null || pb === null) return null
  if (pa.major !== pb.major) return pa.major < pb.major ? -1 : 1
  if (pa.minor !== pb.minor) return pa.minor < pb.minor ? -1 : 1
  if (pa.patch !== pb.patch) return pa.patch < pb.patch ? -1 : 1

  const aPre = pa.prerelease
  const bPre = pb.prerelease
  if (aPre.length === 0 && bPre.length === 0) return 0
  if (aPre.length === 0) return 1
  if (bPre.length === 0) return -1

  const len = Math.max(aPre.length, bPre.length)
  for (let i = 0; i < len; i += 1) {
    if (i >= aPre.length) return -1
    if (i >= bPre.length) return 1
    const ai = aPre[i]
    const bi = bPre[i]
    if (ai === bi) continue
    const aNum = /^\d+$/.test(ai)
    const bNum = /^\d+$/.test(bi)
    if (aNum && bNum) return Number(ai) < Number(bi) ? -1 : 1
    if (aNum) return -1
    if (bNum) return 1
    return ai < bi ? -1 : 1
  }
  return 0
}

function readJsonSafe(filePath, readFileSync) {
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'))
  } catch {
    return null
  }
}

function versionFromPackageDir(dir, readFileSync) {
  const dshPkg = readJsonSafe(join(dir, 'node_modules', '@deepseek-ai', 'dsh', 'package.json'), readFileSync)
  if (dshPkg?.name === '@deepseek-ai/dsh' && isExactDshVersion(dshPkg.version)) {
    return normalizeDshVersion(dshPkg.version)
  }

  const pkg = readJsonSafe(join(dir, 'package.json'), readFileSync)
  if (pkg !== null && typeof pkg === 'object') {
    const depVer = pkg.dependencies?.['@deepseek-ai/dsh']
    if (isExactDshVersion(depVer)) return normalizeDshVersion(depVer)
    if (DSH_HOST_PACKAGE_NAMES.has(pkg.name) && isExactDshVersion(pkg.version)) {
      return normalizeDshVersion(pkg.version)
    }
  }

  const desktopRuntime = readJsonSafe(join(dir, 'desktop-runtime.json'), readFileSync)
  if (isExactDshVersion(desktopRuntime?.release?.version)) {
    return normalizeDshVersion(desktopRuntime.release.version)
  }

  return null
}

/**
 * Detect the version of the currently running DeepSeek Harness Host
 * (works under both the Electron Desktop Host and CLI `dsh` processes).
 */
export function detectHostDshVersion({
  argv = process.argv,
  env = process.env,
  readFileSync = fsReadFileSync,
  realpathSync = fsRealpathSync,
} = {}) {
  if (isExactDshVersion(env?.DSH_VERSION)) {
    return normalizeDshVersion(env.DSH_VERSION)
  }

  // 1. Electron Desktop Host passes the bundled `dsh` runtime dir as `process.argv[2]`.
  const runtimeDir = typeof argv?.[2] === 'string' && argv[2].trim() !== '' ? argv[2].trim() : null
  if (runtimeDir !== null && !runtimeDir.startsWith('-')) {
    const found = versionFromPackageDir(runtimeDir, readFileSync)
    if (found !== null) return found
  }

  // 2. Walk up from the entry script (`process.argv[1]`, and its realpath if symlinked).
  const entryCandidates = []
  const entry = typeof argv?.[1] === 'string' && argv[1].trim() !== '' ? argv[1].trim() : null
  if (entry !== null) {
    entryCandidates.push(entry)
    try {
      const real = realpathSync(entry)
      if (real && real !== entry) entryCandidates.push(real)
    } catch { /* ignore */ }
  }

  const visited = new Set()
  for (const candidate of entryCandidates) {
    let dir = dirname(candidate)
    for (let depth = 0; depth < 8 && dir && !visited.has(dir); depth += 1) {
      visited.add(dir)
      const found = versionFromPackageDir(dir, readFileSync)
      if (found !== null) return found
      const parent = dirname(dir)
      if (parent === dir) break
      dir = parent
    }
  }

  return null
}

/**
 * Resolve which `@deepseek-ai/dsh` version (or npm dist-tag) should be
 * installed/aligned in a Linux Guest Host.
 */
export function resolveTargetDshVersion({
  cfgDshVersion = null,
  stateDshVersion = null,
  hostDshVersion = null,
  fallback = 'latest',
} = {}) {
  const cfgNorm = normalizeDshVersion(cfgDshVersion)
  if (cfgNorm !== null && cfgNorm.toLowerCase() !== DEFAULT_DSH_VERSION) {
    return cfgNorm
  }

  const stateNorm = normalizeDshVersion(stateDshVersion)
  if (
    stateNorm !== null
    && stateNorm.toLowerCase() !== DEFAULT_DSH_VERSION
    && !LEGACY_DEFAULT_DSH_VERSIONS.has(stateNorm)
  ) {
    return stateNorm
  }

  const hostNorm = normalizeDshVersion(hostDshVersion)
  if (hostNorm !== null) return hostNorm

  return fallback
}

/**
 * Determine whether a deployed WSL/Linux DSH runtime should be updated to
 * align with `targetVersion`. Only exact semver targets trigger alignment so
 * ambiguous tags like `'latest'` never reinstall on every startup.
 */
export function needsDshVersionSync({ installedVersion, targetVersion, syncEnabled = true } = {}) {
  if (!syncEnabled) return false
  const target = normalizeDshVersion(targetVersion)
  if (target === null || !isExactDshVersion(target)) return false
  const installed = normalizeDshVersion(installedVersion)
  if (installed === null) return true
  return installed !== target
}
