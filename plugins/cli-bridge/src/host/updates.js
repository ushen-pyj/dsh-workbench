import { createHash, randomUUID } from 'node:crypto'
import { createWriteStream, mkdirSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { WSL_CLEAN_PATH_SH } from '../../../../shared/wsl.js'
import { shSingleQuote } from './process.js'

export const CODEX_STORE_PACKAGE_ID = '9PLM9XGG6VKS'
export const CODEX_RELEASES_BASE_URL = 'https://releases.openai.com/codex/releases'
export const CODEX_NPM_LATEST_URL = 'https://registry.npmjs.org/@openai/codex/latest'
const CODEX_RUNTIME_MAX_BYTES = 512 * 1024 * 1024
const CODEX_RELEASE_TIMEOUT_MS = 30_000
const CODEX_DOWNLOAD_TIMEOUT_MS = 5 * 60_000
const CODEX_VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/
export const CLAUDE_APT_UPDATE_COMMAND = 'sudo apt-get update && sudo apt-get install --only-upgrade claude-code'
const APT_AUTH_REQUIRED = 'APT requires administrator authentication.'
export const UPDATE_IN_PROGRESS_RE = /\bupdate\s+already\s+in\s+progress\b|\banother\s+update\s+(?:process\s+)?is\s+already\s+(?:running|active|in\s+progress)\b/i
export const UPDATE_IN_PROGRESS_RETRY_MS = 2500
export const UPDATE_IN_PROGRESS_MAX_WAIT_MS = 3 * 60_000

const defaultSleep = (ms) => new Promise((resolve) => {
  const timer = setTimeout(resolve, ms)
  if (typeof timer.unref === 'function') timer.unref()
})

export function isUpdateAlreadyInProgress(run) {
  if (run === null || run === undefined || run.ok) return false
  return UPDATE_IN_PROGRESS_RE.test(`${run.out ?? ''}\n${run.err ?? ''}`)
}

/**
 * Retry a CLI self-update when its own background auto-updater (e.g. `agy --bg-updater`)
 * currently holds the updater lock and causes `update` to exit immediately with
 * "update already in progress".
 */
export async function runUpdateWithBusyRetry(
  runOnce,
  {
    waitMs = UPDATE_IN_PROGRESS_RETRY_MS,
    maxWaitMs = UPDATE_IN_PROGRESS_MAX_WAIT_MS,
    sleep = defaultSleep,
    now = Date.now,
  } = {},
) {
  const startedAt = now()
  let waitedMs = 0
  let run = await runOnce()
  while (isUpdateAlreadyInProgress(run)) {
    const elapsed = Math.max(now() - startedAt, waitedMs)
    const remaining = maxWaitMs - elapsed
    if (remaining <= 0) {
      return { run, waited: waitedMs > 0, timedOutBusy: true }
    }
    const delay = Math.min(waitMs, remaining)
    await sleep(delay)
    waitedMs += delay
    run = await runOnce()
  }
  return { run, waited: waitedMs > 0, timedOutBusy: false }
}

export function needsClaudeAptAuthentication(run) {
  return run.code === 77 && run.err.includes(APT_AUTH_REQUIRED)
}

// APPINSTALLER_CLI_ERROR_UPDATE_NOT_APPLICABLE. Match the HRESULT independently of the Windows display language.
export function isWinGetUpToDate(code) {
  return code != null && (code >>> 0) === 0x8A15002B
}

export function isCodexStoreExecutable(provider, binPath) {
  return provider.id === 'codex'
    && /[\\/]WindowsApps[\\/]OpenAI\.Codex_[^\\/]+[\\/]app[\\/]resources[\\/]codex\.exe$/i.test(binPath)
}

export function winGetPackageId(provider, binPath) {
  const id = { codex: 'OpenAI.Codex', claude: 'Anthropic.ClaudeCode' }[provider.id]
  if (id === undefined) return null
  let resolved = binPath
  try { resolved = realpathSync(binPath) } catch { /* use the detected path */ }
  const normalized = resolved.replace(/\\/g, '/').toLowerCase()
  return normalized.includes(`/winget/packages/${id.toLowerCase()}_`) ? id : null
}

export function isCodexDesktopWslExecutable(provider, binPath) {
  return provider.id === 'codex'
    && /\/\.local\/share\/codex\/(?:desktop-cli\/public\/)?(?:current|runtime-[^/]+)\/codex$/.test(binPath)
}

export function codexLinuxTargetForArch(machine) {
  const normalized = String(machine ?? '').trim().toLowerCase()
  if (normalized === 'x86_64' || normalized === 'amd64') return 'x86_64-unknown-linux-musl'
  if (normalized === 'aarch64' || normalized === 'arm64') return 'aarch64-unknown-linux-musl'
  return null
}

export function resolveCodexReleaseAsset(releaseJson, version, target) {
  if (!CODEX_VERSION_RE.test(String(version ?? ''))) {
    throw new Error(`Invalid Codex version "${String(version ?? '')}".`)
  }
  const expectedTag = `rust-v${version}`
  const assetName = `codex-package-${target}.tar.gz`
  const expectedUrl = `${CODEX_RELEASES_BASE_URL}/${encodeURIComponent(version)}/${assetName}`
  if (releaseJson?.tag_name !== expectedTag) {
    throw new Error(`Unexpected Codex release tag "${String(releaseJson?.tag_name ?? '')}" (expected "${expectedTag}").`)
  }
  const asset = Array.isArray(releaseJson?.assets)
    ? releaseJson.assets.find((entry) => entry?.name === assetName)
    : null
  const digestMatch = typeof asset?.digest === 'string' ? /^sha256:([a-f0-9]{64})$/i.exec(asset.digest) : null
  if (asset?.browser_download_url !== expectedUrl || digestMatch === null) {
    throw new Error(`Release ${version} has no verified Linux package (${assetName}).`)
  }
  return { name: assetName, url: expectedUrl, sha256: digestMatch[1].toLowerCase() }
}

/**
 * Build the POSIX bash script that installs a verified `codex-package-<target>.tar.gz`
 * into `$HOME/.local/share/codex/desktop-cli/public/runtime-<id>` and atomically swaps `current`.
 * Mirrors Codex Desktop's own WSL runtime layout so both Codex Desktop and DSH share it seamlessly.
 */
export function codexDesktopWslInstallScript({
  archivePath,
  expectedVersion,
  runtimeId = randomUUID(),
  fromWindowsPath = false,
}) {
  const safeId = String(runtimeId).replace(/[^a-zA-Z0-9._-]/g, '') || randomUUID()
  const archiveExpr = fromWindowsPath
    ? `archive_file=$(wslpath -u ${shSingleQuote(archivePath)})`
    : `archive_file=${shSingleQuote(archivePath)}`
  return [
    'set -eu',
    archiveExpr,
    'install_root="$HOME/.local/share/codex/desktop-cli/public"',
    `install_dir="$install_root/runtime-${safeId}"`,
    `expected_ver=${shSingleQuote(expectedVersion)}`,
    'stage_dir=$(mktemp -d)',
    'trap \'rm -rf -- "$stage_dir" "$install_dir"\' EXIT',
    'tar -xzf "$archive_file" --no-same-owner -C "$stage_dir"',
    'if [ ! -f "$stage_dir/bin/codex" ] || [ -L "$stage_dir/bin/codex" ]; then',
    '  echo "Downloaded Codex archive is missing regular file bin/codex." >&2',
    '  exit 1',
    'fi',
    'mkdir -p -- "$install_root"',
    'mkdir -m 700 -- "$install_dir"',
    'mkdir -p -- "$install_dir/codex-resources"',
    'install_bin() {',
    '  if [ -f "$stage_dir/$1" ] && [ ! -L "$stage_dir/$1" ]; then',
    '    cp -- "$stage_dir/$1" "$install_dir/$2"',
    '    chmod 755 -- "$install_dir/$2"',
    '  fi',
    '}',
    'install_bin "bin/codex" "codex"',
    'install_bin "bin/codex-code-mode-host" "codex-code-mode-host"',
    'install_bin "bin/codex-exec-server" "codex-exec-server"',
    'install_bin "codex-resources/bwrap" "codex-resources/bwrap"',
    'install_bin "codex-path/rg" "rg"',
    'ver=$("$install_dir/codex" --version 2>&1)',
    'case "$ver" in',
    '  *"$expected_ver"*) ;;',
    '  *) echo "Installed Linux Codex version mismatch: $ver (expected $expected_ver)" >&2; exit 1 ;;',
    'esac',
    'ln -s -- "$install_dir" "$install_dir/current"',
    'mv -Tf -- "$install_dir/current" "$install_root/current"',
    'trap \'rm -rf -- "$stage_dir"\' EXIT',
    'printf \'%s\\n\' "$ver"',
  ].join('\n')
}

export async function downloadCodexLinuxRuntime(
  version,
  target,
  {
    fetchImpl = globalThis.fetch,
    tempDir = join(tmpdir(), 'dsh-cli-bridge', 'codex-runtime'),
    maxBytes = CODEX_RUNTIME_MAX_BYTES,
  } = {},
) {
  if (!CODEX_VERSION_RE.test(String(version ?? ''))) {
    throw new Error(`Invalid Codex version "${String(version ?? '')}".`)
  }
  const releaseUrl = `${CODEX_RELEASES_BASE_URL}/${encodeURIComponent(version)}/release.json`
  const metaRes = await fetchImpl(releaseUrl, {
    signal: AbortSignal.timeout(CODEX_RELEASE_TIMEOUT_MS),
    credentials: 'omit',
    redirect: 'error',
  })
  if (!metaRes.ok) {
    throw new Error(`Could not read Codex Linux release metadata (HTTP ${metaRes.status}).`)
  }
  const asset = resolveCodexReleaseAsset(await metaRes.json(), version, target)

  mkdirSync(tempDir, { recursive: true })
  const archivePath = join(tempDir, `codex-${version}-${randomUUID()}.tar.gz`)
  const cleanup = () => {
    try { rmSync(archivePath, { force: true }) } catch { /* ignore */ }
  }

  try {
    const dlSignal = AbortSignal.timeout(CODEX_DOWNLOAD_TIMEOUT_MS)
    const dlRes = await fetchImpl(asset.url, {
      signal: dlSignal,
      credentials: 'omit',
      redirect: 'error',
    })
    if (!dlRes.ok || dlRes.body === null || dlRes.body === undefined) {
      throw new Error(`Could not download Codex Linux runtime (HTTP ${dlRes.status}).`)
    }
    const hash = createHash('sha256')
    let totalBytes = 0
    const verifier = new Transform({
      transform(chunk, _enc, cb) {
        totalBytes += chunk.length
        if (totalBytes > maxBytes) {
          cb(new Error('Downloaded Codex Linux runtime exceeded maximum allowed size.'))
          return
        }
        hash.update(chunk)
        cb(null, chunk)
      },
    })
    const source = typeof dlRes.body.getReader === 'function'
      ? Readable.fromWeb(dlRes.body)
      : Readable.from(dlRes.body)
    await pipeline(source, verifier, createWriteStream(archivePath, { flags: 'wx', mode: 0o600 }), { signal: dlSignal })
    const actualSha = hash.digest('hex')
    if (actualSha !== asset.sha256) {
      throw new Error('Downloaded Codex Linux runtime failed SHA-256 verification.')
    }
    return { archivePath, sha256: actualSha, cleanup }
  } catch (error) {
    cleanup()
    throw error
  }
}

export async function fetchLatestCodexVersion({ fetchImpl = globalThis.fetch } = {}) {
  const res = await fetchImpl(CODEX_NPM_LATEST_URL, {
    signal: AbortSignal.timeout(CODEX_RELEASE_TIMEOUT_MS),
    credentials: 'omit',
  })
  if (!res.ok) {
    throw new Error(`Could not check latest Codex version (HTTP ${res.status}).`)
  }
  const data = await res.json()
  const version = typeof data?.version === 'string' ? data.version.trim() : ''
  if (!CODEX_VERSION_RE.test(version)) {
    throw new Error(`Unexpected latest Codex version "${version}".`)
  }
  return version
}

/**
 * Download and atomically install the official OpenAI Codex Desktop Linux runtime
 * for `version` inside the target Linux / WSL environment.
 */
export async function syncCodexDesktopRuntime({
  version,
  runLinux,
  fromWindowsPath = false,
  fetchImpl = globalThis.fetch,
  tempDir,
  runtimeId,
}) {
  const archRun = await runLinux('uname -m', 10_000)
  if (!archRun.ok) {
    return { ok: false, code: archRun.code ?? 1, out: archRun.out ?? '', err: archRun.err || 'Could not detect Linux architecture.' }
  }
  const machine = String(archRun.out ?? '').trim().split(/\s+/)[0] ?? ''
  const target = codexLinuxTargetForArch(machine)
  if (target === null) {
    return { ok: false, code: 1, out: '', err: `Unsupported Linux architecture for Codex Desktop runtime: ${machine || 'unknown'}` }
  }
  let download
  try {
    download = await downloadCodexLinuxRuntime(version, target, { fetchImpl, tempDir })
  } catch (error) {
    return { ok: false, code: 1, out: '', err: error instanceof Error ? error.message : String(error) }
  }
  try {
    const script = codexDesktopWslInstallScript({
      archivePath: download.archivePath,
      expectedVersion: version,
      runtimeId,
      fromWindowsPath,
    })
    return await runLinux(script, 120_000)
  } finally {
    download.cleanup()
  }
}

/** Run in the target Linux environment, using the selected CLI's Node installation when appropriate. */
export function linuxUpdateScript(provider, binPath, { wsl = false } = {}) {
  const updateArgs = provider.updateArgs ?? []
  const fallback = provider.updateUnix ?? provider.installUnix ?? null
  const script = [
    wsl ? WSL_CLEAN_PATH_SH : '',
    `bin_path=${shSingleQuote(binPath)}`,
    'PATH="${bin_path%/*}:$PATH"',
    'export PATH',
  ]
  if (provider.customUpdateUnix || updateArgs.length === 0) {
    return [...script, fallback ?? 'exit 1'].join('\n')
  }
  if (provider.id === 'claude') {
    script.push(
      'if command -v dpkg-query >/dev/null && command -v apt-get >/dev/null &&',
      '  dpkg-query -S -- "$bin_path" 2>/dev/null | grep -Fxq "claude-code: $bin_path"; then',
      '  if [ "$(id -u)" -eq 0 ]; then',
      '    apt-get update && exec apt-get install -y --only-upgrade claude-code',
      '  fi',
      '  if ! sudo -n true; then',
      `    echo "${APT_AUTH_REQUIRED} In this distro, run: ${CLAUDE_APT_UPDATE_COMMAND}" >&2`,
      '    exit 77',
      '  fi',
      '  sudo -n apt-get update && exec sudo -n apt-get install -y --only-upgrade claude-code',
      '  exit $?',
      'fi',
    )
  }
  if (provider.npmPackage !== undefined) {
    script.push(
      `package=${shSingleQuote(provider.npmPackage)}`,
      'if command -v npm >/dev/null && npm_root=$(npm root -g 2>/dev/null); then',
      '  target=$(readlink -f -- "$bin_path")',
      '  package_dir=$(readlink -f -- "$npm_root/$package")',
      '  if [ -n "$package_dir" ]; then',
      '    case "$target" in',
      '      "$package_dir"/*) exec npm install -g "${package}@latest" ;;',
      '    esac',
      '  fi',
      'fi',
    )
  }
  script.push(`exec "$bin_path" ${updateArgs.map(shSingleQuote).join(' ')}`)
  return script.join('\n')
}
