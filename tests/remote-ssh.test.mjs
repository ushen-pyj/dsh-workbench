import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'
import vm from 'node:vm'
import { parseGuestProxyPath, patchGuestEntryScript, patchGuestIndexHtml, registerGuestProxy } from '../plugins/remote-ssh/src/host/guest-proxy.js'
import { registerHttpRoute } from '../plugins/remote-ssh/src/host/http.js'
import { createLocalLinuxDir, createRemoteFs, listLocalLinuxDir } from '../plugins/remote-ssh/src/host/linux-fs.js'
import {
  applyGuestSettingsSync,
  collectLocalSettingsPayload,
  mapProviderRouteForRemote,
} from '../plugins/remote-ssh/src/host/settings-sync.js'
import {
  buildGuestProxyPath,
  defaultState,
  normalizeLinuxPath,
  normalizeManualHosts,
  normalizeSshWorkspacesMap,
  workspaceTitleFromPath,
} from '../plugins/remote-ssh/src/host/state.js'
import { extractAuthenticatedUrl, rewriteUrlPort } from '../plugins/remote-ssh/src/host/ssh-exec.js'
import { buildEmbedUrl, isTrustedEmbedOrigin } from '../plugins/remote-ssh/src/client/protocol.js'

test('remote-ssh state normalizes manual hosts and SSH workspaces', () => {
  const hosts = normalizeManualHosts([
    { id: 'gpu-1', host: '10.0.0.10', port: 2222, user: 'dev' },
    { id: 'GPU-1', host: '10.0.0.99' }, // case-insensitive duplicate ignored
    { host: '192.168.1.50' }, // id defaults to host
    { id: '', host: '' }, // invalid skipped
  ])
  assert.equal(hosts.length, 2)
  assert.equal(hosts[0].id, 'gpu-1')
  assert.equal(hosts[0].port, 2222)
  assert.equal(hosts[0].user, 'dev')
  assert.equal(hosts[1].id, '192.168.1.50')
  assert.equal(hosts[1].port, 22)

  const wsMap = normalizeSshWorkspacesMap({
    'gpu-1': [
      {
        workspaceId: 'ws-1',
        path: '/home/dev/repo/',
        title: 'repo',
        sessions: [{ sessionId: 's-1', title: 'Train', running: true, updatedAt: 100 }],
      },
      {
        path: '/home/dev/repo',
        title: 'repo',
      },
    ],
  })
  assert.equal(wsMap['gpu-1'].length, 1)
  assert.equal(wsMap['gpu-1'][0].workspaceId, 'ws-1')
  assert.equal(wsMap['gpu-1'][0].path, '/home/dev/repo')
  assert.equal(wsMap['gpu-1'][0].sessions.length, 1)
  assert.equal(workspaceTitleFromPath('/srv/app/'), 'app')
  assert.equal(normalizeLinuxPath('/a/b///'), '/a/b')
  assert.equal(defaultState({}).idleSleepMinutes, 0)
  assert.equal(defaultState({}).strictHostKeyChecking, 'accept-new')
})

test('remote-ssh local directory helpers and createRemoteFs Guest HTTP routing', async () => {
  const base = mkdtempSync(join(tmpdir(), 'sshb-fs-'))
  try {
    mkdirSync(join(base, 'alpha'))
    mkdirSync(join(base, '.hidden'))

    const hiddenOff = listLocalLinuxDir(base, false)
    assert.equal(hiddenOff.ok, true)
    assert.deepEqual(hiddenOff.entries.map((e) => e.name), ['alpha'])

    const hiddenOn = listLocalLinuxDir(base, true)
    assert.equal(hiddenOn.ok, true)
    assert.deepEqual(hiddenOn.entries.map((e) => e.name), ['alpha', '.hidden'])

    const createdLocal = createLocalLinuxDir(base, 'beta')
    assert.ok(createdLocal.path.endsWith('beta'))
    assert.throws(() => createLocalLinuxDir(base, '../escape'), /Invalid folder name/)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }

  const guestCalls = []
  const remoteFs = createRemoteFs({
    assertValidHost: async (id) => ({ id, host: '10.0.0.10' }),
    isHostRunning: (id) => id === 'gpu-1',
    callGuest: async (hostId, payload) => {
      guestCalls.push({ hostId, payload })
      if (payload.action === 'guest-list-dir') {
        return {
          ok: true,
          body: {
            ok: true,
            path: '/home/dev',
            parent: '/home',
            home: '/home/dev',
            truncated: false,
            entries: [{ name: 'proj', path: '/home/dev/proj', isSymlink: false, hidden: false }],
          },
        }
      }
      if (payload.action === 'guest-mkdir') {
        return { ok: true, body: { ok: true, path: '/home/dev/newdir' } }
      }
      return { ok: false, body: null }
    },
  })

  const listed = await remoteFs.listRemoteDir('gpu-1', '~', false)
  assert.equal(listed.ok, true)
  assert.equal(listed.viaGuestHost, true)
  assert.equal(listed.entries[0].path, '/home/dev/proj')

  const created = await remoteFs.createRemoteDir('gpu-1', '/home/dev', 'newdir')
  assert.equal(created.viaGuestHost, true)
  assert.equal(created.path, '/home/dev/newdir')
  assert.equal(guestCalls.length, 2)
})

test('remote-ssh Guest HTTP route handles workspace CRUD and guest-auth-url', async () => {
  const routes = []
  const workspaces = new Map()
  let nextId = 1
  const services = {
    webServer: {
      getOrigin: () => 'http://127.0.0.1:18888',
      register: (spec) => { routes.push(spec); return () => {} },
    },
    connection: {
      authenticatedUrl: (origin) => `${origin}/?token=guest-tok`,
    },
    workspaceRegistry: {
      async create(pathArg, titleArg) {
        assert.equal(typeof pathArg, 'string')
        const entity = { workspaceId: `ws-${nextId++}`, path: pathArg, title: titleArg ?? 'demo', sessionIds: [] }
        workspaces.set(entity.workspaceId, entity)
        return entity
      },
      list: () => [...workspaces.values()],
      async delete(id) { return workspaces.delete(id) },
    },
  }
  const ctx = {
    get: (name) => services[name],
    on: () => () => {},
    effect: (fn) => fn(),
  }

  registerHttpRoute(ctx, {
    nonce: 'local-nonce',
    guestToken: 'ssh-secret',
    isGuest: true,
    isController: false,
    guestHost: 'gpu-1',
    guestHostLabel: 'GPU Server',
    hostManager: { snapshot: () => ({ mode: 'guest', guestHost: 'gpu-1' }), updateSettings: () => {} },
    remoteFs: {},
  })

  const route = routes.find((r) => r.path === '/plugin/dsh-workbench/remote-ssh')
  assert.ok(route)

  const invoke = async (payload, token = 'ssh-secret') => {
    const req = Readable.from([JSON.stringify(payload)])
    req.method = 'POST'
    req.headers = token ? { 'x-dsh-workbench-ssh-token': token } : {}
    let status = 0
    let raw = ''
    const res = {
      writeHead(code) { status = code },
      end(body) { raw = String(body ?? '') },
    }
    await route.handler(req, res)
    return { status, body: JSON.parse(raw) }
  }

  const unauth = await invoke({ action: 'guest-list-workspaces' }, null)
  assert.equal(unauth.status, 403)

  const created = await invoke({ action: 'guest-create-workspace', path: '/home/dev/model' })
  assert.equal(created.status, 200)
  assert.equal(created.body.workspace.workspaceId, 'ws-1')

  const listed = await invoke({ action: 'guest-list-workspaces' })
  assert.equal(listed.status, 200)
  assert.equal(listed.body.workspaces.length, 1)

  const auth = await invoke({ action: 'guest-auth-url' })
  assert.equal(auth.status, 200)
  assert.equal(auth.body.authUrl, 'http://127.0.0.1:18888/?token=guest-tok')

  const deleted = await invoke({ action: 'guest-delete-workspace', workspaceId: 'ws-1' })
  assert.equal(deleted.status, 200)
  assert.equal(deleted.body.deleted, true)
})

test('extractAuthenticatedUrl, rewriteUrlPort, and buildEmbedUrl rewrite remote port to local SSH tunnel port', () => {
  const remoteUrl = extractAuthenticatedUrl('dsh web: http://127.0.0.1:28000/?token=AbC_123-xy', 28000)
  assert.equal(remoteUrl, 'http://127.0.0.1:28000/?token=AbC_123-xy')
  const tunnelUrl = rewriteUrlPort(remoteUrl, 17920)
  assert.equal(tunnelUrl, 'http://127.0.0.1:17920/?token=AbC_123-xy')

  const proxyPath = buildGuestProxyPath('gpu/dev box')
  assert.equal(proxyPath, '/plugin/dsh-workbench/remote-ssh/guest/gpu%2Fdev%20box/')
  const parsed = parseGuestProxyPath(`${proxyPath}api/remote.mux`)
  assert.equal(parsed.hostId, 'gpu/dev box')
  assert.equal(parsed.upstreamPath, '/api/remote.mux')

  const embed = buildEmbedUrl(proxyPath, {
    workspaceId: 'ws-9',
    path: '/srv/app',
    sessionId: 's-2',
    parentOrigin: 'dsh-app://app',
  })
  assert.ok(embed.startsWith(`${proxyPath}#`))
  assert.ok(embed.includes('sshb_embed=1'))
  assert.ok(embed.includes('sshb_workspace=ws-9'))
  assert.equal(isTrustedEmbedOrigin('dsh-app://app'), true)
  assert.equal(isTrustedEmbedOrigin('https://evil.example'), false)

  const patched = patchGuestIndexHtml('<html><head><title>x</title></head></html>', {
    localOrigin: 'http://127.0.0.1:58000',
    proxyPrefix: '/plugin/dsh-workbench/remote-ssh/guest/gpu/',
  })
  assert.ok(patched.includes('__DSH_TRANSPORT__'))
})

test('remote-ssh guest reverse proxy rewrites Host/Origin to remotePort for HTTP and WebSocket upgrades with 401 cookie refresh', async () => {
  let validCookie = 'dsh-auth-ssh=v1'
  const seenHttpHosts = []
  const seenWsHeaders = []
  const remotePort = 29444

  const fakeTunnelServer = http.createServer((req, res) => {
    seenHttpHosts.push({ host: req.headers.host, origin: req.headers.origin, cookie: req.headers.cookie })
    if (req.headers.cookie !== validCookie) {
      res.writeHead(401, { 'content-type': 'text/plain' })
      res.end('unauthorized')
      return
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    res.end('<!doctype html><html><head><title>Remote</title></head><body>ok</body></html>')
  })
  fakeTunnelServer.on('upgrade', (req, socket) => {
    seenWsHeaders.push({ host: req.headers.host, origin: req.headers.origin, cookie: req.headers.cookie })
    if (req.headers.cookie !== validCookie) {
      socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
      return
    }
    socket.on('end', () => socket.destroy())
    socket.on('error', () => {})
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: stub\r\n\r\n')
    socket.on('data', (chunk) => socket.write(chunk))
  })
  await new Promise((r) => fakeTunnelServer.listen(0, '127.0.0.1', r))
  const localTunnelPort = fakeTunnelServer.address().port

  let currentCookie = 'dsh-auth-ssh=expired'
  let refreshCount = 0
  const hostChangeListeners = new Set()
  const hostManager = {
    hostsById: new Map([['gpu-1', { status: 'running' }]]),
    onHostChange: (fn) => { hostChangeListeners.add(fn); return () => hostChangeListeners.delete(fn) },
    getProxyTarget: async (hostId) => (
      hostId === 'gpu-1'
        ? { hostId, port: localTunnelPort, remotePort, origin: `http://127.0.0.1:${remotePort}`, authCookie: currentCookie }
        : null
    ),
    ensureGuestCookie: async () => {
      refreshCount += 1
      validCookie = `dsh-auth-ssh=fresh-${refreshCount}`
      currentCookie = validCookie
      return currentCookie
    },
  }

  let prefixRoute = null
  const upgradeRoutes = new Map()
  const localServer = http.createServer((req, res) => {
    if (prefixRoute && req.url.startsWith(prefixRoute.path)) {
      void prefixRoute.handler(req, res)
      return
    }
    res.writeHead(404)
    res.end()
  })
  localServer.on('upgrade', (req, socket, head) => {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname
    const handler = upgradeRoutes.get(pathname)
    if (handler) void handler(req, socket, head)
    else socket.destroy()
  })
  await new Promise((r) => localServer.listen(0, '127.0.0.1', r))
  const localProxyPort = localServer.address().port

  const webServer = {
    getOrigin: () => `http://127.0.0.1:${localProxyPort}`,
    register: (spec) => { prefixRoute = spec; return () => { prefixRoute = null } },
    registerUpgrade: (spec) => {
      upgradeRoutes.set(spec.path, spec.handler)
      return () => upgradeRoutes.delete(spec.path)
    },
  }
  const cleanups = []
  const ctx = {
    get: (name) => (name === 'webServer' ? webServer : undefined),
    on: () => () => {},
    effect: (fn) => { const d = fn(); if (typeof d === 'function') cleanups.push(d) },
  }

  registerGuestProxy(ctx, { hostManager })

  try {
    // 1. HTTP GET hits expired cookie -> auto-refreshes -> retries with Host/Origin set to remotePort
    const httpRes = await fetch(`http://127.0.0.1:${localProxyPort}/plugin/dsh-workbench/remote-ssh/guest/gpu-1/`)
    assert.equal(httpRes.status, 200)
    const html = await httpRes.text()
    assert.ok(html.includes('__DSH_TRANSPORT__'))
    assert.equal(refreshCount, 1)
    assert.equal(seenHttpHosts[seenHttpHosts.length - 1].host, `127.0.0.1:${remotePort}`)
    assert.equal(seenHttpHosts[seenHttpHosts.length - 1].origin, `http://127.0.0.1:${remotePort}`)

    // 2. Expire cookie again and verify WebSocket upgrade refreshes cookie and rewrites Host/Origin to remotePort
    validCookie = 'dsh-auth-ssh=rotated'
    const wsResult = await new Promise((resolveWs, rejectWs) => {
      const sock = net.connect(localProxyPort, '127.0.0.1', () => {
        sock.write([
          'GET /plugin/dsh-workbench/remote-ssh/guest/gpu-1/api/remote.mux HTTP/1.1',
          `Host: 127.0.0.1:${localProxyPort}`,
          'Upgrade: websocket',
          'Connection: Upgrade',
          'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==',
          'Sec-WebSocket-Version: 13',
          '',
          '',
        ].join('\r\n'))
      })
      let buf = ''
      sock.on('data', (chunk) => {
        buf += chunk.toString('utf8')
        if (buf.includes('\r\n\r\n')) {
          sock.destroy()
          resolveWs(buf)
        }
      })
      sock.on('error', rejectWs)
    })
    assert.ok(wsResult.startsWith('HTTP/1.1 101'))
    assert.equal(refreshCount, 2)
    assert.equal(seenWsHeaders[seenWsHeaders.length - 1].host, `127.0.0.1:${remotePort}`)
    assert.equal(seenWsHeaders[seenWsHeaders.length - 1].origin, `http://127.0.0.1:${remotePort}`)
  } finally {
    for (const fn of cleanups) fn()
    localServer.closeAllConnections?.()
    fakeTunnelServer.closeAllConnections?.()
    await new Promise((r) => localServer.close(r))
    await new Promise((r) => fakeTunnelServer.close(r))
  }
})

test('remote-ssh guest-embed avoids re-entrant recursion and emits state-sync with hostId', async () => {
  const prevWindow = globalThis.window
  const prevDocument = globalThis.document
  const prevBoot = globalThis.__DSH_WORKBENCH_REMOTE_SSH__

  const posted = []
  const messageListeners = []
  const styleNodes = []
  const fakeWindow = {
    location: { search: '', hash: '#sshb_embed=1&sshb_parent_origin=dsh-app://app' },
    parent: { postMessage: (msg, origin) => posted.push({ msg, origin }) },
    top: {},
    addEventListener(type, fn) { if (type === 'message') messageListeners.push(fn) },
    removeEventListener(type, fn) {
      const idx = messageListeners.indexOf(fn)
      if (idx >= 0) messageListeners.splice(idx, 1)
    },
  }
  fakeWindow.self = fakeWindow
  const dataset = {}
  const fakeDocument = {
    documentElement: { dataset },
    head: {
      appendChild(node) { node.parentNode = fakeDocument.head; styleNodes.push(node) },
      removeChild(node) {
        const idx = styleNodes.indexOf(node)
        if (idx >= 0) styleNodes.splice(idx, 1)
        node.parentNode = null
      },
    },
    getElementById: (id) => styleNodes.find((n) => n.id === id) ?? null,
    createElement: () => ({ id: '', textContent: '', parentNode: null }),
  }

  globalThis.window = fakeWindow
  globalThis.document = fakeDocument
  globalThis.__DSH_WORKBENCH_REMOTE_SSH__ = { mode: 'guest', guestHost: 'gpu-1' }

  try {
    const { installGuestEmbedBridge } = await import('../plugins/remote-ssh/src/client/features/guest-embed.js')
    const wsSubscribers = new Set()
    const sessSubscribers = new Set()
    const openedSessions = []
    let notifying = false
    let reentrant = 0

    let wsSnap = {
      phase: 'ready',
      archivedSessionIds: [],
      items: [{ workspaceId: 'ws-1', path: '/home/dev/app', title: 'app', sessionIds: ['s-1'] }],
    }
    let sessSnap = { phase: 'pending', ids: [], byId: {} }

    const notifySessions = () => {
      notifying = true
      try { for (const fn of [...sessSubscribers]) fn() } finally { notifying = false }
    }

    const context = {
      workspaces: { list: { getSnapshot: () => wsSnap, subscribe: (fn) => { wsSubscribers.add(fn); return () => wsSubscribers.delete(fn) } } },
      sessions: { list: { getSnapshot: () => sessSnap, subscribe: (fn) => { sessSubscribers.add(fn); return () => sessSubscribers.delete(fn) } } },
      uiWorkspace: {
        openSession(id) {
          if (notifying) reentrant += 1
          openedSessions.push(id)
          if (sessSnap.byId[id]) {
            sessSnap = { ...sessSnap, byId: { ...sessSnap.byId, [id]: { ...sessSnap.byId[id], retainedBy: { mainView: 1 } } } }
          }
          notifySessions()
        },
        openWorkspace: async () => {},
      },
      layout: { selectPanel: () => {} },
    }

    const dispose = installGuestEmbedBridge(context)
    assert.equal(dataset.sshbEmbedded, '1')
    assert.equal(posted[0].msg.type, 'ready')
    assert.equal(posted[0].msg.hostId, 'gpu-1')

    for (const fn of messageListeners) {
      fn({ origin: 'dsh-app://app', data: { source: 'dsh-workbench-ssh-controller', type: 'select-workspace', workspaceId: 'ws-1' } })
    }
    assert.deepEqual(openedSessions, [])

    sessSnap = {
      phase: 'ready',
      ids: ['s-1'],
      byId: { 's-1': { id: 's-1', title: 'Train run', blank: false, running: false, updatedAt: 500, retainedBy: {} } },
    }
    notifySessions()
    await new Promise((r) => setTimeout(r, 20))
    assert.deepEqual(openedSessions, ['s-1'])
    assert.equal(reentrant, 0)

    dispose()
    assert.equal(dataset.sshbEmbedded, undefined)
  } finally {
    globalThis.window = prevWindow
    globalThis.document = prevDocument
    globalThis.__DSH_WORKBENCH_REMOTE_SSH__ = prevBoot
  }
})

test('remote-ssh settings-sync filters WSL-only routes and applies remote settings', async () => {
  assert.equal(mapProviderRouteForRemote('dsh-workbench-wsl-ubuntu-codex'), null)
  assert.equal(mapProviderRouteForRemote('deepseek'), 'deepseek')
  assert.equal(mapProviderRouteForRemote('dsh-workbench-codex'), 'dsh-workbench-codex')

  const controllerCtx = {
    get: (name) => (name === 'settings'
      ? {
        describe: () => [
          { ns: 'ui-settings-general', user: { locale: 'zh-CN', theme: 'dark' } },
          { ns: 'agent-default-model', user: { provider: 'dsh-workbench-wsl-ubuntu-codex', model: 'gpt-5' } },
          { ns: 'tool-bash', user: { shell: 'pwsh' } },
        ],
      }
      : undefined),
  }

  const collected = collectLocalSettingsPayload(controllerCtx)
  assert.equal(collected.available, true)
  assert.deepEqual(collected.sections['ui-settings-general'], { locale: 'zh-CN', theme: 'dark' })
  assert.equal(collected.sections['agent-default-model'], undefined, 'WSL-only model route must not overwrite remote default model')
  assert.equal(collected.sections['tool-bash'], undefined, 'OS-specific namespace must be excluded')

  const replaced = []
  const guestCtx = {
    get: (name) => (name === 'settings'
      ? {
        describe: () => [
          {
            ns: 'ui-settings-general',
            user: { locale: 'en', welcomeNoticeVersion: '1' },
            schema: { type: 'object', dict: { locale: { type: 'string' }, welcomeNoticeVersion: { type: 'string' } } },
          },
        ],
        replace: async (ns, val) => { replaced.push({ ns, val }) },
      }
      : undefined),
  }

  const res = await applyGuestSettingsSync(guestCtx, collected.sections)
  assert.equal(res.ok, true)
  assert.deepEqual(res.applied, ['ui-settings-general'])
  assert.deepEqual(replaced[0].val, { locale: 'zh-CN', welcomeNoticeVersion: '1' })
})

test('wsl-bridge and remote-ssh coexist cleanly via shared remote provider registry', () => {
  const wslCode = readFileSync(resolve('plugins/wsl-bridge/client.js'), 'utf8')
  const sshCode = readFileSync(resolve('plugins/remote-ssh/client.js'), 'utf8')
  const specs = []
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat(Infinity) }),
    useState: (v) => [typeof v === 'function' ? v() : v, () => {}],
    useEffect: () => {},
    useLayoutEffect: () => {},
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
    useRef: (v) => ({ current: v }),
    Fragment: 'Fragment',
  }
  const sandbox = {
    window: { __ModuleLoader__: { load(next) { specs.push(next) } } },
    globalThis: {},
    document: {
      head: { appendChild: () => {} },
      body: {},
      getElementById: () => null,
      createElement: () => ({ id: '', textContent: '', remove: () => {}, parentNode: null }),
      querySelectorAll: () => [],
    },
    navigator: { platform: 'Win32' },
    fetch: async () => ({ ok: true, status: 200, json: async () => ({ ok: true, state: { mode: 'controller', distros: [], hosts: [] } }) }),
    MutationObserver: class { observe() {} disconnect() {} },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  }
  sandbox.globalThis = sandbox

  vm.runInNewContext(wslCode, sandbox, { filename: 'plugins/wsl-bridge/client.js' })
  vm.runInNewContext(sshCode, sandbox, { filename: 'plugins/remote-ssh/client.js' })
  assert.equal(specs.length, 2)

  const singleSlots = new Map([
    ['conversation.hero.workspace', new Set()],
    ['sidebar.workspaces.directoryFlow', new Set()],
    ['workspace.picker.directoryFlow', new Set()],
  ])
  const context = {
    effect: (fn) => { fn() },
    locale: { getLocale: () => ({ active: 'zh' }), subscribe: () => () => {} },
    workspaces: { list: { getSnapshot: () => ({ items: [] }), subscribe: () => () => {} } },
    uiWorkspace: { pickDirectory: async () => null },
    layout: { selectPanel: () => {} },
    contextMenus: { register: () => () => {} },
    slots: {
      inject: (_name, fn) => { fn() },
      register: ({ name, priority }) => {
        const priorities = singleSlots.get(name)
        if (priorities) {
          assert.ok(!priorities.has(priority), `${name} already has a registration at priority ${priority}`)
          priorities.add(priority)
        }
        return () => { priorities?.delete(priority) }
      },
    },
  }

  for (const spec of specs) {
    spec.factory((name) => {
      if (name === 'react') return React
      if (name === 'react-dom') return { createPortal: (n) => n }
      throw new Error(`Unexpected module: ${name}`)
    }).apply(context)
  }

  for (const [name, priorities] of singleSlots) {
    assert.equal(priorities.size, 2, `both bridges must register ${name}`)
  }

  const registry = sandbox.globalThis.__DSH_WORKBENCH_REMOTE_REGISTRY__
  assert.ok(typeof registry?.providers?.get === 'function', 'shared remote registry must be populated')
  assert.ok(registry.providers.has('wsl'), 'wsl provider must be registered')
  assert.ok(registry.providers.has('ssh'), 'ssh provider must be registered')
  assert.equal(typeof registry.providers.get('wsl').DirectoryTab, 'function')
  assert.equal(typeof registry.providers.get('ssh').DirectoryTab, 'function')
  assert.equal(registry.providers.get('wsl').getTabLabel(), 'WSL Linux 目录')
  assert.equal(registry.providers.get('ssh').getTabLabel(), 'SSH 远程目录')
})

test('remote-ssh guest-proxy neutralizes Electron preload bridges and guest route admits valid ssh token', async () => {
  assert.equal(
    patchGuestEntryScript('const qt=globalThis.dshDesktopBoot;const l=globalThis.__DSH_LOCALE__;const d=`dshDesktop`in globalThis;const k=window.dshDesktop?.keyboard;'),
    'const qt=undefined;const l=undefined;const d=(false);const k=undefined?.keyboard;',
  )
  const { registerHttpRoute } = await import('../plugins/remote-ssh/src/host/http.js')
  let registered = null
  const ctx = {
    get(name) {
      if (name === 'webServer') {
        return { register(route) { registered = route; return () => {} } }
      }
      return undefined
    },
    effect(fn) { fn() },
    on() { return () => {} },
  }
  registerHttpRoute(ctx, {
    nonce: 'n1',
    guestToken: 'ssh-secret',
    isGuest: true,
    isController: false,
    guestHost: 'devbox',
    guestHostLabel: 'devbox',
    hostManager: { hostsById: new Map(), onHostChange: () => () => {} },
    remoteFs: {},
  })
  assert.equal(typeof registered?.auth, 'function')
  assert.equal(registered.auth({ headers: { 'x-dsh-workbench-ssh-token': 'ssh-secret' } }), 'anonymous')
  assert.equal(registered.auth({ headers: { 'x-dsh-workbench-ssh-token': 'bad' } }), 'required')
})

test('remote-ssh admitProxyRequest trusts webServer-admitted peer without calling connection.admit', async () => {
  const { admitProxyRequest } = await import('../plugins/remote-ssh/src/host/guest-proxy.js')
  const throwingCtx = {
    get(name) {
      if (name === 'connection') {
        return {
          admit() {
            throw new Error('cannot get property "connection.authentication" without inject')
          },
        }
      }
      return undefined
    },
  }
  assert.deepEqual(admitProxyRequest(throwingCtx, { headers: { host: '127.0.0.1:56241' } }, { signal: { aborted: false } }), {
    ok: true,
    status: 200,
  })
  assert.deepEqual(admitProxyRequest(throwingCtx, { headers: { host: '127.0.0.1:56241' } }, { signal: { aborted: true } }), {
    ok: false,
    status: 401,
  })
})
