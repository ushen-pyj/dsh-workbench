import assert from 'node:assert/strict'
import test from 'node:test'
import { createStateController } from '../plugins/cli-bridge/src/host/controller.js'
import { createDetectionService } from '../plugins/cli-bridge/src/host/detection.js'
import { displayLoginCommand } from '../plugins/cli-bridge/src/host/process.js'
import { createRuntimeContext } from '../plugins/cli-bridge/src/host/runtime-context.js'
import { buildLinuxLoginShellCommand, createWslEnvService } from '../plugins/cli-bridge/src/host/wsl-env.js'

function createTestHarness({ runWslCapture, launchLoginTerminal, runCapture } = {}) {
  const ctx = {
    get: () => undefined,
    on: () => () => {},
    emit: () => {},
    logger: { warn: () => {}, info: () => {} },
    effect: (fn) => fn(),
  }
  const rt = createRuntimeContext(ctx, { modelCacheFile: null })
  rt.setCachedWslDistros([{ name: 'Ubuntu', state: 'Running', running: true, version: 2, isDefault: true }])
  for (const provider of rt.providers) {
    rt.wslRouteMap.set(rt.wslRouteFor('Ubuntu', provider.id), { distro: 'Ubuntu', provider })
  }
  rt.services.controller = createStateController(rt)
  rt.services.detection = createDetectionService(rt, { runCapture })
  rt.services.wslEnv = createWslEnvService(rt, { runWslCapture, launchLoginTerminal })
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

test('updateWslProvider releases inFlightActions before snapshotting returned state', async () => {
  if (process.platform !== 'win32') return

  let seenBusyDuringUpdate = null
  const rt = createTestHarness({
    runWslCapture: async (args) => {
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
      if (args.includes('update')) {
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
    launchLoginTerminal: async (opts) => {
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
