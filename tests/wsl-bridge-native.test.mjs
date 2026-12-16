import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'
import vm from 'node:vm'
import {
  compareDshVersions,
  detectHostDshVersion,
  needsDshVersionSync,
  resolveTargetDshVersion,
} from '../shared/dsh-version.js'
import { parseGuestProxyPath, patchGuestEntryScript, patchGuestIndexHtml, registerGuestProxy } from '../plugins/wsl-bridge/src/host/guest-proxy.js'
import { createHostManager } from '../plugins/wsl-bridge/src/host/host-manager.js'
import { registerHttpRoute } from '../plugins/wsl-bridge/src/host/http.js'
import { createLinuxFs, createLocalLinuxDir, listLocalLinuxDir } from '../plugins/wsl-bridge/src/host/linux-fs.js'
import {
  buildGuestProxyPath,
  defaultState,
  normalizeLinuxPath,
  normalizeWslWorkspacesMap,
  workspaceTitleFromPath,
} from '../plugins/wsl-bridge/src/host/state.js'
import { exchangeLaunchCookie, extractAuthenticatedUrl } from '../plugins/wsl-bridge/src/host/wsl-exec.js'
import { buildEmbedUrl, isTrustedEmbedOrigin } from '../plugins/wsl-bridge/src/client/protocol.js'

test('state normalizes WSL workspaces and migrates legacy UNC workspace map', () => {
  const map = normalizeWslWorkspacesMap(
    {
      Ubuntu: [
        {
          workspaceId: 'ws-1',
          path: '/home/dev/repo/',
          title: 'repo',
          sessions: [{ sessionId: 's-1', title: 'Fix bug', running: true, updatedAt: 100 }],
        },
      ],
    },
    {
      '\\\\wsl.localhost\\ubuntu\\home\\dev\\repo': {
        distro: 'Ubuntu',
        linuxPath: '/home/dev/repo',
        uncPath: '\\\\wsl.localhost\\Ubuntu\\home\\dev\\repo',
      },
      '\\\\wsl.localhost\\debian\\srv\\app': {
        distro: 'Debian',
        linuxPath: '/srv/app/',
        uncPath: '\\\\wsl.localhost\\Debian\\srv\\app',
      },
    },
  )

  assert.equal(map.Ubuntu.length, 1, 'duplicate path from legacy map must merge')
  assert.equal(map.Ubuntu[0].workspaceId, 'ws-1')
  assert.equal(map.Ubuntu[0].path, '/home/dev/repo')
  assert.equal(map.Ubuntu[0].sessions.length, 1)
  assert.equal(map.Debian.length, 1)
  assert.equal(map.Debian[0].path, '/srv/app')
  assert.equal(map.Debian[0].title, 'app')
  assert.equal(workspaceTitleFromPath('/home/user/demo/'), 'demo')
  assert.equal(normalizeLinuxPath('/a/b///'), '/a/b')
  assert.equal(defaultState({}).idleSleepMinutes, 0)
})

test('local directory helpers list and create directories natively', () => {
  const base = mkdtempSync(join(tmpdir(), 'wslb-fs-'))
  try {
    mkdirSync(join(base, 'alpha'))
    mkdirSync(join(base, '.hidden'))

    const hiddenOff = listLocalLinuxDir(base, false)
    assert.equal(hiddenOff.ok, true)
    assert.deepEqual(hiddenOff.entries.map((e) => e.name), ['alpha'])

    const hiddenOn = listLocalLinuxDir(base, true)
    assert.equal(hiddenOn.ok, true)
    assert.deepEqual(hiddenOn.entries.map((e) => e.name), ['alpha', '.hidden'])

    const created = createLocalLinuxDir(base, 'beta')
    assert.ok(created.path.endsWith('beta'))

    assert.throws(() => createLocalLinuxDir(base, '../escape'), /Invalid folder name/)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test('createLinuxFs routes listLinuxDir and createLinuxDir through running Guest HTTP first', async () => {
  const guestCalls = []
  const fs = createLinuxFs({
    assertValidDistro: async () => ({ name: 'Ubuntu' }),
    isHostRunning: (distro) => distro === 'Ubuntu',
    callGuest: async (distro, payload) => {
      guestCalls.push({ distro, payload })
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

  const listed = await fs.listLinuxDir('Ubuntu', '~', false)
  assert.equal(listed.ok, true)
  assert.equal(listed.viaGuestHost, true)
  assert.equal(listed.entries[0].path, '/home/dev/proj')

  const created = await fs.createLinuxDir('Ubuntu', '/home/dev', 'newdir')
  assert.equal(created.viaGuestHost, true)
  assert.equal(created.path, '/home/dev/newdir')
  assert.equal(guestCalls.length, 2)
})

test('Guest HTTP route calls workspaceRegistry.create with string path and supports list/delete', async () => {
  let routeHandler = null
  const createCalls = []
  const deleteCalls = []
  const stored = [
    { workspaceId: 'ws-existing', path: '/home/dev/existing', title: 'existing', sessionIds: ['s-1'] },
  ]

  const ctx = {
    get(name) {
      if (name === 'webServer') {
        return {
          getOrigin: () => 'http://127.0.0.1:17820',
          register(spec) {
            routeHandler = spec.handler
            return () => {}
          },
        }
      }
      if (name === 'connection') {
        return {
          authenticatedUrl: (base) => `${base}/?token=launch_token_123`,
        }
      }
      if (name === 'workspaceRegistry') {
        return {
          async create(path, title) {
            createCalls.push({ path, title })
            assert.equal(typeof path, 'string', 'workspaceRegistry.create must receive a string path')
            return { workspaceId: 'ws-new', path, title: title ?? 'project' }
          },
          async delete(id) {
            deleteCalls.push(id)
            return id === 'ws-new'
          },
          list() {
            return stored
          },
        }
      }
      return undefined
    },
    on: () => () => {},
    effect: (fn) => fn(),
  }

  registerHttpRoute(ctx, {
    nonce: 'nonce-1',
    guestToken: 'secret-token',
    isGuest: true,
    isWindowsController: false,
    guestDistro: 'Ubuntu',
    hostManager: { snapshot: () => ({ mode: 'guest' }), updateSettings: () => {} },
    linuxFs: {},
  })

  assert.equal(typeof routeHandler, 'function')

  const invoke = async (body) => {
    const raw = JSON.stringify(body)
    let statusCode = 0
    let responseBody = ''
    const req = Readable.from([raw])
    req.method = 'POST'
    req.headers = { 'x-dsh-workbench-wsl-token': 'secret-token' }
    req.socket = { remoteAddress: '127.0.0.1' }
    const res = {
      writeHead(code) { statusCode = code },
      end(chunk) { responseBody += chunk ?? '' },
    }
    await routeHandler(req, res)
    return { statusCode, json: JSON.parse(responseBody) }
  }

  const created = await invoke({ action: 'guest-create-workspace', path: '/home/dev/project' })
  assert.equal(created.statusCode, 200)
  assert.equal(created.json.ok, true)
  assert.equal(created.json.workspace.workspaceId, 'ws-new')
  assert.equal(createCalls[0].path, '/home/dev/project')

  const listed = await invoke({ action: 'guest-list-workspaces' })
  assert.equal(listed.statusCode, 200)
  assert.equal(listed.json.workspaces.length, 1)
  assert.equal(listed.json.workspaces[0].workspaceId, 'ws-existing')

  const deleted = await invoke({ action: 'guest-delete-workspace', workspaceId: 'ws-new' })
  assert.equal(deleted.statusCode, 200)
  assert.equal(deleted.json.deleted, true)
  assert.deepEqual(deleteCalls, ['ws-new'])

  const auth = await invoke({ action: 'guest-auth-url' })
  assert.equal(auth.statusCode, 200)
  assert.equal(auth.json.ok, true)
  assert.equal(auth.json.url, 'http://127.0.0.1:17820')
  assert.equal(auth.json.authUrl, 'http://127.0.0.1:17820/?token=launch_token_123')
})

test('extractAuthenticatedUrl and buildEmbedUrl preserve dsh web launch token and survive 303 redirect via hash', () => {
  assert.equal(
    extractAuthenticatedUrl('dsh web: \u001b[36mhttp://127.0.0.1:17820/?token=AbC_123-xyz\u001b[0m', 17820),
    'http://127.0.0.1:17820/?token=AbC_123-xyz',
  )
  assert.equal(extractAuthenticatedUrl('dsh web: http://127.0.0.1:17821/?token=other', 17820), null)
  assert.equal(extractAuthenticatedUrl('listening on http://127.0.0.1:17820/', 17820), null)

  const embedUrl = buildEmbedUrl('http://127.0.0.1:17820/?token=AbC_123-xyz', {
    workspaceId: 'ws-1',
    path: '/home/dev/app',
    theme: 'dark',
    parentOrigin: 'http://127.0.0.1:51414',
    parentHostname: '127.0.0.1',
  })
  const parsed = new URL(embedUrl)
  assert.equal(parsed.origin, 'http://127.0.0.1:17820')
  assert.equal(parsed.search, '?token=AbC_123-xyz', 'query must stay strictly ?token=... for BrowserAuth')
  const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''))
  assert.equal(hashParams.get('wslb_embed'), '1')
  assert.equal(hashParams.get('wslb_workspace'), 'ws-1')
  assert.equal(hashParams.get('wslb_path'), '/home/dev/app')
  assert.equal(hashParams.get('wslb_theme'), 'dark')
  assert.equal(hashParams.get('wslb_parent_origin'), 'http://127.0.0.1:51414')

  const localhostEmbed = buildEmbedUrl('http://127.0.0.1:17820/?token=AbC_123-xyz', {
    parentOrigin: 'http://localhost:51414',
    parentHostname: 'localhost',
  })
  assert.equal(new URL(localhostEmbed).hostname, 'localhost', 'align hostname to localhost for SameSite=Strict cookies')

  const proxiedEmbed = buildEmbedUrl(buildGuestProxyPath('Ubuntu'), {
    workspaceId: 'ws-1',
    path: '/home/dev/app',
    theme: 'dark',
    parentOrigin: 'dsh-app://app',
    parentHostname: 'app',
  })
  assert.ok(proxiedEmbed.startsWith('/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu/#'))
  const proxiedHash = new URLSearchParams(proxiedEmbed.split('#')[1])
  assert.equal(proxiedHash.get('wslb_embed'), '1')
  assert.equal(proxiedHash.get('wslb_parent_origin'), 'dsh-app://app')
  assert.equal(proxiedHash.get('wslb_workspace'), 'ws-1')
  assert.equal(isTrustedEmbedOrigin('dsh-app://app'), true)
  assert.equal(isTrustedEmbedOrigin('http://127.0.0.1:49416'), true)
  assert.equal(isTrustedEmbedOrigin('https://evil.example'), false)
})

test('guest reverse proxy serves the iframe and reconnects WebSocket streams after the Guest cookie expires', async () => {
  const LAUNCH_TOKEN = 'launch_secret_42'
  const SESSION_COOKIE = 'dsh-auth-mock=v1.signed_payload.sig'
  const EXPIRED_COOKIE = 'dsh-auth-mock=expired'
  const upgradeCookies = []

  // 1. Start a mock WSL Linux DSH Host enforcing BrowserAuth (303 + SameSite=Strict cookie, 401 without cookie).
  const upstreamServer = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    if (url.pathname === '/' && url.searchParams.get('token') === LAUNCH_TOKEN) {
      res.writeHead(303, {
        location: './',
        'set-cookie': `${SESSION_COOKIE}; Path=/; HttpOnly; SameSite=Strict`,
      })
      res.end()
      return
    }
    if (req.headers.cookie !== SESSION_COOKIE) {
      res.writeHead(401, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('dsh web authentication required; reopen the URL printed by dsh web.\n')
      return
    }
    if (url.pathname === '/') {
      res.writeHead(200, {
        'content-type': 'text/html; charset=utf-8',
        'set-cookie': 'leaked=should_be_stripped',
      })
      res.end('<!doctype html><html><head><title>WSL DSH</title></head><body><div id="root"></div></body></html>')
      return
    }
    if (url.pathname === '/api/echo' && req.method === 'POST') {
      const chunks = []
      req.on('data', (c) => chunks.push(c))
      req.on('end', () => {
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({
          ok: true,
          origin: req.headers.origin,
          secFetchSite: req.headers['sec-fetch-site'],
          body: JSON.parse(Buffer.concat(chunks).toString('utf8')),
        }))
      })
      return
    }
    res.writeHead(404)
    res.end('not found')
  })

  upstreamServer.on('upgrade', (req, socket) => {
    upgradeCookies.push(req.headers.cookie)
    if (req.url !== '/api/remote.mux' || req.headers.cookie !== SESSION_COOKIE || req.headers['sec-fetch-site'] !== 'same-origin') {
      socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
      return
    }
    socket.on('end', () => socket.destroy())
    socket.on('error', () => {})
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: stub\r\n\r\n')
    socket.on('data', (chunk) => {
      socket.write(Buffer.concat([Buffer.from('echo:'), chunk]))
    })
  })

  await new Promise((r) => upstreamServer.listen(0, '127.0.0.1', r))
  const upstreamPort = upstreamServer.address().port
  const authUrl = `http://127.0.0.1:${upstreamPort}/?token=${LAUNCH_TOKEN}`

  // 2. Verify server-side launch token -> cookie exchange.
  const exchanged = await exchangeLaunchCookie(authUrl)
  assert.equal(exchanged.ok, true)
  assert.equal(exchanged.cookie, SESSION_COOKIE)

  // 3. Mount registerGuestProxy onto a real Windows HTTP server with admission gating.
  let prefixHandler = null
  const upgradeHandlers = new Map()
  let hostChangeCb = null
  const admittedCookie = 'win-auth=ok'

  const winServer = http.createServer((req, res) => {
    if (prefixHandler !== null) {
      void prefixHandler(req, res)
    } else {
      res.writeHead(404)
      res.end()
    }
  })
  winServer.on('upgrade', (req, socket, head) => {
    const pathname = new URL(req.url ?? '/', 'http://127.0.0.1').pathname
    const handler = upgradeHandlers.get(pathname)
    if (handler !== undefined) void handler(req, socket, head)
    else socket.destroy()
  })

  await new Promise((r) => winServer.listen(0, '127.0.0.1', r))
  const winPort = winServer.address().port
  const winOrigin = `http://127.0.0.1:${winPort}`

  let disposeProxy = null
  try {
    const hostsByDistro = new Map([['Ubuntu', { status: 'running', port: upstreamPort }]])
    let proxyCookie = SESSION_COOKIE
    let cookieRefreshes = 0
    const hostManager = {
      hostsByDistro,
      onHostChange(cb) {
        hostChangeCb = cb
        return () => { hostChangeCb = null }
      },
      async ensureGuestCookie(distro, { forceRefresh }) {
        assert.equal(distro, 'Ubuntu')
        assert.equal(forceRefresh, true)
        cookieRefreshes += 1
        proxyCookie = SESSION_COOKIE
        return proxyCookie
      },
      async getProxyTarget(distro) {
        if (distro !== 'Ubuntu') return null
        return { distro: 'Ubuntu', port: upstreamPort, origin: `http://127.0.0.1:${upstreamPort}`, authCookie: proxyCookie }
      },
    }

    const webServerService = {
      port: winPort,
      protocol: 'http:',
      getOrigin: () => winOrigin,
      register(spec) {
        prefixHandler = spec.handler
        return () => { prefixHandler = null }
      },
      registerUpgrade(spec) {
        upgradeHandlers.set(spec.path, spec.handler)
        return () => { upgradeHandlers.delete(spec.path) }
      },
    }

    const ctx = {
      get(name) {
        if (name === 'webServer') return webServerService
        if (name === 'connection') {
          return {
            admit(req) {
              return req.headers.cookie === admittedCookie ? { peer: { id: 'win' } } : { rejection: 401 }
            },
          }
        }
        return undefined
      },
      on: () => () => {},
      effect(fn) { disposeProxy = fn() },
    }

    registerGuestProxy(ctx, { hostManager })
    assert.equal(typeof hostChangeCb, 'function')
    assert.ok(upgradeHandlers.has('/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu/api/remote.mux'))

    // Helper for raw HTTP requests to the Windows proxy server
    const requestWin = (path, { method = 'GET', headers = {}, body = null } = {}) => new Promise((resolveReq, rejectReq) => {
      const req = http.request({ hostname: '127.0.0.1', port: winPort, path, method, headers, agent: false }, (res) => {
        const chunks = []
        res.on('data', (c) => chunks.push(c))
        res.on('end', () => resolveReq({ status: res.statusCode, headers: res.headers, text: Buffer.concat(chunks).toString('utf8') }))
      })
      req.on('error', rejectReq)
      if (body !== null) req.write(body)
      req.end()
    })

    // Unauthenticated request to Windows proxy is rejected with 401
    const unauth = await requestWin('/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu/')
    assert.equal(unauth.status, 401)

    // Missing trailing slash redirects cleanly
    const redir = await requestWin('/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu', { headers: { cookie: admittedCookie } })
    assert.equal(redir.status, 308)
    assert.equal(redir.headers.location, '/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu/')

    // Authenticated index request succeeds with patched __DSH_TRANSPORT__ and no leaked Set-Cookie
    const indexRes = await requestWin('/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu/', { headers: { cookie: admittedCookie } })
    assert.equal(indexRes.status, 200)
    assert.equal(indexRes.headers['set-cookie'], undefined, 'must never relay upstream set-cookie')
    assert.ok(indexRes.text.includes('globalThis.__DSH_TRANSPORT__='))
    assert.ok(indexRes.text.includes(`${winOrigin}/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu/`))

    // Authenticated POST API request forwards JSON and attaches upstream cookie + same-origin headers
    const apiRes = await requestWin('/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu/api/echo', {
      method: 'POST',
      headers: { cookie: admittedCookie, 'content-type': 'application/json' },
      body: JSON.stringify({ hello: 'wsl' }),
    })
    assert.equal(apiRes.status, 200)
    const apiJson = JSON.parse(apiRes.text)
    assert.equal(apiJson.ok, true)
    assert.equal(apiJson.origin, `http://127.0.0.1:${upstreamPort}`)
    assert.equal(apiJson.secFetchSite, 'same-origin')
    assert.deepEqual(apiJson.body, { hello: 'wsl' })

    // The browser opens a history stream before any HTTP GET refreshes the cookie.
    proxyCookie = EXPIRED_COOKIE
    const wsResult = await new Promise((resolveWs, rejectWs) => {
      const sock = net.connect(winPort, '127.0.0.1', () => {
        sock.write([
          'GET /plugin/dsh-workbench/wsl-bridge/guest/Ubuntu/api/remote.mux HTTP/1.1',
          `Host: 127.0.0.1:${winPort}`,
          `Cookie: ${admittedCookie}`,
          'Upgrade: websocket',
          'Connection: Upgrade',
          'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==',
          'Sec-WebSocket-Version: 13',
          '',
          '',
        ].join('\r\n'))
      })
      let data = ''
      let sentPing = false
      sock.setTimeout(3000, () => sock.destroy(new Error('WebSocket handshake timed out')))
      sock.on('end', () => rejectWs(new Error(`WebSocket closed early: ${data}`)))
      sock.on('data', (chunk) => {
        data += chunk.toString('utf8')
        if (!sentPing && data.includes('\r\n\r\n')) {
          sentPing = true
          sock.write('ping')
        } else if (data.includes('echo:ping')) {
          sock.destroy()
          resolveWs(data)
        }
      })
      sock.on('error', rejectWs)
    })
    assert.ok(wsResult.startsWith('HTTP/1.1 101 Switching Protocols'))
    assert.ok(wsResult.includes('echo:ping'))
    assert.deepEqual(upgradeCookies, [EXPIRED_COOKIE, SESSION_COOKIE])
    assert.equal(cookieRefreshes, 1)

    // Utility sanity checks
    assert.deepEqual(parseGuestProxyPath('/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu-24.04/api/file'), {
      distro: 'Ubuntu-24.04',
      encodedDistro: 'Ubuntu-24.04',
      hasTrailingSlash: true,
      upstreamPath: '/api/file',
    })
    const patched = patchGuestIndexHtml('<head><title>X</title></head>', {
      winOrigin: 'http://127.0.0.1:49416',
      proxyPrefix: '/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu/',
    })
    assert.ok(patched.startsWith('<head><script>'))
  } finally {
    if (typeof disposeProxy === 'function') disposeProxy()
    await new Promise((r) => { winServer.close(r); winServer.closeAllConnections?.() })
    await new Promise((r) => { upstreamServer.close(r); upstreamServer.closeAllConnections?.() })
  }
})

test('guest-embed installs frameless CSS, handles postMessage navigation, and emits state-sync', async () => {
  const posted = []
  const messageListeners = []
  const styleNodes = []
  const prevWindow = globalThis.window
  const prevDocument = globalThis.document
  const prevBoot = globalThis.__DSH_WORKBENCH_WSL_BRIDGE__

  const parentWin = {
    postMessage(msg, targetOrigin) {
      posted.push({ msg, targetOrigin })
    },
  }
  const fakeWindow = {
    location: {
      search: '',
      hash: '#wslb_embed=1&wslb_parent_origin=dsh-app%3A%2F%2Fapp',
    },
    parent: parentWin,
    top: parentWin,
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
      appendChild(node) {
        node.parentNode = fakeDocument.head
        styleNodes.push(node)
      },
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
  globalThis.__DSH_WORKBENCH_WSL_BRIDGE__ = { mode: 'guest', guestDistro: 'Ubuntu' }

  try {
    const { installGuestEmbedBridge } = await import('../plugins/wsl-bridge/src/client/features/guest-embed.js')
    const openedSessions = []
    const openedWorkspaces = []
    const appliedThemes = []
    const panelCalls = []

    const wsSnap = {
      phase: 'ready',
      archivedSessionIds: [],
      items: [
        { workspaceId: 'ws-1', path: '/home/dev/app', title: 'app', sessionIds: ['s-1', 's-2'] },
      ],
    }
    const sessSnap = {
      phase: 'ready',
      ids: ['s-1', 's-2'],
      byId: {
        's-1': { sessionId: 's-1', title: 'Build API', blank: false, running: true, updatedAt: 200, retainedBy: { mainView: 1 } },
        's-2': { sessionId: 's-2', title: 'Old chat', blank: false, running: false, updatedAt: 100, retainedBy: {} },
      },
    }

    const context = {
      workspaces: { list: { getSnapshot: () => wsSnap, subscribe: () => () => {} } },
      sessions: { list: { getSnapshot: () => sessSnap, subscribe: () => () => {} } },
      uiWorkspace: {
        openSession: (id) => openedSessions.push(id),
        openWorkspace: async (id) => openedWorkspaces.push(id),
      },
      layout: { selectPanel: (id) => panelCalls.push(id) },
      theme: { getTheme: () => ({ preference: 'light' }), setTheme: (p) => appliedThemes.push(p) },
    }

    const dispose = installGuestEmbedBridge(context)
    assert.equal(dataset.wslbEmbedded, '1')
    assert.equal(styleNodes.length, 1)
    assert.ok(styleNodes[0].textContent.includes('sidebarCol'))
    assert.ok(posted.some((p) => p.msg.type === 'ready'))

    // Send navigation & theme messages from controller (Electron dsh-app://app origin)
    for (const fn of messageListeners) {
      fn({ origin: 'dsh-app://app', data: { source: 'dsh-workbench-wsl-controller', type: 'set-theme', preference: 'dark' } })
      fn({ origin: 'dsh-app://app', data: { source: 'dsh-workbench-wsl-controller', type: 'select-workspace', workspaceId: 'ws-1' } })
      fn({ origin: 'dsh-app://app', data: { source: 'dsh-workbench-wsl-controller', type: 'new-session', workspaceId: 'ws-1' } })
      fn({ origin: 'dsh-app://app', data: { source: 'dsh-workbench-wsl-controller', type: 'request-sync' } })
    }

    assert.deepEqual(appliedThemes, ['dark'])
    assert.deepEqual(openedSessions, ['s-1'])
    assert.deepEqual(openedWorkspaces, ['ws-1'])
    assert.ok(panelCalls.every((p) => p === null))

    const syncMsg = [...posted].reverse().find((p) => p.msg.type === 'state-sync')
    assert.ok(syncMsg !== undefined, 'state-sync must be emitted')
    assert.equal(syncMsg.msg.activeWorkspaceId, 'ws-1')
    assert.equal(syncMsg.msg.activeSessionId, 's-1')
    assert.equal(syncMsg.msg.hasRunningSessions, true)
    assert.equal(syncMsg.msg.workspaces[0].sessions.length, 2)

    dispose()
    assert.equal(dataset.wslbEmbedded, undefined)
    assert.equal(styleNodes.length, 0)
  } finally {
    globalThis.window = prevWindow
    globalThis.document = prevDocument
    globalThis.__DSH_WORKBENCH_WSL_BRIDGE__ = prevBoot
  }
})

test('guest-embed avoids re-entrant recursion when openSession synchronously notifies sessions.list subscribers', async () => {
  const messageListeners = []
  const styleNodes = []
  const prevWindow = globalThis.window
  const prevDocument = globalThis.document
  const prevBoot = globalThis.__DSH_WORKBENCH_WSL_BRIDGE__

  const parentWin = { postMessage() {} }
  const fakeWindow = {
    location: {
      search: '',
      hash: '#wslb_embed=1&wslb_parent_origin=dsh-app%3A%2F%2Fapp',
    },
    parent: parentWin,
    top: parentWin,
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
  globalThis.__DSH_WORKBENCH_WSL_BRIDGE__ = { mode: 'guest', guestDistro: 'Ubuntu' }

  try {
    const { installGuestEmbedBridge } = await import('../plugins/wsl-bridge/src/client/features/guest-embed.js')
    const wsSubscribers = new Set()
    const sessSubscribers = new Set()
    const openedSessions = []
    const openedWorkspaces = []
    let notifyingSessions = false
    let reentrantOpenCount = 0

    let wsSnap = {
      phase: 'ready',
      archivedSessionIds: [],
      items: [{ workspaceId: 'ws-1', path: '/home/dev/mercury', title: 'mercury', sessionIds: ['s-1'] }],
    }
    let sessSnap = {
      phase: 'pending',
      ids: [],
      byId: {},
    }

    const notifySessions = () => {
      notifyingSessions = true
      try {
        for (const fn of [...sessSubscribers]) fn()
      } finally {
        notifyingSessions = false
      }
    }

    const context = {
      workspaces: {
        list: {
          getSnapshot: () => wsSnap,
          subscribe: (fn) => { wsSubscribers.add(fn); return () => wsSubscribers.delete(fn) },
        },
      },
      sessions: {
        list: {
          getSnapshot: () => sessSnap,
          subscribe: (fn) => { sessSubscribers.add(fn); return () => sessSubscribers.delete(fn) },
        },
      },
      uiWorkspace: {
        openSession(id) {
          if (notifyingSessions) reentrantOpenCount += 1
          openedSessions.push(id)
          assert.ok(openedSessions.length <= 5, 'openSession must not recurse infinitely')
          // Real DSH `sessions.retain` synchronously updates `retainedBy.mainView` and notifies `sessions.list`.
          if (sessSnap.byId[id]) {
            sessSnap = {
              ...sessSnap,
              byId: {
                ...sessSnap.byId,
                [id]: { ...sessSnap.byId[id], retainedBy: { mainView: 1 } },
              },
            }
          }
          notifySessions()
        },
        openWorkspace: async (id) => { openedWorkspaces.push(id) },
      },
      layout: { selectPanel: () => {} },
    }

    const dispose = installGuestEmbedBridge(context)

    // 1. select-workspace while sessions.list is still pending must wait instead of opening a blank session
    for (const fn of messageListeners) {
      fn({ origin: 'dsh-app://app', data: { source: 'dsh-workbench-wsl-controller', type: 'select-workspace', workspaceId: 'ws-1' } })
    }
    assert.deepEqual(openedWorkspaces, [])
    assert.deepEqual(openedSessions, [])

    // 2. When sessions.list becomes ready, navigation flushes asynchronously outside the store notification
    sessSnap = {
      phase: 'ready',
      ids: ['s-1'],
      byId: {
        's-1': { id: 's-1', title: '询问模型与当前系统信息', blank: false, running: false, updatedAt: 200, retainedBy: {} },
      },
    }
    notifySessions()
    assert.deepEqual(openedSessions, [], 'must defer navigation out of synchronous store subscriber callback')
    await new Promise((r) => setTimeout(r, 20))
    assert.deepEqual(openedSessions, ['s-1'])
    assert.equal(reentrantOpenCount, 0)
    assert.deepEqual(openedWorkspaces, [])

    // 3. Direct select-session once ready must invoke openSession exactly once despite synchronous subscriber notification
    for (const fn of messageListeners) {
      fn({ origin: 'dsh-app://app', data: { source: 'dsh-workbench-wsl-controller', type: 'select-session', sessionId: 's-1' } })
    }
    await new Promise((r) => setTimeout(r, 20))
    assert.deepEqual(openedSessions, ['s-1', 's-1'])
    assert.equal(reentrantOpenCount, 0)

    dispose()
  } finally {
    globalThis.window = prevWindow
    globalThis.document = prevDocument
    globalThis.__DSH_WORKBENCH_WSL_BRIDGE__ = prevBoot
  }
})

test('wsl-bridge client auto-connects existing WSL workspaces on boot, blocks sidebar clicks with loading animation until ready, and enables instant open', async () => {
  const code = readFileSync(resolve('plugins/wsl-bridge/client.js'), 'utf8')
  let spec = null
  const messageListeners = []
  let activePanelId = null
  const panelListeners = new Set()

  const stoppedState = {
    mode: 'controller',
    settings: { iconColorMode: 'per-distro', showDistroBadge: true, defaultPickerTab: 'remember' },
    distros: [
      {
        name: 'Ubuntu',
        isDefault: true,
        version: 2,
        running: true,
        hidden: false,
        host: { status: 'stopped', url: null, logs: [] },
        probe: {
          nodeVersion: 'v24.23.0',
          dshReady: true,
          dshVersion: '0.2.2-rc.5',
          hasCliBridge: true,
          clis: [{ id: 'codex' }, { id: 'agy' }],
        },
      },
    ],
    wslWorkspaces: {
      Ubuntu: [
        {
          workspaceId: 'ws-1',
          path: '/home/dev/mercury',
          title: 'mercury',
          sessions: [
            { sessionId: 's-1', title: '询问模型与当前系统信息', blank: false, running: false, updatedAt: 100 },
          ],
        },
      ],
    },
  }

  const runningState = {
    ...stoppedState,
    distros: [
      {
        ...stoppedState.distros[0],
        host: {
          status: 'running',
          port: 17820,
          url: 'http://127.0.0.1:17820',
          authUrl: 'http://127.0.0.1:17820/?token=tok',
          proxyPath: '/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu/',
          logs: ['Linux DSH Host is ready'],
        },
      },
    ],
  }

  let resolveStartHost = null
  let startHostCalls = 0
  let resolveInitialGet = null
  const initialGetDone = new Promise((r) => { resolveInitialGet = r })

  const fetchImpl = async (_url, init = {}) => {
    if (!init.method || init.method === 'GET') {
      resolveInitialGet?.()
      return { ok: true, status: 200, json: async () => ({ ok: true, state: stoppedState }) }
    }
    const body = JSON.parse(init.body || '{}')
    if (body.action === 'start-host') {
      startHostCalls += 1
      return new Promise((resolveReq) => {
        resolveStartHost = (result) => resolveReq({
          ok: true,
          status: 200,
          json: async () => result,
        })
      })
    }
    return { ok: true, status: 200, json: async () => ({ ok: true, state: stoppedState }) }
  }

  const componentStates = new WeakMap()
  const componentRefs = new WeakMap()
  const effectCleanups = []
  let currentComponent = null
  let stateCursor = 0
  let refCursor = 0

  const React = {
    createElement(type, props, ...children) {
      return {
        type,
        props: props ?? {},
        children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false),
      }
    },
    useState(initial) {
      const comp = currentComponent
      const idx = stateCursor++
      if (!comp) return [typeof initial === 'function' ? initial() : initial, () => {}]
      let slotsArr = componentStates.get(comp)
      if (!slotsArr) {
        slotsArr = []
        componentStates.set(comp, slotsArr)
      }
      if (!(idx in slotsArr)) {
        slotsArr[idx] = typeof initial === 'function' ? initial() : initial
      }
      const setVal = (next) => {
        slotsArr[idx] = typeof next === 'function' ? next(slotsArr[idx]) : next
      }
      return [slotsArr[idx], setVal]
    },
    useEffect(fn) {
      if (currentComponent && currentComponent.name === 'WslSidebarPortal' && !syncSidebar) {
        const clean = fn()
        if (typeof clean === 'function') effectCleanups.push(clean)
      } else if (currentComponent && currentComponent.name === 'WslFramePool') {
        // Run message listener effect once per pool instance
        if (fn.toString().includes('addEventListener') && messageListeners.length === 0) {
          const clean = fn()
          if (typeof clean === 'function') effectCleanups.push(clean)
        }
      }
    },
    useLayoutEffect: () => {},
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
    useRef(v) {
      const comp = currentComponent
      const idx = refCursor++
      if (!comp) return { current: v }
      let refsArr = componentRefs.get(comp)
      if (!refsArr) {
        refsArr = []
        componentRefs.set(comp, refsArr)
      }
      if (!(idx in refsArr)) refsArr[idx] = { current: v }
      return refsArr[idx]
    },
    Fragment: 'Fragment',
  }

  const collectNodes = (node, pred, out = []) => {
    if (node === null || node === undefined || typeof node !== 'object') return out
    if (Array.isArray(node)) {
      for (const item of node) collectNodes(item, pred, out)
      return out
    }
    if (pred(node)) out.push(node)
    if (Array.isArray(node.children)) {
      for (const child of node.children) collectNodes(child, pred, out)
    }
    return out
  }

  const collectText = (node, out = []) => {
    if (typeof node === 'string' || typeof node === 'number') {
      out.push(String(node))
      return out
    }
    if (Array.isArray(node)) {
      for (const item of node) collectText(item, out)
      return out
    }
    if (node && typeof node === 'object' && Array.isArray(node.children)) {
      for (const child of node.children) collectText(child, out)
    }
    return out
  }

  const renderTree = (el) => {
    if (el === null || el === undefined || typeof el !== 'object') return el
    if (Array.isArray(el)) return el.map(renderTree)
    if (typeof el.type === 'function') {
      const prevComp = currentComponent
      const prevStateCursor = stateCursor
      const prevRefCursor = refCursor
      currentComponent = el.type
      stateCursor = 0
      refCursor = 0
      try {
        return renderTree(el.type(el.props))
      } finally {
        currentComponent = prevComp
        stateCursor = prevStateCursor
        refCursor = prevRefCursor
      }
    }
    return {
      ...el,
      children: Array.isArray(el.children) ? el.children.map(renderTree) : [],
    }
  }

  let nativeTree = {}
  let mountedHost
  let syncSidebar
  const listArea = {
    querySelector: () => nativeTree,
    appendChild(node) {
      mountedHost = node
      node.parentNode = this
    },
  }
  const sandbox = {
    window: {
      __ModuleLoader__: { load(next) { spec = next } },
      location: { origin: 'http://127.0.0.1:56135', hostname: '127.0.0.1', href: 'http://127.0.0.1:56135/' },
      addEventListener(type, fn) { if (type === 'message') messageListeners.push(fn) },
      removeEventListener() {},
      getSelection: () => ({ toString: () => '' }),
    },
    globalThis: {},
    document: {
      head: { appendChild: () => {} },
      body: {},
      getElementById: () => null,
      createElement: () => ({ id: '', textContent: '', setAttribute() {}, remove() { this.parentNode = null }, parentNode: null }),
      querySelector: (sel) => (sel === '[data-sidebar-list-area]' ? listArea : null),
      querySelectorAll: () => [],
    },
    navigator: { platform: 'Win32' },
    fetch: fetchImpl,
    MutationObserver: class {
      constructor(callback) { this.callback = callback }
      observe() { if (currentComponent?.name === 'WslSidebarPortal') syncSidebar = this.callback }
      disconnect() {}
    },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    URL,
    URLSearchParams,
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  }
  sandbox.globalThis = sandbox
  vm.runInNewContext(code, sandbox, { filename: 'plugins/wsl-bridge/client.js' })
  assert.ok(spec !== null)

  const slots = []
  const pluginCleanups = []
  const context = {
    effect: (fn) => {
      const clean = fn()
      if (typeof clean === 'function') pluginCleanups.push(clean)
    },
    locale: {
      register: () => () => {},
      bind: () => (k) => k,
      getLocale: () => ({ active: 'zh' }),
      subscribe: () => () => {},
    },
    workspaces: { list: { getSnapshot: () => ({ items: [] }), subscribe: () => () => {} } },
    uiWorkspace: { pickDirectory: async () => null },
    layout: {
      selectPanel: (id) => {
        activePanelId = id
        for (const fn of panelListeners) fn()
      },
      closeRightbar: () => {},
      panelInfo: {
        getSnapshot: () => ({ activePanelId }),
        subscribe: (fn) => {
          panelListeners.add(fn)
          return () => panelListeners.delete(fn)
        },
      },
    },
    contextMenus: { register: () => () => {} },
    slots: {
      inject: (_name, fn) => { fn() },
      register: (meta, comp) => {
        slots.push({ meta, comp })
        return () => {}
      },
    },
    on: () => () => {},
    get: () => undefined,
  }

  try {
    spec.factory((name) => {
      if (name === 'react') return React
      if (name === 'react-dom') return { createPortal: (node) => node }
      throw new Error(`Unexpected module: ${name}`)
    }).apply(context)

    await initialGetDone
    await new Promise((r) => setTimeout(r, 15))

    const mainSlot = slots.find((s) => s.meta.name === 'main')
    const overlaySlot = slots.find((s) => s.meta.name === 'shell.overlay')
    assert.ok(mainSlot && overlaySlot)

    // 1. Auto-connect must trigger automatically on app boot without clicking and without stealing activePanelId
    assert.equal(startHostCalls, 1, 'existing WSL workspace must trigger automatic start-host on boot')
    assert.equal(activePanelId, null, 'boot auto-connect must not hijack the active main panel')

    // 2. Remote rows must scroll with the native sessions, including after rail mode.
    const renderOverlay = () => {
      const overlayWrapped = overlaySlot.comp({})
      return renderTree(overlayWrapped)
    }
    renderOverlay()
    assert.equal(mountedHost.className, 'wslb-sb-portal-host')
    nativeTree = null
    syncSidebar()
    assert.equal(mountedHost.parentNode, null)
    nativeTree = {}
    syncSidebar()
    assert.equal(mountedHost.parentNode, listArea, 'WSL belongs inside the native session scroller')
    const busyOverlayTree = renderOverlay()
    const busyText = collectText(busyOverlayTree).join(' ')
    assert.ok(busyText.includes('连接中…'), `sidebar header should show connecting status, got: ${busyText}`)

    const busyWsRow = collectNodes(busyOverlayTree, (n) => n.props?.className === 'wslb-sb-ws-row')[0]
    assert.ok(busyWsRow, 'sidebar should render workspace row')
    assert.equal(busyWsRow.props['data-busy'], 'true', 'workspace row must be marked busy while connecting')
    assert.equal(busyWsRow.props['aria-disabled'], 'true', 'workspace row must be aria-disabled while connecting')
    assert.equal(collectNodes(busyWsRow, (n) => n.props?.className === 'wslb-sb-busy').length, 1, 'workspace row must show loading spinner')
    assert.equal(collectNodes(busyWsRow, (n) => n.props?.className === 'wslb-sb-actions').length, 0, 'new-session button must be hidden while connecting')

    const busyCaretBtn = collectNodes(busyWsRow, (n) => n.props?.className === 'wslb-sb-caret-btn')[0]
    assert.equal(busyCaretBtn.props.disabled, true, 'caret button must be disabled while connecting')

    const busySessRow = collectNodes(busyOverlayTree, (n) => n.props?.className === 'wslb-sb-sess-row')[0]
    assert.ok(busySessRow, 'sidebar should render session row')
    assert.equal(busySessRow.props.disabled, true, 'session row must be disabled while connecting')
    assert.equal(busySessRow.props['data-busy'], 'true', 'session row must be marked busy while connecting')

    // Clicking workspace row or session row while connecting must be completely ignored
    busyWsRow.props.onClick({ preventDefault() {}, stopPropagation() {} })
    busySessRow.props.onClick({ preventDefault() {}, stopPropagation() {} })
    assert.equal(activePanelId, null, 'clicking connecting workspace/session must not open panel')
    assert.equal(startHostCalls, 1, 'clicking while connecting must not fire a second start-host')

    // 3. Workbench panel also shows connecting animation (NOT "尚未运行" / "启动 Host")
    const connectingTree = renderTree(React.createElement(mainSlot.comp, {}))
    const connectingText = collectText(connectingTree).join(' ')
    assert.ok(connectingText.includes('正在连接 Ubuntu 的 Linux DSH Host'), `expected connecting title, got: ${connectingText}`)
    assert.ok(connectingText.includes('正在 Ubuntu 内启动 Linux DSH Host'), 'expected starting hint')
    assert.ok(!connectingText.includes('尚未运行'), 'must not show "尚未运行" while connecting')
    assert.ok(!connectingText.includes('启动 Host'), 'must not show Start Host button while connecting')
    assert.equal(collectNodes(connectingTree, (n) => n.props?.className === 'wslb-loader-ring').length, 1, 'must render animated loader ring')
    assert.equal(collectNodes(connectingTree, (n) => n.props?.['data-state'] === 'starting').length, 1)

    // 4. Resolve start-host -> running state; keep-alive iframe mounts immediately and stays busy until guest posts ready
    assert.ok(typeof resolveStartHost === 'function')
    resolveStartHost({ ok: true, state: runningState })
    await new Promise((r) => setTimeout(r, 15))

    const warmingOverlayTree = renderOverlay()
    const slotBeforeReady = collectNodes(warmingOverlayTree, (n) => n.props?.className === 'wslb-frame-slot')[0]
    assert.ok(slotBeforeReady, 'auto-connected distro should pre-mount a keep-alive frame slot')
    assert.equal(slotBeforeReady.props['data-ready'], 'false', 'iframe must stay hidden until guest ready')

    const warmingWsRow = collectNodes(warmingOverlayTree, (n) => n.props?.className === 'wslb-sb-ws-row')[0]
    assert.equal(warmingWsRow.props['data-busy'], 'true', 'workspace row must remain busy while pre-mounted iframe finishes loading')
    warmingWsRow.props.onClick({ preventDefault() {}, stopPropagation() {} })
    assert.equal(activePanelId, null, 'clicking while iframe is warming must remain blocked')

    // Workbench renders the stage with connecting loader visible underneath until iframe posts ready
    const stageTree = renderTree(React.createElement(mainSlot.comp, {}))
    assert.equal(collectNodes(stageTree, (n) => n.props?.['data-wslb-stage'] === 'true').length, 1)
    assert.equal(collectNodes(stageTree, (n) => n.props?.className === 'wslb-loader-ring').length, 1)

    // 5. Simulate guest iframe posting `ready` -> frame becomes ready, sidebar unlocks and becomes clickable
    assert.ok(messageListeners.length >= 1, 'WslFramePool must listen for guest postMessage')
    for (const fn of messageListeners) {
      fn({
        origin: 'http://127.0.0.1:56135',
        source: null,
        data: { source: 'dsh-workbench-wsl-guest', distro: 'Ubuntu', type: 'ready' },
      })
    }

    const readyOverlayTree = renderOverlay()
    const slotAfterReady = collectNodes(readyOverlayTree, (n) => n.props?.className === 'wslb-frame-slot')[0]
    assert.equal(slotAfterReady.props['data-ready'], 'true', 'iframe slot must reveal once guest posts ready')

    const readyWsRow = collectNodes(readyOverlayTree, (n) => n.props?.className === 'wslb-sb-ws-row')[0]
    assert.equal(readyWsRow.props['data-busy'], 'false', 'workspace row must clear busy state once ready')
    assert.equal(readyWsRow.props['aria-disabled'], undefined)
    assert.equal(collectNodes(readyWsRow, (n) => n.props?.className === 'wslb-sb-live-dot').length, 1, 'ready workspace row must show live dot')
    assert.equal(collectNodes(readyWsRow, (n) => n.props?.className === 'wslb-sb-actions').length, 1, 'new-session action must reappear once ready')

    const readySessRow = collectNodes(readyOverlayTree, (n) => n.props?.className === 'wslb-sb-sess-row')[0]
    assert.equal(readySessRow.props.disabled, false, 'session row must be enabled once ready')

    // Now clicking the workspace opens the WSL workbench panel immediately without restarting the host
    readyWsRow.props.onClick({ preventDefault() {}, stopPropagation() {} })
    assert.equal(activePanelId, 'dsh-workbench-wsl-bridge', 'clicking ready workspace must open WSL workbench panel')
    assert.equal(startHostCalls, 1, 'opening an already-connected workspace must not re-run start-host')
  } finally {
    for (const clean of effectCleanups) clean()
    for (const clean of pluginCleanups) clean()
  }
})

test('wsl-bridge client does not auto-connect when no WSL workspaces exist', async () => {
  const code = readFileSync(resolve('plugins/wsl-bridge/client.js'), 'utf8')
  let spec = null
  let startHostCalls = 0
  let resolveInitialGet = null
  const initialGetDone = new Promise((r) => { resolveInitialGet = r })

  const emptyState = {
    mode: 'controller',
    settings: { iconColorMode: 'per-distro', showDistroBadge: true, defaultPickerTab: 'remember' },
    distros: [
      {
        name: 'Ubuntu',
        isDefault: true,
        version: 2,
        running: true,
        hidden: false,
        host: { status: 'stopped', url: null, logs: [] },
        probe: { nodeVersion: 'v24.23.0', dshReady: true, dshVersion: '0.2.2-rc.5', hasCliBridge: true, clis: [] },
      },
    ],
    wslWorkspaces: {},
  }

  const React = {
    createElement(type, props, ...children) {
      return {
        type,
        props: props ?? {},
        children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false),
      }
    },
    useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
    useEffect: () => {},
    useLayoutEffect: () => {},
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
    useRef: (v) => ({ current: v }),
    Fragment: 'Fragment',
  }

  const sandbox = {
    window: {
      __ModuleLoader__: { load(next) { spec = next } },
      location: { origin: 'http://127.0.0.1:56135', hostname: '127.0.0.1', href: 'http://127.0.0.1:56135/' },
      addEventListener() {},
      removeEventListener() {},
    },
    globalThis: {},
    document: {
      head: { appendChild: () => {} },
      body: {},
      getElementById: () => null,
      createElement: () => ({ id: '', textContent: '', setAttribute() {}, remove() {}, parentNode: null }),
      querySelector: () => null,
      querySelectorAll: () => [],
    },
    navigator: { platform: 'Win32' },
    fetch: async (_url, init = {}) => {
      if (!init.method || init.method === 'GET') {
        resolveInitialGet?.()
        return { ok: true, status: 200, json: async () => ({ ok: true, state: emptyState }) }
      }
      const body = JSON.parse(init.body || '{}')
      if (body.action === 'start-host') startHostCalls += 1
      return { ok: true, status: 200, json: async () => ({ ok: true, state: emptyState }) }
    },
    MutationObserver: class { observe() {} disconnect() {} },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    URL,
    URLSearchParams,
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  }
  sandbox.globalThis = sandbox
  vm.runInNewContext(code, sandbox, { filename: 'plugins/wsl-bridge/client.js' })

  const slots = []
  const cleanups = []
  spec.factory((name) => {
    if (name === 'react') return React
    if (name === 'react-dom') return { createPortal: (node) => node }
    throw new Error(`Unexpected module: ${name}`)
  }).apply({
    effect: (fn) => { const c = fn(); if (typeof c === 'function') cleanups.push(c) },
    locale: { register: () => () => {}, bind: () => (k) => k, getLocale: () => ({ active: 'zh' }), subscribe: () => () => {} },
    workspaces: { list: { getSnapshot: () => ({ items: [] }), subscribe: () => () => {} } },
    uiWorkspace: { pickDirectory: async () => null },
    layout: { selectPanel: () => {}, closeRightbar: () => {}, panelInfo: { getSnapshot: () => ({ activePanelId: null }), subscribe: () => () => {} } },
    contextMenus: { register: () => () => {} },
    slots: { inject: (_name, fn) => fn(), register: (meta, comp) => { slots.push({ meta, comp }); return () => {} } },
    on: () => () => {},
    get: () => undefined,
  })

  try {
    await initialGetDone
    await new Promise((r) => setTimeout(r, 15))
    assert.equal(startHostCalls, 0, 'must not auto-start any WSL host when no WSL workspaces exist')

    const mainSlot = slots.find((s) => s.meta.name === 'main')
    const renderTree = (el) => {
      if (el === null || el === undefined || typeof el !== 'object') return el
      if (Array.isArray(el)) return el.map(renderTree)
      if (typeof el.type === 'function') return renderTree(el.type(el.props))
      return { ...el, children: Array.isArray(el.children) ? el.children.map(renderTree) : [] }
    }
    const collectText = (node, out = []) => {
      if (typeof node === 'string' || typeof node === 'number') { out.push(String(node)); return out }
      if (Array.isArray(node)) { for (const item of node) collectText(item, out); return out }
      if (node && typeof node === 'object' && Array.isArray(node.children)) { for (const child of node.children) collectText(child, out) }
      return out
    }
    const stoppedText = collectText(renderTree(React.createElement(mainSlot.comp, {}))).join(' ')
    assert.ok(stoppedText.includes('Ubuntu 的 Linux DSH Host 尚未运行'))
    assert.ok(stoppedText.includes('启动 Host'))
  } finally {
    for (const c of cleanups) c()
  }
})

test('settings-sync collects syncable Windows DSH settings, filters OS-specific namespaces, and maps WSL CLI routes', async () => {
  const {
    applyGuestSettingsSync,
    collectWindowsSettingsPayload,
    isExcludedSettingsNamespace,
    mapProviderRouteForDistro,
  } = await import('../plugins/wsl-bridge/src/host/settings-sync.js')

  assert.equal(isExcludedSettingsNamespace('pwsh-local'), true)
  assert.equal(isExcludedSettingsNamespace('bash-local'), true)
  assert.equal(isExcludedSettingsNamespace('mcp-manager'), true)
  assert.equal(isExcludedSettingsNamespace('dsh-workbench-cli-bridge'), true)
  assert.equal(isExcludedSettingsNamespace('ui-theme'), false)
  assert.equal(isExcludedSettingsNamespace('permission'), false)

  assert.equal(mapProviderRouteForDistro('dsh-workbench-wsl-ubuntu-antigravity', 'Ubuntu'), 'dsh-workbench-antigravity')
  assert.equal(mapProviderRouteForDistro('dsh-workbench-wsl-debian-antigravity', 'Ubuntu'), null)
  assert.equal(mapProviderRouteForDistro('dsh-workbench-antigravity', 'Ubuntu'), 'dsh-workbench-antigravity')
  assert.equal(mapProviderRouteForDistro('deepseek', 'Ubuntu'), 'deepseek')

  const winCtx = {
    get: (name) => name === 'settings'
      ? {
        describe: () => [
          { ns: 'ui-theme', user: { preference: 'dark', fontSize: 15 } },
          { ns: 'ui-chat', user: { transcriptView: 'detailed', performanceUsage: 'detailed' } },
          { ns: 'ui-settings-account', user: { developerTools: true, desktopOnlyFlag: 'win' } },
          { ns: 'ui-settings-general', user: {} },
          { ns: 'permission', user: { defaultPreset: 'danger-full-access' } },
          { ns: 'agent-default-model', user: { provider: 'dsh-workbench-wsl-ubuntu-antigravity', model: 'gemini-4-neon', reasoningEffort: 'high' } },
          { ns: 'pwsh-local', user: { pwshPath: 'C:\\Windows\\pwsh.exe' } },
          { ns: 'mcp-manager', user: { servers: { local: { command: 'C:\\tool.exe' } } } },
          { ns: 'dsh-workbench-cli-bridge', user: { timeoutMs: 0 } },
        ],
      }
      : undefined,
  }

  const ubuntuPayload = collectWindowsSettingsPayload(winCtx, 'Ubuntu')
  assert.equal(ubuntuPayload.available, true)
  assert.deepEqual(ubuntuPayload.sections['ui-theme'], { preference: 'dark', fontSize: 15 })
  assert.deepEqual(ubuntuPayload.sections['agent-default-model'], {
    provider: 'dsh-workbench-antigravity',
    model: 'gemini-4-neon',
    reasoningEffort: 'high',
  })
  assert.equal('pwsh-local' in ubuntuPayload.sections, false)
  assert.equal('mcp-manager' in ubuntuPayload.sections, false)
  assert.equal('dsh-workbench-cli-bridge' in ubuntuPayload.sections, false)

  // Another distro must not inherit Ubuntu's WSL-scoped provider route
  const debianPayload = collectWindowsSettingsPayload(winCtx, 'Debian')
  assert.equal('agent-default-model' in debianPayload.sections, false)

  // Guest applies only schema-declared fields, preserves welcomeNoticeVersion, and skips unchanged sections
  const replaced = []
  const guestState = {
    'ui-theme': { preference: 'light', fontSize: 14 },
    'ui-chat': { transcriptView: 'detailed', performanceUsage: 'detailed' },
    'ui-settings-account': {},
    'ui-settings-general': { welcomeNoticeVersion: '2026-09-28.1' },
    permission: {},
    'agent-default-model': { provider: 'dsh-workbench-antigravity', model: 'gemini-4-neon' },
  }
  const guestCtx = {
    get: (name) => name === 'settings'
      ? {
        describe: () => [
          {
            ns: 'ui-theme',
            schema: { type: 'object', dict: { preference: { type: 'string' }, fontSize: { type: 'number' } } },
            user: guestState['ui-theme'],
          },
          {
            ns: 'ui-chat',
            schema: { type: 'object', dict: { transcriptView: { type: 'string' }, performanceUsage: { type: 'string' } } },
            user: guestState['ui-chat'],
          },
          {
            ns: 'ui-settings-account',
            schema: { type: 'object', dict: { developerTools: { type: 'boolean' } } },
            user: guestState['ui-settings-account'],
          },
          {
            ns: 'ui-settings-general',
            schema: { type: 'object', dict: { welcomeNoticeVersion: { type: 'string' } } },
            user: guestState['ui-settings-general'],
          },
          {
            ns: 'permission',
            schema: { type: 'object', dict: { defaultPreset: { type: 'string' }, presets: { type: 'dict' } } },
            user: guestState.permission,
          },
          {
            ns: 'agent-default-model',
            schema: { type: 'object', dict: { provider: { type: 'string' }, model: { type: 'string' }, reasoningEffort: { type: 'string' } } },
            user: guestState['agent-default-model'],
          },
        ],
        replace: async (ns, section) => {
          replaced.push({ ns, section })
          guestState[ns] = section
        },
      }
      : undefined,
  }

  const syncRes = await applyGuestSettingsSync(guestCtx, ubuntuPayload.sections)
  assert.equal(syncRes.ok, true)
  assert.deepEqual(syncRes.errors, [])
  assert.ok(syncRes.applied.includes('ui-theme'))
  assert.ok(syncRes.applied.includes('ui-settings-account'))
  assert.ok(syncRes.applied.includes('permission'))
  assert.ok(syncRes.applied.includes('agent-default-model'))
  assert.ok(syncRes.skipped.includes('ui-chat'), 'already matching ui-chat must be skipped')
  assert.ok(syncRes.skipped.includes('ui-settings-general'), 'guest welcomeNoticeVersion must not be wiped')
  assert.deepEqual(guestState['ui-settings-account'], { developerTools: true }, 'desktop-only field must be dropped')
  assert.deepEqual(guestState['ui-settings-general'], { welcomeNoticeVersion: '2026-09-28.1' })
  assert.equal(guestState['agent-default-model'].reasoningEffort, 'high')
  assert.equal(replaced.length, 4)

  // Second run with the same payload is a complete no-op
  const secondRun = await applyGuestSettingsSync(guestCtx, ubuntuPayload.sections)
  assert.equal(secondRun.applied.length, 0)
})

test('dsh-version helper detects desktop/CLI host version, migrates legacy defaults, and checks alignment', () => {
  const base = mkdtempSync(join(tmpdir(), 'dsh-ver-'))
  try {
    // 1. Desktop Electron Host layout (argv[2] = .../dsh)
    const desktopDshDir = join(base, 'desktop', 'dsh')
    const desktopCliPkg = join(desktopDshDir, 'node_modules', '@deepseek-ai', 'dsh')
    mkdirSync(desktopCliPkg, { recursive: true })
    writeFileSync(join(desktopCliPkg, 'package.json'), JSON.stringify({
      name: '@deepseek-ai/dsh',
      version: '0.3.0-rc.1',
    }))
    assert.equal(
      detectHostDshVersion({
        argv: ['DeepSeek Harness.exe', join(desktopDshDir, 'node_modules', '@deepseek-ai', 'dsh-desktop-host', 'lib', 'index.js'), desktopDshDir],
        env: {},
      }),
      '0.3.0-rc.1',
    )

    // 2. CLI layout (walking up from argv[1])
    const cliRoot = join(base, 'cli', 'node_modules', '@deepseek-ai', 'dsh')
    mkdirSync(join(cliRoot, 'lib'), { recursive: true })
    writeFileSync(join(cliRoot, 'package.json'), JSON.stringify({
      name: '@deepseek-ai/dsh',
      version: '0.3.1',
    }))
    assert.equal(
      detectHostDshVersion({
        argv: ['node', join(cliRoot, 'lib', 'bin.js')],
        env: {},
      }),
      '0.3.1',
    )

    // 3. Env override
    assert.equal(detectHostDshVersion({ argv: ['node', 'other.js'], env: { DSH_VERSION: 'v0.4.0-rc.2' } }), '0.4.0-rc.2')

    // 4. Resolution & legacy default migration ('0.2.2-rc.5' tracks host version)
    assert.equal(
      resolveTargetDshVersion({ cfgDshVersion: null, stateDshVersion: '0.2.2-rc.5', hostDshVersion: '0.3.0-rc.1' }),
      '0.3.0-rc.1',
    )
    assert.equal(
      resolveTargetDshVersion({ cfgDshVersion: null, stateDshVersion: 'auto', hostDshVersion: '0.3.0-rc.1' }),
      '0.3.0-rc.1',
    )
    assert.equal(
      resolveTargetDshVersion({ cfgDshVersion: '0.2.9', stateDshVersion: 'auto', hostDshVersion: '0.3.0-rc.1' }),
      '0.2.9',
    )
    assert.equal(
      resolveTargetDshVersion({ cfgDshVersion: null, stateDshVersion: 'auto', hostDshVersion: null }),
      'latest',
    )

    // 5. Alignment checks & semver ordering
    assert.equal(needsDshVersionSync({ installedVersion: '0.2.2-rc.5', targetVersion: '0.3.0-rc.1', syncEnabled: true }), true)
    assert.equal(needsDshVersionSync({ installedVersion: '0.3.0-rc.1', targetVersion: '0.3.0-rc.1', syncEnabled: true }), false)
    assert.equal(needsDshVersionSync({ installedVersion: '0.2.2-rc.5', targetVersion: '0.3.0-rc.1', syncEnabled: false }), false)
    assert.equal(needsDshVersionSync({ installedVersion: '0.2.2-rc.5', targetVersion: 'latest', syncEnabled: true }), false)
    assert.equal(compareDshVersions('0.2.2-rc.5', '0.3.0-rc.1'), -1)
    assert.equal(compareDshVersions('0.3.0-alpha.1', '0.3.0-rc.1'), -1)
    assert.equal(compareDshVersions('0.3.0-rc.1', '0.3.0'), -1)
    assert.equal(compareDshVersions('0.3.0-rc.1', '0.3.0-rc.1'), 0)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test('wsl-bridge hostManager auto-aligns WSL Linux DSH version on startHost, falls back gracefully on failure, and supports syncDistroDsh', async () => {
  function makeMockChild(port) {
    const child = new EventEmitter()
    child.pid = 4242
    child.stdin = { on: () => {}, end: () => {} }
    child.stdout = new EventEmitter()
    child.stdout.setEncoding = () => {}
    child.stderr = new EventEmitter()
    child.stderr.setEncoding = () => {}
    child.kill = () => {
      queueMicrotask(() => child.emit('close', 0, 'SIGTERM'))
    }
    queueMicrotask(() => {
      child.stdout.emit('data', `dsh web: http://127.0.0.1:${port}/?token=tok_align_1\n`)
    })
    return child
  }

  function createHarness({
    initialWslVersion = '0.2.2-rc.5',
    hostDshVersion = '0.3.0-rc.1',
    syncDshVersion = true,
    failNpmInstall = false,
  } = {}) {
    let installedVersion = initialWslVersion
    const stepScripts = []
    const observedStepStatuses = []
    const spawnedLaunchScripts = []
    const state = {
      ...defaultState({}),
      syncDshVersion,
      syncDshSettings: false,
      syncCredentials: false,
    }
    const hm = createHostManager({
      cfg: {},
      state,
      isWindowsController: true,
      isGuest: false,
      guestDistro: null,
      deps: {
        hostDshVersion,
        writeState: () => true,
        findFreePort: async () => 17820,
        probeHttp: async () => ({ ok: true, status: 200 }),
        exchangeLaunchCookie: async () => ({ ok: true, status: 303, cookie: 'dsh-auth-x=1' }),
        postLoopbackJson: async () => ({ ok: true, status: 200, body: { ok: true, workspaces: [] } }),
        runWsl: async (args) => {
          if (args[0] === '-l' && args[1] === '-v') {
            return { ok: true, code: 0, out: '  NAME      STATE           VERSION\n* Ubuntu    Running         2\n', err: '' }
          }
          if (args.includes('sh') && args.includes('-s')) {
            return {
              ok: true,
              code: 0,
              out: [
                'HOME=/home/dev',
                'ARCH=x86_64',
                'NODE=/home/dev/.dsh-wsl/node/bin/node',
                'NODE_VER=v24.23.0',
                'NPM=/home/dev/.dsh-wsl/node/bin/npm',
                'PNPM=/home/dev/.dsh-wsl/runtime/node_modules/.bin/pnpm',
                'DSH=/home/dev/.dsh-wsl/runtime/node_modules/.bin/dsh',
                `DSH_VER=${installedVersion}`,
                'CLI_BRIDGE=1',
                'WSL_BRIDGE=1',
                'CLIS=codex:/usr/bin/codex',
              ].join('\n'),
              err: '',
            }
          }
          return { ok: true, code: 0, out: '', err: '' }
        },
        runWslStep: async (_distro, shScript) => {
          stepScripts.push(shScript)
          observedStepStatuses.push(hm.hostsByDistro.get('Ubuntu')?.status ?? null)
          const match = /@deepseek-ai\/dsh@([^\s"']+)/.exec(shScript)
          if (match) {
            if (failNpmInstall) return { ok: false, error: 'network offline' }
            installedVersion = match[1]
          }
          return { ok: true }
        },
        spawn: (_cmd, _args) => {
          const child = makeMockChild(17820)
          child.stdin = {
            on: () => {},
            end: (script) => { spawnedLaunchScripts.push(script) },
          }
          return child
        },
      },
    })
    return { hm, stepScripts, observedStepStatuses, spawnedLaunchScripts, getInstalledVersion: () => installedVersion }
  }

  // 1. Auto-align on startHost when Windows DSH is 0.3.0-rc.1 and WSL has 0.2.2-rc.5
  {
    const { hm, stepScripts, observedStepStatuses, getInstalledVersion } = createHarness()
    await hm.listDistros()
    await hm.inspectDistro('Ubuntu')
    const beforeSnap = hm.snapshot()
    assert.equal(beforeSnap.hostDshVersion, '0.3.0-rc.1')
    assert.equal(beforeSnap.targetDshVersion, '0.3.0-rc.1')
    assert.equal(beforeSnap.distros[0].dshVersionOutdated, true)

    const started = await hm.startHost('Ubuntu')
    assert.equal(started.ok, true)
    assert.equal(getInstalledVersion(), '0.3.0-rc.1')
    assert.ok(stepScripts.some((s) => s.includes('--save-exact "@deepseek-ai/dsh@0.3.0-rc.1"')))
    assert.ok(observedStepStatuses.includes('updating'), 'version-sync update must report host.status === "updating"')
    assert.equal(observedStepStatuses.includes('deploying'), false, 'version-sync update must not report "deploying"')

    const afterSnap = hm.snapshot()
    assert.equal(afterSnap.distros[0].host.status, 'running')
    assert.equal(afterSnap.distros[0].probe.dshVersion, '0.3.0-rc.1')
    assert.equal(afterSnap.distros[0].dshVersionOutdated, false)
    await hm.stopHost('Ubuntu')
  }

  // 2. Graceful fallback if npm auto-update fails (offline): existing WSL Host still starts
  {
    const { hm, getInstalledVersion } = createHarness({ failNpmInstall: true })
    await hm.listDistros()
    const started = await hm.startHost('Ubuntu')
    assert.equal(started.ok, true, 'must fall back to starting installed WSL DSH if auto-update fails')
    assert.equal(getInstalledVersion(), '0.2.2-rc.5')
    const snap = hm.snapshot()
    assert.equal(snap.distros[0].host.status, 'running')
    assert.equal(snap.distros[0].dshVersionOutdated, true)
    assert.ok(snap.distros[0].host.logs.some((line) => line.includes('WARN: Auto-update to @deepseek-ai/dsh@0.3.0-rc.1 failed')))
    await hm.stopHost('Ubuntu')
  }

  // 3. Respects syncDshVersion = false on startHost, and syncDistroDsh aligns + restarts a running Host on demand
  {
    const { hm, stepScripts, observedStepStatuses, getInstalledVersion } = createHarness({ syncDshVersion: false })
    await hm.listDistros()
    const started = await hm.startHost('Ubuntu')
    assert.equal(started.ok, true)
    assert.equal(getInstalledVersion(), '0.2.2-rc.5')
    assert.equal(stepScripts.some((s) => s.includes('@deepseek-ai/dsh@')), false)

    observedStepStatuses.length = 0
    const synced = await hm.syncDistroDsh('Ubuntu')
    assert.equal(synced.ok, true)
    assert.equal(getInstalledVersion(), '0.3.0-rc.1')
    assert.ok(observedStepStatuses.includes('updating'), 'manual syncDistroDsh must report host.status === "updating"')
    assert.equal(observedStepStatuses.includes('deploying'), false)
    const snap = hm.snapshot()
    assert.equal(snap.distros[0].host.status, 'running')
    assert.equal(snap.distros[0].dshVersionOutdated, false)
    await hm.stopHost('Ubuntu')
  }

  // 4. Plain setupDistro (initial deploy / redeploy) still reports host.status === "deploying"
  {
    const { hm, observedStepStatuses } = createHarness()
    await hm.listDistros()
    const deployed = await hm.setupDistro('Ubuntu')
    assert.equal(deployed.ok, true)
    assert.ok(observedStepStatuses.includes('deploying'))
    assert.equal(observedStepStatuses.includes('updating'), false)
  }
})

test('guest-proxy neutralizes Electron preload bridges in entry/plugin scripts and strips leaked DOM markers', async () => {
  assert.equal(
    patchGuestEntryScript('const qt=globalThis.dshDesktopBoot,Ul=e=>{if(qt===void 0)throw e}'),
    'const qt=undefined,Ul=e=>{if(qt===void 0)throw e}',
  )
  assert.equal(
    patchGuestEntryScript('const d=window["dshDesktopBoot"]||self.dshDesktopBoot;'),
    'const d=undefined||undefined;',
  )
  assert.equal(
    patchGuestEntryScript('const bridge=globalThis.__DSH_LOCALE__;if(bridge!==void 0)await bridge.read()'),
    'const bridge=undefined;if(bridge!==void 0)await bridge.read()',
  )
  assert.equal(
    patchGuestEntryScript('const desktop=`dshDesktop`in globalThis;const k=window.dshDesktop?.keyboard;const o=globalThis.dshOnboarding;const p=globalThis.dshPlatform;const dp=globalThis.__DSH_DIRECTORY_PICKER__;const hp=globalThis.__DSH_HOST_PATHS__;'),
    'const desktop=(false);const k=undefined?.keyboard;const o=undefined;const p=undefined;const dp=undefined;const hp=undefined;',
  )
  assert.equal(
    patchGuestEntryScript('function f(){return`dshDesktop`in globalThis}'),
    'function f(){return(false)}',
  )
  assert.equal(patchGuestEntryScript('console.log("plain")'), 'console.log("plain")')

  const patchedHtml = patchGuestIndexHtml('<!doctype html><html><head><title>x</title></head><body></body></html>', {
    winOrigin: 'http://127.0.0.1:57259',
    proxyPrefix: '/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu/',
  })
  assert.ok(patchedHtml.includes('data-platform'))
  assert.ok(patchedHtml.includes('data-windows-titlebar'))
  assert.ok(patchedHtml.includes('[data-windows-menu]{display:none!important}'))

  const upstreamRequests = []
  const upstreamServer = http.createServer((req, res) => {
    upstreamRequests.push({ url: req.url, headers: req.headers })
    if (req.url === '/assets/index-DhwETCdw.js') {
      if (req.headers['if-none-match']) {
        res.writeHead(304)
        res.end()
        return
      }
      const js = 'const qt=globalThis.dshDesktopBoot;console.log(qt);'
      res.writeHead(200, {
        'content-type': 'text/javascript; charset=utf-8',
        etag: 'W/"abc"',
        'cache-control': 'no-cache',
      })
      res.end(js)
      return
    }
    if (req.url === '/plugins/??@deepseek-ai/dsh-client-locale/client.js&rev=1') {
      const js = 'const b=globalThis.__DSH_LOCALE__;const d=`dshDesktop`in globalThis;const k=window.dshDesktop?.keyboard;'
      res.writeHead(200, {
        'content-type': 'text/javascript; charset=utf-8',
        'cache-control': 'public, max-age=31536000, immutable',
      })
      res.end(js)
      return
    }
    if (req.url === '/plugins/??@deepseek-ai/dsh-client-locale/client.js.map&rev=1') {
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end('{"sources":["globalThis.__DSH_LOCALE__"]}')
      return
    }
    res.writeHead(404)
    res.end()
  })
  await new Promise((r) => upstreamServer.listen(0, '127.0.0.1', r))
  const upstreamPort = upstreamServer.address().port

  let prefixHandler = null
  const winServer = http.createServer((req, res) => {
    if (prefixHandler) void prefixHandler(req, res)
    else { res.writeHead(404); res.end() }
  })
  await new Promise((r) => winServer.listen(0, '127.0.0.1', r))
  const winPort = winServer.address().port

  const ctx = {
    get(name) {
      if (name === 'webServer') {
        return {
          protocol: 'http:',
          port: winPort,
          getOrigin: () => `http://127.0.0.1:${winPort}`,
          register({ handler }) { prefixHandler = handler; return () => { prefixHandler = null } },
          registerUpgrade() { return () => {} },
        }
      }
      return undefined
    },
    effect(fn) { fn() },
    on() { return () => {} },
  }
  const hostManager = {
    hostsByDistro: new Map([['Ubuntu', { status: 'running' }]]),
    onHostChange() { return () => {} },
    async getProxyTarget(distro) {
      return distro === 'Ubuntu'
        ? { distro, port: upstreamPort, origin: `http://127.0.0.1:${upstreamPort}`, authCookie: 'dsh-auth-a=1' }
        : null
    },
  }

  registerGuestProxy(ctx, { hostManager })
  try {
    const res = await fetch(`http://127.0.0.1:${winPort}/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu/assets/index-DhwETCdw.js`, {
      headers: { 'if-none-match': 'W/"abc"' },
    })
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    assert.equal(res.headers.get('etag'), null)
    const body = await res.text()
    assert.equal(body, 'const qt=undefined;console.log(qt);')
    assert.equal(upstreamRequests[0].headers['if-none-match'], undefined)

    const comboRes = await fetch(`http://127.0.0.1:${winPort}/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu/plugins/??@deepseek-ai/dsh-client-locale/client.js&rev=1`)
    assert.equal(comboRes.status, 200)
    assert.equal(comboRes.headers.get('cache-control'), 'no-store')
    assert.equal(await comboRes.text(), 'const b=undefined;const d=(false);const k=undefined?.keyboard;')

    const mapRes = await fetch(`http://127.0.0.1:${winPort}/plugin/dsh-workbench/wsl-bridge/guest/Ubuntu/plugins/??@deepseek-ai/dsh-client-locale/client.js.map&rev=1`)
    assert.equal(mapRes.status, 200)
    assert.equal(await mapRes.text(), '{"sources":["globalThis.__DSH_LOCALE__"]}')
  } finally {
    await new Promise((r) => { winServer.close(r); winServer.closeAllConnections?.() })
    await new Promise((r) => { upstreamServer.close(r); upstreamServer.closeAllConnections?.() })
  }
})

test('wsl-bridge guest HTTP route grants anonymous webServer auth only to valid per-process guestToken', async () => {
  const { registerHttpRoute } = await import('../plugins/wsl-bridge/src/host/http.js')
  let registered = null
  const ctx = {
    get(name) {
      if (name === 'webServer') {
        return {
          register(route) { registered = route; return () => {} },
        }
      }
      return undefined
    },
    effect(fn) { fn() },
    on() { return () => {} },
  }
  registerHttpRoute(ctx, {
    nonce: 'n1',
    guestToken: 'guest-secret',
    isGuest: true,
    isWindowsController: false,
    guestDistro: 'Ubuntu',
    hostManager: { hostsByDistro: new Map(), onHostChange: () => () => {} },
    linuxFs: {},
  })
  assert.equal(typeof registered?.auth, 'function')
  assert.equal(registered.auth({ headers: { 'x-dsh-workbench-wsl-token': 'guest-secret' } }), 'anonymous')
  assert.equal(registered.auth({ headers: { 'x-dsh-workbench-wsl-token': 'wrong' } }), 'required')
  assert.equal(registered.auth({ headers: {} }), 'required')
})

test('wsl-bridge admitProxyRequest trusts webServer-admitted peer without calling connection.admit', async () => {
  const { admitProxyRequest } = await import('../plugins/wsl-bridge/src/host/guest-proxy.js')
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
  const activePeer = { id: 'p1', signal: { aborted: false } }
  const abortedPeer = { id: 'p2', signal: { aborted: true } }
  assert.deepEqual(admitProxyRequest(throwingCtx, { headers: { host: '127.0.0.1:56241' } }, activePeer), {
    ok: true,
    status: 200,
  })
  assert.deepEqual(admitProxyRequest(throwingCtx, { headers: { host: '127.0.0.1:56241' } }, abortedPeer), {
    ok: false,
    status: 401,
  })
})
