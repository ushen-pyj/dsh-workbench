import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { cleanOutput, readJson, WSL_CLEAN_PATH_SH } from '../../../../shared/wsl.js'
import { CURRENT_WSL_DISTRO, INSTALL_TIMEOUT_MS } from './constants.js'
import {
  parseCodexModelsCache,
  parseCodexRateLimits,
  parseModelList,
  parseQuota,
  readCodexConfigFastMode,
} from './parsers.js'
import {
  classifyUpdateOutcome,
  compareSemver,
  conciseError,
  extractSemver,
  installCommandFor,
  isFile,
  isNpmManaged,
  parseVersionLine,
  pathDirs,
  sameArgs,
  setDiscoveredPathDirs,
  shSingleQuote,
  spawnDescriptor,
  UNKNOWN_UPDATE_CMD_RE,
  updateCommandFor,
  whichSync,
} from './process.js'
import { BROKEN_STUB_RE, hasEnvCredential, inferSignInFromDiscover, parseSignInProbe, quickDetect } from './providers.js'
import {
  CODEX_STORE_PACKAGE_ID,
  fetchLatestCodexVersion,
  isCodexDesktopWslExecutable,
  isCodexStoreExecutable,
  isUpdateAlreadyInProgress,
  isWinGetUpToDate,
  linuxUpdateScript,
  runUpdateWithBusyRetry,
  syncCodexDesktopRuntime,
  winGetPackageId,
} from './updates.js'

export function createDetectionService(rt, deps = {}) {
  const {
    ctx,
    providers,
    byRoute,
    state,
    timeoutMs,
    probeCache,
    inFlightActions,
    wslProbeCache,
    services,
    forgetModels,
    setCachedModels,
    clearCachedModels,
    isConnected,
    spawnEnv,
    wslRouteFor,
    resolveRoute,
  } = rt

  function runCapture(binPath, argv, timeout, provider) {
    if (typeof deps.runCapture === 'function') {
      return deps.runCapture(binPath, argv, timeout, provider)
    }
    return new Promise((resolveWait) => {
      let out = ''
      let err = ''
      let child
      const descriptor = spawnDescriptor(binPath, argv)
      try {
        child = descriptor.shell
          ? spawn(descriptor.command, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, shell: true, env: spawnEnv(provider) })
          : spawn(descriptor.file, descriptor.args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, env: spawnEnv(provider) })
      } catch (error) {
        resolveWait({ ok: false, out: '', err: error instanceof Error ? error.message : String(error) })
        return
      }
      const timer = setTimeout(() => {
        try {
          child.kill()
        } catch {
          /* already gone */
        }
      }, timeout)
      if (typeof timer.unref === 'function') timer.unref()
      child.stdout.setEncoding('utf8')
      child.stdout.on('data', (chunk) => {
        out = (out + chunk).slice(-64_000)
      })
      child.stderr.setEncoding('utf8')
      child.stderr.on('data', (chunk) => {
        err = (err + chunk).slice(-16_000)
      })
      child.on('error', (error) => {
        clearTimeout(timer)
        resolveWait({ ok: false, out, err: error.message })
      })
      child.on('close', (code) => {
        clearTimeout(timer)
        resolveWait({ ok: code === 0, code, out, err })
      })
    })
  }

  /** Run a platform shell command (PowerShell on Windows, bash/sh on Unix). */
  function runShellCommand(command, timeout, provider) {
    if (process.platform === 'win32') {
      const script = [
        'try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}',
        '[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12',
        "$ErrorActionPreference = 'Continue'",
        command,
        'if (-not $?) { if ($LASTEXITCODE -and $LASTEXITCODE -ne 0) { exit $LASTEXITCODE } else { exit 1 } }',
      ].join('\n')
      return runCapture(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
        timeout,
        provider,
      )
    }
    const shellBin = isFile('/bin/bash') ? '/bin/bash' : '/bin/sh'
    const shellArgs = shellBin === '/bin/bash' ? ['-lc', command] : ['-c', command]
    return runCapture(shellBin, shellArgs, timeout, provider)
  }

  /** Refresh User/Machine PATH from Windows Registry and discover MSIX-bundled Codex Desktop CLI dirs. */
  let systemPathRefreshInFlight = null
  function refreshSystemPath() {
    if (process.platform !== 'win32') return Promise.resolve()
    if (systemPathRefreshInFlight !== null) return systemPathRefreshInFlight
    const operation = (async () => {
      try {
        const psCmd = [
          "$paths = @([Environment]::GetEnvironmentVariable('Path','Machine'), [Environment]::GetEnvironmentVariable('Path','User')) -join ';'",
          "$codexDirs = @(Get-ItemProperty 'HKCU:\\Software\\Classes\\Local Settings\\Software\\Microsoft\\Windows\\CurrentVersion\\AppModel\\Repository\\Packages\\OpenAI.Codex_*' -ErrorAction SilentlyContinue | Sort-Object PSChildName -Descending | ForEach-Object { if ($_.PackageRootFolder) { Join-Path $_.PackageRootFolder 'app\\resources' } })",
          "($paths + ';' + ($codexDirs -join ';'))",
        ].join('; ')
        const run = await runCapture(
          'powershell.exe',
          [
            '-NoProfile',
            '-NonInteractive',
            '-Command',
            psCmd,
          ],
          5000,
        )
        if (!run.ok) return
        const entries = cleanOutput(run.out)
          .split(/\r?\n/)
          .join(';')
          .split(';')
          .map((entry) => entry.trim())
          .filter((entry) => entry !== '')
        const seen = new Set()
        const next = []
        for (const dir of entries) {
          const key = dir.toLowerCase()
          if (seen.has(key)) continue
          seen.add(key)
          next.push(dir)
        }
        setDiscoveredPathDirs(next)
      } catch {
        /* registry read is best-effort */
      }
    })()
    systemPathRefreshInFlight = operation
    const clear = () => {
      if (systemPathRefreshInFlight === operation) systemPathRefreshInFlight = null
    }
    operation.then(clear, clear)
    return operation
  }

  /**
   * Resolve a local CLI executable. A miss re-reads the registry-derived PATH
   * once: Codex Desktop ships as an MSIX package whose versioned directory
   * moves on every auto-update, leaving any directory discovered earlier in
   * this Host process stale until something refreshes it.
   */
  async function resolveLocalBinary(provider) {
    let detected = quickDetect(provider)
    if (detected.binPath !== null || process.platform !== 'win32') return detected.binPath
    await refreshSystemPath()
    detected = quickDetect(provider)
    if (detected.binPath !== null) {
      const cached = probeCache.get(provider.id)
      if (cached?.missing === true) {
        probeCache.set(provider.id, { ...cached, missing: false })
        emitModelsUpdated(provider.route)
      }
    }
    return detected.binPath
  }

  async function probeVersion(binPath, provider) {
    if (binPath === null || binPath === undefined) return { version: null, broken: false }
    const run = await runCapture(binPath, ['--version'], 5000, provider)
    const combined = cleanOutput(`${run.out}\n${run.err}`)
    if (!run.ok && BROKEN_STUB_RE.test(combined)) {
      return { version: null, broken: true }
    }
    // Only trust stderr as version text when it actually contains a version;
    // otherwise a failed spawn would surface its error message as `version`.
    const stdout = cleanOutput(run.out)
    const stderr = cleanOutput(run.err)
    const version = parseVersionLine(stdout !== '' ? stdout : (extractSemver(stderr) !== null ? stderr : ''))
    return { version, broken: false }
  }

  /** Query Codex's account rate limits via a one-shot `codex app-server --listen stdio://` JSON-RPC call. */
  function fetchCodexQuota(binPath, provider, distro = null, timeoutMs = 20_000) {
    if (typeof binPath !== 'string' || binPath.trim() === '') return Promise.resolve([])
    return new Promise((resolveWait) => {
      let child
      try {
        if (distro !== null) {
          child = spawn('wsl.exe', ['-d', distro, '--', binPath, 'app-server', '--listen', 'stdio://'], {
            stdio: ['pipe', 'pipe', 'pipe'],
            windowsHide: true,
            env: { ...process.env, WSL_UTF8: '1' },
          })
        } else {
          const descriptor = spawnDescriptor(binPath, ['app-server', '--listen', 'stdio://'])
          child = descriptor.shell
            ? spawn(descriptor.command, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, shell: true, env: spawnEnv(provider) })
            : spawn(descriptor.file, descriptor.args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, env: spawnEnv(provider) })
        }
      } catch {
        resolveWait([])
        return
      }

      let settled = false
      let requestedLimits = false
      let buf = ''
      let killTimer = null

      const finish = (quota) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        try { child.stdin?.end() } catch { /* ignore */ }
        killTimer = setTimeout(() => {
          try { child.kill() } catch { /* already gone */ }
        }, 500)
        if (typeof killTimer.unref === 'function') killTimer.unref()
        resolveWait(quota)
      }

      const timer = setTimeout(() => finish([]), timeoutMs)
      if (typeof timer.unref === 'function') timer.unref()

      if (child.stdin !== null) {
        child.stdin.on('error', () => {})
      }

      child.stdout.setEncoding('utf8')
      child.stdout.on('data', (chunk) => {
        if (settled) return
        buf += chunk
        let idx
        while ((idx = buf.indexOf('\n')) !== -1) {
          const line = buf.slice(0, idx).replace(/\r$/, '').trim()
          buf = buf.slice(idx + 1)
          if (line === '' || line[0] !== '{') continue
          let msg
          try {
            msg = JSON.parse(line)
          } catch {
            continue
          }
          if (msg === null || typeof msg !== 'object') continue
          if (msg.id === 1 && !requestedLimits) {
            requestedLimits = true
            if (msg.error !== undefined) {
              finish([])
              return
            }
            try {
              child.stdin?.write(
                `${JSON.stringify({ jsonrpc: '2.0', method: 'initialized', params: {} })}\n`
                + `${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'account/rateLimits/read', params: {} })}\n`,
                'utf8',
              )
            } catch {
              finish([])
              return
            }
          } else if (msg.id === 2) {
            finish(msg.error !== undefined ? [] : parseCodexRateLimits(msg.result))
            return
          }
        }
      })
      child.stderr.on('data', () => { /* drain stderr so the child never blocks on a full pipe */ })
      child.on('error', () => finish([]))
      child.on('close', () => {
        if (killTimer !== null) clearTimeout(killTimer)
        finish([])
      })

      try {
        child.stdin?.write(
          `${JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: {
              clientInfo: { name: 'dsh-cli-bridge', version: '1.0.0' },
              capabilities: { experimentalApi: true },
            },
          })}\n`,
          'utf8',
        )
      } catch {
        finish([])
      }
    })
  }

  function emitModelsUpdated(route) {
    try {
      ctx.emit('llm/models-updated', route)
    } catch {
      /* an older Host without the event still refreshes on reload */
    }
  }

  /** Probe one provider's version, sign-in state, models, and quota. */
  async function refreshProvider(provider) {
    const detected = quickDetect(provider)
    const prev = probeCache.get(provider.id)
    let version = null
    let broken = false
    let discovered = []
    let signedIn = null
    let quota = []
    let publishedEarly = false
    const configFastMode = provider.id === 'codex'
      ? readCodexConfigFastMode(join(homedir(), '.codex', 'config.toml'))
      : null

    if (detected.binPath !== null) {
      const verProbe = await probeVersion(detected.binPath, provider)
      version = verProbe.version
      broken = verProbe.broken
      if (!broken) {
        // Run model discovery and sign-in/usage probe concurrently so slow quota RPCs
        // (e.g. `agy usage`) do not block model list publication.
        const discoverPromise = provider.discoverArgs !== undefined
          ? runCapture(detected.binPath, provider.discoverArgs, 15_000, provider)
          : Promise.resolve(null)
        const probePromise = provider.probeArgs !== undefined
          ? runCapture(detected.binPath, provider.probeArgs, 20_000, provider)
          : Promise.resolve(null)

        const discoverRun = await discoverPromise
        if (discoverRun !== null && discoverRun.ok) {
          discovered = parseModelList(discoverRun.out)
        }
        if (discovered.length === 0 && typeof provider.modelsCachePath === 'string' && provider.modelsCachePath !== '') {
          const cacheFile = join(homedir(), provider.modelsCachePath)
          const rawCache = readJson(cacheFile)
          if (rawCache !== undefined) discovered = parseCodexModelsCache(rawCache)
        }

        if (discovered.length > 0) {
          setCachedModels(provider.id, null, discovered)
          const hasPendingProbe = provider.probeArgs !== undefined
            || (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0)
            || provider.quotaSource === 'codex-app-server'
          if (hasPendingProbe) {
            probeCache.set(provider.id, {
              discovered,
              version,
              broken: false,
              missing: false,
              signedIn: prev?.signedIn ?? null,
              quota: Array.isArray(prev?.quota) ? prev.quota : [],
              quotaUpdatedAt: typeof prev?.quotaUpdatedAt === 'number' ? prev.quotaUpdatedAt : null,
              configFastMode,
              partial: true,
            })
            emitModelsUpdated(provider.route)
            publishedEarly = true
          }
        }

        const probeRun = await probePromise
        const envCredential = (typeof detected.credentialPath === 'string' && detected.credentialPath.startsWith('env:'))
          || hasEnvCredential(provider)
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
            : await runCapture(detected.binPath, provider.quotaArgs, 30_000, provider)
          if (usageRun.ok) quota = parseQuota(usageRun.out)
        } else if (provider.quotaSource === 'codex-app-server' && signedIn !== false) {
          quota = await fetchCodexQuota(detected.binPath, provider)
        }
      }
    }

    const missing = detected.binPath === null
    if (missing || broken || signedIn === false) {
      clearCachedModels(provider.id, null)
      forgetModels(provider.route)
    } else if (discovered.length > 0) {
      setCachedModels(provider.id, null, discovered)
    }

    const latestCached = probeCache.get(provider.id)
    const finalQuota = (missing || broken || signedIn === false)
      ? []
      : (quota.length > 0 ? quota : (Array.isArray(latestCached?.quota) ? latestCached.quota : []))
    const finalQuotaUpdatedAt = finalQuota.length > 0
      ? (quota.length > 0
        ? Date.now()
        : (typeof latestCached?.quotaUpdatedAt === 'number' ? latestCached.quotaUpdatedAt : Date.now()))
      : null

    probeCache.set(provider.id, {
      discovered,
      version,
      broken,
      missing,
      signedIn,
      quota: finalQuota,
      quotaUpdatedAt: finalQuotaUpdatedAt,
      configFastMode,
    })

    if (missing || broken || signedIn === false) {
      emitModelsUpdated(provider.route)
    } else if (!publishedEarly && (discovered.length > 0 || isConnected(provider.route))) {
      emitModelsUpdated(provider.route)
    }
    return { provider, detected, version, broken, discovered, signedIn, quota: finalQuota }
  }

  function providerSupportsQuota(provider) {
    return (Array.isArray(provider?.quotaArgs) && provider.quotaArgs.length > 0)
      || provider?.quotaSource === 'codex-app-server'
  }

  /** Lightweight per-route quota refresh with in-flight deduplication and short-window throttling. */
  const QUOTA_REFRESH_MIN_INTERVAL_MS = 20_000
  const quotaInFlight = new Map()
  async function refreshProviderQuota(route, explicitDistro = null, { force = false } = {}) {
    let target = resolveRoute(route)
    let distro = target?.distro ?? explicitDistro
    let provider = target?.provider ?? null
    if (provider === null && distro !== null) {
      provider = providers.find((p) => p.route === route || p.id === route) ?? null
    }
    if (provider === null) {
      return { ok: false, error: `Unknown provider "${String(route)}".` }
    }
    if (distro !== null && !services.wslEnv.validWslDistro(distro)) {
      return { ok: false, error: `Unknown WSL distro "${String(distro)}".` }
    }
    const resolvedRoute = distro !== null ? wslRouteFor(distro, provider.id) : provider.route
    if (!providerSupportsQuota(provider)) {
      return { ok: true, route: resolvedRoute, quota: [], state: services.controller.fullStateSnapshot() }
    }
    const existingEntry = distro !== null
      ? (wslProbeCache.get(distro)?.providers?.[provider.id] ?? null)
      : (probeCache.get(provider.id) ?? null)
    const now = Date.now()
    if (!force && existingEntry !== null && typeof existingEntry.quotaUpdatedAt === 'number'
      && now - existingEntry.quotaUpdatedAt < QUOTA_REFRESH_MIN_INTERVAL_MS
      && Array.isArray(existingEntry.quota) && existingEntry.quota.length > 0) {
      return { ok: true, route: resolvedRoute, quota: existingEntry.quota, state: services.controller.fullStateSnapshot() }
    }
    const inflight = quotaInFlight.get(resolvedRoute)
    if (inflight !== undefined) return inflight

    const operation = (async () => {
      let quota = []
      if (distro !== null) {
        let cacheEntry = wslProbeCache.get(distro)
        if (cacheEntry === undefined) {
          cacheEntry = await services.wslEnv.probeWslDistro(distro)
        }
        const info = cacheEntry?.providers?.[provider.id] ?? null
        const binPath = info?.broken ? null : (info?.binPath ?? null)
        if (binPath !== null && info?.signedIn !== false) {
          if (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0) {
            const usageRun = await services.wslEnv.runWslCapture(['-d', distro, '--', binPath, ...provider.quotaArgs], 30_000)
            if (usageRun.ok) quota = parseQuota(usageRun.out)
          } else if (provider.quotaSource === 'codex-app-server') {
            quota = await fetchCodexQuota(binPath, provider, distro)
          }
          if (cacheEntry !== undefined && info !== null) {
            const nextQuota = quota.length > 0 ? quota : (Array.isArray(info.quota) ? info.quota : [])
            cacheEntry.providers = {
              ...(cacheEntry.providers ?? {}),
              [provider.id]: { ...info, quota: nextQuota, quotaUpdatedAt: Date.now() },
            }
          }
        }
      } else {
        const detected = quickDetect(provider)
        const cached = probeCache.get(provider.id)
        const binPath = cached?.broken ? null : detected.binPath
        if (binPath !== null && cached?.signedIn !== false) {
          if (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0) {
            const usageRun = await runCapture(binPath, provider.quotaArgs, 30_000, provider)
            if (usageRun.ok) quota = parseQuota(usageRun.out)
          } else if (provider.quotaSource === 'codex-app-server') {
            quota = await fetchCodexQuota(binPath, provider)
          }
          const nextQuota = quota.length > 0 ? quota : (Array.isArray(cached?.quota) ? cached.quota : [])
          if (cached !== undefined) {
            probeCache.set(provider.id, { ...cached, quota: nextQuota, quotaUpdatedAt: Date.now() })
          } else {
            probeCache.set(provider.id, {
              discovered: [],
              version: null,
              broken: false,
              missing: false,
              signedIn: detected.credentialPath !== null ? true : null,
              quota: nextQuota,
              quotaUpdatedAt: Date.now(),
              configFastMode: null,
              partial: true,
            })
          }
        }
      }
      const nextEntry = distro !== null
        ? (wslProbeCache.get(distro)?.providers?.[provider.id] ?? null)
        : (probeCache.get(provider.id) ?? null)
      return {
        ok: true,
        route: resolvedRoute,
        quota: Array.isArray(nextEntry?.quota) ? nextEntry.quota : quota,
        state: services.controller.fullStateSnapshot(),
      }
    })()

    quotaInFlight.set(resolvedRoute, operation)
    const clear = () => {
      if (quotaInFlight.get(resolvedRoute) === operation) quotaInFlight.delete(resolvedRoute)
    }
    operation.then(clear, clear)
    return operation
  }

  /** Probe version, sign-in state, discovered models and quotas, then publish detected metadata. */
  let versionsInFlight = null
  function refreshVersions() {
    // The activation warmup and the settings page's first auto-probe can overlap;
    // one probe pass serves both instead of spawning every CLI twice.
    if (versionsInFlight !== null) return versionsInFlight
    const operation = (async () => {
      await refreshSystemPath()
      return Promise.all(providers.map((provider) => refreshProvider(provider)))
    })()
    versionsInFlight = operation
    const clear = () => {
      if (versionsInFlight === operation) versionsInFlight = null
    }
    operation.then(clear, clear)
    return operation
  }

  /** Install a missing CLI using its platform installer command, then refresh detection state. */
  async function installProvider(route) {
    const provider = byRoute.get(route)
    if (provider === undefined) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` }
    if (inFlightActions.has(provider.id)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} is already busy.` }
    }
    let result
    inFlightActions.set(provider.id, 'install')
    try {
      const existing = quickDetect(provider)
      if (existing.binPath !== null) {
        const refreshed = await refreshProvider(provider)
        result = {
          action: 'install',
          status: 'already-installed',
          afterVersion: refreshed.version,
          loginHint: provider.loginHint ?? null,
        }
      } else {
        const installCmd = installCommandFor(provider)
        if (installCmd === null || installCmd.trim() === '') {
          result = { action: 'install', status: 'failed', error: `No install command is configured for ${provider.name}.` }
        } else {
          const run = await runShellCommand(installCmd, INSTALL_TIMEOUT_MS, provider)
          const combined = cleanOutput(`${run.out}\n${run.err}`)
          if (!run.ok) {
            result = {
              action: 'install',
              status: 'failed',
              error: conciseError(combined, `Failed to install ${provider.name}.`),
            }
          } else {
            await refreshSystemPath()
            const refreshed = await refreshProvider(provider)
            const status = refreshed.detected.binPath !== null ? 'installed' : 'installed-restart-needed'
            result = {
              action: 'install',
              status,
              afterVersion: refreshed.version,
              loginHint: provider.loginHint ?? null,
            }
          }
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

  async function runWinGetUpgrade(provider, packageId, source) {
    const winget = whichSync(['winget'], pathDirs()) ?? 'winget.exe'
    const args = ['upgrade', '--id', packageId, '--exact', '--source', source, '--disable-interactivity']
    const run = await runCapture(winget, args, INSTALL_TIMEOUT_MS, provider)
    return isWinGetUpToDate(run.code) ? { ...run, ok: true, upToDate: true } : run
  }

  let codexStoreUpdate = null
  function updateCodexStore(provider) {
    // The Windows card and all Desktop-managed WSL cards update the same Store package.
    codexStoreUpdate ??= runWinGetUpgrade(provider, CODEX_STORE_PACKAGE_ID, 'msstore')
      .finally(() => { codexStoreUpdate = null })
    return codexStoreUpdate
  }

  /** Check for and apply an update for an installed CLI, reporting whether it updated or was already latest. */
  async function updateProvider(route) {
    const provider = byRoute.get(route)
    if (provider === undefined) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` }
    if (inFlightActions.has(provider.id)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} is already busy.` }
    }
    let result = null
    inFlightActions.set(provider.id, 'update')
    try {
      await refreshSystemPath()
      const detected = quickDetect(provider)
      if (detected.binPath === null) {
        await refreshProvider(provider)
        result = { action: 'update', status: 'not-installed', beforeVersion: null, afterVersion: null }
      } else {
        const beforeVersion = (await probeVersion(detected.binPath, provider)).version ?? probeCache.get(provider.id)?.version ?? null
        const beforeSemver = extractSemver(beforeVersion)
        const windows = process.platform === 'win32'
        const store = windows && !provider.customUpdate && isCodexStoreExecutable(provider, detected.binPath)
        const winGetId = windows && !store && !provider.customUpdate ? winGetPackageId(provider, detected.binPath) : null
        const hasUpdateArgs = Array.isArray(provider.updateArgs) && provider.updateArgs.length > 0
        const updateCmd = updateCommandFor(provider)

        // Check the registry first for a Windows npm installation.
        if (windows && !store && winGetId === null && !provider.customUpdate && provider.npmPackage !== undefined
          && (isNpmManaged(detected.binPath, provider.npmPackage) || !hasUpdateArgs)) {
          const npmBin = whichSync(['npm'], [dirname(detected.binPath), ...pathDirs()])
          if (npmBin !== undefined) {
            let latestVersion = null
            const viewRun = await runCapture(npmBin, ['view', provider.npmPackage, 'version'], 15_000, provider)
            if (viewRun.ok) {
              latestVersion = parseVersionLine(viewRun.out)
              const latestSemver = extractSemver(latestVersion)
              if (beforeSemver !== null && latestSemver !== null) {
                const cmp = compareSemver(beforeSemver, latestSemver)
                if (cmp !== null && cmp >= 0) {
                  const refreshed = await refreshProvider(provider)
                  result = {
                    action: 'update',
                    status: 'up-to-date',
                    beforeVersion,
                    afterVersion: refreshed.version ?? beforeVersion,
                    latestVersion: latestSemver,
                  }
                }
              }
            }
            if (result === null) {
              const upgradeRun = await runCapture(npmBin, ['install', '-g', `${provider.npmPackage}@latest`], INSTALL_TIMEOUT_MS, provider)
              const combined = cleanOutput(`${upgradeRun.out}\n${upgradeRun.err}`)
              if (!upgradeRun.ok) {
                result = {
                  action: 'update',
                  status: 'failed',
                  beforeVersion,
                  error: conciseError(combined, `Failed to update ${provider.name}.`),
                }
              } else {
                await refreshSystemPath()
                const refreshed = await refreshProvider(provider)
                const status = classifyUpdateOutcome({ beforeVersion, afterVersion: refreshed.version, output: combined })
                result = {
                  action: 'update',
                  status,
                  beforeVersion,
                  afterVersion: refreshed.version,
                  latestVersion,
                }
              }
            }
          }
        }

        if (result === null) {
          let run = null
          const busyRetryOptions = {
            ...(typeof deps.updateBusyRetryMs === 'number' ? { waitMs: deps.updateBusyRetryMs } : {}),
            ...(typeof deps.updateBusyMaxWaitMs === 'number' ? { maxWaitMs: deps.updateBusyMaxWaitMs } : {}),
            ...(typeof deps.sleep === 'function' ? { sleep: deps.sleep } : {}),
            ...(typeof deps.now === 'function' ? { now: deps.now } : {}),
          }
          if (store) {
            run = await updateCodexStore(provider)
          } else if (winGetId !== null) {
            run = await runWinGetUpgrade(provider, winGetId, 'winget')
          } else if (!windows && !provider.customUpdateUnix && isCodexDesktopWslExecutable(provider, detected.binPath)) {
            const fetchImpl = typeof deps.fetch === 'function' ? deps.fetch : globalThis.fetch
            const syncFn = typeof deps.syncCodexDesktopRuntime === 'function'
              ? deps.syncCodexDesktopRuntime
              : syncCodexDesktopRuntime
            try {
              const targetVersion = typeof deps.fetchLatestCodexVersion === 'function'
                ? await deps.fetchLatestCodexVersion()
                : await fetchLatestCodexVersion({ fetchImpl })
              const cmp = beforeSemver !== null ? compareSemver(beforeSemver, targetVersion) : null
              if (cmp !== null && cmp >= 0) {
                run = { ok: true, code: 0, out: '', err: '', upToDate: true }
              } else {
                run = await syncFn({
                  version: targetVersion,
                  runLinux: (script, timeout = INSTALL_TIMEOUT_MS) => runShellCommand(script, timeout, provider),
                  fromWindowsPath: false,
                  fetchImpl,
                })
              }
            } catch (error) {
              run = { ok: false, code: 1, out: '', err: error instanceof Error ? error.message : String(error) }
            }
          } else if (!windows && (hasUpdateArgs || updateCmd !== null)) {
            const retried = await runUpdateWithBusyRetry(async () => {
              let attempt = await runShellCommand(linuxUpdateScript(provider, detected.binPath, { wsl: CURRENT_WSL_DISTRO !== null }), INSTALL_TIMEOUT_MS, provider)
              if (!provider.customUpdateUnix && provider.npmPackage === undefined && updateCmd !== null
                && !attempt.ok && UNKNOWN_UPDATE_CMD_RE.test(`${attempt.out}\n${attempt.err}`)) {
                const command = CURRENT_WSL_DISTRO === null ? updateCmd : `${WSL_CLEAN_PATH_SH}\n${updateCmd}`
                attempt = await runShellCommand(command, INSTALL_TIMEOUT_MS, provider)
              }
              return attempt
            }, busyRetryOptions)
            run = retried.run
          } else if (windows && !provider.customUpdate && hasUpdateArgs) {
            const retried = await runUpdateWithBusyRetry(async () => {
              let attempt = await runCapture(detected.binPath, provider.updateArgs, INSTALL_TIMEOUT_MS, provider)
              if (!attempt.ok && provider.npmPackage === undefined && updateCmd !== null && UNKNOWN_UPDATE_CMD_RE.test(`${attempt.out}\n${attempt.err}`)) {
                attempt = await runShellCommand(updateCmd, INSTALL_TIMEOUT_MS, provider)
              }
              return attempt
            }, busyRetryOptions)
            run = retried.run
          } else if (updateCmd !== null) {
            run = await runShellCommand(updateCmd, INSTALL_TIMEOUT_MS, provider)
          } else {
            result = {
              action: 'update',
              status: 'failed',
              beforeVersion,
              error: `No update command is configured for ${provider.name}.`,
            }
          }

          if (result === null && run !== null) {
            const combined = cleanOutput(`${run.out}\n${run.err}`)
            if (!run.ok && isUpdateAlreadyInProgress(run)) {
              await refreshSystemPath()
              const refreshed = await refreshProvider(provider)
              if (beforeVersion !== null && refreshed.version !== null && beforeVersion !== refreshed.version) {
                result = {
                  action: 'update',
                  status: 'updated',
                  beforeVersion,
                  afterVersion: refreshed.version,
                  latestVersion: null,
                }
              } else {
                result = {
                  action: 'update',
                  status: 'update-in-progress',
                  beforeVersion,
                  afterVersion: refreshed.version ?? beforeVersion,
                }
              }
            } else if (!run.ok) {
              result = {
                action: 'update',
                status: 'failed',
                beforeVersion,
                error: conciseError(combined, `Failed to update ${provider.name}.`),
              }
            } else {
              await refreshSystemPath()
              const refreshed = await refreshProvider(provider)
              let status = classifyUpdateOutcome({ beforeVersion, afterVersion: refreshed.version, output: combined })
              if (store && !run.upToDate && status === 'up-to-date') status = 'updated-restart-needed'
              result = {
                action: 'update',
                status,
                beforeVersion,
                afterVersion: refreshed.version,
                latestVersion: null,
              }
            }
          }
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


  return {
    runCapture,
    runShellCommand,
    refreshSystemPath,
    resolveLocalBinary,
    probeVersion,
    fetchCodexQuota,
    refreshProvider,
    providerSupportsQuota,
    refreshProviderQuota,
    refreshVersions,
    installProvider,
    updateCodexStore,
    updateProvider,
  }
}
