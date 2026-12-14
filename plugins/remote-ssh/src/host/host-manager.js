import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  buildSshArgs,
  createTarGzBuffer,
  parseSshTargetInput,
  SSH_CLEAN_PATH_SH,
} from '../../../../shared/ssh.js'
import { cleanOutput } from '../../../../shared/wsl.js'
import { collectLocalSettingsPayload } from './settings-sync.js'
import {
  buildGuestProxyPath,
  CLI_BRIDGE_DIR,
  DEFAULT_DSH_VERSION,
  DEFAULT_NODE_VERSION,
  DEFAULT_PORT_BASE,
  defaultColorForHost,
  DSH_HOME,
  MAX_LOG_LINES,
  normalizeCachedWorkspace,
  normalizeHexColor,
  normalizeLinuxPath,
  normalizeSshHostEntry,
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
  loadSshConfigHosts,
  nodeSupportsDsh,
  postLoopbackJson,
  probeHttp,
  rewriteUrlPort,
  runSsh,
} from './ssh-exec.js'

const PLUGIN_PACKAGE_ENTRIES = [
  'package.json',
  'index.js',
  'client.js',
  'cordis.patch.yml',
  'icon.svg',
  'README.md',
  'locale',
  'docs',
]

export function createHostManager({
  ctx = null,
  cfg,
  state,
  isController,
  isGuest,
  guestHost,
  guestHostLabel,
}) {
  let cachedConfigHosts = []
  const probeById = new Map()
  const hostsById = new Map()
  const setupInFlight = new Map()
  const startInFlight = new Map()
  const hostChangeListeners = new Set()

  function getSshExecOptions() {
    return {
      sshBinary: state.sshBinary || 'ssh',
      strictHostKeyChecking: state.strictHostKeyChecking || 'accept-new',
    }
  }

  function onHostChange(listener) {
    if (typeof listener !== 'function') return () => {}
    hostChangeListeners.add(listener)
    return () => { hostChangeListeners.delete(listener) }
  }

  function notifyHostChange(hostId, running) {
    for (const listener of hostChangeListeners) {
      try { listener(hostId, running) } catch { /* ignore */ }
    }
  }

  function getOrCreateHostEntry(hostId) {
    let entry = hostsById.get(hostId)
    if (entry === undefined) {
      entry = {
        status: 'stopped', // 'stopped' | 'deploying' | 'starting' | 'running' | 'error'
        port: null, // local tunnel loopback port
        remotePort: null, // remote Linux DSH loopback port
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
      hostsById.set(hostId, entry)
    }
    return entry
  }

  function appendLog(hostId, line) {
    const entry = getOrCreateHostEntry(hostId)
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

  function isHostRunning(hostId) {
    const host = hostsById.get(hostId)
    return host !== undefined && host.status === 'running' && Number.isInteger(host.port) && host.token !== null
  }

  function touchActivity(hostId, hasRunningSessions) {
    const host = hostsById.get(hostId)
    if (host === undefined) return
    host.lastActivityAt = Date.now()
    if (typeof hasRunningSessions === 'boolean') {
      host.hasRunningSessions = hasRunningSessions
    }
  }

  function listMergedHosts({ reloadConfig = false } = {}) {
    if (!isController) return []
    if (reloadConfig || cachedConfigHosts.length === 0) {
      cachedConfigHosts = state.useSshConfig !== false ? loadSshConfigHosts() : []
    }
    const merged = []
    const byKey = new Map()
    for (const item of state.hosts ?? []) {
      const key = item.id.toLowerCase()
      byKey.set(key, { ...item, source: 'manual' })
      merged.push(byKey.get(key))
    }
    if (state.useSshConfig !== false) {
      for (const item of cachedConfigHosts) {
        const key = item.id.toLowerCase()
        if (byKey.has(key)) continue
        byKey.set(key, { ...item, source: 'ssh-config' })
        merged.push(byKey.get(key))
      }
    }
    return merged
  }

  async function listHosts() {
    return listMergedHosts({ reloadConfig: true })
  }

  async function assertValidHost(hostId) {
    if (typeof hostId !== 'string' || hostId.trim() === '') {
      throw new Error('SSH host id is required.')
    }
    const clean = hostId.trim()
    let found = listMergedHosts().find((item) => item.id === clean)
    if (found === undefined) {
      found = listMergedHosts({ reloadConfig: true }).find((item) => item.id === clean)
    }
    if (found === undefined) {
      throw new Error(`Unknown SSH host "${clean}".`)
    }
    return found
  }

  function addHost(rawInput) {
    let spec = null
    if (typeof rawInput === 'string') {
      const parsed = parseSshTargetInput(rawInput)
      if (parsed === null) throw new Error('Invalid SSH target.')
      const id = parsed.user ? `${parsed.user}@${parsed.host}` : parsed.host
      spec = normalizeSshHostEntry({ ...parsed, id, label: id })
    } else if (rawInput !== null && typeof rawInput === 'object') {
      if (typeof rawInput.quickTarget === 'string' && rawInput.quickTarget.trim() !== '' && !rawInput.host) {
        const parsed = parseSshTargetInput(rawInput.quickTarget)
        if (parsed === null) throw new Error('Invalid SSH target.')
        spec = normalizeSshHostEntry({
          ...parsed,
          ...rawInput,
          host: rawInput.host || parsed.host,
          user: rawInput.user || parsed.user,
          port: rawInput.port || parsed.port,
          identityFile: rawInput.identityFile || parsed.identityFile,
          proxyJump: rawInput.proxyJump || parsed.proxyJump,
          extraArgs: rawInput.extraArgs || parsed.extraArgs,
        })
      } else {
        spec = normalizeSshHostEntry(rawInput)
      }
    }
    if (spec === null) throw new Error('Host address is required.')

    const existsIdx = state.hosts.findIndex((h) => h.id.toLowerCase() === spec.id.toLowerCase())
    if (existsIdx >= 0) {
      state.hosts[existsIdx] = spec
    } else {
      state.hosts.push(spec)
    }
    state.lastHost = spec.id
    writeState(state)
    return spec
  }

  function updateHost(hostId, patch) {
    const cleanId = typeof hostId === 'string' ? hostId.trim() : ''
    if (cleanId === '') throw new Error('SSH host id is required.')
    const idx = state.hosts.findIndex((h) => h.id === cleanId)
    if (idx < 0) throw new Error(`Manual SSH host "${cleanId}" not found.`)
    const merged = normalizeSshHostEntry({ ...state.hosts[idx], ...patch, id: cleanId })
    if (merged === null) throw new Error('Invalid SSH host configuration.')
    state.hosts[idx] = merged
    writeState(state)
    return merged
  }

  async function removeHost(hostId) {
    const cleanId = typeof hostId === 'string' ? hostId.trim() : ''
    if (cleanId === '') return { ok: false, error: 'SSH host id is required.' }
    await stopHost(cleanId).catch(() => {})
    state.hosts = state.hosts.filter((h) => h.id !== cleanId)
    delete state.sshWorkspaces[cleanId]
    delete state.hostColors[cleanId]
    delete state.portByHost[cleanId]
    delete state.remotePortByHost[cleanId]
    delete state.lastPathByHost[cleanId]
    if (state.lastHost === cleanId) state.lastHost = null
    probeById.delete(cleanId)
    hostsById.delete(cleanId)
    writeState(state)
    return { ok: true }
  }

  async function callGuest(hostId, payload, timeoutMs = 10_000, { allowStarting = false } = {}) {
    const host = hostsById.get(hostId)
    const statusOk = host !== undefined && (host.status === 'running' || (allowStarting && host.status === 'starting'))
    if (!statusOk || !Number.isInteger(host.port) || host.token === null) {
      return { ok: false, skipped: true, status: 0, body: null }
    }
    touchActivity(hostId)
    const headers = { 'x-dsh-workbench-ssh-token': host.token }
    if (typeof host.authCookie === 'string' && host.authCookie !== '') {
      headers.cookie = host.authCookie
    }
    return postLoopbackJson(
      host.port,
      ROUTE_PATH,
      payload,
      headers,
      timeoutMs,
      { remotePort: host.remotePort ?? host.port },
    )
  }

  /** Push local DSH settings (theme, locale, chat display, permissions, default model, etc.) into a remote SSH Host. */
  async function syncDshSettingsToGuest(hostId, { allowStarting = false } = {}) {
    if (!isController || state.syncDshSettings === false) {
      return { ok: true, skipped: true, applied: [] }
    }
    const payload = collectLocalSettingsPayload(ctx)
    if (!payload.available) {
      return { ok: true, skipped: true, applied: [] }
    }
    const res = await callGuest(
      hostId,
      { action: 'guest-sync-settings', sections: payload.sections },
      10_000,
      { allowStarting },
    )
    if (!res.ok || res.body?.ok !== true) {
      return { ok: false, skipped: res.skipped === true, applied: [], error: res.body?.error ?? null }
    }
    const applied = Array.isArray(res.body.applied) ? res.body.applied : []
    if (applied.length > 0) {
      appendLog(hostId, `Synced DSH settings from local controller (${applied.join(', ')})`)
    }
    return {
      ok: true,
      applied,
      skipped: Array.isArray(res.body.skipped) ? res.body.skipped : [],
      errors: Array.isArray(res.body.errors) ? res.body.errors : [],
    }
  }

  /** Push current local DSH settings into every running Remote SSH Linux DSH Host. */
  async function syncDshSettingsToAllRunning() {
    if (!isController || state.syncDshSettings === false) return { ok: true, results: {} }
    const results = {}
    const targets = [...hostsById.entries()]
      .filter(([, host]) => host.status === 'running')
      .map(([hostId]) => hostId)
    await Promise.all(targets.map(async (hostId) => {
      results[hostId] = await syncDshSettingsToGuest(hostId).catch((error) => ({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      }))
    }))
    return { ok: true, results }
  }

  /** Ensure the local controller holds a valid `dsh-auth-*` browser session cookie for proxying. */
  async function ensureGuestCookie(hostId, { forceRefresh = false } = {}) {
    const host = hostsById.get(hostId)
    if (host === undefined || !Number.isInteger(host.port)) return null
    if (!forceRefresh && typeof host.authCookie === 'string' && host.authCookie !== '') {
      return host.authCookie
    }
    if (forceRefresh || host.authUrl === null || !host.authUrl.includes('token=')) {
      if (host.token !== null) {
        const authRes = await postLoopbackJson(
          host.port,
          ROUTE_PATH,
          { action: 'guest-auth-url' },
          { 'x-dsh-workbench-ssh-token': host.token },
          4000,
          { remotePort: host.remotePort ?? host.port },
        )
        if (authRes.ok && typeof authRes.body?.authUrl === 'string' && authRes.body.authUrl.includes('token=')) {
          host.authUrl = rewriteUrlPort(authRes.body.authUrl, host.port)
        }
      }
    }
    if (typeof host.authUrl === 'string' && host.authUrl.includes('token=')) {
      const exchanged = await exchangeLaunchCookie(host.authUrl, 5000, {
        remotePort: host.remotePort ?? host.port,
      })
      if (exchanged.ok && exchanged.cookie !== null) {
        host.authCookie = exchanged.cookie
        return host.authCookie
      }
    }
    return host.authCookie
  }

  /** Resolve upstream loopback tunnel connection info for the local reverse proxy. */
  async function getProxyTarget(hostId) {
    const host = hostsById.get(hostId)
    if (host === undefined || host.status !== 'running' || !Number.isInteger(host.port)) {
      return null
    }
    touchActivity(hostId)
    if (host.authCookie === null && (host.authUrl !== null || host.token !== null)) {
      await ensureGuestCookie(hostId).catch(() => null)
    }
    const remotePort = host.remotePort ?? host.port
    return {
      hostId,
      port: host.port,
      remotePort,
      origin: `http://127.0.0.1:${remotePort}`,
      authCookie: host.authCookie,
    }
  }

  function upsertCachedWorkspace(hostId, rawWorkspace) {
    const normalized = normalizeCachedWorkspace(rawWorkspace)
    if (normalized === null) return null
    const list = Array.isArray(state.sshWorkspaces[hostId]) ? [...state.sshWorkspaces[hostId]] : []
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
    state.sshWorkspaces[hostId] = list
    writeState(state)
    return list[idx >= 0 ? idx : list.length - 1]
  }

  function replaceCachedWorkspaces(hostId, rawWorkspaces, { hasRunningSessions } = {}) {
    if (typeof hostId !== 'string' || hostId.trim() === '' || !Array.isArray(rawWorkspaces)) return false
    const prevList = Array.isArray(state.sshWorkspaces[hostId]) ? state.sshWorkspaces[hostId] : []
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
    state.sshWorkspaces[hostId] = nextList
    touchActivity(hostId, hasRunningSessions)
    writeState(state)
    return true
  }

  function removeCachedWorkspace(hostId, { workspaceId = null, path = null } = {}) {
    const list = Array.isArray(state.sshWorkspaces[hostId]) ? state.sshWorkspaces[hostId] : []
    if (list.length === 0) return false
    const normPath = typeof path === 'string' && path.trim() !== '' ? normalizeLinuxPath(path) : null
    const next = list.filter((item) => {
      if (workspaceId !== null && item.workspaceId === workspaceId) return false
      if (normPath !== null && item.path === normPath) return false
      return true
    })
    if (next.length === list.length) return false
    if (next.length === 0) delete state.sshWorkspaces[hostId]
    else state.sshWorkspaces[hostId] = next
    writeState(state)
    return true
  }

  /** Probe remote Linux OS, Node.js, DSH binary, installed plugins, and remote CLIs via SSH. */
  async function inspectHost(hostId) {
    const hostSpec = await assertValidHost(hostId)
    const script = [
      SSH_CLEAN_PATH_SH,
      'os_name=$(uname -s 2>/dev/null || echo unknown)',
      'arch_name=$(uname -m 2>/dev/null || echo x86_64)',
      'node_bin=$(command -v node 2>/dev/null || true)',
      'node_ver=""',
      '[ -n "$node_bin" ] && node_ver=$("$node_bin" -v 2>/dev/null || true)',
      'npm_bin=$(command -v npm 2>/dev/null || true)',
      'pnpm_bin=$(command -v pnpm 2>/dev/null || true)',
      'dsh_bin=""',
      'if [ -x "$HOME/.dsh-ssh/runtime/node_modules/.bin/dsh" ]; then dsh_bin="$HOME/.dsh-ssh/runtime/node_modules/.bin/dsh"; else dsh_bin=$(command -v dsh 2>/dev/null || true); fi',
      'dsh_ver=""',
      'if [ -f "$HOME/.dsh-ssh/runtime/node_modules/@deepseek-ai/dsh/package.json" ]; then dsh_ver=$(sed -n \'s/.*"version"[[:space:]]*:[[:space:]]*"\\([^"]*\\)".*/\\1/p\' "$HOME/.dsh-ssh/runtime/node_modules/@deepseek-ai/dsh/package.json" | head -n1); fi',
      'web_pkg="$HOME/.dsh/profiles/web/package.json"',
      'has_cli_bridge=0',
      'has_ssh_bridge=0',
      'if [ -f "$web_pkg" ]; then grep -q "@dsh-workbench/cli-bridge" "$web_pkg" 2>/dev/null && has_cli_bridge=1; grep -q "@dsh-workbench/remote-ssh" "$web_pkg" 2>/dev/null && has_ssh_bridge=1; fi',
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
      'printf "HOME=%s\\nOS=%s\\nARCH=%s\\nNODE=%s\\nNODE_VER=%s\\nNPM=%s\\nPNPM=%s\\nDSH=%s\\nDSH_VER=%s\\nCLI_BRIDGE=%s\\nSSH_BRIDGE=%s\\nCLIS=%s\\n" "$HOME" "$os_name" "$arch_name" "$node_bin" "$node_ver" "$npm_bin" "$pnpm_bin" "$dsh_bin" "$dsh_ver" "$has_cli_bridge" "$has_ssh_bridge" "$clis"',
    ].join('\n')

    const res = await runSsh(hostSpec, 'sh -s', {
      ...getSshExecOptions(),
      timeoutMs: 18_000,
      stdinText: script,
    })
    if (!res.ok) {
      const info = {
        probedAt: Date.now(),
        ok: false,
        error: res.err || 'SSH connection failed',
        os: null,
        home: null,
        arch: null,
        nodeBin: null,
        nodeVersion: null,
        nodeReady: false,
        dshBin: null,
        dshVersion: null,
        dshReady: false,
        hasCliBridge: false,
        hasSshBridge: false,
        clis: [],
      }
      probeById.set(hostSpec.id, info)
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
    const osName = kv.OS || 'Linux'
    const isLinux = osName.toLowerCase() === 'linux'
    const info = {
      probedAt: Date.now(),
      ok: isLinux,
      error: isLinux ? null : `Remote OS "${osName}" is not supported (Linux required).`,
      os: osName,
      home: kv.HOME || null,
      arch: kv.ARCH || 'x86_64',
      nodeBin: kv.NODE || null,
      nodeVersion: kv.NODE_VER || null,
      nodeReady: Boolean(kv.NODE) && nodeSupportsDsh(kv.NODE_VER),
      npmBin: kv.NPM || null,
      pnpmBin: kv.PNPM || null,
      dshBin: kv.DSH || null,
      dshVersion: kv.DSH_VER || null,
      dshReady: isLinux && Boolean(kv.DSH) && nodeSupportsDsh(kv.NODE_VER),
      hasCliBridge: kv.CLI_BRIDGE === '1',
      hasSshBridge: kv.SSH_BRIDGE === '1',
      clis,
    }
    probeById.set(hostSpec.id, info)
    return info
  }

  /** Sync visual settings into the remote host's `$HOME/.dsh/dsh-workbench/remote-ssh.json`. */
  async function syncGuestConfig(hostId) {
    const hostSpec = await assertValidHost(hostId)
    const guestCfg = {
      iconColorMode: state.iconColorMode,
      iconColor: resolveColor(state, hostSpec.id),
      hostColors: state.hostColors,
      showHostBadge: state.showHostBadge,
    }
    const cmd = 'mkdir -p "$HOME/.dsh/dsh-workbench" && cat > "$HOME/.dsh/dsh-workbench/remote-ssh.json"'
    await runSsh(hostSpec, cmd, {
      ...getSshExecOptions(),
      timeoutMs: 12_000,
      stdinText: JSON.stringify(guestCfg, null, 2),
    })
  }

  /** Run a streaming setup step on the remote host over SSH, appending output to the host log buffer. */
  function runSshStep(hostSpec, shScript, { timeoutMs = 10 * 60_000, envVars = {} } = {}) {
    return new Promise((resolveStep) => {
      const envPrefix = Object.entries(envVars)
        .map(([k, v]) => `export ${k}=${JSON.stringify(String(v))}`)
        .join('\n')
      const fullScript = `${envPrefix}\nset -e\n${SSH_CLEAN_PATH_SH}\n${shScript}`.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
      const { sshBinary, strictHostKeyChecking } = getSshExecOptions()
      const sshArgs = [
        ...buildSshArgs(hostSpec, { strictHostKeyChecking, batchMode: true, connectTimeout: 20 }),
        'sh -s',
      ]

      let child
      try {
        child = spawn(sshBinary || 'ssh', sshArgs, {
          stdio: ['pipe', 'pipe', 'pipe'],
          windowsHide: true,
        })
        child.stdin.on('error', () => {})
        child.stdin.end(fullScript, 'utf8')
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error)
        appendLog(hostSpec.id, `ERROR: ${msg}`)
        resolveStep({ ok: false, error: msg })
        return
      }
      let tailErr = ''
      let settled = false
      const timer = setTimeout(() => {
        if (settled) return
        settled = true
        try { child.kill() } catch { /* ignore */ }
        appendLog(hostSpec.id, 'ERROR: step timed out')
        resolveStep({ ok: false, error: 'Setup step timed out' })
      }, timeoutMs)
      if (typeof timer.unref === 'function') timer.unref()

      child.stdout.setEncoding('utf8')
      child.stdout.on('data', (chunk) => appendLog(hostSpec.id, chunk))
      child.stderr.setEncoding('utf8')
      child.stderr.on('data', (chunk) => {
        appendLog(hostSpec.id, chunk)
        tailErr = (tailErr + chunk).slice(-4000)
      })
      child.on('error', (error) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        appendLog(hostSpec.id, `ERROR: ${error.message}`)
        resolveStep({ ok: false, error: error.message })
      })
      child.on('close', (code) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        if (code === 0) resolveStep({ ok: true })
        else resolveStep({ ok: false, error: tailErr.trim() || `SSH exited with code ${code}` })
      })
    })
  }

  /** Upload one local plugin directory to `$HOME/.dsh-ssh/plugins/<name>` via gzipped ustar over SSH stdin. */
  async function uploadPluginToRemote(hostSpec, localPluginDir, pluginName) {
    const archive = createTarGzBuffer(localPluginDir, PLUGIN_PACKAGE_ENTRIES)
    const cmd = [
      `rm -rf "$HOME/.dsh-ssh/plugins/${pluginName}"`,
      `mkdir -p "$HOME/.dsh-ssh/plugins/${pluginName}"`,
      `tar -xzf - -C "$HOME/.dsh-ssh/plugins/${pluginName}"`,
      `_nm="$HOME/.dsh/profiles/web/node_modules/@dsh-workbench/${pluginName}"`,
      'if [ -d "$_nm" ]; then',
      '  _target=$(readlink -f "$_nm" 2>/dev/null || echo "$_nm")',
      `  _src_real=$(readlink -f "$HOME/.dsh-ssh/plugins/${pluginName}" 2>/dev/null || echo "$HOME/.dsh-ssh/plugins/${pluginName}")`,
      '  if [ "$_target" != "$_src_real" ]; then',
      `    for _item in package.json index.js client.js cordis.patch.yml icon.svg README.md locale docs; do [ -e "$HOME/.dsh-ssh/plugins/${pluginName}/$_item" ] && rm -rf "$_target/$_item" && cp -R "$HOME/.dsh-ssh/plugins/${pluginName}/$_item" "$_target/"; done`,
      '  fi',
      'fi',
    ].join(' && ')
    const res = await runSsh(hostSpec, cmd, {
      ...getSshExecOptions(),
      timeoutMs: 90_000,
      stdinBuffer: archive,
    })
    if (!res.ok) {
      throw new Error(`Failed to upload plugin "${pluginName}": ${res.err}`)
    }
  }

  /**
   * One-click Linux DSH Host bootstrap on a remote SSH Linux server:
   * 1. Ensure Linux Node.js >= 24.9 (downloads portable official LTS into ~/.dsh-ssh/node if missing).
   * 2. Install `@deepseek-ai/dsh` into ~/.dsh-ssh/runtime.
   * 3. Upload & register `@dsh-workbench/remote-ssh` and `@dsh-workbench/cli-bridge` into `~/.dsh/profiles/web`.
   * 4. Optionally copy local DeepSeek credentials if missing on remote.
   */
  async function setupHost(hostId, { syncPluginsOnly = false } = {}) {
    const hostSpec = await assertValidHost(hostId)
    if (setupInFlight.has(hostSpec.id)) return setupInFlight.get(hostSpec.id)

    const host = getOrCreateHostEntry(hostSpec.id)
    const prevStatus = host.status
    if (!syncPluginsOnly) {
      host.status = 'deploying'
      host.lastError = null
      host.logs = []
    }

    const job = (async () => {
      try {
        if (!syncPluginsOnly) {
          appendLog(hostSpec.id, `=== Deploying Linux DSH Host on SSH "${hostSpec.label}" (${hostSpec.host}) ===`)
          const probe = await inspectHost(hostSpec.id)
          if (!probe.ok) {
            throw new Error(probe.error || 'Unable to inspect remote SSH host.')
          }

          // Step 1: Ensure Linux Node.js >= 24.9
          if (!probe.nodeReady) {
            const nodeVer = nodeSupportsDsh(state.nodeVersion) ? state.nodeVersion : DEFAULT_NODE_VERSION
            appendLog(hostSpec.id, `Linux Node.js >= 24.9 not found; downloading portable Node.js v${nodeVer}...`)
            const nodeStep = await runSshStep(hostSpec, `
ARCH=$(uname -m)
case "$ARCH" in
  x86_64|amd64) NARCH="x64" ;;
  aarch64|arm64) NARCH="arm64" ;;
  *) echo "Unsupported architecture: $ARCH" >&2; exit 1 ;;
esac
mkdir -p "$HOME/.dsh-ssh/tmp" "$HOME/.dsh-ssh/node"
URL="https://nodejs.org/dist/v${nodeVer}/node-v${nodeVer}-linux-\${NARCH}.tar.gz"
TAR="$HOME/.dsh-ssh/tmp/node.tar.gz"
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
rm -rf "$HOME/.dsh-ssh/node"
mkdir -p "$HOME/.dsh-ssh/node"
tar -xzf "$TAR" --strip-components=1 -C "$HOME/.dsh-ssh/node"
rm -f "$TAR"
"$HOME/.dsh-ssh/node/bin/node" -v
`, { timeoutMs: 5 * 60_000 })
            if (!nodeStep.ok) throw new Error(`Node.js bootstrap failed: ${nodeStep.error}`)
          } else {
            appendLog(hostSpec.id, `Using remote Linux Node.js ${probe.nodeVersion} (${probe.nodeBin})`)
          }

          // Step 2: Install @deepseek-ai/dsh into ~/.dsh-ssh/runtime
          const dshVer = state.dshVersion || DEFAULT_DSH_VERSION
          appendLog(hostSpec.id, `Installing @deepseek-ai/dsh@${dshVer} into ~/.dsh-ssh/runtime ...`)
          const dshStep = await runSshStep(hostSpec, `
mkdir -p "$HOME/.dsh-ssh/runtime"
cd "$HOME/.dsh-ssh/runtime"
if [ ! -f package.json ]; then
  printf '{"name":"dsh-ssh-runtime","private":true}\\n' > package.json
fi
npm install --no-audit --no-fund "@deepseek-ai/dsh@${dshVer}"
"$HOME/.dsh-ssh/runtime/node_modules/.bin/dsh" --version || true
`, { timeoutMs: 10 * 60_000 })
          if (!dshStep.ok) throw new Error(`@deepseek-ai/dsh install failed: ${dshStep.error}`)
        }

        // Step 3: Upload workbench plugins via tar.gz over SSH stdin & register in `web` profile
        appendLog(hostSpec.id, 'Syncing dsh-workbench plugins to remote profile "web"...')
        await uploadPluginToRemote(hostSpec, PLUGIN_DIR, 'remote-ssh')
        const pkgsToAdd = ['"$HOME/.dsh-ssh/plugins/remote-ssh"']
        if (state.syncCliBridge && existsSync(CLI_BRIDGE_DIR)) {
          await uploadPluginToRemote(hostSpec, CLI_BRIDGE_DIR, 'cli-bridge')
          pkgsToAdd.push('"$HOME/.dsh-ssh/plugins/cli-bridge"')
        }
        if (!syncPluginsOnly) {
          const regStep = await runSshStep(hostSpec, [
            'DSH_BIN="$HOME/.dsh-ssh/runtime/node_modules/.bin/dsh"',
            '[ -x "$DSH_BIN" ] || DSH_BIN=$(command -v dsh)',
            'if ! command -v pnpm >/dev/null 2>&1; then npm install --no-audit --no-fund --prefix "$HOME/.dsh-ssh/runtime" pnpm; fi',
            `"$DSH_BIN" plugin --profile web add ${pkgsToAdd.join(' ')}`,
          ].join('\n'), { timeoutMs: 5 * 60_000 })
          if (!regStep.ok) throw new Error(`Plugin installation failed: ${regStep.error}`)
        }

        // Step 4: Optional credential sync (only if remote has none yet)
        const localCreds = join(DSH_HOME, '.credentials.yaml')
        if (!syncPluginsOnly && state.syncCredentials && existsSync(localCreds)) {
          const credsContent = readFileSync(localCreds, 'utf8')
          const credRes = await runSsh(
            hostSpec,
            'mkdir -p "$HOME/.dsh" && if [ ! -f "$HOME/.dsh/.credentials.yaml" ]; then cat > "$HOME/.dsh/.credentials.yaml" && chmod 600 "$HOME/.dsh/.credentials.yaml" && echo "SYNCED"; fi',
            { ...getSshExecOptions(), timeoutMs: 15_000, stdinText: credsContent },
          )
          if (credRes.ok && credRes.out.includes('SYNCED')) {
            appendLog(hostSpec.id, 'Synced DeepSeek credentials to remote ~/.dsh/.credentials.yaml')
          }
        }

        // Step 5: Sync visual preferences
        await syncGuestConfig(hostSpec.id).catch(() => {})

        const refreshed = await inspectHost(hostSpec.id)
        if (!syncPluginsOnly) {
          host.status = prevStatus === 'running'
            ? 'running'
            : (prevStatus === 'starting' ? 'starting' : 'stopped')
          appendLog(hostSpec.id, '=== Deployment complete ===')
        }
        return { ok: true, probe: refreshed }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (!syncPluginsOnly) {
          host.status = 'error'
          host.lastError = message
        }
        appendLog(hostSpec.id, `ERROR: ${message}`)
        return { ok: false, error: message }
      } finally {
        setupInFlight.delete(hostSpec.id)
      }
    })()

    setupInFlight.set(hostSpec.id, job)
    return job
  }

  /** Allocate a guaranteed-free loopback port on the remote Linux server (preferring `desiredPort`). */
  async function allocateRemotePort(hostSpec, desiredPort) {
    const script = [
      SSH_CLEAN_PATH_SH,
      `node -e 'const net=require("net");const tryP=(p)=>new Promise((r)=>{const s=net.createServer();s.on("error",()=>r(null));s.listen(p,"127.0.0.1",()=>{const a=s.address().port;s.close(()=>r(a))})});(async()=>{const d=${Number.isInteger(desiredPort) ? desiredPort : 0};const p=(d>=1024&&d<=65535?await tryP(d):null)||await tryP(0);if(!p)process.exit(1);process.stdout.write(String(p))})()'`,
    ].join('\n')
    const res = await runSsh(hostSpec, 'sh -s', {
      ...getSshExecOptions(),
      timeoutMs: 12_000,
      stdinText: script,
    })
    if (res.ok) {
      const parsed = Number(res.out.trim().split('\n').pop())
      if (Number.isInteger(parsed) && parsed >= 1024 && parsed <= 65535) return parsed
    }
    return desiredPort
  }

  /** Register a Linux directory as a Workspace inside the running Remote SSH Linux DSH Host. */
  async function registerRemoteWorkspace(hostId, linuxPath) {
    return callGuest(hostId, { action: 'guest-create-workspace', path: linuxPath }, 10_000)
  }

  /** Delete a Workspace inside the running Remote SSH Linux DSH Host. */
  async function deleteRemoteWorkspace(hostId, workspaceId) {
    if (typeof workspaceId !== 'string' || workspaceId.trim() === '') return { ok: false, skipped: true }
    return callGuest(hostId, { action: 'guest-delete-workspace', workspaceId }, 10_000)
  }

  /** Pull the authoritative workspace list from a running Remote SSH Linux DSH Host into local cache. */
  async function syncWorkspacesFromGuest(hostId) {
    const res = await callGuest(hostId, { action: 'guest-list-workspaces' }, 10_000)
    if (!res.ok || !Array.isArray(res.body?.workspaces)) return { ok: false }
    const prevList = Array.isArray(state.sshWorkspaces[hostId]) ? state.sshWorkspaces[hostId] : []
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
    state.sshWorkspaces[hostId] = merged
    writeState(state)
    return { ok: true, workspaces: merged }
  }

  /**
   * Add a remote SSH workspace natively inside the remote Linux DSH Host.
   * Starts the remote Linux DSH Host + SSH tunnel on demand if currently stopped.
   */
  async function addSshWorkspace(hostId, rawLinuxPath) {
    const hostSpec = await assertValidHost(hostId)
    const linuxPath = normalizeLinuxPath(rawLinuxPath)
    if (!isHostRunning(hostSpec.id)) {
      const started = await startHost(hostSpec.id)
      if (!started.ok) {
        return { ok: false, error: started.error ?? `Failed to start Linux DSH Host on "${hostSpec.label}".` }
      }
    }
    const remote = await registerRemoteWorkspace(hostSpec.id, linuxPath)
    if (!remote.ok || remote.body?.ok !== true) {
      return { ok: false, error: remote.body?.error ?? `Failed to create workspace "${linuxPath}" on "${hostSpec.label}".` }
    }
    const created = remote.body.workspace ?? { workspaceId: null, path: linuxPath, title: workspaceTitleFromPath(linuxPath) }
    const saved = upsertCachedWorkspace(hostSpec.id, {
      workspaceId: created.workspaceId ?? null,
      path: created.path ?? linuxPath,
      title: created.title ?? workspaceTitleFromPath(created.path ?? linuxPath),
    })
    state.lastHost = hostSpec.id
    state.lastPickerTab = 'ssh'
    state.lastPathByHost[hostSpec.id] = saved?.path ?? linuxPath
    writeState(state)
    return { ok: true, hostId: hostSpec.id, workspace: saved, host: serializeHost(hostSpec.id) }
  }

  /** Remove a remote SSH workspace from the remote Linux DSH Host (when running) and local sidebar cache. */
  async function removeSshWorkspace(hostId, { workspaceId = null, path = null } = {}) {
    const cleanId = typeof hostId === 'string' ? hostId.trim() : ''
    if (cleanId === '') throw new Error('SSH host id is required.')
    let targetId = typeof workspaceId === 'string' && workspaceId.trim() !== '' ? workspaceId.trim() : null
    if (targetId === null && typeof path === 'string' && path.trim() !== '') {
      const normPath = normalizeLinuxPath(path)
      const cached = (state.sshWorkspaces[cleanId] ?? []).find((item) => item.path === normPath)
      if (typeof cached?.workspaceId === 'string' && cached.workspaceId !== '') {
        targetId = cached.workspaceId
      }
    }
    if (isHostRunning(cleanId) && targetId !== null) {
      await deleteRemoteWorkspace(cleanId, targetId).catch(() => {})
    }
    removeCachedWorkspace(cleanId, { workspaceId: targetId, path })
    return { ok: true }
  }

  /** Start the native Linux DSH Host on a remote SSH server and establish its SSH local tunnel. */
  async function startHost(hostId) {
    const existing = startInFlight.get(hostId)
    if (existing !== undefined) return existing
    const hostSpec = await assertValidHost(hostId)
    const inFlight = startInFlight.get(hostSpec.id)
    if (inFlight !== undefined) return inFlight

    const host = getOrCreateHostEntry(hostSpec.id)
    if (host.status === 'running' && host.url !== null) {
      const alive = await probeHttp(`${host.url}/`, 1500, `127.0.0.1:${host.remotePort ?? host.port}`)
      if (alive.ok) {
        if (alive.status === 401 && (host.authUrl === null || host.authCookie === null)) {
          await ensureGuestCookie(hostSpec.id, { forceRefresh: host.authCookie === null })
        }
        notifyHostChange(hostSpec.id, true)
        touchActivity(hostSpec.id)
        return { ok: true, host: serializeHost(hostSpec.id) }
      }
    }
    if (host.status === 'deploying') {
      return { ok: false, error: `Remote SSH Host for "${hostSpec.label}" is already ${host.status}.` }
    }

    host.status = 'starting'
    host.lastError = null
    appendLog(hostSpec.id, `Preparing Linux DSH Host on SSH "${hostSpec.label}" (${hostSpec.host}) ...`)

    const job = (async () => {
      try {
        let probe = await inspectHost(hostSpec.id)
        if (host.status === 'stopped') {
          return { ok: false, error: 'Remote Linux DSH Host startup was cancelled.' }
        }
        if (!probe.ok) {
          throw new Error(probe.error || `Cannot reach SSH host "${hostSpec.label}".`)
        }
        if (!probe.dshReady) {
          const deployed = await setupHost(hostSpec.id)
          if (!deployed.ok) return { ok: false, error: deployed.error ?? 'Failed to deploy remote Linux DSH Host.' }
          probe = deployed.probe
          if (host.status === 'stopped') {
            return { ok: false, error: 'Remote Linux DSH Host startup was cancelled.' }
          }
          host.status = 'starting'
        } else {
          await syncGuestConfig(hostSpec.id).catch(() => {})
          if (probe.hasSshBridge || probe.hasCliBridge) {
            await setupHost(hostSpec.id, { syncPluginsOnly: true }).catch(() => {})
          }
        }
        if (host.status === 'stopped') {
          return { ok: false, error: 'Remote Linux DSH Host startup was cancelled.' }
        }

        const existingLocalPref = state.portByHost[hostSpec.id]
        const usedLocalPorts = new Set([...hostsById.values()].map((item) => item.port).filter(Boolean))
        let desiredLocal = Number.isInteger(existingLocalPref) ? existingLocalPref : (cfg.portBase ?? DEFAULT_PORT_BASE)
        while (usedLocalPorts.has(desiredLocal)) desiredLocal += 1
        const localPort = await findFreePort(desiredLocal)

        const desiredRemote = Number.isInteger(state.remotePortByHost[hostSpec.id])
          ? state.remotePortByHost[hostSpec.id]
          : localPort
        const remotePort = await allocateRemotePort(hostSpec, desiredRemote)

        state.portByHost[hostSpec.id] = localPort
        state.remotePortByHost[hostSpec.id] = remotePort
        writeState(state)

        const token = randomBytes(16).toString('hex')
        const color = resolveColor(state, hostSpec.id)

        host.status = 'starting'
        host.port = localPort
        host.remotePort = remotePort
        host.url = `http://127.0.0.1:${localPort}`
        host.authUrl = null
        host.authCookie = null
        host.token = token
        host.lastError = null
        host.hasRunningSessions = false
        appendLog(
          hostSpec.id,
          `Starting remote Linux DSH Host (remote 127.0.0.1:${remotePort} -> local tunnel 127.0.0.1:${localPort}) ...`,
        )

        const launchScript = [
          SSH_CLEAN_PATH_SH,
          'mkdir -p "$HOME/.dsh-ssh"',
          `echo $$ > "$HOME/.dsh-ssh/host-${remotePort}.pid"`,
          `export DSH_WORKBENCH_SSH_HOST=${JSON.stringify(hostSpec.id)}`,
          `export DSH_WORKBENCH_SSH_HOST_LABEL=${JSON.stringify(hostSpec.label)}`,
          `export DSH_WORKBENCH_SSH_TOKEN=${JSON.stringify(token)}`,
          `export DSH_WORKBENCH_SSH_COLOR=${JSON.stringify(color)}`,
          `export DSH_WORKBENCH_SSH_BADGE=${state.showHostBadge ? '1' : '0'}`,
          'DSH_BIN="$HOME/.dsh-ssh/runtime/node_modules/.bin/dsh"',
          '[ -x "$DSH_BIN" ] || DSH_BIN=$(command -v dsh)',
          `exec "$DSH_BIN" --profile web --no-open --host 127.0.0.1 --port ${remotePort}`,
        ].join('\n').replace(/\r\n/g, '\n').replace(/\r/g, '\n')

        const { sshBinary, strictHostKeyChecking } = getSshExecOptions()
        const sshArgs = [
          ...buildSshArgs(hostSpec, {
            strictHostKeyChecking,
            forwardLocalPort: localPort,
            forwardRemotePort: remotePort,
            batchMode: true,
            connectTimeout: 20,
            serverAliveInterval: 15,
            serverAliveCountMax: 3,
          }),
          'sh -s',
        ]

        let child
        try {
          child = spawn(sshBinary || 'ssh', sshArgs, {
            stdio: ['pipe', 'pipe', 'pipe'],
            windowsHide: true,
          })
          child.stdin.on('error', () => {})
          child.stdin.end(launchScript, 'utf8')
        } catch (error) {
          host.status = 'error'
          host.lastError = error instanceof Error ? error.message : String(error)
          appendLog(hostSpec.id, `Failed to spawn SSH tunnel: ${host.lastError}`)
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
            const found = extractAuthenticatedUrl(line, remotePort)
            if (found !== null) {
              host.authUrl = rewriteUrlPort(found, localPort)
              break
            }
          }
        }

        child.stdout.setEncoding('utf8')
        child.stdout.on('data', (chunk) => {
          scanAuthOutput(chunk, false)
          appendLog(hostSpec.id, chunk)
        })
        child.stderr.setEncoding('utf8')
        child.stderr.on('data', (chunk) => {
          scanAuthOutput(chunk, true)
          appendLog(hostSpec.id, chunk)
        })
        child.on('error', (error) => {
          if (host.child !== child) return
          host.status = 'error'
          host.lastError = error.message
          host.authCookie = null
          host.child = null
          host.pid = null
          host.hasRunningSessions = false
          notifyHostChange(hostSpec.id, false)
          appendLog(hostSpec.id, `SSH process error: ${error.message}`)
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
              host.lastError = `Remote SSH DSH Host exited (${signal ?? `code ${code}`})`
            } else if (wasStarting) {
              host.lastError = 'Remote SSH DSH Host exited before becoming ready'
            }
          }
          notifyHostChange(hostSpec.id, false)
          appendLog(hostSpec.id, `Remote SSH DSH Host exited (${signal ?? `code ${code}`})`)
        })

        const deadline = Date.now() + 60_000
        while (Date.now() < deadline) {
          if (host.child !== child || host.status === 'error' || host.status === 'stopped') {
            return { ok: false, error: host.lastError ?? 'Remote Linux DSH Host exited during startup.' }
          }
          const check = await probeHttp(`${host.url}/`, 1500, `127.0.0.1:${remotePort}`)
          if (check.ok) {
            if (host.authUrl === null) {
              const authRes = await postLoopbackJson(
                localPort,
                ROUTE_PATH,
                { action: 'guest-auth-url' },
                { 'x-dsh-workbench-ssh-token': token },
                2000,
                { remotePort },
              )
              if (authRes.ok && typeof authRes.body?.authUrl === 'string' && authRes.body.authUrl.includes('token=')) {
                host.authUrl = rewriteUrlPort(authRes.body.authUrl, localPort)
              }
            }
            if (check.status !== 401 || host.authUrl !== null) {
              if (host.authUrl !== null) {
                const exchanged = await exchangeLaunchCookie(host.authUrl, 5000, { remotePort })
                if (exchanged.ok && exchanged.cookie !== null) {
                  host.authCookie = exchanged.cookie
                }
              }
              await syncDshSettingsToGuest(hostSpec.id, { allowStarting: true }).catch(() => {})
              host.status = 'running'
              host.lastActivityAt = Date.now()
              notifyHostChange(hostSpec.id, true)
              appendLog(hostSpec.id, `Remote Linux DSH Host is ready via ${host.url}`)
              const cached = Array.isArray(state.sshWorkspaces[hostSpec.id]) ? [...state.sshWorkspaces[hostSpec.id]] : []
              for (const ws of cached) {
                if (ws.workspaceId === null && typeof ws.path === 'string') {
                  await registerRemoteWorkspace(hostSpec.id, ws.path).catch(() => {})
                }
              }
              await syncWorkspacesFromGuest(hostSpec.id).catch(() => {})
              return { ok: true, host: serializeHost(hostSpec.id) }
            }
          }
          await new Promise((r) => setTimeout(r, 700))
        }

        host.status = 'error'
        host.lastError = 'Timed out waiting for remote Linux DSH Host to listen through SSH tunnel.'
        appendLog(hostSpec.id, `ERROR: ${host.lastError}`)
        return { ok: false, error: host.lastError }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (host.status !== 'stopped') {
          host.status = 'error'
          host.lastError = message
        }
        appendLog(hostSpec.id, `ERROR: ${message}`)
        return { ok: false, error: message }
      } finally {
        startInFlight.delete(hostSpec.id)
      }
    })()

    startInFlight.set(hostSpec.id, job)
    return job
  }

  /** Stop a running Remote SSH Linux DSH Host and close its SSH tunnel cleanly. */
  async function stopHost(hostId) {
    const host = hostsById.get(hostId)
    if (host === undefined) return { ok: true, host: serializeHost(hostId) }
    const child = host.child
    const remotePort = host.remotePort ?? host.port
    host.status = 'stopped'
    host.authUrl = null
    host.authCookie = null
    host.child = null
    host.pid = null
    host.startedAt = null
    host.hasRunningSessions = false
    notifyHostChange(hostId, false)
    if (child !== null) {
      try { child.kill() } catch { /* ignore */ }
    }
    if (Number.isInteger(remotePort)) {
      const hostSpec = listMergedHosts().find((h) => h.id === hostId)
      if (hostSpec !== undefined) {
        const stopCmd = [
          `if [ -f "$HOME/.dsh-ssh/host-${remotePort}.pid" ]; then`,
          `  kill "$(cat "$HOME/.dsh-ssh/host-${remotePort}.pid")" 2>/dev/null || true;`,
          `  rm -f "$HOME/.dsh-ssh/host-${remotePort}.pid";`,
          'fi;',
          `fuser -k ${remotePort}/tcp 2>/dev/null || pkill -f "dsh.*--port ${remotePort}" 2>/dev/null || true`,
        ].join(' ')
        await runSsh(hostSpec, stopCmd, { ...getSshExecOptions(), timeoutMs: 8000 }).catch(() => {})
      }
    }
    appendLog(hostId, 'Remote Linux DSH Host stopped.')
    return { ok: true, host: serializeHost(hostId) }
  }

  async function restartHost(hostId) {
    await stopHost(hostId)
    return startHost(hostId)
  }

  /** Stop idle Remote SSH Hosts when idleSleepMinutes > 0 and no sessions are running. */
  async function checkIdleHosts() {
    if (!isController) return
    const limitMinutes = Number(state.idleSleepMinutes)
    if (!Number.isFinite(limitMinutes) || limitMinutes <= 0) return
    const cutoff = Date.now() - limitMinutes * 60_000
    for (const [hostId, host] of hostsById.entries()) {
      if (host.status !== 'running' || host.hasRunningSessions) continue
      const last = host.lastActivityAt ?? host.startedAt ?? 0
      if (last > 0 && last < cutoff) {
        appendLog(hostId, `Auto-sleeping idle Remote SSH DSH Host after ${limitMinutes}m of inactivity.`)
        await stopHost(hostId).catch(() => {})
      }
    }
  }

  function serializeHost(hostId) {
    const entry = hostsById.get(hostId)
    if (entry === undefined) {
      return {
        status: 'stopped',
        port: state.portByHost[hostId] ?? null,
        remotePort: state.remotePortByHost[hostId] ?? null,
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
      remotePort: entry.remotePort,
      url: entry.status === 'running' ? entry.url : null,
      authUrl: entry.status === 'running' ? (entry.authUrl ?? entry.url) : null,
      proxyPath: entry.status === 'running' ? buildGuestProxyPath(hostId) : null,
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
      const envColor = typeof process.env.DSH_WORKBENCH_SSH_COLOR === 'string' && process.env.DSH_WORKBENCH_SSH_COLOR !== ''
        ? normalizeHexColor(process.env.DSH_WORKBENCH_SSH_COLOR, resolveColor(state, guestHost))
        : resolveColor(state, guestHost)
      const envBadge = process.env.DSH_WORKBENCH_SSH_BADGE !== undefined
        ? process.env.DSH_WORKBENCH_SSH_BADGE !== '0'
        : state.showHostBadge
      return {
        mode: 'guest',
        platform: process.platform,
        guestHost,
        guestHostLabel: guestHostLabel || guestHost,
        settings: {
          iconColorMode: state.iconColorMode,
          iconColor: envColor,
          hostColors: state.hostColors,
          showHostBadge: envBadge,
        },
        hosts: [],
        sshWorkspaces: {},
      }
    }

    const hiddenSet = new Set((state.hiddenHosts ?? []).map((item) => item.toLowerCase()))
    const merged = listMergedHosts()
    const hosts = merged.map((item) => {
      const probe = probeById.get(item.id) ?? null
      return {
        ...item,
        hidden: item.source === 'ssh-config' && hiddenSet.has(item.id.toLowerCase()),
        color: resolveColor(state, item.id),
        defaultColor: defaultColorForHost(item.id),
        probe,
        hostState: serializeHost(item.id),
      }
    })

    return {
      mode: isController ? 'controller' : 'unsupported',
      platform: process.platform,
      guestHost: null,
      guestHostLabel: null,
      cliBridgeAvailable: existsSync(CLI_BRIDGE_DIR),
      settings: {
        iconColorMode: state.iconColorMode,
        iconColor: state.iconColor,
        hostColors: state.hostColors,
        showHostBadge: state.showHostBadge,
        defaultPickerTab: state.defaultPickerTab,
        lastPickerTab: state.lastPickerTab,
        lastHost: state.lastHost,
        lastPathByHost: state.lastPathByHost,
        useSshConfig: state.useSshConfig,
        hiddenHosts: state.hiddenHosts,
        strictHostKeyChecking: state.strictHostKeyChecking,
        sshBinary: state.sshBinary,
        syncCliBridge: state.syncCliBridge,
        syncCredentials: state.syncCredentials,
        syncDshSettings: state.syncDshSettings,
        idleSleepMinutes: state.idleSleepMinutes,
        dshVersion: state.dshVersion,
        nodeVersion: state.nodeVersion,
      },
      hosts,
      sshWorkspaces: state.sshWorkspaces,
    }
  }

  function updateSettings(patch) {
    if (patch === null || typeof patch !== 'object') return
    if (patch.iconColorMode === 'unified' || patch.iconColorMode === 'per-host') {
      state.iconColorMode = patch.iconColorMode
    }
    if (typeof patch.iconColor === 'string') {
      state.iconColor = normalizeHexColor(patch.iconColor, state.iconColor)
    }
    if (patch.hostColors !== null && typeof patch.hostColors === 'object') {
      const next = { ...state.hostColors }
      for (const [k, v] of Object.entries(patch.hostColors)) {
        if (v === null || v === '') delete next[k]
        else if (typeof v === 'string') next[k] = normalizeHexColor(v, defaultColorForHost(k))
      }
      state.hostColors = next
    }
    if (typeof patch.showHostBadge === 'boolean') state.showHostBadge = patch.showHostBadge
    if (['remember', 'ssh', 'local'].includes(patch.defaultPickerTab)) state.defaultPickerTab = patch.defaultPickerTab
    if (patch.lastPickerTab === 'ssh' || patch.lastPickerTab === 'local') state.lastPickerTab = patch.lastPickerTab
    if (typeof patch.lastHost === 'string' && patch.lastHost !== '') state.lastHost = patch.lastHost
    if (typeof patch.useSshConfig === 'boolean') {
      state.useSshConfig = patch.useSshConfig
      cachedConfigHosts = state.useSshConfig ? loadSshConfigHosts() : []
    }
    if (['accept-new', 'yes', 'no'].includes(patch.strictHostKeyChecking)) {
      state.strictHostKeyChecking = patch.strictHostKeyChecking
    }
    if (typeof patch.sshBinary === 'string' && patch.sshBinary.trim() !== '') {
      state.sshBinary = patch.sshBinary.trim()
    }
    const prevSyncDsh = state.syncDshSettings
    if (typeof patch.syncCliBridge === 'boolean') state.syncCliBridge = patch.syncCliBridge
    if (typeof patch.syncCredentials === 'boolean') state.syncCredentials = patch.syncCredentials
    if (typeof patch.syncDshSettings === 'boolean') state.syncDshSettings = patch.syncDshSettings
    if (patch.idleSleepMinutes !== undefined) {
      const n = Number(patch.idleSleepMinutes)
      if (Number.isFinite(n) && n >= 0 && n <= 1440) state.idleSleepMinutes = Math.round(n)
    }
    if (typeof patch.dshVersion === 'string' && patch.dshVersion.trim() !== '') state.dshVersion = patch.dshVersion.trim()
    if (typeof patch.nodeVersion === 'string' && patch.nodeVersion.trim() !== '') state.nodeVersion = patch.nodeVersion.trim()
    if (Array.isArray(patch.hiddenHosts)) {
      state.hiddenHosts = patch.hiddenHosts.map((h) => String(h).trim()).filter(Boolean)
    }
    writeState(state)
    if (isController) {
      for (const [hostId, host] of hostsById.entries()) {
        if (host.status === 'running') void syncGuestConfig(hostId).catch(() => {})
      }
      if (state.syncDshSettings && !prevSyncDsh) {
        void syncDshSettingsToAllRunning().catch(() => {})
      }
    }
  }

  return {
    hostsById,
    getSshExecOptions,
    onHostChange,
    ensureGuestCookie,
    getProxyTarget,
    isHostRunning,
    callGuest,
    touchActivity,
    listHosts,
    listMergedHosts,
    assertValidHost,
    addHost,
    updateHost,
    removeHost,
    inspectHost,
    syncGuestConfig,
    syncDshSettingsToGuest,
    syncDshSettingsToAllRunning,
    setupHost,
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
    addSshWorkspace,
    removeSshWorkspace,
    serializeHost,
    snapshot,
    updateSettings,
  }
}
