import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { cleanOutput, LINUX_CLEAN_PATH_SH, toWslMountPath } from '../../../../shared/wsl.js'
import {
  CLI_BRIDGE_DIR,
  DEFAULT_DSH_VERSION,
  DEFAULT_NODE_VERSION,
  DEFAULT_PORT_BASE,
  defaultColorForDistro,
  DSH_HOME,
  MAX_LOG_LINES,
  normalizeHexColor,
  PLUGIN_DIR,
  resolveColor,
  ROUTE_PATH,
  writeState,
} from './state.js'
import { findFreePort, nodeSupportsDsh, parseDistroList, postLoopbackJson, probeHttp, runWsl } from './wsl-exec.js'

export function createHostManager({ cfg, state, isWindowsController, isGuest, guestDistro }) {
  let cachedDistros = []
  const probeByDistro = new Map()
  const hostsByDistro = new Map()
  const setupInFlight = new Map()

  function getOrCreateHostEntry(distro) {
    let entry = hostsByDistro.get(distro)
    if (entry === undefined) {
      entry = {
        status: 'stopped', // 'stopped' | 'deploying' | 'starting' | 'running' | 'error'
        port: null,
        url: null,
        pid: null,
        token: null,
        child: null,
        startedAt: null,
        lastError: null,
        logs: [],
      }
      hostsByDistro.set(distro, entry)
    }
    return entry
  }

  function appendLog(distro, line) {
    const entry = getOrCreateHostEntry(distro)
    const clean = cleanOutput(line).replace(/\n+$/, '')
    if (clean === '') return
    const stamp = new Date().toISOString().slice(11, 19)
    for (const part of clean.split('\n')) {
      entry.logs.push(`[${stamp}] ${part}`)
    }
    if (entry.logs.length > MAX_LOG_LINES) {
      entry.logs.splice(0, entry.logs.length - MAX_LOG_LINES)
    }
  }

  async function listDistros() {
    if (!isWindowsController) return []
    const res = await runWsl(['-l', '-v'], { timeoutMs: 8000 })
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

    const res = await runWsl(['-d', distro, '--', 'sh', '-s'], { timeoutMs: 12_000, stdinText: script })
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
    await runWsl(['-d', distro, '--', 'sh', '-c', script], {
      timeoutMs: 8000,
      stdinText: JSON.stringify(guestCfg, null, 2),
    })
  }

  /** Run a streaming setup step inside WSL, appending stdout/stderr to the distro's log buffer. */
  function runWslStep(distro, shScript, { timeoutMs = 10 * 60_000, envVars = {} } = {}) {
    return new Promise((resolveStep) => {
      const envPrefix = Object.entries(envVars)
        .map(([k, v]) => `export ${k}=${JSON.stringify(String(v))}`)
        .join('\n')
      const fullScript = `${envPrefix}\nset -e\n${LINUX_CLEAN_PATH_SH}\n${shScript}`.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
      let child
      try {
        child = spawn('wsl.exe', ['-d', distro, '--', 'bash', '-s'], {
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
  async function setupDistro(distro, { syncPluginsOnly = false } = {}) {
    await assertValidDistro(distro)
    if (setupInFlight.has(distro)) return setupInFlight.get(distro)

    const host = getOrCreateHostEntry(distro)
    const prevStatus = host.status
    if (!syncPluginsOnly) {
      host.status = 'deploying'
      host.lastError = null
      host.logs = []
    }

    const job = (async () => {
      try {
        const wslPluginSrc = toWslMountPath(PLUGIN_DIR)
        const cliPluginSrc = existsSync(CLI_BRIDGE_DIR) ? toWslMountPath(CLI_BRIDGE_DIR) : null
        const winCreds = join(DSH_HOME, '.credentials.yaml')
        const wslCredsSrc = state.syncCredentials && existsSync(winCreds) ? toWslMountPath(winCreds) : null

        if (!syncPluginsOnly) {
          appendLog(distro, `=== Deploying Linux DSH Host in WSL "${distro}" ===`)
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
          const dshVer = state.dshVersion || DEFAULT_DSH_VERSION
          appendLog(distro, `Installing @deepseek-ai/dsh@${dshVer} into ~/.dsh-wsl/runtime ...`)
          const dshStep = await runWslStep(distro, `
mkdir -p "$HOME/.dsh-wsl/runtime"
cd "$HOME/.dsh-wsl/runtime"
if [ ! -f package.json ]; then
  printf '{"name":"dsh-wsl-runtime","private":true}\\n' > package.json
fi
npm install --no-audit --no-fund "@deepseek-ai/dsh@${dshVer}"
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
          host.status = prevStatus === 'running' ? 'running' : 'stopped'
          appendLog(distro, '=== Deployment complete ===')
        }
        return { ok: true, probe: refreshed }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (!syncPluginsOnly) {
          host.status = 'error'
          host.lastError = message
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
    const host = hostsByDistro.get(distro)
    if (host === undefined || host.status !== 'running' || !Number.isInteger(host.port) || host.token === null) {
      return { ok: false, skipped: true }
    }
    return postLoopbackJson(
      host.port,
      ROUTE_PATH,
      { action: 'guest-create-workspace', path: linuxPath },
      { 'x-dsh-workbench-wsl-token': host.token },
      10_000,
    )
  }

  /** Start the native Linux DSH Host inside a WSL distro. */
  async function startHost(distro) {
    await assertValidDistro(distro)
    const host = getOrCreateHostEntry(distro)
    if (host.status === 'running' && host.url !== null) {
      const alive = await probeHttp(`${host.url}/`)
      if (alive.ok) return { ok: true, host: serializeHost(distro) }
    }
    if (host.status === 'starting' || host.status === 'deploying') {
      return { ok: false, error: `WSL Host for "${distro}" is already ${host.status}.` }
    }

    let probe = await inspectDistro(distro)
    if (!probe.dshReady) {
      const deployed = await setupDistro(distro)
      if (!deployed.ok) return { ok: false, error: deployed.error ?? 'Failed to deploy Linux DSH Host.' }
      probe = deployed.probe
    } else {
      await syncGuestConfig(distro).catch(() => {})
      if (probe.hasWslBridge || probe.hasCliBridge) {
        await setupDistro(distro, { syncPluginsOnly: true }).catch(() => {})
      }
    }

    const existingPref = state.portByDistro[distro]
    const usedPorts = new Set([...hostsByDistro.values()].map((item) => item.port).filter(Boolean))
    let desired = Number.isInteger(existingPref) ? existingPref : (cfg.portBase ?? DEFAULT_PORT_BASE)
    while (usedPorts.has(desired)) desired += 1
    const port = await findFreePort(desired)
    state.portByDistro[distro] = port
    writeState(state)

    const token = randomBytes(16).toString('hex')
    const color = resolveColor(state, distro)

    host.status = 'starting'
    host.port = port
    host.url = `http://127.0.0.1:${port}`
    host.token = token
    host.lastError = null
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
      child = spawn('wsl.exe', ['-d', distro, '--', 'bash', '-s'], {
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

    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (chunk) => appendLog(distro, chunk))
    child.stderr.setEncoding('utf8')
    child.stderr.on('data', (chunk) => appendLog(distro, chunk))
    child.on('error', (error) => {
      if (host.child !== child) return
      host.status = 'error'
      host.lastError = error.message
      host.child = null
      host.pid = null
      appendLog(distro, `Process error: ${error.message}`)
    })
    child.on('close', (code, signal) => {
      if (host.child !== child) return
      const wasStarting = host.status === 'starting'
      host.child = null
      host.pid = null
      if (host.status !== 'stopped') {
        host.status = code === 0 ? 'stopped' : 'error'
        if (code !== 0) {
          host.lastError = `Linux DSH Host exited (${signal ?? `code ${code}`})`
        } else if (wasStarting) {
          host.lastError = 'Linux DSH Host exited before becoming ready'
        }
      }
      appendLog(distro, `Linux DSH Host exited (${signal ?? `code ${code}`})`)
    })

    const deadline = Date.now() + 45_000
    while (Date.now() < deadline) {
      if (host.child !== child || host.status === 'error' || host.status === 'stopped') {
        return { ok: false, error: host.lastError ?? 'Linux DSH Host exited during startup.' }
      }
      const check = await probeHttp(`${host.url}/`, 1200)
      if (check.ok) {
        host.status = 'running'
        appendLog(distro, `Linux DSH Host is ready at ${host.url}`)
        for (const ws of Object.values(state.workspaces)) {
          if (ws?.distro === distro && typeof ws.linuxPath === 'string') {
            void registerRemoteWorkspace(distro, ws.linuxPath).catch(() => {})
          }
        }
        return { ok: true, host: serializeHost(distro) }
      }
      await new Promise((r) => setTimeout(r, 600))
    }

    host.status = 'error'
    host.lastError = 'Timed out waiting for Linux DSH Host to listen.'
    appendLog(distro, `ERROR: ${host.lastError}`)
    return { ok: false, error: host.lastError }
  }

  /** Stop a running Linux DSH Host cleanly. */
  async function stopHost(distro) {
    const host = hostsByDistro.get(distro)
    if (host === undefined) return { ok: true, host: serializeHost(distro) }
    const child = host.child
    const port = host.port
    host.status = 'stopped'
    host.child = null
    host.pid = null
    host.startedAt = null
    if (child !== null) {
      try { child.kill() } catch { /* ignore */ }
    }
    if (Number.isInteger(port)) {
      await runWsl(['-d', distro, '--', 'sh', '-c', `fuser -k ${port}/tcp 2>/dev/null || pkill -f "dsh.*--port ${port}" 2>/dev/null || true`], { timeoutMs: 5000 }).catch(() => {})
    }
    appendLog(distro, 'Linux DSH Host stopped.')
    return { ok: true, host: serializeHost(distro) }
  }

  async function restartHost(distro) {
    await stopHost(distro)
    return startHost(distro)
  }

  function serializeHost(distro) {
    const entry = hostsByDistro.get(distro)
    if (entry === undefined) {
      return {
        status: 'stopped',
        port: state.portByDistro[distro] ?? null,
        url: null,
        pid: null,
        startedAt: null,
        lastError: null,
        logs: [],
      }
    }
    return {
      status: entry.status,
      port: entry.port,
      url: entry.status === 'running' ? entry.url : null,
      pid: entry.pid,
      startedAt: entry.startedAt,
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
      }
    }

    const hiddenSet = new Set((state.hiddenDistros ?? []).map((item) => item.toLowerCase()))
    const distros = cachedDistros.map((item) => {
      const probe = probeByDistro.get(item.name) ?? null
      return {
        ...item,
        hidden: hiddenSet.has(item.name.toLowerCase()),
        color: resolveColor(state, item.name),
        defaultColor: defaultColorForDistro(item.name),
        probe,
        host: serializeHost(item.name),
      }
    })

    return {
      mode: isWindowsController ? 'controller' : 'unsupported',
      platform: process.platform,
      guestDistro: null,
      cliBridgeAvailable: existsSync(CLI_BRIDGE_DIR),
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
        autoOpenHostOnAdd: state.autoOpenHostOnAdd,
        dshVersion: state.dshVersion,
        nodeVersion: state.nodeVersion,
      },
      distros,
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
    if (typeof patch.syncCliBridge === 'boolean') state.syncCliBridge = patch.syncCliBridge
    if (typeof patch.syncCredentials === 'boolean') state.syncCredentials = patch.syncCredentials
    if (typeof patch.autoOpenHostOnAdd === 'boolean') state.autoOpenHostOnAdd = patch.autoOpenHostOnAdd
    if (typeof patch.dshVersion === 'string' && patch.dshVersion.trim() !== '') state.dshVersion = patch.dshVersion.trim()
    if (typeof patch.nodeVersion === 'string' && patch.nodeVersion.trim() !== '') state.nodeVersion = patch.nodeVersion.trim()
    if (Array.isArray(patch.hiddenDistros)) {
      state.hiddenDistros = patch.hiddenDistros.map((d) => String(d).trim()).filter(Boolean)
    }
    writeState(state)
    if (isWindowsController) {
      for (const [distro, host] of hostsByDistro.entries()) {
        if (host.status === 'running') void syncGuestConfig(distro).catch(() => {})
      }
    }
  }

  return {
    getCachedDistros: () => cachedDistros,
    hostsByDistro,
    listDistros,
    assertValidDistro,
    inspectDistro,
    syncGuestConfig,
    setupDistro,
    startHost,
    stopHost,
    restartHost,
    registerRemoteWorkspace,
    serializeHost,
    snapshot,
    updateSettings,
  }
}
