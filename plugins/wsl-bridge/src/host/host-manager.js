import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  detectHostDshVersion as defaultDetectHostDshVersion,
  needsDshVersionSync,
  resolveTargetDshVersion,
} from '../../../../shared/dsh-version.js'
import { cleanOutput, LINUX_CLEAN_PATH_SH, toWslMountPath } from '../../../../shared/wsl.js'
import { collectWindowsSettingsPayload } from './settings-sync.js'
import {
  buildGuestProxyPath,
  CLI_BRIDGE_DIR,
  DEFAULT_NODE_VERSION,
  DEFAULT_PORT_BASE,
  defaultColorForDistro,
  DSH_HOME,
  MAX_LOG_LINES,
  normalizeCachedWorkspace,
  normalizeHexColor,
  normalizeLinuxPath,
  PLUGIN_DIR,
  resolveColor,
  ROUTE_PATH,
  workspaceTitleFromPath,
  writeState,
} from './state.js'
import {
  exchangeLaunchCookie,
  extractAuthenticatedUrl,
  findFreePort,
  nodeSupportsDsh,
  parseDistroList,
  postLoopbackJson,
  probeHttp,
  runWsl,
} from './wsl-exec.js'

export function createHostManager({ ctx = null, cfg, state, isWindowsController, isGuest, guestDistro, deps = {} }) {
  const runWslImpl = deps.runWsl ?? runWsl
  const findFreePortImpl = deps.findFreePort ?? findFreePort
  const probeHttpImpl = deps.probeHttp ?? probeHttp
  const exchangeLaunchCookieImpl = deps.exchangeLaunchCookie ?? exchangeLaunchCookie
  const postLoopbackJsonImpl = deps.postLoopbackJson ?? postLoopbackJson
  const spawnImpl = deps.spawn ?? spawn
  const writeStateImpl = deps.writeState ?? writeState
  const detectHostDshVersionImpl = deps.detectHostDshVersion ?? defaultDetectHostDshVersion
  const hostDshVersion = isWindowsController
    ? (deps.hostDshVersion !== undefined ? deps.hostDshVersion : detectHostDshVersionImpl())
    : null

  let cachedDistros = []
  const probeByDistro = new Map()
  const hostsByDistro = new Map()
  const setupInFlight = new Map()
  const startInFlight = new Map()
  const hostChangeListeners = new Set()

  function getTargetDshVersion() {
    return resolveTargetDshVersion({
      cfgDshVersion: cfg?.dshVersion,
      stateDshVersion: state.dshVersion,
      hostDshVersion,
      fallback: 'latest',
    })
  }

  function isDistroDshOutdated(probe) {
    if (!probe?.dshReady) return false
    return needsDshVersionSync({
      installedVersion: probe.dshVersion,
      targetVersion: getTargetDshVersion(),
      syncEnabled: true,
    })
  }

  function shouldAutoSyncDsh(probe) {
    if (!probe?.dshReady) return false
    return needsDshVersionSync({
      installedVersion: probe.dshVersion,
      targetVersion: getTargetDshVersion(),
      syncEnabled: state.syncDshVersion !== false,
    })
  }

  function onHostChange(listener) {
    if (typeof listener !== 'function') return () => {}
    hostChangeListeners.add(listener)
    return () => { hostChangeListeners.delete(listener) }
  }

  function notifyHostChange(distro, running) {
    for (const listener of hostChangeListeners) {
      try { listener(distro, running) } catch { /* ignore */ }
    }
  }

  function getOrCreateHostEntry(distro) {
    let entry = hostsByDistro.get(distro)
    if (entry === undefined) {
      entry = {
        status: 'stopped', // 'stopped' | 'deploying' | 'updating' | 'starting' | 'running' | 'error'
        port: null,
        url: null,
        authUrl: null,
        authCookie: null,
        pid: null,
        token: null,
        child: null,
        startedAt: null,
        lastActivityAt: null,
        hasRunningSessions: false,
        lastError: null,
        logs: [],
      }
      hostsByDistro.set(distro, entry)
    }
    return entry
  }

  function appendLog(distro, line) {
    const entry = getOrCreateHostEntry(distro)
    const clean = cleanOutput(line)
      .replace(/(\btoken=)[A-Za-z0-9_-]+/gi, '$1***')
      .replace(/\n+$/, '')
    if (clean === '') return
    const stamp = new Date().toISOString().slice(11, 19)
    for (const part of clean.split('\n')) {
      entry.logs.push(`[${stamp}] ${part}`)
    }
    if (entry.logs.length > MAX_LOG_LINES) {
      entry.logs.splice(0, entry.logs.length - MAX_LOG_LINES)
    }
  }

  function isHostRunning(distro) {
    const host = hostsByDistro.get(distro)
    return host !== undefined && host.status === 'running' && Number.isInteger(host.port) && host.token !== null
  }

  function touchActivity(distro, hasRunningSessions) {
    const host = hostsByDistro.get(distro)
    if (host === undefined) return
    host.lastActivityAt = Date.now()
    if (typeof hasRunningSessions === 'boolean') {
      host.hasRunningSessions = hasRunningSessions
    }
  }

  async function callGuest(distro, payload, timeoutMs = 10_000, { allowStarting = false } = {}) {
    const host = hostsByDistro.get(distro)
    const statusOk = host !== undefined && (host.status === 'running' || (allowStarting && host.status === 'starting'))
    if (!statusOk || !Number.isInteger(host.port) || host.token === null) {
      return { ok: false, skipped: true, status: 0, body: null }
    }
    touchActivity(distro)
    const headers = { 'x-dsh-workbench-wsl-token': host.token }
    if (typeof host.authCookie === 'string' && host.authCookie !== '') {
      headers.cookie = host.authCookie
    }
    return postLoopbackJsonImpl(
      host.port,
      ROUTE_PATH,
      payload,
      headers,
      timeoutMs,
    )
  }

  /** Push Windows DSH settings (theme, locale, chat display, permissions, default model, etc.) into a WSL Host. */
  async function syncDshSettingsToGuest(distro, { allowStarting = false } = {}) {
    if (!isWindowsController || state.syncDshSettings === false) {
      return { ok: true, skipped: true, applied: [] }
    }
    const payload = collectWindowsSettingsPayload(ctx, distro)
    if (!payload.available) {
      return { ok: true, skipped: true, applied: [] }
    }
    const res = await callGuest(
      distro,
      { action: 'guest-sync-settings', sections: payload.sections },
      10_000,
      { allowStarting },
    )
    if (!res.ok || res.body?.ok !== true) {
      return { ok: false, skipped: res.skipped === true, applied: [], error: res.body?.error ?? null }
    }
    const applied = Array.isArray(res.body.applied) ? res.body.applied : []
    if (applied.length > 0) {
      appendLog(distro, `Synced DSH settings from Windows (${applied.join(', ')})`)
    }
    return {
      ok: true,
      applied,
      skipped: Array.isArray(res.body.skipped) ? res.body.skipped : [],
      errors: Array.isArray(res.body.errors) ? res.body.errors : [],
    }
  }

  /** Push current Windows DSH settings into every running WSL Linux DSH Host. */
  async function syncDshSettingsToAllRunning() {
    if (!isWindowsController || state.syncDshSettings === false) return { ok: true, results: {} }
    const results = {}
    const targets = [...hostsByDistro.entries()]
      .filter(([, host]) => host.status === 'running')
      .map(([distro]) => distro)
    await Promise.all(targets.map(async (distro) => {
      results[distro] = await syncDshSettingsToGuest(distro).catch((error) => ({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      }))
    }))
    return { ok: true, results }
  }

  /**
   * Ensure the Windows Host holds a valid `dsh-auth-*` browser session cookie
   * for proxying requests into the distro's Linux DSH Host server-side.
   */
  async function ensureGuestCookie(distro, { forceRefresh = false } = {}) {
    const host = hostsByDistro.get(distro)
    if (host === undefined || !Number.isInteger(host.port)) return null
    if (!forceRefresh && typeof host.authCookie === 'string' && host.authCookie !== '') {
      return host.authCookie
    }
    if (forceRefresh || host.authUrl === null || !host.authUrl.includes('token=')) {
      if (host.token !== null) {
        const authRes = await postLoopbackJsonImpl(
          host.port,
          ROUTE_PATH,
          { action: 'guest-auth-url' },
          { 'x-dsh-workbench-wsl-token': host.token },
          3000,
        )
        if (authRes.ok && typeof authRes.body?.authUrl === 'string' && authRes.body.authUrl.includes('token=')) {
          host.authUrl = authRes.body.authUrl
        }
      }
    }
    if (typeof host.authUrl === 'string' && host.authUrl.includes('token=')) {
      const exchanged = await exchangeLaunchCookieImpl(host.authUrl, 4000)
      if (exchanged.ok && exchanged.cookie !== null) {
        host.authCookie = exchanged.cookie
        return host.authCookie
      }
    }
    return host.authCookie
  }

  /** Resolve upstream loopback connection info for the Windows-side reverse proxy. */
  async function getProxyTarget(distro) {
    const host = hostsByDistro.get(distro)
    if (host === undefined || host.status !== 'running' || !Number.isInteger(host.port)) {
      return null
    }
    touchActivity(distro)
    if (host.authCookie === null && (host.authUrl !== null || host.token !== null)) {
      await ensureGuestCookie(distro).catch(() => null)
    }
    return {
      distro,
      port: host.port,
      origin: `http://127.0.0.1:${host.port}`,
      authCookie: host.authCookie,
    }
  }

  async function listDistros() {
    if (!isWindowsController) return []
    const res = await runWslImpl(['-l', '-v'], { timeoutMs: 8000 })
    if (!res.ok) return cachedDistros
    cachedDistros = parseDistroList(res.out)
    return cachedDistros
  }

  async function assertValidDistro(distro) {
    if (typeof distro !== 'string' || distro.trim() === '') {
      throw new Error('Distro name is required.')
    }
    if (cachedDistros.length === 0) await listDistros()
    let found = cachedDistros.find((item) => item.name === distro)
    if (found === undefined) {
      await listDistros()
      found = cachedDistros.find((item) => item.name === distro)
    }
    if (found === undefined) {
      throw new Error(`Unknown WSL distro "${distro}".`)
    }
    return found
  }

  function upsertCachedWorkspace(distro, rawWorkspace) {
    const normalized = normalizeCachedWorkspace(rawWorkspace)
    if (normalized === null) return null
    const list = Array.isArray(state.wslWorkspaces[distro]) ? [...state.wslWorkspaces[distro]] : []
    const idx = list.findIndex((item) =>
      (normalized.workspaceId !== null && item.workspaceId === normalized.workspaceId)
      || item.path === normalized.path,
    )
    if (idx >= 0) {
      const prev = list[idx]
      list[idx] = {
        ...prev,
        ...normalized,
        workspaceId: normalized.workspaceId ?? prev.workspaceId,
        sessions: normalized.sessions.length > 0 ? normalized.sessions : prev.sessions,
      }
    } else {
      list.push(normalized)
    }
    state.wslWorkspaces[distro] = list
    writeStateImpl(state)
    return list[idx >= 0 ? idx : list.length - 1]
  }

  function replaceCachedWorkspaces(distro, rawWorkspaces, { hasRunningSessions } = {}) {
    if (typeof distro !== 'string' || distro.trim() === '' || !Array.isArray(rawWorkspaces)) return false
    const prevList = Array.isArray(state.wslWorkspaces[distro]) ? state.wslWorkspaces[distro] : []
    const nextList = []
    for (const raw of rawWorkspaces) {
      const normalized = normalizeCachedWorkspace(raw)
      if (normalized === null) continue
      const prev = prevList.find((item) =>
        (normalized.workspaceId !== null && item.workspaceId === normalized.workspaceId)
        || item.path === normalized.path,
      )
      nextList.push({
        ...normalized,
        sessions: normalized.sessions.length > 0 || Array.isArray(raw.sessions)
          ? normalized.sessions
          : (prev?.sessions ?? []),
      })
    }
    state.wslWorkspaces[distro] = nextList
    touchActivity(distro, hasRunningSessions)
    writeStateImpl(state)
    return true
  }

  function removeCachedWorkspace(distro, { workspaceId = null, path = null } = {}) {
    const list = Array.isArray(state.wslWorkspaces[distro]) ? state.wslWorkspaces[distro] : []
    if (list.length === 0) return false
    const normPath = typeof path === 'string' && path.trim() !== '' ? normalizeLinuxPath(path) : null
    const next = list.filter((item) => {
      if (workspaceId !== null && item.workspaceId === workspaceId) return false
      if (normPath !== null && item.path === normPath) return false
      return true
    })
    if (next.length === list.length) return false
    if (next.length === 0) delete state.wslWorkspaces[distro]
    else state.wslWorkspaces[distro] = next
    writeStateImpl(state)
    return true
  }

  /** Probe Linux Node, DSH binary, installed plugins, and Linux CLIs inside one distro. */
  async function inspectDistro(distro) {
    await assertValidDistro(distro)
    const script = [
      LINUX_CLEAN_PATH_SH,
      'node_bin=$(command -v node 2>/dev/null || true)',
      'node_ver=""',
      '[ -n "$node_bin" ] && node_ver=$("$node_bin" -v 2>/dev/null || true)',
      'npm_bin=$(command -v npm 2>/dev/null || true)',
      'pnpm_bin=$(command -v pnpm 2>/dev/null || true)',
      'dsh_bin=""',
      'if [ -x "$HOME/.dsh-wsl/runtime/node_modules/.bin/dsh" ]; then dsh_bin="$HOME/.dsh-wsl/runtime/node_modules/.bin/dsh"; else dsh_bin=$(command -v dsh 2>/dev/null || true); fi',
      'dsh_ver=""',
      'if [ -f "$HOME/.dsh-wsl/runtime/node_modules/@deepseek-ai/dsh/package.json" ]; then dsh_ver=$(sed -n \'s/.*"version"[[:space:]]*:[[:space:]]*"\\([^"]*\\)".*/\\1/p\' "$HOME/.dsh-wsl/runtime/node_modules/@deepseek-ai/dsh/package.json" | head -n1); fi',
      'web_pkg="$HOME/.dsh/profiles/web/package.json"',
      'has_cli_bridge=0',
      'has_wsl_bridge=0',
      'if [ -f "$web_pkg" ]; then grep -q "@dsh-workbench/cli-bridge" "$web_pkg" 2>/dev/null && has_cli_bridge=1; grep -q "@dsh-workbench/wsl-bridge" "$web_pkg" 2>/dev/null && has_wsl_bridge=1; fi',
      'clis=""',
      'for c in claude codex agy cursor-agent agent grok; do',
      '  p=$(command -v "$c" 2>/dev/null || true)',
      '  if [ -n "$p" ]; then',
      '    out=$("$p" --version 2>&1 || true)',
      '    case "$out" in',
      '      *"binary is not installed"*|*"not installed at"*|*"cannot execute binary"*) continue ;;',
      '    esac',
      '    clis="${clis:+$clis,}$c:$p"',
      '  fi',
      'done',
      'printf "HOME=%s\\nARCH=%s\\nNODE=%s\\nNODE_VER=%s\\nNPM=%s\\nPNPM=%s\\nDSH=%s\\nDSH_VER=%s\\nCLI_BRIDGE=%s\\nWSL_BRIDGE=%s\\nCLIS=%s\\n" "$HOME" "$(uname -m)" "$node_bin" "$node_ver" "$npm_bin" "$pnpm_bin" "$dsh_bin" "$dsh_ver" "$has_cli_bridge" "$has_wsl_bridge" "$clis"',
    ].join('\n')

    const res = await runWslImpl(['-d', distro, '--', 'sh', '-s'], { timeoutMs: 12_000, stdinText: script })
    if (!res.ok) {
      const info = { probedAt: Date.now(), ok: false, error: res.err || 'Probe failed', home: null, arch: null, nodeBin: null, nodeVersion: null, nodeReady: false, dshBin: null, dshVersion: null, dshReady: false, hasCliBridge: false, hasWslBridge: false, clis: [] }
      probeByDistro.set(distro, info)
      return info
    }
    const kv = {}
    for (const line of res.out.split('\n')) {
      const idx = line.indexOf('=')
      if (idx > 0) kv[line.slice(0, idx)] = line.slice(idx + 1).trim()
    }
    const clis = (kv.CLIS ?? '')
      .split(',')
      .filter(Boolean)
      .map((pair) => {
        const sep = pair.indexOf(':')
        return sep > 0 ? { id: pair.slice(0, sep), bin: pair.slice(sep + 1) } : null
      })
      .filter(Boolean)
    const info = {
      probedAt: Date.now(),
      ok: true,
      error: null,
      home: kv.HOME || null,
      arch: kv.ARCH || 'x86_64',
      nodeBin: kv.NODE || null,
      nodeVersion: kv.NODE_VER || null,
      nodeReady: Boolean(kv.NODE) && nodeSupportsDsh(kv.NODE_VER),
      npmBin: kv.NPM || null,
      pnpmBin: kv.PNPM || null,
      dshBin: kv.DSH || null,
      dshVersion: kv.DSH_VER || null,
      dshReady: Boolean(kv.DSH) && nodeSupportsDsh(kv.NODE_VER),
      hasCliBridge: kv.CLI_BRIDGE === '1',
      hasWslBridge: kv.WSL_BRIDGE === '1',
      clis,
    }
    probeByDistro.set(distro, info)
    return info
  }

  /** Sync visual settings into a WSL distro's `$HOME/.dsh/dsh-workbench/wsl-bridge.json`. */
  async function syncGuestConfig(distro) {
    const guestCfg = {
      iconColorMode: state.iconColorMode,
      iconColor: resolveColor(state, distro),
      distroColors: state.distroColors,
      showDistroBadge: state.showDistroBadge,
    }
    const script = 'mkdir -p "$HOME/.dsh/dsh-workbench" && cat > "$HOME/.dsh/dsh-workbench/wsl-bridge.json"'
    await runWslImpl(['-d', distro, '--', 'sh', '-c', script], {
      timeoutMs: 8000,
      stdinText: JSON.stringify(guestCfg, null, 2),
    })
  }

  /** Run a streaming setup step inside WSL, appending stdout/stderr to the distro's log buffer. */
  function runWslStep(distro, shScript, { timeoutMs = 10 * 60_000, envVars = {} } = {}) {
    if (typeof deps.runWslStep === 'function') {
      return deps.runWslStep(distro, shScript, { timeoutMs, envVars, appendLog: (line) => appendLog(distro, line) })
    }
    return new Promise((resolveStep) => {
      const envPrefix = Object.entries(envVars)
        .map(([k, v]) => `export ${k}=${JSON.stringify(String(v))}`)
        .join('\n')
      const fullScript = `${envPrefix}\nset -e\n${LINUX_CLEAN_PATH_SH}\n${shScript}`.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
      let child
      try {
        child = spawnImpl('wsl.exe', ['-d', distro, '--', 'bash', '-s'], {
          stdio: ['pipe', 'pipe', 'pipe'],
          windowsHide: true,
          env: { ...process.env, WSL_UTF8: '1' },
        })
        child.stdin.on('error', () => {})
        child.stdin.end(fullScript, 'utf8')
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error)
        appendLog(distro, `ERROR: ${msg}`)
        resolveStep({ ok: false, error: msg })
        return
      }
      let tailErr = ''
      let settled = false
      const timer = setTimeout(() => {
        if (settled) return
        settled = true
        try { child.kill() } catch { /* ignore */ }
        appendLog(distro, 'ERROR: step timed out')
        resolveStep({ ok: false, error: 'Setup step timed out' })
      }, timeoutMs)
      if (typeof timer.unref === 'function') timer.unref()

      child.stdout.setEncoding('utf8')
      child.stdout.on('data', (chunk) => appendLog(distro, chunk))
      child.stderr.setEncoding('utf8')
      child.stderr.on('data', (chunk) => {
        appendLog(distro, chunk)
        tailErr = (tailErr + chunk).slice(-4000)
      })
      child.on('error', (error) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        appendLog(distro, `ERROR: ${error.message}`)
        resolveStep({ ok: false, error: error.message })
      })
      child.on('close', (code) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        if (code === 0) resolveStep({ ok: true })
        else resolveStep({ ok: false, error: tailErr.trim() || `Exited with code ${code}` })
      })
    })
  }

  /**
   * One-click Linux DSH Host bootstrap inside a WSL distro:
   * 1. Ensure Linux Node.js >= 24.9 (downloads portable official LTS into ~/.dsh-wsl/node if missing).
   * 2. Install `@deepseek-ai/dsh` into ~/.dsh-wsl/runtime.
   * 3. Sync & install `@dsh-workbench/wsl-bridge` and `@dsh-workbench/cli-bridge` into `~/.dsh/profiles/web`.
   * 4. Optionally copy DeepSeek credentials if missing on WSL.
   */
  async function setupDistro(distro, { syncPluginsOnly = false, preserveStatusOnError = false, reason = null } = {}) {
    await assertValidDistro(distro)
    if (setupInFlight.has(distro)) return setupInFlight.get(distro)

    const host = getOrCreateHostEntry(distro)
    const prevStatus = host.status
    const isUpdate = reason === 'version-sync'
    if (!syncPluginsOnly) {
      host.status = isUpdate ? 'updating' : 'deploying'
      host.lastError = null
      if (!preserveStatusOnError) host.logs = []
    }

    const job = (async () => {
      try {
        const wslPluginSrc = toWslMountPath(PLUGIN_DIR)
        const cliPluginSrc = existsSync(CLI_BRIDGE_DIR) ? toWslMountPath(CLI_BRIDGE_DIR) : null
        const winCreds = join(DSH_HOME, '.credentials.yaml')
        const wslCredsSrc = state.syncCredentials && existsSync(winCreds) ? toWslMountPath(winCreds) : null
        const dshVer = getTargetDshVersion()

        if (!syncPluginsOnly) {
          if (reason === 'version-sync') {
            appendLog(distro, `=== Aligning Linux DSH Host in WSL "${distro}" to ${dshVer} ===`)
          } else {
            appendLog(distro, `=== Deploying Linux DSH Host in WSL "${distro}" ===`)
          }
          const probe = await inspectDistro(distro)

          // Step 1: Ensure Linux Node.js >= 24.9 (the installed DSH requires it)
          if (!probe.nodeReady) {
            const nodeVer = nodeSupportsDsh(state.nodeVersion) ? state.nodeVersion : DEFAULT_NODE_VERSION
            appendLog(distro, `Linux Node.js >= 24.9 not found; downloading portable Node.js v${nodeVer}...`)
            const nodeStep = await runWslStep(distro, `
ARCH=$(uname -m)
case "$ARCH" in
  x86_64|amd64) NARCH="x64" ;;
  aarch64|arm64) NARCH="arm64" ;;
  *) echo "Unsupported architecture: $ARCH" >&2; exit 1 ;;
esac
mkdir -p "$HOME/.dsh-wsl/tmp" "$HOME/.dsh-wsl/node"
URL="https://nodejs.org/dist/v${nodeVer}/node-v${nodeVer}-linux-\${NARCH}.tar.gz"
TAR="$HOME/.dsh-wsl/tmp/node.tar.gz"
echo "Downloading $URL ..."
if command -v curl >/dev/null 2>&1; then
  curl -fsSL "$URL" -o "$TAR"
elif command -v wget >/dev/null 2>&1; then
  wget -qO "$TAR" "$URL"
elif command -v python3 >/dev/null 2>&1; then
  python3 -c "import urllib.request, sys; urllib.request.urlretrieve(sys.argv[1], sys.argv[2])" "$URL" "$TAR"
else
  echo "Neither curl, wget, nor python3 is available to download Node.js" >&2
  exit 1
fi
rm -rf "$HOME/.dsh-wsl/node"
mkdir -p "$HOME/.dsh-wsl/node"
tar -xzf "$TAR" --strip-components=1 -C "$HOME/.dsh-wsl/node"
rm -f "$TAR"
"$HOME/.dsh-wsl/node/bin/node" -v
`, { timeoutMs: 5 * 60_000 })
            if (!nodeStep.ok) throw new Error(`Node.js bootstrap failed: ${nodeStep.error}`)
          } else {
            appendLog(distro, `Using Linux Node.js ${probe.nodeVersion} (${probe.nodeBin})`)
          }

          // Step 2: Install @deepseek-ai/dsh into ~/.dsh-wsl/runtime
          appendLog(distro, `Installing @deepseek-ai/dsh@${dshVer} into ~/.dsh-wsl/runtime ...`)
          const dshStep = await runWslStep(distro, `
mkdir -p "$HOME/.dsh-wsl/runtime"
cd "$HOME/.dsh-wsl/runtime"
if [ ! -f package.json ]; then
  printf '{"name":"dsh-wsl-runtime","private":true}\\n' > package.json
fi
npm install --no-audit --no-fund --save-exact "@deepseek-ai/dsh@${dshVer}"
"$HOME/.dsh-wsl/runtime/node_modules/.bin/dsh" --version || true
`, { timeoutMs: 10 * 60_000 })
          if (!dshStep.ok) throw new Error(`@deepseek-ai/dsh install failed: ${dshStep.error}`)
        }

        // Step 3: Copy workbench plugins onto Linux ext4 (excluding dev-only src/ & node_modules/) & register in `web` profile
        if (wslPluginSrc !== null) {
          appendLog(distro, 'Syncing dsh-workbench plugins into WSL profile "web"...')
          const copyPlugin = (srcPath, name) => [
            `rm -rf "$HOME/.dsh-wsl/plugins/${name}" && mkdir -p "$HOME/.dsh-wsl/plugins/${name}"`,
            `for _item in package.json index.js client.js cordis.patch.yml icon.svg README.md locale docs; do [ -e ${JSON.stringify(srcPath)}/"$_item" ] && cp -R ${JSON.stringify(srcPath)}/"$_item" "$HOME/.dsh-wsl/plugins/${name}/"; done`,
            `_nm="$HOME/.dsh/profiles/web/node_modules/@dsh-workbench/${name}"`,
            'if [ -d "$_nm" ]; then',
            '  _target=$(readlink -f "$_nm" 2>/dev/null || echo "$_nm")',
            `  _src_real=$(readlink -f "$HOME/.dsh-wsl/plugins/${name}" 2>/dev/null || echo "$HOME/.dsh-wsl/plugins/${name}")`,
            '  if [ "$_target" != "$_src_real" ]; then',
            `    for _item in package.json index.js client.js cordis.patch.yml icon.svg README.md locale docs; do [ -e "$HOME/.dsh-wsl/plugins/${name}/$_item" ] && rm -rf "$_target/$_item" && cp -R "$HOME/.dsh-wsl/plugins/${name}/$_item" "$_target/"; done`,
            '  fi',
            'fi',
          ].join('\n')

          const syncCmds = [
            'mkdir -p "$HOME/.dsh-wsl/plugins"',
            copyPlugin(wslPluginSrc, 'wsl-bridge'),
          ]
          const pkgsToAdd = ['"$HOME/.dsh-wsl/plugins/wsl-bridge"']
          if (state.syncCliBridge && cliPluginSrc !== null) {
            syncCmds.push(copyPlugin(cliPluginSrc, 'cli-bridge'))
            pkgsToAdd.push('"$HOME/.dsh-wsl/plugins/cli-bridge"')
          }
          if (!syncPluginsOnly) {
            syncCmds.push(
              'DSH_BIN="$HOME/.dsh-wsl/runtime/node_modules/.bin/dsh"',
              '[ -x "$DSH_BIN" ] || DSH_BIN=$(command -v dsh)',
              'if ! command -v pnpm >/dev/null 2>&1; then npm install --no-audit --no-fund --prefix "$HOME/.dsh-wsl/runtime" pnpm; fi',
              `"$DSH_BIN" plugin --profile web add ${pkgsToAdd.join(' ')}`,
            )
          }
          const pluginStep = await runWslStep(distro, syncCmds.join('\n'), { timeoutMs: 5 * 60_000 })
          if (!pluginStep.ok) throw new Error(`Plugin installation failed: ${pluginStep.error}`)
        }

        // Step 4: Optional credential sync (only if WSL has none yet)
        if (!syncPluginsOnly && wslCredsSrc !== null) {
          await runWslStep(distro, `
mkdir -p "$HOME/.dsh"
if [ ! -f "$HOME/.dsh/.credentials.yaml" ] && [ -f ${JSON.stringify(wslCredsSrc)} ]; then
  cp ${JSON.stringify(wslCredsSrc)} "$HOME/.dsh/.credentials.yaml"
  chmod 600 "$HOME/.dsh/.credentials.yaml" || true
  echo "Synced DeepSeek credentials to WSL ~/.dsh/.credentials.yaml"
fi
`, { timeoutMs: 15_000 })
        }

        // Step 5: Sync visual preferences
        await syncGuestConfig(distro)

        const refreshed = await inspectDistro(distro)
        if (!syncPluginsOnly) {
          host.status = prevStatus === 'running'
            ? 'running'
            : (prevStatus === 'starting' ? 'starting' : 'stopped')
          appendLog(distro, isUpdate ? '=== Update complete ===' : '=== Deployment complete ===')
        }
        return { ok: true, probe: refreshed }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (!syncPluginsOnly) {
          if (preserveStatusOnError) {
            host.status = prevStatus === 'running'
              ? 'running'
              : (prevStatus === 'starting' ? 'starting' : 'stopped')
          } else {
            host.status = 'error'
            host.lastError = message
          }
        }
        appendLog(distro, `ERROR: ${message}`)
        return { ok: false, error: message }
      } finally {
        setupInFlight.delete(distro)
      }
    })()

    setupInFlight.set(distro, job)
    return job
  }

  /** Register a Linux directory as a Workspace inside the running WSL Linux DSH Host. */
  async function registerRemoteWorkspace(distro, linuxPath) {
    return callGuest(distro, { action: 'guest-create-workspace', path: linuxPath }, 10_000)
  }

  /** Delete a Workspace inside the running WSL Linux DSH Host. */
  async function deleteRemoteWorkspace(distro, workspaceId) {
    if (typeof workspaceId !== 'string' || workspaceId.trim() === '') return { ok: false, skipped: true }
    return callGuest(distro, { action: 'guest-delete-workspace', workspaceId }, 10_000)
  }

  /** Pull the authoritative workspace list from a running WSL Linux DSH Host into local cache. */
  async function syncWorkspacesFromGuest(distro) {
    const res = await callGuest(distro, { action: 'guest-list-workspaces' }, 10_000)
    if (!res.ok || !Array.isArray(res.body?.workspaces)) return { ok: false }
    const prevList = Array.isArray(state.wslWorkspaces[distro]) ? state.wslWorkspaces[distro] : []
    const merged = res.body.workspaces
      .map((item) => {
        const normalized = normalizeCachedWorkspace(item)
        if (normalized === null) return null
        const prev = prevList.find((p) =>
          (normalized.workspaceId !== null && p.workspaceId === normalized.workspaceId)
          || p.path === normalized.path,
        )
        return {
          ...normalized,
          sessions: normalized.sessions.length > 0 ? normalized.sessions : (prev?.sessions ?? []),
        }
      })
      .filter(Boolean)
    state.wslWorkspaces[distro] = merged
    writeStateImpl(state)
    return { ok: true, workspaces: merged }
  }

  /**
   * Add a WSL workspace natively inside the distro's Linux DSH Host (no Windows 9P UNC registration).
   * Starts the distro's Linux DSH Host on demand if it is currently stopped.
   */
  async function addWslWorkspace(distro, rawLinuxPath) {
    await assertValidDistro(distro)
    const linuxPath = normalizeLinuxPath(rawLinuxPath)
    if (!isHostRunning(distro)) {
      const started = await startHost(distro)
      if (!started.ok) {
        return { ok: false, error: started.error ?? `Failed to start Linux DSH Host for "${distro}".` }
      }
    }
    const remote = await registerRemoteWorkspace(distro, linuxPath)
    if (!remote.ok || remote.body?.ok !== true) {
      return { ok: false, error: remote.body?.error ?? `Failed to create workspace "${linuxPath}" inside "${distro}".` }
    }
    const created = remote.body.workspace ?? { workspaceId: null, path: linuxPath, title: workspaceTitleFromPath(linuxPath) }
    const saved = upsertCachedWorkspace(distro, {
      workspaceId: created.workspaceId ?? null,
      path: created.path ?? linuxPath,
      title: created.title ?? workspaceTitleFromPath(created.path ?? linuxPath),
    })
    state.lastDistro = distro
    state.lastPickerTab = 'wsl'
    state.lastPathByDistro[distro] = saved?.path ?? linuxPath
    writeStateImpl(state)
    return { ok: true, distro, workspace: saved, host: serializeHost(distro) }
  }

  /** Remove a WSL workspace from the Linux DSH Host (when running) and the local sidebar cache. */
  async function removeWslWorkspace(distro, { workspaceId = null, path = null } = {}) {
    await assertValidDistro(distro)
    let targetId = typeof workspaceId === 'string' && workspaceId.trim() !== '' ? workspaceId.trim() : null
    if (targetId === null && typeof path === 'string' && path.trim() !== '') {
      const normPath = normalizeLinuxPath(path)
      const cached = (state.wslWorkspaces[distro] ?? []).find((item) => item.path === normPath)
      if (typeof cached?.workspaceId === 'string' && cached.workspaceId !== '') {
        targetId = cached.workspaceId
      }
    }
    if (isHostRunning(distro) && targetId !== null) {
      await deleteRemoteWorkspace(distro, targetId).catch(() => {})
    }
    removeCachedWorkspace(distro, { workspaceId: targetId, path })
    return { ok: true }
  }

  /** Start the native Linux DSH Host inside a WSL distro. */
  async function startHost(distro) {
    const existing = startInFlight.get(distro)
    if (existing !== undefined) return existing
    await assertValidDistro(distro)
    const inFlight = startInFlight.get(distro)
    if (inFlight !== undefined) return inFlight

    const host = getOrCreateHostEntry(distro)
    if (host.status === 'running' && host.url !== null) {
      const alive = await probeHttpImpl(`${host.url}/`)
      if (alive.ok) {
        if (alive.status === 401 && (host.authUrl === null || host.authCookie === null)) {
          await ensureGuestCookie(distro, { forceRefresh: host.authCookie === null })
        }
        notifyHostChange(distro, true)
        touchActivity(distro)
        return { ok: true, host: serializeHost(distro) }
      }
    }
    if (host.status === 'deploying' || host.status === 'updating') {
      return { ok: false, error: `WSL Host for "${distro}" is already ${host.status}.` }
    }

    host.status = 'starting'
    host.lastError = null
    appendLog(distro, `Preparing Linux DSH Host in WSL "${distro}" ...`)

    const job = (async () => {
      try {
        let probe = await inspectDistro(distro)
        if (host.status === 'stopped') {
          return { ok: false, error: 'Linux DSH Host startup was cancelled.' }
        }
        if (!probe.dshReady) {
          const deployed = await setupDistro(distro)
          if (!deployed.ok) return { ok: false, error: deployed.error ?? 'Failed to deploy Linux DSH Host.' }
          probe = deployed.probe
          if (host.status === 'stopped') {
            return { ok: false, error: 'Linux DSH Host startup was cancelled.' }
          }
          host.status = 'starting'
        } else if (shouldAutoSyncDsh(probe)) {
          const targetVer = getTargetDshVersion()
          appendLog(
            distro,
            `Windows DSH is ${targetVer}, while WSL "${distro}" has ${probe.dshVersion ?? 'unknown'}; auto-updating Linux DSH to align versions...`,
          )
          const aligned = await setupDistro(distro, { preserveStatusOnError: true, reason: 'version-sync' })
          if (host.status === 'stopped') {
            return { ok: false, error: 'Linux DSH Host startup was cancelled.' }
          }
          if (aligned.ok) {
            probe = aligned.probe ?? probe
            appendLog(distro, `Aligned Linux DSH Host to ${probe.dshVersion ?? targetVer}.`)
          } else {
            appendLog(
              distro,
              `WARN: Auto-update to @deepseek-ai/dsh@${targetVer} failed (${aligned.error ?? 'unknown error'}); continuing with installed ${probe.dshVersion ?? 'version'}.`,
            )
            await syncGuestConfig(distro).catch(() => {})
            if (probe.hasWslBridge || probe.hasCliBridge) {
              await setupDistro(distro, { syncPluginsOnly: true }).catch(() => {})
            }
          }
          host.status = 'starting'
        } else {
          await syncGuestConfig(distro).catch(() => {})
          if (probe.hasWslBridge || probe.hasCliBridge) {
            await setupDistro(distro, { syncPluginsOnly: true }).catch(() => {})
          }
        }
        if (host.status === 'stopped') {
          return { ok: false, error: 'Linux DSH Host startup was cancelled.' }
        }

        const existingPref = state.portByDistro[distro]
        const usedPorts = new Set([...hostsByDistro.values()].map((item) => item.port).filter(Boolean))
        let desired = Number.isInteger(existingPref) ? existingPref : (cfg.portBase ?? DEFAULT_PORT_BASE)
        while (usedPorts.has(desired)) desired += 1
        const port = await findFreePortImpl(desired)
        state.portByDistro[distro] = port
        writeStateImpl(state)

        const token = randomBytes(16).toString('hex')
        const color = resolveColor(state, distro)

        host.status = 'starting'
        host.port = port
        host.url = `http://127.0.0.1:${port}`
        host.authUrl = null
        host.authCookie = null
        host.token = token
        host.lastError = null
        host.hasRunningSessions = false
        appendLog(distro, `Starting Linux DSH Host on http://127.0.0.1:${port} ...`)

        const launchScript = [
          LINUX_CLEAN_PATH_SH,
          `export DSH_WORKBENCH_WSL_DISTRO=${JSON.stringify(distro)}`,
          `export DSH_WORKBENCH_WSL_TOKEN=${JSON.stringify(token)}`,
          `export DSH_WORKBENCH_WSL_COLOR=${JSON.stringify(color)}`,
          `export DSH_WORKBENCH_WSL_BADGE=${state.showDistroBadge ? '1' : '0'}`,
          'DSH_BIN="$HOME/.dsh-wsl/runtime/node_modules/.bin/dsh"',
          '[ -x "$DSH_BIN" ] || DSH_BIN=$(command -v dsh)',
          `exec "$DSH_BIN" --profile web --no-open --host 127.0.0.1 --port ${port}`,
        ].join('\n').replace(/\r\n/g, '\n').replace(/\r/g, '\n')

        let child
        try {
          child = spawnImpl('wsl.exe', ['-d', distro, '--', 'bash', '-s'], {
            stdio: ['pipe', 'pipe', 'pipe'],
            windowsHide: true,
            env: { ...process.env, WSL_UTF8: '1' },
          })
          child.stdin.on('error', () => {})
          child.stdin.end(launchScript, 'utf8')
        } catch (error) {
          host.status = 'error'
          host.lastError = error instanceof Error ? error.message : String(error)
          appendLog(distro, `Failed to spawn WSL Host: ${host.lastError}`)
          return { ok: false, error: host.lastError }
        }

        host.child = child
        host.pid = child.pid ?? null
        host.startedAt = Date.now()
        host.lastActivityAt = host.startedAt

        let stdoutLineBuf = ''
        let stderrLineBuf = ''
        const scanAuthOutput = (chunk, isStderr) => {
          if (host.authUrl !== null) return
          let buf = (isStderr ? stderrLineBuf : stdoutLineBuf) + chunk
          const lines = buf.split(/\r?\n/)
          buf = lines.pop() ?? ''
          if (isStderr) stderrLineBuf = buf
          else stdoutLineBuf = buf
          for (const line of lines) {
            const found = extractAuthenticatedUrl(line, port)
            if (found !== null) {
              host.authUrl = found
              break
            }
          }
        }

        child.stdout.setEncoding('utf8')
        child.stdout.on('data', (chunk) => {
          scanAuthOutput(chunk, false)
          appendLog(distro, chunk)
        })
        child.stderr.setEncoding('utf8')
        child.stderr.on('data', (chunk) => {
          scanAuthOutput(chunk, true)
          appendLog(distro, chunk)
        })
        child.on('error', (error) => {
          if (host.child !== child) return
          host.status = 'error'
          host.lastError = error.message
          host.authCookie = null
          host.child = null
          host.pid = null
          host.hasRunningSessions = false
          notifyHostChange(distro, false)
          appendLog(distro, `Process error: ${error.message}`)
        })
        child.on('close', (code, signal) => {
          if (host.child !== child) return
          const wasStarting = host.status === 'starting'
          host.authCookie = null
          host.child = null
          host.pid = null
          host.hasRunningSessions = false
          if (host.status !== 'stopped') {
            host.status = code === 0 ? 'stopped' : 'error'
            if (code !== 0) {
              host.lastError = `Linux DSH Host exited (${signal ?? `code ${code}`})`
            } else if (wasStarting) {
              host.lastError = 'Linux DSH Host exited before becoming ready'
            }
          }
          notifyHostChange(distro, false)
          appendLog(distro, `Linux DSH Host exited (${signal ?? `code ${code}`})`)
        })

        const deadline = Date.now() + 45_000
        while (Date.now() < deadline) {
          if (host.child !== child || host.status === 'error' || host.status === 'stopped') {
            return { ok: false, error: host.lastError ?? 'Linux DSH Host exited during startup.' }
          }
          const check = await probeHttpImpl(`${host.url}/`, 1200)
          if (check.ok) {
            if (host.authUrl === null) {
              const authRes = await postLoopbackJsonImpl(
                port,
                ROUTE_PATH,
                { action: 'guest-auth-url' },
                { 'x-dsh-workbench-wsl-token': token },
                1500,
              )
              if (authRes.ok && typeof authRes.body?.authUrl === 'string' && authRes.body.authUrl.includes('token=')) {
                host.authUrl = authRes.body.authUrl
              }
            }
            // If `dsh web` enforces browser authentication (401), wait until its launch-token URL is captured.
            if (check.status !== 401 || host.authUrl !== null) {
              if (host.authUrl !== null) {
                const exchanged = await exchangeLaunchCookieImpl(host.authUrl, 4000)
                if (exchanged.ok && exchanged.cookie !== null) {
                  host.authCookie = exchanged.cookie
                }
              }
              await syncDshSettingsToGuest(distro, { allowStarting: true }).catch(() => {})
              host.status = 'running'
              host.lastActivityAt = Date.now()
              notifyHostChange(distro, true)
              appendLog(distro, `Linux DSH Host is ready at ${host.url}`)
              // Ensure any cached workspaces without a remote id are registered, then sync authoritative list.
              const cached = Array.isArray(state.wslWorkspaces[distro]) ? [...state.wslWorkspaces[distro]] : []
              for (const ws of cached) {
                if (ws.workspaceId === null && typeof ws.path === 'string') {
                  await registerRemoteWorkspace(distro, ws.path).catch(() => {})
                }
              }
              await syncWorkspacesFromGuest(distro).catch(() => {})
              return { ok: true, host: serializeHost(distro) }
            }
          }
          await new Promise((r) => setTimeout(r, 600))
        }

        host.status = 'error'
        host.lastError = 'Timed out waiting for Linux DSH Host to listen.'
        appendLog(distro, `ERROR: ${host.lastError}`)
        return { ok: false, error: host.lastError }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (host.status !== 'stopped') {
          host.status = 'error'
          host.lastError = message
        }
        appendLog(distro, `ERROR: ${message}`)
        return { ok: false, error: message }
      } finally {
        startInFlight.delete(distro)
      }
    })()

    startInFlight.set(distro, job)
    return job
  }

  /** Stop a running Linux DSH Host cleanly. */
  async function stopHost(distro) {
    const host = hostsByDistro.get(distro)
    if (host === undefined) return { ok: true, host: serializeHost(distro) }
    const child = host.child
    const port = host.port
    host.status = 'stopped'
    host.authUrl = null
    host.authCookie = null
    host.child = null
    host.pid = null
    host.startedAt = null
    host.hasRunningSessions = false
    notifyHostChange(distro, false)
    if (child !== null) {
      try { child.kill() } catch { /* ignore */ }
    }
    if (Number.isInteger(port)) {
      await runWslImpl(['-d', distro, '--', 'sh', '-c', `fuser -k ${port}/tcp 2>/dev/null || pkill -f "dsh.*--port ${port}" 2>/dev/null || true`], { timeoutMs: 5000 }).catch(() => {})
    }
    appendLog(distro, 'Linux DSH Host stopped.')
    return { ok: true, host: serializeHost(distro) }
  }

  async function restartHost(distro) {
    await stopHost(distro)
    return startHost(distro)
  }

  /** Align a distro's Linux DSH version with the target version, restarting cleanly if it was running. */
  async function syncDistroDsh(distro) {
    await assertValidDistro(distro)
    const wasRunning = isHostRunning(distro)
    if (wasRunning) {
      await stopHost(distro)
    }
    const deployed = await setupDistro(distro, { reason: 'version-sync' })
    if (!deployed.ok) return deployed
    if (wasRunning) {
      return startHost(distro)
    }
    return deployed
  }

  /** Stop idle WSL Hosts when idleSleepMinutes > 0 and no sessions are running. */
  async function checkIdleHosts() {
    if (!isWindowsController) return
    const limitMinutes = Number(state.idleSleepMinutes)
    if (!Number.isFinite(limitMinutes) || limitMinutes <= 0) return
    const cutoff = Date.now() - limitMinutes * 60_000
    for (const [distro, host] of hostsByDistro.entries()) {
      if (host.status !== 'running' || host.hasRunningSessions) continue
      const last = host.lastActivityAt ?? host.startedAt ?? 0
      if (last > 0 && last < cutoff) {
        appendLog(distro, `Auto-sleeping idle Linux DSH Host after ${limitMinutes}m of inactivity.`)
        await stopHost(distro).catch(() => {})
      }
    }
  }

  function serializeHost(distro) {
    const entry = hostsByDistro.get(distro)
    if (entry === undefined) {
      return {
        status: 'stopped',
        port: state.portByDistro[distro] ?? null,
        url: null,
        authUrl: null,
        proxyPath: null,
        pid: null,
        startedAt: null,
        lastActivityAt: null,
        hasRunningSessions: false,
        lastError: null,
        logs: [],
      }
    }
    return {
      status: entry.status,
      port: entry.port,
      url: entry.status === 'running' ? entry.url : null,
      authUrl: entry.status === 'running' ? (entry.authUrl ?? entry.url) : null,
      proxyPath: entry.status === 'running' ? buildGuestProxyPath(distro) : null,
      pid: entry.pid,
      startedAt: entry.startedAt,
      lastActivityAt: entry.lastActivityAt,
      hasRunningSessions: entry.hasRunningSessions === true,
      lastError: entry.lastError,
      logs: entry.logs.slice(-120),
    }
  }

  function snapshot() {
    if (isGuest) {
      const envColor = typeof process.env.DSH_WORKBENCH_WSL_COLOR === 'string' && process.env.DSH_WORKBENCH_WSL_COLOR !== ''
        ? normalizeHexColor(process.env.DSH_WORKBENCH_WSL_COLOR, resolveColor(state, guestDistro))
        : resolveColor(state, guestDistro)
      const envBadge = process.env.DSH_WORKBENCH_WSL_BADGE !== undefined
        ? process.env.DSH_WORKBENCH_WSL_BADGE !== '0'
        : state.showDistroBadge
      return {
        mode: 'guest',
        platform: process.platform,
        guestDistro,
        settings: {
          iconColorMode: state.iconColorMode,
          iconColor: envColor,
          distroColors: state.distroColors,
          showDistroBadge: envBadge,
        },
        distros: [],
        wslWorkspaces: {},
      }
    }

    const hiddenSet = new Set((state.hiddenDistros ?? []).map((item) => item.toLowerCase()))
    const targetDshVersion = getTargetDshVersion()
    const distros = cachedDistros.map((item) => {
      const probe = probeByDistro.get(item.name) ?? null
      return {
        ...item,
        hidden: hiddenSet.has(item.name.toLowerCase()),
        color: resolveColor(state, item.name),
        defaultColor: defaultColorForDistro(item.name),
        dshVersionOutdated: isDistroDshOutdated(probe),
        probe,
        host: serializeHost(item.name),
      }
    })

    return {
      mode: isWindowsController ? 'controller' : 'unsupported',
      platform: process.platform,
      guestDistro: null,
      cliBridgeAvailable: existsSync(CLI_BRIDGE_DIR),
      hostDshVersion,
      targetDshVersion,
      settings: {
        iconColorMode: state.iconColorMode,
        iconColor: state.iconColor,
        distroColors: state.distroColors,
        showDistroBadge: state.showDistroBadge,
        defaultPickerTab: state.defaultPickerTab,
        lastPickerTab: state.lastPickerTab,
        lastDistro: state.lastDistro,
        lastPathByDistro: state.lastPathByDistro,
        hiddenDistros: state.hiddenDistros,
        syncCliBridge: state.syncCliBridge,
        syncCredentials: state.syncCredentials,
        syncDshSettings: state.syncDshSettings,
        syncDshVersion: state.syncDshVersion !== false,
        idleSleepMinutes: state.idleSleepMinutes,
        dshVersion: state.dshVersion,
        nodeVersion: state.nodeVersion,
      },
      distros,
      wslWorkspaces: state.wslWorkspaces,
    }
  }

  function updateSettings(patch) {
    if (patch === null || typeof patch !== 'object') return
    if (patch.iconColorMode === 'unified' || patch.iconColorMode === 'per-distro') {
      state.iconColorMode = patch.iconColorMode
    }
    if (typeof patch.iconColor === 'string') {
      state.iconColor = normalizeHexColor(patch.iconColor, state.iconColor)
    }
    if (patch.distroColors !== null && typeof patch.distroColors === 'object') {
      const next = { ...state.distroColors }
      for (const [k, v] of Object.entries(patch.distroColors)) {
        if (v === null || v === '') delete next[k]
        else if (typeof v === 'string') next[k] = normalizeHexColor(v, defaultColorForDistro(k))
      }
      state.distroColors = next
    }
    if (typeof patch.showDistroBadge === 'boolean') state.showDistroBadge = patch.showDistroBadge
    if (['remember', 'wsl', 'windows'].includes(patch.defaultPickerTab)) state.defaultPickerTab = patch.defaultPickerTab
    if (patch.lastPickerTab === 'wsl' || patch.lastPickerTab === 'windows') state.lastPickerTab = patch.lastPickerTab
    if (typeof patch.lastDistro === 'string' && patch.lastDistro !== '') state.lastDistro = patch.lastDistro
    const prevSyncDsh = state.syncDshSettings
    if (typeof patch.syncCliBridge === 'boolean') state.syncCliBridge = patch.syncCliBridge
    if (typeof patch.syncCredentials === 'boolean') state.syncCredentials = patch.syncCredentials
    if (typeof patch.syncDshSettings === 'boolean') state.syncDshSettings = patch.syncDshSettings
    if (typeof patch.syncDshVersion === 'boolean') state.syncDshVersion = patch.syncDshVersion
    if (patch.idleSleepMinutes !== undefined) {
      const n = Number(patch.idleSleepMinutes)
      if (Number.isFinite(n) && n >= 0 && n <= 1440) state.idleSleepMinutes = Math.round(n)
    }
    if (typeof patch.dshVersion === 'string' && patch.dshVersion.trim() !== '') state.dshVersion = patch.dshVersion.trim()
    if (typeof patch.nodeVersion === 'string' && patch.nodeVersion.trim() !== '') state.nodeVersion = patch.nodeVersion.trim()
    if (Array.isArray(patch.hiddenDistros)) {
      state.hiddenDistros = patch.hiddenDistros.map((d) => String(d).trim()).filter(Boolean)
    }
    writeStateImpl(state)
    if (isWindowsController) {
      for (const [distro, host] of hostsByDistro.entries()) {
        if (host.status === 'running') void syncGuestConfig(distro).catch(() => {})
      }
      if (state.syncDshSettings && !prevSyncDsh) {
        void syncDshSettingsToAllRunning().catch(() => {})
      }
    }
  }

  return {
    getCachedDistros: () => cachedDistros,
    getHostDshVersion: () => hostDshVersion,
    getTargetDshVersion,
    shouldAutoSyncDsh,
    hostsByDistro,
    onHostChange,
    ensureGuestCookie,
    getProxyTarget,
    isHostRunning,
    callGuest,
    touchActivity,
    listDistros,
    assertValidDistro,
    inspectDistro,
    syncGuestConfig,
    syncDshSettingsToGuest,
    syncDshSettingsToAllRunning,
    setupDistro,
    syncDistroDsh,
    startHost,
    stopHost,
    restartHost,
    checkIdleHosts,
    registerRemoteWorkspace,
    deleteRemoteWorkspace,
    syncWorkspacesFromGuest,
    upsertCachedWorkspace,
    replaceCachedWorkspaces,
    removeCachedWorkspace,
    addWslWorkspace,
    removeWslWorkspace,
    serializeHost,
    snapshot,
    updateSettings,
  }
}
