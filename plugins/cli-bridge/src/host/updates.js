import { realpathSync } from 'node:fs'
import { WSL_CLEAN_PATH_SH } from '../../../../shared/wsl.js'
import { shSingleQuote } from './process.js'

export const CODEX_STORE_PACKAGE_ID = '9PLM9XGG6VKS'
export const CLAUDE_APT_UPDATE_COMMAND = 'sudo apt-get update && sudo apt-get install --only-upgrade claude-code'
const APT_AUTH_REQUIRED = 'APT requires administrator authentication.'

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
    && /\/\.local\/share\/codex\/(?:desktop-cli\/public\/)?runtime-[^/]+\/codex$/.test(binPath)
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
