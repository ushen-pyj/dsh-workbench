import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { createStateController } from '../plugins/cli-bridge/src/host/controller.js'
import { createDetectionService } from '../plugins/cli-bridge/src/host/detection.js'
import { displayLoginCommand } from '../plugins/cli-bridge/src/host/process.js'
import { createRuntimeContext } from '../plugins/cli-bridge/src/host/runtime-context.js'
import {
  codexDesktopWslInstallScript,
  codexLinuxTargetForArch,
  CODEX_RELEASES_BASE_URL,
  isCodexDesktopWslExecutable,
  isCodexStoreExecutable,
  isUpdateAlreadyInProgress,
  resolveCodexReleaseAsset,
  runUpdateWithBusyRetry,
  syncCodexDesktopRuntime,
  winGetPackageId,
} from '../plugins/cli-bridge/src/host/updates.js'
import { buildLinuxLoginShellCommand, createWslEnvService } from '../plugins/cli-bridge/src/host/wsl-env.js'

function createTestHarness({ runWslCapture, launchCliTerminal, runCapture, providers, detectionDeps, wslDeps } = {}) {
  const ctx = {
    get: () => undefined,
    on: () => () => {},
    emit: () => {},
    logger: { warn: () => {}, info: () => {} },
    effect: (fn) => fn(),
  }
  const rt = createRuntimeContext(ctx, { stateFile: null, modelCacheFile: null, providers })
  rt.setCachedWslDistros([{ name: 'Ubuntu', state: 'Running', running: true, version: 2, isDefault: true }])
  for (const provider of rt.providers) {
    rt.wslRouteMap.set(rt.wslRouteFor('Ubuntu', provider.id), { distro: 'Ubuntu', provider })
  }
  rt.services.controller = createStateController(rt)
  rt.services.detection = createDetectionService(rt, { runCapture, ...detectionDeps })
  rt.services.wslEnv = createWslEnvService(rt, { runWslCapture, launchCliTerminal, ...wslDeps })
  rt.services.stream = { registerWslRoutes: () => {} }
  return rt
}

test('buildLinuxLoginShellCommand has no double quotes and preserves POSIX PATH + exec args', () => {
  const agyCmd = buildLinuxLoginShellCommand('/home/ushen/.gemini/bin/agy', [])
  assert.ok(!agyCmd.includes('"'), `command must not contain double quotes (PowerShell 5.1 strips them): ${agyCmd}`)
  assert.ok(agyCmd.includes('cd 2>/dev/null || true'))
  assert.ok(agyCmd.includes('unset CI'))
  assert.ok(agyCmd.includes("PATH='/home/ushen/.gemini/bin':$HOME/.local/bin:"))
  assert.ok(agyCmd.includes('export PATH'))
  assert.ok(agyCmd.endsWith("exec '/home/ushen/.gemini/bin/agy'"))

  const claudeCmd = buildLinuxLoginShellCommand('/home/my user/.local/bin/claude', ['auth', 'login'])
  assert.ok(!claudeCmd.includes('"'))
  assert.ok(claudeCmd.includes("PATH='/home/my user/.local/bin':$HOME/.local/bin:"))
  assert.ok(claudeCmd.endsWith("exec '/home/my user/.local/bin/claude' 'auth' 'login'"))
})

test('displayLoginCommand uses full WSL binPath when outside standard /usr/bin paths', () => {
  const agy = { bin: ['agy'], loginArgs: [], loginHint: 'agy' }
  const claude = { bin: ['claude'], loginArgs: ['auth', 'login'], loginHint: 'claude auth login' }

  assert.equal(displayLoginCommand(agy, 'Ubuntu', '/home/ushen/.gemini/bin/agy'), 'wsl -d Ubuntu -- /home/ushen/.gemini/bin/agy')
  assert.equal(displayLoginCommand(agy, 'Ubuntu', null), 'wsl -d Ubuntu -- agy')
  assert.equal(displayLoginCommand(claude, 'Ubuntu', '/usr/local/bin/claude'), 'wsl -d Ubuntu -- claude auth login')
  assert.equal(displayLoginCommand(claude, 'Ubuntu', '/home/ushen/.local/bin/claude'), 'wsl -d Ubuntu -- /home/ushen/.local/bin/claude auth login')
  assert.equal(displayLoginCommand(agy, null, 'C:\\Users\\admn\\.gemini\\bin\\agy.exe'), 'agy')
})

test('Windows Store Codex and WinGet portable CLIs use their own package IDs', () => {
  const storeBin = 'C:\\Program Files\\WindowsApps\\OpenAI.Codex_26.1201.5006.0_x64__2p2nqsd0c76g0\\app\\resources\\codex.exe'
  const winGetDir = 'C:\\Users\\example\\AppData\\Local\\Microsoft\\WinGet\\Packages'
  assert.equal(isCodexStoreExecutable({ id: 'codex' }, storeBin), true)
  assert.equal(winGetPackageId({ id: 'codex' }, storeBin), null)
  assert.equal(winGetPackageId({ id: 'codex' }, `${winGetDir}\\OpenAI.Codex_Microsoft.Winget.Source_8wekyb3d8bbwe\\codex.exe`), 'OpenAI.Codex')
  assert.equal(winGetPackageId({ id: 'claude' }, `${winGetDir}\\Anthropic.ClaudeCode_Microsoft.Winget.Source_8wekyb3d8bbwe\\claude.exe`), 'Anthropic.ClaudeCode')
})

test('updateWslProvider releases inFlightActions before snapshotting returned state', async () => {
  if (process.platform !== 'win32') return

  let seenBusyDuringUpdate = null
  const rt = createTestHarness({
    runWslCapture: async (args, _timeout, script) => {
      if (args.includes('sh') && args.includes('-s')) {
        return {
          ok: true,
          out: [
            'HOME=/home/ushen',
            'PROV=claude\t\t',
            'PROV=codex\t\t',
            'PROV=antigravity\t/home/ushen/.gemini/bin/agy\t',
            'PROV=grok\t\t',
          ].join('\n'),
          err: '',
        }
      }
      if (args.includes('--version')) return { ok: true, out: '1.5.27\n', err: '' }
      if (script?.includes('exec "$bin_path" \'update\'')) {
        seenBusyDuringUpdate = rt.inFlightActions.get('wsl:Ubuntu:antigravity') ?? null
        return { ok: true, out: 'Already on the latest version (1.5.27).\n', err: '' }
      }
      if (args.includes('usage')) {
        return { ok: false, out: '', err: 'Error: Please sign in to view account usage.' }
      }
      if (args.includes('models')) {
        return { ok: false, out: '', err: 'Error: Please sign in.' }
      }
      return { ok: true, out: '', err: '' }
    },
  })

  const res = await rt.services.wslEnv.updateWslProvider('Ubuntu', rt.wslRouteFor('Ubuntu', 'antigravity'))
  assert.equal(seenBusyDuringUpdate, 'update', 'busy lock should be active while update runs')
  assert.equal(res.httpStatus, 200)
  assert.equal(res.ok, true)
  assert.equal(res.result.action, 'update')
  assert.equal(res.result.status, 'up-to-date')
  assert.equal(res.result.afterVersion, '1.5.27')
  assert.equal(rt.inFlightActions.has('wsl:Ubuntu:antigravity'), false)

  const agySnap = res.state.wslProviders.Ubuntu.find((p) => p.id === 'antigravity')
  assert.ok(agySnap, 'returned state should include Ubuntu antigravity snapshot')
  assert.equal(agySnap.busyAction, null, 'returned snapshot must not stay stuck with busyAction="update"')
})

test('WSL Codex bundled with Desktop checks WinGet and syncs stale WSL runtime to Desktop version', { skip: process.platform !== 'win32' }, async () => {
  const calls = []
  const syncCalls = []
  let wingetCode = 0x8A15002B | 0
  let wslVersion = 'codex-cli 0.174.0-alpha.17'
  let syncShouldFail = false
  const binPath = '/home/testuser/.local/share/codex/desktop-cli/public/current/codex'
  const rt = createTestHarness({
    providers: { codex: { update: 'windows-only override' } },
    wslDeps: {
      syncCodexDesktopRuntime: async (opts) => {
        syncCalls.push(opts)
        if (syncShouldFail) return { ok: false, code: 1, out: '', err: 'network down' }
        wslVersion = `codex-cli ${opts.version}`
        return { ok: true, code: 0, out: `${wslVersion}\n`, err: '' }
      },
    },
    runWslCapture: async (args) => {
      assert.equal(args[1], 'Ubuntu')
      if (args.includes('sh') && args.includes('-s')) {
        return { ok: true, out: `HOME=/home/testuser\nPROV=codex\t${binPath}\t\n`, err: '' }
      }
      if (args.includes('login')) {
        return { ok: false, out: '', err: 'Not logged in' }
      }
      assert.ok(!args.includes('bash') && !args.includes('update'))
      return { ok: true, out: args.includes('--version') ? wslVersion : '', err: '' }
    },
    runCapture: async (bin, args) => {
      calls.push([bin, args])
      return { ok: wingetCode === 0, code: wingetCode, out: '', err: '' }
    },
  })
  const route = rt.wslRouteFor('Ubuntu', 'codex')
  const current = await rt.services.wslEnv.updateWslProvider('Ubuntu', route)
  assert.equal(current.result.status, 'up-to-date')
  assert.match(calls[0][0], /winget\.exe$/i)
  assert.deepEqual(calls[0][1], ['upgrade', '--id', '9PLM9XGG6VKS', '--exact', '--source', 'msstore', '--disable-interactivity'])
  assert.equal(syncCalls.length, 0)

  wingetCode = 0
  const upgraded = await rt.services.wslEnv.updateWslProvider('Ubuntu', route)
  assert.equal(upgraded.result.status, 'updated-restart-needed')
  assert.equal(calls.length, 2)
  assert.equal(syncCalls.length, 0)

  // When Windows Codex Desktop is already newer than the WSL runtime, WinGet reports up-to-date
  // and DSH directly syncs the matching Linux runtime into WSL instead of telling the user to reopen Codex.
  wingetCode = 0x8A15002B | 0
  rt.probeCache.set('codex', { version: 'codex-cli 0.177.4' })
  const synced = await rt.services.wslEnv.updateWslProvider('Ubuntu', route)
  assert.equal(synced.result.status, 'updated')
  assert.equal(synced.result.beforeVersion, 'codex-cli 0.174.0-alpha.17')
  assert.equal(synced.result.afterVersion, 'codex-cli 0.177.4')
  assert.equal(syncCalls.length, 1)
  assert.equal(syncCalls[0].version, '0.177.4')
  assert.equal(syncCalls[0].fromWindowsPath, true)
  assert.equal(calls.length, 3)

  // Once WSL matches Windows Desktop, clicking update again reports up-to-date without re-downloading.
  const aligned = await rt.services.wslEnv.updateWslProvider('Ubuntu', route)
  assert.equal(aligned.result.status, 'up-to-date')
  assert.equal(aligned.result.afterVersion, 'codex-cli 0.177.4')
  assert.equal(syncCalls.length, 1)

  // Surface a clear failure when downloading the Linux runtime fails.
  wslVersion = 'codex-cli 0.174.0-alpha.17'
  syncShouldFail = true
  const failed = await rt.services.wslEnv.updateWslProvider('Ubuntu', route)
  assert.equal(failed.result.status, 'failed')
  assert.match(failed.result.error, /network down/)
  assert.equal(syncCalls.length, 2)
})

test('Codex Desktop WSL runtime helpers validate release metadata, SHA-256, and atomic current symlink swap', async () => {
  assert.equal(isCodexDesktopWslExecutable({ id: 'codex' }, '/home/ushen/.local/share/codex/desktop-cli/public/current/codex'), true)
  assert.equal(isCodexDesktopWslExecutable({ id: 'codex' }, '/home/ushen/.local/share/codex/desktop-cli/public/runtime-123/codex'), true)
  assert.equal(isCodexDesktopWslExecutable({ id: 'codex' }, '/usr/local/bin/codex'), false)

  assert.equal(codexLinuxTargetForArch('x86_64'), 'x86_64-unknown-linux-musl')
  assert.equal(codexLinuxTargetForArch('aarch64'), 'aarch64-unknown-linux-musl')
  assert.equal(codexLinuxTargetForArch('riscv64'), null)

  const payload = Buffer.from('fake-tar-gz-bytes')
  const sha256 = createHash('sha256').update(payload).digest('hex')
  const url = `${CODEX_RELEASES_BASE_URL}/0.177.4/codex-package-x86_64-unknown-linux-musl.tar.gz`
  const releaseJson = {
    tag_name: 'rust-v0.177.4',
    assets: [{ name: 'codex-package-x86_64-unknown-linux-musl.tar.gz', digest: `sha256:${sha256}`, browser_download_url: url }],
  }
  assert.deepEqual(resolveCodexReleaseAsset(releaseJson, '0.177.4', 'x86_64-unknown-linux-musl'), {
    name: 'codex-package-x86_64-unknown-linux-musl.tar.gz',
    url,
    sha256,
  })
  assert.throws(() => resolveCodexReleaseAsset({ ...releaseJson, tag_name: 'rust-v0.177.3' }, '0.177.4', 'x86_64-unknown-linux-musl'))

  const script = codexDesktopWslInstallScript({
    archivePath: 'C:\\Temp\\codex.tar.gz',
    expectedVersion: '0.177.4',
    runtimeId: 'test-uuid',
    fromWindowsPath: true,
  })
  assert.match(script, /archive_file=\$\(wslpath -u 'C:\\Temp\\codex\.tar\.gz'\)/)
  assert.match(script, /install_dir="\$install_root\/runtime-test-uuid"/)
  assert.match(script, /mv -Tf -- "\$install_dir\/current" "\$install_root\/current"/)

  const executedScripts = []
  const okRun = await syncCodexDesktopRuntime({
    version: '0.177.4',
    fromWindowsPath: true,
    runtimeId: 'unit-ok',
    fetchImpl: async (reqUrl) => {
      if (reqUrl.endsWith('/release.json')) return { ok: true, status: 200, json: async () => releaseJson }
      assert.equal(reqUrl, url)
      return { ok: true, status: 200, body: (async function* () { yield payload })() }
    },
    runLinux: async (linuxScript) => {
      executedScripts.push(linuxScript)
      if (linuxScript === 'uname -m') return { ok: true, code: 0, out: 'x86_64\n', err: '' }
      return { ok: true, code: 0, out: 'codex-cli 0.177.4\n', err: '' }
    },
  })
  assert.equal(okRun.ok, true)
  assert.equal(executedScripts.length, 2)
  assert.match(executedScripts[1], /runtime-unit-ok/)

  const badShaRun = await syncCodexDesktopRuntime({
    version: '0.177.4',
    fromWindowsPath: true,
    fetchImpl: async (reqUrl) => {
      if (reqUrl.endsWith('/release.json')) return { ok: true, status: 200, json: async () => releaseJson }
      return { ok: true, status: 200, body: (async function* () { yield Buffer.from('corrupted') })() }
    },
    runLinux: async () => ({ ok: true, code: 0, out: 'x86_64\n', err: '' }),
  })
  assert.equal(badShaRun.ok, false)
  assert.match(badShaRun.err, /SHA-256/)
})

test('WSL APT-managed Claude opens an update terminal in the selected distro when sudo needs authentication', { skip: process.platform !== 'win32' }, async () => {
  const terminalCalls = []
  const rt = createTestHarness({
    runWslCapture: async (args, _timeout, script) => {
      if (args.includes('sh') && args.includes('-s')) {
        return { ok: true, out: 'HOME=/home/ushen\nPROV=claude\t/usr/bin/claude\t\n', err: '' }
      }
      if (args.includes('bash') && args.includes('-s')) {
        assert.equal(args[1], 'Ubuntu')
        assert.match(script, /dpkg-query -S -- "\$bin_path"/)
        assert.match(script, /apt-get install -y --only-upgrade claude-code/)
        return { ok: false, code: 77, out: '', err: 'APT requires administrator authentication.' }
      }
      return { ok: true, out: args.includes('--version') ? '2.1.311 (Claude Code)' : '', err: '' }
    },
    launchCliTerminal: async (opts) => {
      terminalCalls.push(opts)
      return { status: 'launched' }
    },
  })
  const res = await rt.services.wslEnv.updateWslProvider('Ubuntu', rt.wslRouteFor('Ubuntu', 'claude'))
  assert.equal(res.result.status, 'update-terminal-opened')
  assert.equal(terminalCalls.length, 1)
  assert.equal(terminalCalls[0].distro, 'Ubuntu')
  assert.equal(terminalCalls[0].operation, 'update')
  assert.deepEqual(terminalCalls[0].args, ['-c', 'sudo apt-get update && sudo apt-get install --only-upgrade claude-code'])
})

test('loginWslProvider and installWslProvider clear busyAction in returned state', async () => {
  if (process.platform !== 'win32') return

  const launched = []
  const rt = createTestHarness({
    runWslCapture: async (args) => {
      if (args.includes('bash') && args.includes('-s')) {
        return { ok: true, out: 'installed', err: '' }
      }
      if (args.includes('sh') && args.includes('-s')) {
        return {
          ok: true,
          out: [
            'HOME=/home/ushen',
            'PROV=claude\t\t',
            'PROV=codex\t\t',
            'PROV=antigravity\t/home/ushen/.gemini/bin/agy\t',
            'PROV=grok\t\t',
          ].join('\n'),
          err: '',
        }
      }
      if (args.includes('--version')) return { ok: true, out: '1.5.27\n', err: '' }
      if (args.includes('usage')) return { ok: false, out: '', err: 'Please sign in' }
      return { ok: false, out: '', err: '' }
    },
    launchCliTerminal: async (opts) => {
      launched.push(opts)
      return { status: 'launched', terminal: 'powershell' }
    },
  })

  const installRes = await rt.services.wslEnv.installWslProvider('Ubuntu', rt.wslRouteFor('Ubuntu', 'antigravity'))
  assert.equal(installRes.result.status, 'installed')
  assert.equal(
    installRes.state.wslProviders.Ubuntu.find((p) => p.id === 'antigravity')?.busyAction,
    null,
    'installWslProvider must return busyAction=null',
  )

  const loginRes = await rt.services.wslEnv.loginWslProvider('Ubuntu', rt.wslRouteFor('Ubuntu', 'antigravity'))
  assert.equal(loginRes.result.status, 'launched')
  assert.equal(loginRes.result.command, 'wsl -d Ubuntu -- /home/ushen/.gemini/bin/agy')
  assert.equal(launched.length, 1)
  assert.equal(launched[0].binPath, '/home/ushen/.gemini/bin/agy')
  assert.equal(
    loginRes.state.wslProviders.Ubuntu.find((p) => p.id === 'antigravity')?.busyAction,
    null,
    'loginWslProvider must return busyAction=null',
  )
})

test('local updateProvider clears busyAction in returned state', async () => {
  const rt = createTestHarness({
    runCapture: async () => ({ ok: true, out: '1.0.0\n', err: '' }),
  })
  const grok = rt.providers.find((p) => p.id === 'grok')
  const res = await rt.services.detection.updateProvider(grok.route)
  assert.equal(res.httpStatus, 200)
  assert.equal(res.ok, true)
  const snap = res.state.providers.find((p) => p.id === 'grok')
  assert.equal(snap.busyAction, null, 'local updateProvider must return busyAction=null')
})

test('probeWslDistro marks installed but unauthenticated Grok as signedIn=false and status=found', async () => {
  if (process.platform !== 'win32') return

  const rt = createTestHarness({
    runWslCapture: async (args) => {
      if (args.includes('sh') && args.includes('-s')) {
        return {
          ok: true,
          out: [
            'HOME=/home/ushen',
            'PROV=claude\t\t',
            'PROV=codex\t\t',
            'PROV=antigravity\t\t',
            'PROV=grok\t/home/ushen/.grok/bin/grok\t',
          ].join('\n'),
          err: '',
        }
      }
      if (args.includes('--version')) return { ok: true, out: 'grok 2.0.15\n', err: '' }
      if (args.includes('whoami')) {
        return {
          ok: true,
          out: JSON.stringify({ status: 'unauthenticated', isAuthenticated: false, message: 'Not logged in' }),
          err: '',
        }
      }
      if (args.includes('models')) {
        return {
          ok: true,
          out: 'You are not authenticated.\n\nDefault model: default\n\nAvailable models:\n  * default (default)\n',
          err: '',
        }
      }
      return { ok: false, out: '', err: '' }
    },
  })

  await rt.services.wslEnv.probeWslDistro('Ubuntu')
  const grokSnap = rt.services.controller.snapshotWslDistro('Ubuntu').find((p) => p.id === 'grok')
  assert.ok(grokSnap)
  assert.equal(grokSnap.probed, true)
  assert.equal(grokSnap.signedIn, false)
  assert.equal(grokSnap.status, 'found')
  assert.deepEqual(grokSnap.discovered, [])
  assert.deepEqual(grokSnap.quota, [])
  assert.equal(grokSnap.supportsQuota, true)
})

test('probeWslDistro fetches Grok JSON quota when authenticated in WSL', async () => {
  if (process.platform !== 'win32') return

  const rt = createTestHarness({
    runWslCapture: async (args) => {
      if (args.includes('sh') && args.includes('-s')) {
        return {
          ok: true,
          out: [
            'HOME=/home/ushen',
            'PROV=claude\t\t',
            'PROV=codex\t\t',
            'PROV=antigravity\t\t',
            'PROV=grok\t/home/ushen/.grok/bin/grok\t/home/ushen/.grok/auth.json',
          ].join('\n'),
          err: '',
        }
      }
      if (args.includes('--version')) return { ok: true, out: 'grok 2.0.15\n', err: '' }
      if (args.includes('whoami')) {
        return { ok: true, out: JSON.stringify({ status: 'authenticated', isAuthenticated: true }), err: '' }
      }
      if (args.includes('models')) {
        return { ok: true, out: 'Available models:\n  * grok-4.7 (default)\n', err: '' }
      }
      if (args.includes('usage') && args.includes('--json')) {
        return {
          ok: true,
          out: JSON.stringify({
            status: 'ok',
            plan: 'Premium',
            period: 'weekly',
            usedPercent: 25,
            resetsAt: '2026-12-14T03:28:21Z',
          }),
          err: '',
        }
      }
      return { ok: false, out: '', err: '' }
    },
  })

  await rt.services.wslEnv.probeWslDistro('Ubuntu')
  const grokSnap = rt.services.controller.snapshotWslDistro('Ubuntu').find((p) => p.id === 'grok')
  assert.ok(grokSnap)
  assert.equal(grokSnap.signedIn, true)
  assert.equal(grokSnap.supportsQuota, true)
  assert.equal(grokSnap.quota.length, 1)
  assert.equal(grokSnap.quota[0].label, 'Weekly limit')
  assert.equal(grokSnap.quota[0].percent, 75)
})

test('runUpdateWithBusyRetry waits through "update already in progress" and stops on timeout', async () => {
  assert.equal(isUpdateAlreadyInProgress({ ok: false, out: '', err: 'Error: update already in progress\n' }), true)
  assert.equal(isUpdateAlreadyInProgress({ ok: true, out: 'update already in progress', err: '' }), false)
  assert.equal(isUpdateAlreadyInProgress({ ok: false, out: '', err: 'network timeout' }), false)

  const sleeps = []
  let attempts = 0
  const recovered = await runUpdateWithBusyRetry(async () => {
    attempts += 1
    if (attempts < 3) return { ok: false, code: 1, out: '', err: 'Error: update already in progress\n' }
    return { ok: true, code: 0, out: 'You are already on the latest version.\n', err: '' }
  }, {
    waitMs: 1000,
    maxWaitMs: 5000,
    sleep: async (ms) => { sleeps.push(ms) },
    now: () => 0,
  })
  assert.equal(attempts, 3)
  assert.deepEqual(sleeps, [1000, 1000])
  assert.equal(recovered.waited, true)
  assert.equal(recovered.timedOutBusy, false)
  assert.equal(recovered.run.ok, true)

  const timeoutSleeps = []
  let timeoutAttempts = 0
  const timedOut = await runUpdateWithBusyRetry(async () => {
    timeoutAttempts += 1
    return { ok: false, code: 1, out: '', err: 'Error: update already in progress\n' }
  }, {
    waitMs: 1000,
    maxWaitMs: 2500,
    sleep: async (ms) => { timeoutSleeps.push(ms) },
    now: () => 0,
  })
  assert.equal(timeoutAttempts, 4)
  assert.deepEqual(timeoutSleeps, [1000, 1000, 500])
  assert.equal(timedOut.waited, true)
  assert.equal(timedOut.timedOutBusy, true)
  assert.equal(timedOut.run.ok, false)
})

test('local updateProvider retries when Antigravity background updater holds the lock and reports updated version', async () => {
  let version = '1.5.29'
  let updateAttempts = 0
  const rt = createTestHarness({
    providers: { antigravity: { command: 'C:\\fake\\agy.exe' } },
    detectionDeps: {
      updateBusyRetryMs: 500,
      updateBusyMaxWaitMs: 2000,
      sleep: async () => {},
      now: () => 0,
    },
    runCapture: async (_bin, args) => {
      if (args.includes('--version')) return { ok: true, code: 0, out: `${version}\n`, err: '' }
      if (args.includes('update')) {
        updateAttempts += 1
        if (updateAttempts < 3) {
          return { ok: false, code: 1, out: '', err: 'Error: update already in progress\n' }
        }
        // Background updater finished replacing the binary with 1.5.30 before the retry succeeded.
        version = '1.5.30'
        return { ok: true, code: 0, out: 'You are already on the latest version.\n', err: '' }
      }
      return { ok: true, code: 0, out: '', err: '' }
    },
  })
  const agy = rt.providers.find((p) => p.id === 'antigravity')
  const res = await rt.services.detection.updateProvider(agy.route)
  assert.equal(res.httpStatus, 200)
  assert.equal(res.ok, true)
  assert.equal(updateAttempts, 3)
  assert.equal(res.result.status, 'updated')
  assert.equal(res.result.beforeVersion, '1.5.29')
  assert.equal(res.result.afterVersion, '1.5.30')
})

test('local updateProvider returns update-in-progress instead of failed when background updater outlives wait budget', async () => {
  const rt = createTestHarness({
    providers: { antigravity: { command: 'C:\\fake\\agy.exe' } },
    detectionDeps: {
      updateBusyRetryMs: 500,
      updateBusyMaxWaitMs: 1000,
      sleep: async () => {},
      now: () => 0,
    },
    runCapture: async (_bin, args) => {
      if (args.includes('--version')) return { ok: true, code: 0, out: '1.5.29\n', err: '' }
      if (args.includes('update')) {
        return { ok: false, code: 1, out: '', err: 'Error: update already in progress\n' }
      }
      return { ok: true, code: 0, out: '', err: '' }
    },
  })
  const agy = rt.providers.find((p) => p.id === 'antigravity')
  const res = await rt.services.detection.updateProvider(agy.route)
  assert.equal(res.httpStatus, 200)
  assert.equal(res.ok, true)
  assert.equal(res.result.status, 'update-in-progress')
  assert.equal(res.result.beforeVersion, '1.5.29')
  assert.equal(res.result.afterVersion, '1.5.29')
})

test('updateWslProvider retries when WSL Antigravity background updater holds the lock', { skip: process.platform !== 'win32' }, async () => {
  let version = '1.5.29'
  let updateAttempts = 0
  const rt = createTestHarness({
    wslDeps: {
      updateBusyRetryMs: 500,
      updateBusyMaxWaitMs: 2000,
      sleep: async () => {},
      now: () => 0,
    },
    runWslCapture: async (args, _timeout, script) => {
      if (args.includes('sh') && args.includes('-s')) {
        return {
          ok: true,
          out: 'HOME=/home/ushen\nPROV=antigravity\t/home/ushen/.gemini/bin/agy\t\n',
          err: '',
        }
      }
      if (args.includes('--version')) return { ok: true, out: `${version}\n`, err: '' }
      if (script?.includes("exec \"$bin_path\" 'update'")) {
        updateAttempts += 1
        if (updateAttempts === 1) {
          return { ok: false, code: 1, out: '', err: 'Error: update already in progress\n' }
        }
        version = '1.5.30'
        return { ok: true, code: 0, out: 'You are already on the latest version.\n', err: '' }
      }
      return { ok: true, out: '', err: '' }
    },
  })

  const res = await rt.services.wslEnv.updateWslProvider('Ubuntu', rt.wslRouteFor('Ubuntu', 'antigravity'))
  assert.equal(res.httpStatus, 200)
  assert.equal(res.ok, true)
  assert.equal(updateAttempts, 2)
  assert.equal(res.result.status, 'updated')
  assert.equal(res.result.beforeVersion, '1.5.29')
  assert.equal(res.result.afterVersion, '1.5.30')
})
