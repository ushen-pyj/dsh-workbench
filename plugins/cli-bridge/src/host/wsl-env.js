import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  cleanOutput,
  decodeWslBuffer,
  HIDDEN_WSL_DISTROS,
  readJson,
  toWslUncPath,
  WSL_CLEAN_PATH_SH,
} from '../../../../shared/wsl.js'
import { INSTALL_TIMEOUT_MS, CURRENT_WSL_DISTRO, ROUTE_PREFIX } from './constants.js'
import {
  parseCodexModelsCache,
  parseCodexServiceTierValue,
  parseModelList,
  parseQuota,
} from './parsers.js'
import {
  classifyUpdateOutcome,
  compareSemver,
  conciseError,
  displayLoginCommand,
  envWithDiscoveredPath,
  extractSemver,
  isFile,
  parseVersionLine,
  pathDirs,
  posixDirname,
  psSingleQuote,
  sameArgs,
  shSingleQuote,
  UNKNOWN_UPDATE_CMD_RE,
  whichSync,
} from './process.js'
import { BROKEN_STUB_RE, inferSignInFromDiscover, parseSignInProbe, quickDetect } from './providers.js'
import { sanitizeHiddenModelsList } from './state.js'
import {
  CLAUDE_APT_UPDATE_COMMAND,
  isCodexDesktopWslExecutable,
  isUpdateAlreadyInProgress,
  linuxUpdateScript,
  needsClaudeAptAuthentication,
  runUpdateWithBusyRetry,
  syncCodexDesktopRuntime,
} from './updates.js'

/**
 * Build the POSIX `sh -c` command that launches a vendor CLI interactively
 * inside WSL while preserving Windows interop PATH for OAuth browser opening.
 *
 * IMPORTANT: Keep this command free of double quotes (`"`). Windows PowerShell
 * 5.1 strips/unbalances embedded `"` when passing arguments to native
 * executables (`wsl.exe`), which truncates the `sh -c` script and causes the
 * login terminal to exit 0 immediately without launching the CLI.
 */
export function buildLinuxLoginShellCommand(binPath, loginArgs) {
  const binDir = posixDirname(binPath)
  const cmdParts = [shSingleQuote(binPath), ...(loginArgs ?? []).map(shSingleQuote)].join(' ')
  return [
    'cd 2>/dev/null || true',
    'unset CI',
    `PATH=${shSingleQuote(binDir)}:$HOME/.local/bin:$HOME/.npm-global/bin:$HOME/.local/share/pnpm:$HOME/.pnpm-global/bin:$HOME/.bun/bin:$HOME/.volta/bin:$HOME/.cargo/bin:$HOME/.grok/bin:$HOME/.gemini/bin:$HOME/.claude/local:$HOME/.claude/bin:$HOME/bin:$PATH`,
    'export PATH',
    `exec ${cmdParts}`,
  ].join('; ')
}

export function createWslEnvService(rt, deps = {}) {
  const {
    ctx,
    providers,
    byRoute,
    state,
    saveState,
    timeoutMs,
    contextWindow,
    probeCache,
    inFlightActions,
    wslProbeCache,
    services,
    forgetModels,
    setCachedModels,
    clearCachedModels,
    wslRouteFor,
    isWslConnected,
    resolveRoute,
  } = rt

  function runWslCapture(args, timeoutMs = 15_000, stdinText) {
    if (typeof deps.runWslCapture === 'function') {
      return deps.runWslCapture(args, timeoutMs, stdinText)
    }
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
          code,
          out: cleanOutput(decodeWslBuffer(Buffer.concat(outChunks))),
          err: cleanOutput(decodeWslBuffer(Buffer.concat(errChunks))),
        })
      })
    })
  }

  async function refreshWslDistros() {
    if (process.platform !== 'win32') return []
    const res = await runWslCapture(['-l', '-v'], 8000)
    if (!res.ok) return rt.getCachedWslDistros()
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
    rt.setCachedWslDistros(rows)
    services.stream.registerWslRoutes()
    return rows
  }

  function validWslDistro(distro) {
    return typeof distro === 'string' && rt.getCachedWslDistros().some((d) => d.name === distro)
  }

  /** Sync connected CLI state, fast mode, and hidden models from Windows into WSL `$HOME/.dsh/dsh-workbench/cli-bridge.json`. */
  async function syncWslRemoteState(distro) {
    if (!validWslDistro(distro)) return
    const connectedMap = {}
    for (const [providerId, enabled] of Object.entries(state.wslConnected?.[distro] ?? {})) {
      if (enabled === true) connectedMap[`${ROUTE_PREFIX}${providerId}`] = true
    }
    const fastModeMap = {}
    for (const provider of providers) {
      if (provider.supportsFastMode !== true) continue
      const wslRoute = wslRouteFor(distro, provider.id)
      if (typeof state.fastMode?.[wslRoute] === 'boolean') {
        fastModeMap[provider.route] = state.fastMode[wslRoute]
      }
    }
    const hiddenModelsMap = {}
    for (const provider of providers) {
      const wslRoute = wslRouteFor(distro, provider.id)
      const list = sanitizeHiddenModelsList(state.hiddenModels?.[wslRoute])
      if (list.length > 0) {
        hiddenModelsMap[provider.route] = list
      }
    }
    const payload = {
      connected: connectedMap,
      ...(Object.keys(fastModeMap).length > 0 ? { fastMode: fastModeMap } : {}),
      ...(Object.keys(hiddenModelsMap).length > 0 ? { hiddenModels: hiddenModelsMap } : {}),
    }
    const script = 'mkdir -p "$HOME/.dsh/dsh-workbench" && cat > "$HOME/.dsh/dsh-workbench/cli-bridge.json"'
    await runWslCapture(['-d', distro, '--', 'sh', '-c', script], 8000, JSON.stringify(payload, null, 2))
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
      const envCreds = (provider.envCredentials ?? []).map((e) => JSON.stringify(e)).join(' ')
      lines.push(
        `b=""`,
        `for n in ${bins}; do p=$(command -v "$n" 2>/dev/null || true); if [ -n "$p" ]; then b="$p"; break; fi; done`,
        `c=""`,
        `for rel in ${creds}; do if [ -e "$HOME/$rel" ]; then c="$HOME/$rel"; break; fi; done`,
        ...(envCreds ? [`if [ -z "$c" ]; then for ev in ${envCreds}; do eval "_val=\\$$ev"; if [ -n "$_val" ]; then c="env:$ev"; break; fi; done; fi`] : []),
        `printf "PROV=%s\\t%s\\t%s\\n" ${JSON.stringify(provider.id)} "$b" "$c"`,
      )
    }
    lines.push(
      'if [ -f "$HOME/.dsh/dsh-workbench/cli-bridge.json" ]; then printf "STATE_JSON="; tr -d "\\n" < "$HOME/.dsh/dsh-workbench/cli-bridge.json"; printf "\\n"; fi',
      'if [ -f "$HOME/.codex/models_cache.json" ]; then',
      '  _cm=""',
      '  if command -v python3 >/dev/null 2>&1; then',
      '    _cm=$(python3 -c \'import json,os; d=json.load(open(os.path.expanduser("~/.codex/models_cache.json"))); print(json.dumps([{"id":m["slug"],"name":m.get("display_name") or m["slug"],"reasoningEfforts":[x.get("effort") for x in (m.get("supported_reasoning_levels") or []) if isinstance(x,dict) and x.get("effort")],"contextWindow":m.get("context_window"),"service_tiers":m.get("service_tiers"),"additional_speed_tiers":m.get("additional_speed_tiers")} for m in d.get("models",[]) if isinstance(m,dict) and m.get("slug") and m.get("visibility")!="hide"]))\' 2>/dev/null || true)',
      '  elif command -v node >/dev/null 2>&1; then',
      '    _cm=$(node -e \'const fs=require("fs"),os=require("os"); const d=JSON.parse(fs.readFileSync(os.homedir()+"/.codex/models_cache.json","utf8")); console.log(JSON.stringify((d.models||[]).filter(m=>m&&m.slug&&m.visibility!=="hide").map(m=>({id:m.slug,name:m.display_name||m.slug,reasoningEfforts:(m.supported_reasoning_levels||[]).map(x=>x&&x.effort).filter(Boolean),contextWindow:m.context_window,service_tiers:m.service_tiers,additional_speed_tiers:m.additional_speed_tiers}))))\' 2>/dev/null || true)',
      '  fi',
      '  [ -n "$_cm" ] && printf "CODEX_MODELS=%s\\n" "$_cm"',
      'fi',
      'if [ -f "$HOME/.codex/config.toml" ]; then',
      '  _cst=$(awk \'/^[[:space:]]*\\[/{exit} /^[[:space:]]*service_tier[[:space:]]*=/{sub(/^[^=]*=[[:space:]]*/,""); sub(/[[:space:]]*(#.*)?$/,""); gsub(/["\\047[:space:]]/,""); print; exit}\' "$HOME/.codex/config.toml" 2>/dev/null || true)',
      '  [ -n "$_cst" ] && printf "CODEX_SERVICE_TIER=%s\\n" "$_cst"',
      'fi',
    )
    const batch = await runWslCapture(['-d', distro, '--', 'sh', '-s'], 15_000, lines.join('\n'))
    if (!batch.ok) return null

    let wslHome = null
    let wslCodexModels = []
    let wslCodexConfigFastMode = null
    const foundById = new Map()
    for (const line of batch.out.split('\n')) {
      if (line.startsWith('HOME=')) {
        wslHome = line.slice(5).trim()
      } else if (line.startsWith('CODEX_MODELS=')) {
        wslCodexModels = parseCodexModelsCache(line.slice(13).trim())
      } else if (line.startsWith('CODEX_SERVICE_TIER=')) {
        wslCodexConfigFastMode = parseCodexServiceTierValue(line.slice(19).trim())
      } else if (line.startsWith('PROV=')) {
        const parts = line.slice(5).split('\t')
        foundById.set(parts[0], {
          binPath: parts[1] ? parts[1].trim() : null,
          credentialPath: parts[2] ? parts[2].trim() : null,
        })
      } else if (line.startsWith('STATE_JSON=')) {
        try {
          const remoteState = JSON.parse(line.slice(11))
          let changed = false
          if (remoteState?.connected !== null && typeof remoteState?.connected === 'object') {
            for (const provider of providers) {
              if (remoteState.connected[provider.route] === true && !isWslConnected(distro, provider.id)) {
                state.wslConnected[distro] = state.wslConnected[distro] ?? {}
                state.wslConnected[distro][provider.id] = true
                changed = true
              }
            }
          }
          if (remoteState?.fastMode !== null && typeof remoteState?.fastMode === 'object') {
            state.fastMode = state.fastMode ?? {}
            for (const provider of providers) {
              if (provider.supportsFastMode !== true) continue
              const wslRoute = wslRouteFor(distro, provider.id)
              if (typeof remoteState.fastMode[provider.route] === 'boolean' && typeof state.fastMode[wslRoute] !== 'boolean') {
                state.fastMode[wslRoute] = remoteState.fastMode[provider.route]
                changed = true
              }
            }
          }
          if (remoteState?.hiddenModels !== null && typeof remoteState?.hiddenModels === 'object') {
            state.hiddenModels = state.hiddenModels ?? {}
            for (const provider of providers) {
              const wslRoute = wslRouteFor(distro, provider.id)
              const clean = sanitizeHiddenModelsList(remoteState.hiddenModels[provider.route])
              if (clean.length > 0 && state.hiddenModels[wslRoute] === undefined) {
                state.hiddenModels[wslRoute] = clean
                changed = true
              }
            }
          }
          if (changed) {
            saveState()
            services.stream.registerWslRoutes()
          }
        } catch {
          /* ignore malformed remote json */
        }
      }
    }

    const prevEntry = wslProbeCache.get(distro)
    const resultMap = { ...(prevEntry?.providers ?? {}) }
    const entry = { probedAt: prevEntry?.probedAt ?? 0, home: wslHome, providers: resultMap, partial: true }
    wslProbeCache.set(distro, entry)

    const emitWslRoute = (route) => {
      try { ctx.emit('llm/models-updated', route) } catch { /* ignore */ }
    }

    await Promise.all(providers.map(async (provider) => {
      const base = foundById.get(provider.id) ?? { binPath: null, credentialPath: null }
      const prevInfo = prevEntry?.providers?.[provider.id] ?? null
      const route = wslRouteFor(distro, provider.id)
      let binPath = base.binPath
      let version = null
      let broken = false
      let discovered = []
      let signedIn = null
      let quota = []
      let publishedEarly = false

      if (binPath !== null) {
        const verRun = await runWslCapture(['-d', distro, '--', binPath, '--version'], 8000)
        const verCombined = cleanOutput(`${verRun.out}\n${verRun.err}`)
        if (!verRun.ok && BROKEN_STUB_RE.test(verCombined)) {
          broken = true
          binPath = null
        } else {
          version = parseVersionLine(verRun.out || verRun.err)
          const discoverPromise = provider.discoverArgs !== undefined
            ? runWslCapture(['-d', distro, '--', binPath, ...provider.discoverArgs], 15_000)
            : Promise.resolve(null)
          const probePromise = provider.probeArgs !== undefined
            ? runWslCapture(['-d', distro, '--', binPath, ...provider.probeArgs], 20_000)
            : Promise.resolve(null)

          const discoverRun = await discoverPromise
          if (discoverRun !== null && discoverRun.ok) {
            discovered = parseModelList(discoverRun.out)
          }
          if (discovered.length === 0 && provider.id === 'codex' && wslCodexModels.length > 0) {
            discovered = wslCodexModels
          }

          if (discovered.length > 0) {
            setCachedModels(provider.id, distro, discovered)
            const hasPendingProbe = provider.probeArgs !== undefined
              || (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0)
              || provider.quotaSource === 'codex-app-server'
            if (hasPendingProbe) {
              resultMap[provider.id] = {
                binPath,
                credentialPath: base.credentialPath,
                version,
                broken: false,
                discovered,
                signedIn: prevInfo?.signedIn ?? null,
                quota: Array.isArray(prevInfo?.quota) ? prevInfo.quota : [],
                quotaUpdatedAt: typeof prevInfo?.quotaUpdatedAt === 'number' ? prevInfo.quotaUpdatedAt : null,
                configFastMode: provider.id === 'codex' ? wslCodexConfigFastMode : null,
                partial: true,
              }
              emitWslRoute(route)
              publishedEarly = true
            }
          }

          const probeRun = await probePromise
          const envCredential = typeof base.credentialPath === 'string' && base.credentialPath.startsWith('env:')
          if (probeRun !== null) {
            signedIn = parseSignInProbe(probeRun)
            if (signedIn === false && envCredential && inferSignInFromDiscover(discoverRun, discovered) === true) {
              signedIn = true
            }
          } else if (discoverRun !== null) {
            signedIn = inferSignInFromDiscover(discoverRun, discovered)
          }
          if (signedIn === false) {
            discovered = []
          }
          if (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0 && signedIn !== false) {
            const usageRun = probeRun !== null && sameArgs(provider.probeArgs, provider.quotaArgs)
              ? probeRun
              : await runWslCapture(['-d', distro, '--', binPath, ...provider.quotaArgs], 30_000)
            if (usageRun.ok) quota = parseQuota(usageRun.out)
          } else if (provider.quotaSource === 'codex-app-server' && signedIn !== false) {
            quota = await services.detection.fetchCodexQuota(binPath, provider, distro)
          }
        }
      }

      const latestInfo = resultMap[provider.id]
      const finalQuota = (binPath === null || broken || signedIn === false)
        ? []
        : (quota.length > 0 ? quota : (Array.isArray(latestInfo?.quota) ? latestInfo.quota : []))
      const finalQuotaUpdatedAt = finalQuota.length > 0
        ? (quota.length > 0
          ? Date.now()
          : (typeof latestInfo?.quotaUpdatedAt === 'number' ? latestInfo.quotaUpdatedAt : Date.now()))
        : null

      resultMap[provider.id] = {
        binPath,
        credentialPath: base.credentialPath,
        version,
        broken,
        discovered,
        signedIn,
        quota: finalQuota,
        quotaUpdatedAt: finalQuotaUpdatedAt,
        configFastMode: provider.id === 'codex' ? wslCodexConfigFastMode : null,
      }
      if (binPath === null || broken || signedIn === false) {
        clearCachedModels(provider.id, distro)
        forgetModels(route)
        emitWslRoute(route)
      } else {
        if (discovered.length > 0) setCachedModels(provider.id, distro, discovered)
        if (!publishedEarly && (discovered.length > 0 || isWslConnected(distro, provider.id))) {
          emitWslRoute(route)
        }
      }
    }))

    entry.probedAt = Date.now()
    delete entry.partial
    return entry
  }

  /** Fast single-provider probe inside one WSL distro (used while watching sign-in completion). */
  async function refreshWslProvider(distro, provider) {
    if (process.platform !== 'win32') return null
    if (!validWslDistro(distro)) await refreshWslDistros()
    if (!validWslDistro(distro)) return null
    const existingEntry = wslProbeCache.get(distro)
    if (existingEntry === undefined) {
      const full = await probeWslDistro(distro)
      return full?.providers?.[provider.id] ?? null
    }

    const bins = provider.bin.map((b) => JSON.stringify(b)).join(' ')
    const creds = (provider.credentialPaths ?? []).map((c) => JSON.stringify(c)).join(' ')
    const envCreds = (provider.envCredentials ?? []).map((e) => JSON.stringify(e)).join(' ')
    const lines = [
      WSL_CLEAN_PATH_SH,
      'b=""',
      `for n in ${bins}; do p=$(command -v "$n" 2>/dev/null || true); if [ -n "$p" ]; then b="$p"; break; fi; done`,
      'c=""',
      `for rel in ${creds}; do if [ -e "$HOME/$rel" ]; then c="$HOME/$rel"; break; fi; done`,
      ...(envCreds ? [`if [ -z "$c" ]; then for ev in ${envCreds}; do eval "_val=\\$$ev"; if [ -n "$_val" ]; then c="env:$ev"; break; fi; done; fi`] : []),
      'printf "PROV=%s\\t%s\\n" "$b" "$c"',
    ]
    if (provider.id === 'codex') {
      lines.push(
        'if [ -f "$HOME/.codex/models_cache.json" ]; then',
        '  _cm=""',
        '  if command -v python3 >/dev/null 2>&1; then',
        '    _cm=$(python3 -c \'import json,os; d=json.load(open(os.path.expanduser("~/.codex/models_cache.json"))); print(json.dumps([{"id":m["slug"],"name":m.get("display_name") or m["slug"],"reasoningEfforts":[x.get("effort") for x in (m.get("supported_reasoning_levels") or []) if isinstance(x,dict) and x.get("effort")],"contextWindow":m.get("context_window"),"service_tiers":m.get("service_tiers"),"additional_speed_tiers":m.get("additional_speed_tiers")} for m in d.get("models",[]) if isinstance(m,dict) and m.get("slug") and m.get("visibility")!="hide"]))\' 2>/dev/null || true)',
        '  elif command -v node >/dev/null 2>&1; then',
        '    _cm=$(node -e \'const fs=require("fs"),os=require("os"); const d=JSON.parse(fs.readFileSync(os.homedir()+"/.codex/models_cache.json","utf8")); console.log(JSON.stringify((d.models||[]).filter(m=>m&&m.slug&&m.visibility!=="hide").map(m=>({id:m.slug,name:m.display_name||m.slug,reasoningEfforts:(m.supported_reasoning_levels||[]).map(x=>x&&x.effort).filter(Boolean),contextWindow:m.context_window,service_tiers:m.service_tiers,additional_speed_tiers:m.additional_speed_tiers}))))\' 2>/dev/null || true)',
        '  fi',
        '  [ -n "$_cm" ] && printf "CODEX_MODELS=%s\\n" "$_cm"',
        'fi',
        'if [ -f "$HOME/.codex/config.toml" ]; then',
        '  _cst=$(awk \'/^[[:space:]]*\\[/{exit} /^[[:space:]]*service_tier[[:space:]]*=/{sub(/^[^=]*=[[:space:]]*/,""); sub(/[[:space:]]*(#.*)?$/,""); gsub(/["\\047[:space:]]/,""); print; exit}\' "$HOME/.codex/config.toml" 2>/dev/null || true)',
        '  [ -n "$_cst" ] && printf "CODEX_SERVICE_TIER=%s\\n" "$_cst"',
        'fi',
      )
    }
    const batch = await runWslCapture(['-d', distro, '--', 'sh', '-s'], 12_000, lines.join('\n'))
    if (!batch.ok) return existingEntry.providers?.[provider.id] ?? null

    let binPath = null
    let credentialPath = null
    let wslCodexModels = []
    let wslCodexConfigFastMode = existingEntry.providers?.[provider.id]?.configFastMode ?? null
    for (const line of batch.out.split('\n')) {
      if (line.startsWith('PROV=')) {
        const parts = line.slice(5).split('\t')
        binPath = parts[0] ? parts[0].trim() : null
        credentialPath = parts[1] ? parts[1].trim() : null
      } else if (line.startsWith('CODEX_MODELS=')) {
        wslCodexModels = parseCodexModelsCache(line.slice(13).trim())
      } else if (line.startsWith('CODEX_SERVICE_TIER=')) {
        wslCodexConfigFastMode = parseCodexServiceTierValue(line.slice(19).trim())
      }
    }

    let version = existingEntry.providers?.[provider.id]?.version ?? null
    let broken = false
    let discovered = []
    let signedIn = null
    let quota = []

    if (binPath !== null) {
      if (version === null) {
        const verRun = await runWslCapture(['-d', distro, '--', binPath, '--version'], 8000)
        const verCombined = cleanOutput(`${verRun.out}\n${verRun.err}`)
        if (!verRun.ok && BROKEN_STUB_RE.test(verCombined)) {
          broken = true
          binPath = null
        } else {
          version = parseVersionLine(verRun.out || verRun.err)
        }
      }
      if (!broken && binPath !== null) {
        let probeRun = null
        if (provider.probeArgs !== undefined) {
          probeRun = await runWslCapture(['-d', distro, '--', binPath, ...provider.probeArgs], 20_000)
          signedIn = parseSignInProbe(probeRun)
        }
        const envCredential = typeof credentialPath === 'string' && credentialPath.startsWith('env:')
        if (signedIn !== false || envCredential) {
          let discoverRun = null
          if (provider.discoverArgs !== undefined) {
            discoverRun = await runWslCapture(['-d', distro, '--', binPath, ...provider.discoverArgs], 15_000)
            if (discoverRun.ok) discovered = parseModelList(discoverRun.out)
          }
          if (provider.probeArgs === undefined) {
            signedIn = inferSignInFromDiscover(discoverRun, discovered)
          } else if (signedIn === false && envCredential && inferSignInFromDiscover(discoverRun, discovered) === true) {
            signedIn = true
          }
          if (signedIn === false) {
            discovered = []
          }
          if (signedIn !== false) {
            if (discovered.length === 0 && provider.id === 'codex' && wslCodexModels.length > 0) {
              discovered = wslCodexModels
            }
            if (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0) {
              const usageRun = probeRun !== null && sameArgs(provider.probeArgs, provider.quotaArgs)
                ? probeRun
                : await runWslCapture(['-d', distro, '--', binPath, ...provider.quotaArgs], 30_000)
              if (usageRun.ok) quota = parseQuota(usageRun.out)
            } else if (provider.quotaSource === 'codex-app-server' && signedIn !== false) {
              quota = await services.detection.fetchCodexQuota(binPath, provider, distro)
            }
          }
        }
      }
    }

    const updated = {
      binPath,
      credentialPath,
      version,
      broken,
      discovered,
      signedIn,
      quota,
      quotaUpdatedAt: quota.length > 0 ? Date.now() : null,
      configFastMode: provider.id === 'codex' ? wslCodexConfigFastMode : null,
    }
    existingEntry.providers = { ...(existingEntry.providers ?? {}), [provider.id]: updated }
    existingEntry.probedAt = Date.now()
    if (binPath === null || broken || signedIn === false) {
      clearCachedModels(provider.id, distro)
    } else if (discovered.length > 0) {
      setCachedModels(provider.id, distro, discovered)
    }
    if (signedIn === false) forgetModels(wslRouteFor(distro, provider.id))
    if (discovered.length > 0 || signedIn === true || isWslConnected(distro, provider.id)) {
      try { ctx.emit('llm/models-updated', wslRouteFor(distro, provider.id)) } catch { /* ignore */ }
    }
    return updated
  }

  /** Interactive environment for sign-in terminals: never force CI=1 or disable colors. */
  function interactiveEnv(provider) {
    const env = envWithDiscoveredPath({ ...process.env })
    delete env.CI
    for (const [key, value] of Object.entries(provider?.env ?? {})) {
      if (typeof value === 'string') env[key] = value
    }
    return env
  }

  function sweepOldLoginScripts(dir) {
    try {
      const cutoff = Date.now() - 60 * 60_000
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry)
        try {
          if (statSync(full).mtimeMs < cutoff) rmSync(full, { force: true })
        } catch {
          /* ignore */
        }
      }
    } catch {
      /* ignore */
    }
  }

  /** Launch a visible terminal for a CLI operation that needs user input. */
  async function launchCliTerminal({ provider, binPath, distro, displayCommand, operation = 'sign-in', args = provider.loginArgs ?? [] }) {
    if (typeof deps.launchCliTerminal === 'function') {
      return deps.launchCliTerminal({ provider, binPath, distro, displayCommand, operation, args })
    }
    const label = distro !== null ? `${provider.name} (WSL: ${distro})` : provider.name
    const action = operation === 'update' ? 'Update' : 'Sign in to'
    const title = operation === 'update' ? 'Update' : 'Sign in'
    const completion = operation === 'update'
      ? 'Update finished. Click Refresh in DeepSeek Harness to check the CLI version.'
      : 'Sign-in finished. You can return to DeepSeek Harness.'
    const loginDir = join(tmpdir(), 'dsh-cli-bridge', 'login')
    mkdirSync(loginDir, { recursive: true })
    sweepOldLoginScripts(loginDir)
    const stamp = `${provider.id}-${Date.now()}-${randomBytes(3).toString('hex')}`

    if (process.platform === 'win32') {
      const scriptPath = join(loginDir, `login-${stamp}.ps1`)
      const psArgs = args.map(psSingleQuote).join(', ')
      const invokeLines = distro !== null
        ? [
          `$env:WSL_UTF8 = '1'`,
          `$linuxCmd = ${psSingleQuote(buildLinuxLoginShellCommand(binPath, args))}`,
          `& wsl.exe -d ${psSingleQuote(distro)} -e sh -c $linuxCmd`,
        ]
        : [
          `$bin = ${psSingleQuote(binPath)}`,
          `$argsList = @(${psArgs})`,
          '& $bin @argsList',
        ]
      const psScript = [
        '[Console]::InputEncoding = [System.Text.Encoding]::UTF8',
        '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
        'Remove-Item Env:CI -ErrorAction SilentlyContinue',
        `$Host.UI.RawUI.WindowTitle = ${psSingleQuote(`${title} · ${label}`)}`,
        'try {',
        '  Write-Host ""',
        `  Write-Host ${psSingleQuote(`DeepSeek Harness · CLI Bridge`)} -ForegroundColor Cyan`,
        `  Write-Host ${psSingleQuote(`${action} ${label}`)} -ForegroundColor White`,
        `  Write-Host ${psSingleQuote(`Command: ${displayCommand}`)} -ForegroundColor DarkGray`,
        ...(operation === 'sign-in' ? ["  Write-Host 'Complete sign-in below. DeepSeek Harness will detect it automatically.' -ForegroundColor DarkGray"] : []),
        '  Write-Host ""',
        ...invokeLines.map((line) => `  ${line}`),
        '  $exitCode = $LASTEXITCODE',
        '  Write-Host ""',
        '  if ($null -eq $exitCode -or $exitCode -eq 0) {',
        `    Write-Host ${psSingleQuote(completion)} -ForegroundColor Green`,
        '    Start-Sleep -Seconds 2',
        '  } else {',
        `    Write-Host "${title} command exited with code $exitCode. Review the output above, then press Enter to close." -ForegroundColor Yellow`,
        '    Read-Host "Press Enter to close" | Out-Null',
        '  }',
        '} finally {',
        '  Remove-Item -LiteralPath $MyInvocation.MyCommand.Path -Force -ErrorAction SilentlyContinue',
        '}',
      ].join('\r\n')
      // Write with UTF-8 BOM so Windows PowerShell 5.1 reads non-ASCII characters reliably.
      writeFileSync(scriptPath, `\uFEFF${psScript}`, 'utf8')

      const launchCmd = `$argStr = '-NoLogo -NoProfile -ExecutionPolicy Bypass -File "' + ${psSingleQuote(scriptPath)} + '"'; Start-Process -FilePath 'powershell.exe' -ArgumentList $argStr -WindowStyle Normal`
      const launch = await new Promise((resolveWait) => {
        let err = ''
        let child
        try {
          child = spawn(
            'powershell.exe',
            ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', launchCmd],
            { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true, env: interactiveEnv(provider) },
          )
        } catch (error) {
          resolveWait({ ok: false, err: error instanceof Error ? error.message : String(error) })
          return
        }
        const timer = setTimeout(() => {
          try { child.kill() } catch { /* ignore */ }
          resolveWait({ ok: false, err: 'Timed out launching terminal.' })
        }, 10_000)
        if (typeof timer.unref === 'function') timer.unref()
        child.stderr.setEncoding('utf8')
        child.stderr.on('data', (chunk) => { err = (err + chunk).slice(-4000) })
        child.on('error', (error) => { clearTimeout(timer); resolveWait({ ok: false, err: error.message }) })
        child.on('close', (code) => { clearTimeout(timer); resolveWait({ ok: code === 0, err }) })
      })
      if (launch.ok) return { status: 'launched', terminal: 'powershell' }
      try { rmSync(scriptPath, { force: true }) } catch { /* ignore */ }
      return { status: 'failed', error: conciseError(launch.err, 'Failed to open PowerShell terminal.') }
    }

    // WSL Guest (Linux DSH Host running inside WSL): open a Windows PowerShell window if Windows interop is reachable.
    if (process.platform === 'linux' && CURRENT_WSL_DISTRO !== null) {
      const winPs = '/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe'
      const exactDistro = process.env.DSH_WORKBENCH_WSL_DISTRO?.trim() || process.env.WSL_DISTRO_NAME?.trim() || null
      if (isFile(winPs) && exactDistro !== null) {
        const linuxCmd = buildLinuxLoginShellCommand(binPath, args)
        const psInner = [
          '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
          `$Host.UI.RawUI.WindowTitle = ${psSingleQuote(`${title} · ${label}`)}`,
          `$env:WSL_UTF8 = '1'`,
          `& wsl.exe -d ${psSingleQuote(exactDistro)} -e sh -c ${psSingleQuote(linuxCmd)}`,
          'if ($LASTEXITCODE -ne 0) { Read-Host "Press Enter to close" | Out-Null }',
        ].join('; ')
        const encoded = Buffer.from(psInner, 'utf16le').toString('base64')
        const launchCmd = `Start-Process -FilePath 'powershell.exe' -ArgumentList '-NoLogo -NoProfile -EncodedCommand ${encoded}' -WindowStyle Normal`
        const launch = await services.detection.runCapture(winPs, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', launchCmd], 10_000, provider)
        if (launch.ok) return { status: 'launched', terminal: 'powershell' }
      }
    }

    const scriptPath = join(loginDir, `login-${stamp}.sh`)
    const shCmd = [shSingleQuote(binPath), ...args.map(shSingleQuote)].join(' ')
    const binDir = dirname(binPath)
    const shScript = [
      '#!/usr/bin/env sh',
      'trap \'rm -f "$0"\' EXIT',
      'unset CI',
      `export PATH=${shSingleQuote(binDir)}:"$PATH"`,
      'printf "\\nDeepSeek Harness · CLI Bridge\\n"',
      `printf "%s\\n" ${shSingleQuote(`${action} ${label}`)}`,
      `printf "Command: %s\\n\\n" ${shSingleQuote(displayCommand)}`,
      shCmd,
      '_code=$?',
      'printf "\\n"',
      'if [ "$_code" -eq 0 ]; then',
      `  printf '%s\\n' ${shSingleQuote(completion)}`,
      '  sleep 2',
      'else',
      `  printf "${title} exited with code %s. Press Enter to close...\\n" "$_code"`,
      '  read -r _dummy',
      'fi',
    ].join('\n')
    writeFileSync(scriptPath, shScript, 'utf8')
    try { chmodSync(scriptPath, 0o700) } catch { /* ignore */ }

    if (process.platform === 'darwin') {
      const osa = await services.detection.runCapture('osascript', [
        '-e', `tell application "Terminal" to do script ${JSON.stringify(shSingleQuote(scriptPath))}`,
        '-e', 'tell application "Terminal" to activate',
      ], 10_000, provider)
      if (osa.ok) return { status: 'launched', terminal: 'terminal' }
      try { rmSync(scriptPath, { force: true }) } catch { /* ignore */ }
      return { status: 'manual' }
    }

    if (process.env.DISPLAY || process.env.WAYLAND_DISPLAY) {
      const candidates = [
        { bin: 'x-terminal-emulator', args: ['-e', scriptPath] },
        { bin: 'gnome-terminal', args: ['--', scriptPath] },
        { bin: 'konsole', args: ['-e', scriptPath] },
        { bin: 'xfce4-terminal', args: ['-e', scriptPath] },
        { bin: 'alacritty', args: ['-e', scriptPath] },
        { bin: 'kitty', args: [scriptPath] },
        { bin: 'xterm', args: ['-e', scriptPath] },
      ]
      for (const cand of candidates) {
        const found = whichSync([cand.bin], pathDirs())
        if (found === undefined) continue
        try {
          const child = spawn(found, cand.args, { detached: true, stdio: 'ignore', env: interactiveEnv(provider) })
          child.unref()
          return { status: 'launched', terminal: cand.bin }
        } catch {
          /* try next terminal */
        }
      }
    }

    try { rmSync(scriptPath, { force: true }) } catch { /* ignore */ }
    return { status: 'manual' }
  }

  /** Open an interactive sign-in flow for an installed local CLI. */
  async function loginProvider(route) {
    const provider = byRoute.get(route)
    if (provider === undefined) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` }
    if (inFlightActions.has(provider.id)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} is already busy.` }
    }
    let result
    inFlightActions.set(provider.id, 'login')
    try {
      let detected = quickDetect(provider)
      if (detected.binPath === null) {
        await services.detection.refreshSystemPath()
        detected = quickDetect(provider)
      }
      const command = displayLoginCommand(provider, null)
      if (detected.binPath === null) {
        result = { action: 'login', status: 'not-installed', command }
      } else {
        const launch = await launchCliTerminal({
          provider,
          binPath: detected.binPath,
          distro: null,
          displayCommand: command,
        })
        result = {
          action: 'login',
          status: launch.status,
          command,
          terminal: launch.terminal ?? null,
          error: launch.error ?? null,
        }
      }
    } finally {
      inFlightActions.delete(provider.id)
    }
    return {
      httpStatus: 200,
      ok: true,
      result,
      state: services.controller.fullStateSnapshot(),
    }
  }

  /** Open an interactive sign-in flow for an installed CLI inside a WSL distro. */
  async function loginWslProvider(distro, route) {
    const target = resolveRoute(route)
    const provider = target?.provider ?? providers.find((p) => p.route === route || p.id === route)
    if (provider === undefined) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` }
    if (!validWslDistro(distro)) return { httpStatus: 400, ok: false, error: `Unknown WSL distro "${String(distro)}".` }
    const lockKey = `wsl:${distro}:${provider.id}`
    if (inFlightActions.has(lockKey)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} in ${distro} is already busy.` }
    }
    let result
    inFlightActions.set(lockKey, 'login')
    try {
      let cached = wslProbeCache.get(distro)
      if (cached === undefined) cached = await probeWslDistro(distro)
      const info = cached?.providers?.[provider.id]
      const command = displayLoginCommand(provider, distro, info?.binPath ?? null)
      if (!info?.binPath || info.broken) {
        result = { action: 'login', status: 'not-installed', command }
      } else {
        const launch = await launchCliTerminal({
          provider,
          binPath: info.binPath,
          distro,
          displayCommand: command,
        })
        result = {
          action: 'login',
          status: launch.status,
          command,
          terminal: launch.terminal ?? null,
          error: launch.error ?? null,
        }
      }
    } finally {
      inFlightActions.delete(lockKey)
    }
    return {
      httpStatus: 200,
      ok: true,
      result,
      state: services.controller.fullStateSnapshot(),
    }
  }

  /** Re-probe a single provider's sign-in state (fast path for polling after clicking Sign in). */
  async function checkLoginProvider(route, distro) {
    const target = resolveRoute(route)
    const provider = target?.provider ?? providers.find((p) => p.route === route || p.id === route)
    if (provider === undefined) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` }
    if (distro !== null) {
      if (!validWslDistro(distro)) return { httpStatus: 400, ok: false, error: `Unknown WSL distro "${String(distro)}".` }
      await refreshWslProvider(distro, provider)
      const full = services.controller.fullStateSnapshot()
      const item = (full.wslProviders?.[distro] ?? []).find((p) => p.id === provider.id)
      return {
        httpStatus: 200,
        ok: true,
        signedIn: item?.status === 'ready' || item?.signedIn === true,
        status: item?.status ?? 'missing',
        state: full,
      }
    }
    await services.detection.refreshProvider(provider)
    const full = services.controller.fullStateSnapshot()
    const item = full.providers.find((p) => p.id === provider.id)
    return {
      httpStatus: 200,
      ok: true,
      signedIn: item?.status === 'ready' || item?.signedIn === true,
      status: item?.status ?? 'missing',
      state: full,
    }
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
    let result
    inFlightActions.set(lockKey, 'install')
    try {
      const cmd = provider.installUnix ?? provider.install
      if (!cmd) {
        result = { action: 'install', status: 'failed', error: `No Linux install command configured for ${provider.name}.` }
      } else {
        const run = await runWslCapture(['-d', distro, '--', 'bash', '-s'], INSTALL_TIMEOUT_MS, `${WSL_CLEAN_PATH_SH}\n${cmd}`)
        const combined = cleanOutput(`${run.out}\n${run.err}`)
        if (!run.ok) {
          result = { action: 'install', status: 'failed', error: conciseError(combined, `Failed to install ${provider.name} in ${distro}.`) }
        } else {
          const refreshed = await probeWslDistro(distro)
          const info = refreshed?.providers?.[provider.id]
          result = {
            action: 'install',
            status: info?.binPath ? 'installed' : 'installed-restart-needed',
            afterVersion: info?.version ?? null,
            loginHint: displayLoginCommand(provider, distro, info?.binPath ?? null),
          }
        }
      }
    } finally {
      inFlightActions.delete(lockKey)
    }
    return {
      httpStatus: 200,
      ok: true,
      result,
      state: services.controller.fullStateSnapshot(),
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
    let result
    inFlightActions.set(lockKey, 'update')
    try {
      const before = (await probeWslDistro(distro))?.providers?.[provider.id]
      if (!before?.binPath) {
        result = { action: 'update', status: 'not-installed', beforeVersion: null, afterVersion: null }
      } else {
        const usesDesktop = !provider.customUpdateUnix && isCodexDesktopWslExecutable(provider, before.binPath)
        const runLinuxScript = (script, timeout = INSTALL_TIMEOUT_MS) => runWslCapture(['-d', distro, '--', 'bash', '-s'], timeout, script)
        const busyRetryOptions = {
          ...(typeof deps.updateBusyRetryMs === 'number' ? { waitMs: deps.updateBusyRetryMs } : {}),
          ...(typeof deps.updateBusyMaxWaitMs === 'number' ? { maxWaitMs: deps.updateBusyMaxWaitMs } : {}),
          ...(typeof deps.sleep === 'function' ? { sleep: deps.sleep } : {}),
          ...(typeof deps.now === 'function' ? { now: deps.now } : {}),
        }
        let run
        let syncedDesktopRuntime = false
        if (usesDesktop) {
          run = await services.detection.updateCodexStore(provider)
          if (run.ok) {
            if (!run.upToDate && probeCache.has(provider.id)) {
              await services.detection.refreshSystemPath()
              await services.detection.refreshProvider(provider)
            }
            const localVersion = probeCache.get(provider.id)?.version ?? null
            const wslSemver = extractSemver(before.version)
            const localSemver = extractSemver(localVersion)
            const behindDesktop = localSemver !== null && (wslSemver === null || compareSemver(wslSemver, localSemver) < 0)
            if (behindDesktop) {
              const syncFn = typeof deps.syncCodexDesktopRuntime === 'function'
                ? deps.syncCodexDesktopRuntime
                : syncCodexDesktopRuntime
              run = await syncFn({
                version: localSemver,
                runLinux: runLinuxScript,
                fromWindowsPath: true,
                ...(typeof deps.fetch === 'function' ? { fetchImpl: deps.fetch } : {}),
              })
              syncedDesktopRuntime = true
            }
          }
        } else {
          const retried = await runUpdateWithBusyRetry(async () => {
            let attempt = await runLinuxScript(linuxUpdateScript(provider, before.binPath, { wsl: true }))
            const fallback = provider.updateUnix ?? provider.installUnix
            if (!provider.customUpdateUnix && provider.npmPackage === undefined && fallback != null
              && !attempt.ok && UNKNOWN_UPDATE_CMD_RE.test(`${attempt.out}\n${attempt.err}`)) {
              attempt = await runLinuxScript(`${WSL_CLEAN_PATH_SH}\n${fallback}`)
            }
            return attempt
          }, busyRetryOptions)
          run = retried.run
        }
        const combined = cleanOutput(`${run.out}\n${run.err}`)
        if (!provider.customUpdateUnix && provider.id === 'claude' && needsClaudeAptAuthentication(run)) {
          const launch = await launchCliTerminal({
            provider,
            binPath: '/bin/sh',
            distro,
            displayCommand: CLAUDE_APT_UPDATE_COMMAND,
            operation: 'update',
            args: ['-c', CLAUDE_APT_UPDATE_COMMAND],
          })
          result = launch.status === 'launched'
            ? { action: 'update', status: 'update-terminal-opened', beforeVersion: before.version }
            : { action: 'update', status: 'failed', beforeVersion: before.version, error: conciseError(combined, `Failed to launch ${provider.name} update in ${distro}.`) }
        } else if (!run.ok && isUpdateAlreadyInProgress(run)) {
          const after = (await probeWslDistro(distro))?.providers?.[provider.id]
          const afterVersion = after?.version ?? null
          if (before.version !== null && afterVersion !== null && before.version !== afterVersion) {
            result = { action: 'update', status: 'updated', beforeVersion: before.version, afterVersion, latestVersion: null }
          } else {
            result = { action: 'update', status: 'update-in-progress', beforeVersion: before.version, afterVersion: afterVersion ?? before.version }
          }
        } else if (!run.ok) {
          result = { action: 'update', status: 'failed', beforeVersion: before.version, error: conciseError(combined, `Failed to update ${provider.name} in ${distro}.`) }
        } else {
          const after = (await probeWslDistro(distro))?.providers?.[provider.id]
          const afterVersion = after?.version ?? null
          let status = classifyUpdateOutcome({ beforeVersion: before.version, afterVersion, output: combined })
          if (usesDesktop && !syncedDesktopRuntime && status === 'up-to-date') {
            const localVersion = probeCache.get(provider.id)?.version ?? null
            const wslSemver = extractSemver(afterVersion)
            const localSemver = extractSemver(localVersion)
            const behindDesktop = wslSemver !== null && localSemver !== null && compareSemver(wslSemver, localSemver) < 0
            if (!run.upToDate || behindDesktop) status = 'updated-restart-needed'
          }
          result = { action: 'update', status, beforeVersion: before.version, afterVersion, latestVersion: null }
        }
      }
    } finally {
      inFlightActions.delete(lockKey)
    }
    return {
      httpStatus: 200,
      ok: true,
      result,
      state: services.controller.fullStateSnapshot(),
    }
  }

  /** Scan `SKILL.md` directories for a given set of `{ dir, builtin }` roots (follows symlinks). */

  return {
    runWslCapture,
    refreshWslDistros,
    validWslDistro,
    syncWslRemoteState,
    probeWslDistro,
    refreshWslProvider,
    loginProvider,
    loginWslProvider,
    checkLoginProvider,
    installWslProvider,
    updateWslProvider,
  }
}
