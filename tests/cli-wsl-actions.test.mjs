import assert from 'node:assert/strict'
import test from 'node:test'
import { createStateController } from '../plugins/cli-bridge/src/host/controller.js'
import { createDetectionService } from '../plugins/cli-bridge/src/host/detection.js'
import { displayLoginCommand } from '../plugins/cli-bridge/src/host/process.js'
import { createRuntimeContext } from '../plugins/cli-bridge/src/host/runtime-context.js'
import { isCodexStoreExecutable, winGetPackageId } from '../plugins/cli-bridge/src/host/updates.js'
import { buildLinuxLoginShellCommand, createWslEnvService } from '../plugins/cli-bridge/src/host/wsl-env.js'

function createTestHarness({ runWslCapture, launchCliTerminal, runCapture, providers } = {}) {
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
  rt.services.detection = createDetectionService(rt, { runCapture })
  rt.services.wslEnv = createWslEnvService(rt, { runWslCapture, launchCliTerminal })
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

test('WSL Codex bundled with Desktop checks WinGet and handles its no-update exit code', { skip: process.platform !== 'win32' }, async () => {
  const calls = []
  let wingetCode = 0x8A15002B | 0
  const binPath = '/home/ushen/.local/share/codex/desktop-cli/public/runtime-1/codex'
  const rt = createTestHarness({
    providers: { codex: { update: 'windows-only override' } },
    runWslCapture: async (args) => {
      assert.equal(args[1], 'Ubuntu')
      if (args.includes('sh') && args.includes('-s')) {
        return { ok: true, out: `HOME=/home/ushen\nPROV=codex\t${binPath}\t\n`, err: '' }
      }
      assert.ok(!args.includes('bash') && !args.includes('update'))
      return { ok: true, out: args.includes('--version') ? 'codex-cli 0.174.0-alpha.17' : '', err: '' }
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
  wingetCode = 0
  const upgraded = await rt.services.wslEnv.updateWslProvider('Ubuntu', route)
  assert.equal(upgraded.result.status, 'updated-restart-needed')
  assert.equal(calls.length, 2)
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
