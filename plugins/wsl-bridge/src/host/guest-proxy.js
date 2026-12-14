import http from 'node:http'
import { buildGuestProxyPath, GUEST_PROXY_PREFIX } from './state.js'

const REMOTE_STREAM_MUX_PATH = '/api/remote.mux'
const WS_HANDSHAKE_TIMEOUT_MS = 10_000
const PATCHABLE_SCRIPT_PATH_RE = /^(?:\/assets\/.+\.m?js|\/plugins(?:\/|$))/i
const DESKTOP_PRELOAD_GLOBALS = [
  'dshDesktopBoot',
  '__DSH_LOCALE__',
  'dshOnboarding',
  'dshPlatform',
  '__DSH_DIRECTORY_PICKER__',
  '__DSH_HOST_PATHS__',
  'dshDesktop',
]
const DESKTOP_GLOBALS_ALT = DESKTOP_PRELOAD_GLOBALS.join('|')
const DESKTOP_GLOBAL_IN_RE = new RegExp(
  `(['"\`])(?:${DESKTOP_GLOBALS_ALT})\\1\\s*in\\s+(?:globalThis|window|self)\\b`,
  'g',
)
const DESKTOP_GLOBAL_PROP_RE = new RegExp(
  `\\b(?:globalThis|window|self)(?:(?:\\?\\.|\\.)(?:${DESKTOP_GLOBALS_ALT})\\b|(?:\\?\\.)?\\[(['"\`])(?:${DESKTOP_GLOBALS_ALT})\\1\\])(?!\\s*=(?!=))`,
  'g',
)

const HOP_BY_HOP_REQ_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'host',
  'origin',
  'referer',
  'cookie',
  'sec-fetch-site',
  'accept-encoding',
])

const STRIPPED_RES_HEADERS = new Set([
  'set-cookie',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
])

const FORWARDED_WS_HEADERS = [
  'sec-websocket-key',
  'sec-websocket-version',
  'sec-websocket-protocol',
  'sec-websocket-extensions',
  'user-agent',
]

/**
 * Parse `/plugin/dsh-workbench/wsl-bridge/guest/<encodedDistro>[/<rest>]` into
 * the decoded distro name and the upstream path rooted at `/`.
 */
export function parseGuestProxyPath(pathname) {
  if (typeof pathname !== 'string') return null
  const prefix = `${GUEST_PROXY_PREFIX}/`
  if (!pathname.startsWith(prefix)) return null
  const remainder = pathname.slice(prefix.length)
  if (remainder === '') return null
  const slashIdx = remainder.indexOf('/')
  const encodedDistro = slashIdx < 0 ? remainder : remainder.slice(0, slashIdx)
  if (encodedDistro === '') return null
  let distro
  try {
    distro = decodeURIComponent(encodedDistro)
  } catch {
    return null
  }
  if (distro.trim() === '') return null
  const hasTrailingSlash = slashIdx >= 0
  const upstreamPath = slashIdx < 0 ? '/' : (remainder.slice(slashIdx) || '/')
  return { distro, encodedDistro, hasTrailingSlash, upstreamPath }
}

/**
 * Inject `globalThis.__DSH_TRANSPORT__` into the proxied Guest index.html so:
 * - On Electron Desktop (`dsh-app://app/...`), WebSocket streams dial the
 *   Windows Host's loopback upgrade route (`http://127.0.0.1:<winPort>/...`),
 *   where Electron's `onBeforeSendHeaders` injects the Windows session cookie.
 * - On standard HTTP/HTTPS browsers, WebSocket streams follow `document.baseURI`
 *   so same-origin cookies and reverse proxies work transparently.
 */
export function patchGuestIndexHtml(html, { winOrigin, proxyPrefix }) {
  const streamTarget = JSON.stringify(`${winOrigin}${proxyPrefix}`).replaceAll('<', '\\u003c')
  const headInjection = `<script>(function(){var p=location.protocol;globalThis.__DSH_TRANSPORT__={ownsHost:true,streamBaseUrl:(p==="http:"||p==="https:")?document.baseURI:${streamTarget}};var r=document.documentElement;function c(){if(!r)return;if(r.hasAttribute("data-platform"))r.removeAttribute("data-platform");if(r.hasAttribute("data-windows-titlebar"))r.removeAttribute("data-windows-titlebar");if(r.hasAttribute("data-fullscreen"))r.removeAttribute("data-fullscreen");if(r.style&&r.style.getPropertyValue("--dsh-windows-titlebar-height"))r.style.removeProperty("--dsh-windows-titlebar-height");}c();try{if(r&&typeof MutationObserver==="function")new MutationObserver(c).observe(r,{attributes:true,attributeFilter:["data-platform","data-windows-titlebar","data-fullscreen","style"]});}catch(e){}if(typeof window!=="undefined"&&typeof window.addEventListener==="function")window.addEventListener("DOMContentLoaded",c);})()</script><style>[data-windows-menu]{display:none!important}</style>`
  const openHead = /<head(?:\s[^>]*)?>/i.exec(html)
  if (openHead === null) return `${headInjection}${html}`
  const insertAt = openHead.index + openHead[0].length
  return `${html.slice(0, insertAt)}${headInjection}${html.slice(insertAt)}`
}

/**
 * Neutralize Electron Desktop preload bridges inside proxied Guest scripts
 * (`/assets/*.js` and `/plugins/...`). In DSH Desktop >= 0.3.0-rc.1, Electron's
 * sandboxed `preload-app.cjs` also runs in same-origin `dsh-app://app/...`
 * subframes and exposes non-configurable `dshDesktopBoot`, `__DSH_LOCALE__`,
 * `dshOnboarding`, `dshPlatform`, `__DSH_DIRECTORY_PICKER__`, `__DSH_HOST_PATHS__`,
 * and partial `dshDesktop` (`{ protocolVersion: 1 }`). Main-process IPC rejects
 * subframe calls (notably `dsh-desktop:locale-bootstrap`, crashing `ctx.locale`
 * and blocking all UI plugins from mounting), while partial `dshDesktop` +
 * `data-platform` crashes `dsh-client-shortcuts` (`Desktop keyboard bridge unavailable`).
 */
export function patchGuestEntryScript(source) {
  if (typeof source !== 'string') return source
  let hasMatch = false
  for (const name of DESKTOP_PRELOAD_GLOBALS) {
    if (source.includes(name)) {
      hasMatch = true
      break
    }
  }
  if (!hasMatch) return source
  return source
    .replace(DESKTOP_GLOBAL_IN_RE, '(false)')
    .replace(DESKTOP_GLOBAL_PROP_RE, 'undefined')
}

function isLoopbackHostHeader(hostHeader) {
  if (typeof hostHeader !== 'string' || hostHeader === '') return false
  try {
    const parsed = new URL(`http://${hostHeader}`)
    return parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost' || parsed.hostname === '[::1]'
  } catch {
    return false
  }
}

/** Gate proxy HTTP and WebSocket requests through Windows DSH's own connection admission. */
export function admitProxyRequest(ctx, req, peer = undefined) {
  // DSH >= 0.3.0-rc.1 `webServer` already runs `webserver/authorize` (source policy +
  // authentication providers) for routes with default `auth: 'required'` and passes the
  // admitted `Peer` directly. Calling `ctx.get('connection').admit(req)` from a plugin
  // fiber that doesn't inject `connection.authentication` throws a Cordis access error.
  if (peer !== undefined && peer !== null) {
    if (peer.signal?.aborted) {
      return { ok: false, status: 401 }
    }
    return { ok: true, status: 200 }
  }
  const connection = ctx.get('connection')
  if (connection !== undefined && typeof connection.admit === 'function') {
    const admission = connection.admit(req)
    if (admission !== null && typeof admission === 'object' && 'rejection' in admission) {
      return { ok: false, status: Number(admission.rejection) || 403 }
    }
    return { ok: true, status: 200 }
  }
  if (!isLoopbackHostHeader(req.headers?.host)) {
    return { ok: false, status: 403 }
  }
  return { ok: true, status: 200 }
}

function buildUpstreamRequestHeaders(reqHeaders, target, { stripConditional = false } = {}) {
  const out = {}
  for (const [rawKey, rawValue] of Object.entries(reqHeaders ?? {})) {
    const key = rawKey.toLowerCase()
    if (HOP_BY_HOP_REQ_HEADERS.has(key) || rawValue === undefined) continue
    if (stripConditional && (key === 'if-none-match' || key === 'if-modified-since')) continue
    out[key] = rawValue
  }
  out.host = `127.0.0.1:${target.port}`
  out.origin = target.origin
  out['sec-fetch-site'] = 'same-origin'
  out['accept-encoding'] = 'identity'
  if (typeof target.authCookie === 'string' && target.authCookie !== '') {
    out.cookie = target.authCookie
  }
  return out
}

function filterUpstreamResponseHeaders(upstreamHeaders, { stripCaching = false } = {}) {
  const out = {}
  for (const [rawKey, rawValue] of Object.entries(upstreamHeaders ?? {})) {
    const key = rawKey.toLowerCase()
    if (STRIPPED_RES_HEADERS.has(key) || rawValue === undefined) continue
    if (stripCaching && (key === 'content-length' || key === 'content-encoding' || key === 'etag' || key === 'cache-control')) {
      continue
    }
    out[key] = rawValue
  }
  return out
}

function writeSocketRejection(socket, status) {
  try {
    if (!socket.destroyed) {
      const reason = http.STATUS_CODES[status] ?? 'Error'
      socket.end(`HTTP/1.1 ${status} ${reason}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
    }
  } catch { socket.destroy() }
}

function resolveWinOrigin(webServer, req) {
  try {
    if (typeof webServer?.getOrigin === 'function') return webServer.getOrigin()
  } catch { /* fall through */ }
  const proto = webServer?.protocol ?? 'http:'
  if (Number.isInteger(webServer?.port)) return `${proto}//127.0.0.1:${webServer.port}`
  if (typeof req?.headers?.host === 'string' && req.headers.host !== '') return `${proto}//${req.headers.host}`
  return 'http://127.0.0.1'
}

/**
 * Register the Windows-side same-origin reverse proxy for WSL Linux DSH Hosts.
 *
 * Serving the embedded Guest iframe from the Windows Host's own origin
 * (`dsh-app://app/plugin/dsh-workbench/wsl-bridge/guest/<distro>/` on Electron
 * Desktop, or `http://127.0.0.1:<winPort>/plugin/dsh-workbench/wsl-bridge/guest/<distro>/`
 * in browsers) avoids Chromium blocking `SameSite=Strict` cookies across
 * `dsh-app://` -> `http://127.0.0.1:<wslPort>` cross-site iframes while keeping
 * 100% of file IO, tools, git, and agent execution inside the WSL Linux Host.
 */
export function registerGuestProxy(ctx, { hostManager }) {
  const upgradeDisposers = new Map() // distro -> () => void
  const cookieRefreshes = new Map()

  async function refreshProxyTarget(distro, rejected) {
    if (typeof hostManager.ensureGuestCookie !== 'function') return null
    const current = await hostManager.getProxyTarget(distro)
    if (current === null || current.port !== rejected.port) return null
    if (current.authCookie && current.authCookie !== rejected.authCookie) return current

    let refresh = cookieRefreshes.get(distro)
    if (refresh?.port !== current.port) {
      const pending = hostManager.ensureGuestCookie(distro, { forceRefresh: true })
      refresh = { port: current.port, pending }
      cookieRefreshes.set(distro, refresh)
    }
    try {
      const freshCookie = await refresh.pending
      if (!freshCookie || freshCookie === rejected.authCookie) return null
      const latest = await hostManager.getProxyTarget(distro)
      return latest?.port === current.port ? { ...latest, authCookie: freshCookie } : null
    } finally {
      if (cookieRefreshes.get(distro) === refresh) cookieRefreshes.delete(distro)
    }
  }

  async function proxyHttpRequest(webServer, req, res, peer) {
    const admitted = admitProxyRequest(ctx, req, peer)
    if (!admitted.ok) {
      res.writeHead(admitted.status, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
      res.end(admitted.status === 401 ? 'unauthorized' : 'forbidden')
      return
    }

    let parsedUrl
    try {
      parsedUrl = new URL(req.url ?? '/', 'http://dsh.invalid')
    } catch {
      res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('bad request')
      return
    }

    const parsed = parseGuestProxyPath(parsedUrl.pathname)
    if (parsed === null) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('not found')
      return
    }

    if (!parsed.hasTrailingSlash) {
      res.writeHead(308, {
        location: `${GUEST_PROXY_PREFIX}/${parsed.encodedDistro}/${parsedUrl.search}`,
        'cache-control': 'no-store',
      })
      res.end()
      return
    }

    const target = await hostManager.getProxyTarget(parsed.distro)
    if (target === null) {
      res.writeHead(503, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
      res.end(`WSL Linux DSH Host for "${parsed.distro}" is not running.`)
      return
    }

    const method = req.method ?? 'GET'
    const canRetryOn401 = method === 'GET' || method === 'HEAD'
    const isIndexPath = method === 'GET' && (parsed.upstreamPath === '/' || parsed.upstreamPath === '/index.html')
    const isPatchableScriptPath = method === 'GET' && PATCHABLE_SCRIPT_PATH_RE.test(parsed.upstreamPath)
    const upstreamPathWithSearch = `${parsed.upstreamPath}${parsedUrl.search}`
    const proxyPrefix = buildGuestProxyPath(parsed.distro)
    const winOrigin = resolveWinOrigin(webServer, req)

    const forwardOnce = (currentTarget, allowRetry) => new Promise((resolveDone) => {
      let settled = false
      const done = () => {
        if (settled) return
        settled = true
        resolveDone()
      }

      const upstreamReq = http.request({
        hostname: '127.0.0.1',
        port: currentTarget.port,
        path: upstreamPathWithSearch,
        method,
        headers: buildUpstreamRequestHeaders(req.headers, currentTarget, {
          stripConditional: isIndexPath || isPatchableScriptPath,
        }),
      }, (upstreamRes) => {
        const status = upstreamRes.statusCode ?? 502

        // If the WSL Host rejected an expired/missing cookie on a safe read, refresh once and retry.
        if (status === 401 && allowRetry && typeof hostManager.ensureGuestCookie === 'function') {
          upstreamRes.resume()
          void refreshProxyTarget(parsed.distro, currentTarget)
            .then((freshTarget) => {
              if (freshTarget !== null) {
                return forwardOnce(freshTarget, false)
              }
              if (!res.headersSent) {
                res.writeHead(401, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
                res.end('WSL Linux DSH Host authentication failed; restart the WSL Host in Settings.')
              }
              return undefined
            })
            .catch(() => {
              if (!res.headersSent) {
                res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
                res.end('Failed to refresh WSL Linux DSH Host session.')
              }
            })
            .finally(done)
          return
        }

        const contentType = String(upstreamRes.headers['content-type'] ?? '').toLowerCase()
        const isIndexHtml = isIndexPath
          && status === 200
          && contentType.includes('text/html')
        const isPatchableScript = isPatchableScriptPath
          && status === 200
          && (contentType.includes('javascript') || contentType.includes('ecmascript'))

        if (isIndexHtml || isPatchableScript) {
          const chunks = []
          upstreamRes.on('data', (chunk) => chunks.push(chunk))
          upstreamRes.on('error', () => {
            if (!res.headersSent) {
              res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
              res.end('WSL Linux DSH Host response error.')
            } else {
              res.destroy()
            }
            done()
          })
          upstreamRes.on('end', () => {
            const rawText = Buffer.concat(chunks).toString('utf8')
            const patched = isIndexHtml
              ? patchGuestIndexHtml(rawText, { winOrigin, proxyPrefix })
              : patchGuestEntryScript(rawText)
            const buf = Buffer.from(patched, 'utf8')
            const headers = filterUpstreamResponseHeaders(upstreamRes.headers, { stripCaching: true })
            headers['cache-control'] = 'no-store'
            headers['content-length'] = String(buf.byteLength)
            if (!res.headersSent) {
              res.writeHead(200, headers)
              res.end(buf)
            }
            done()
          })
          return
        }

        const headers = filterUpstreamResponseHeaders(upstreamRes.headers)
        if (!res.headersSent) res.writeHead(status, headers)
        upstreamRes.pipe(res)
        upstreamRes.on('end', done)
        upstreamRes.on('error', () => {
          try { res.destroy() } catch { /* ignore */ }
          done()
        })
      })

      upstreamReq.on('error', () => {
        if (!res.headersSent) {
          res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
          res.end(`Failed to reach WSL Linux DSH Host for "${parsed.distro}".`)
        } else {
          try { res.destroy() } catch { /* ignore */ }
        }
        done()
      })

      res.on('close', () => {
        if (!res.writableEnded) {
          try { upstreamReq.destroy() } catch { /* ignore */ }
        }
      })

      if (method === 'GET' || method === 'HEAD') {
        upstreamReq.end()
      } else {
        req.pipe(upstreamReq)
      }
    })

    await forwardOnce(target, canRetryOn401)
  }

  async function proxyUpgradeRequest(distro, req, clientSocket, head, peer) {
    const admitted = admitProxyRequest(ctx, req, peer)
    if (!admitted.ok) {
      writeSocketRejection(clientSocket, admitted.status)
      return
    }

    const target = await hostManager.getProxyTarget(distro)
    if (target === null) {
      writeSocketRejection(clientSocket, 503)
      return
    }

    const search = new URL(req.url ?? '/', 'http://dsh.invalid').search
    const connect = (currentTarget, retryAuth) => {
      if (clientSocket.destroyed) return
      const headers = {
        host: `127.0.0.1:${currentTarget.port}`,
        origin: currentTarget.origin,
        'sec-fetch-site': 'same-origin',
        upgrade: 'websocket',
        connection: 'Upgrade',
      }
      if (currentTarget.authCookie) headers.cookie = currentTarget.authCookie
      for (const key of FORWARDED_WS_HEADERS) {
        const value = req.headers?.[key]
        if (typeof value === 'string' && value !== '') headers[key] = value
      }
      const handshake = http.request({
        hostname: '127.0.0.1',
        port: currentTarget.port,
        path: `${REMOTE_STREAM_MUX_PATH}${search}`,
        headers,
        agent: false,
        timeout: WS_HANDSHAKE_TIMEOUT_MS,
      })
      const cancelHandshake = () => handshake.destroy()
      clientSocket.once('close', cancelHandshake)
      handshake.once('close', () => clientSocket.off('close', cancelHandshake))
      handshake.once('timeout', cancelHandshake)
      handshake.once('error', () => writeSocketRejection(clientSocket, 502))
      handshake.once('response', (response) => {
        response.resume()
        const status = response.statusCode ?? 502
        if (status === 401 && retryAuth && !clientSocket.destroyed) {
          // A cached Guest cookie can expire while the prewarmed frame is idle.
          // Refresh before sending any handshake response or frame data to the browser.
          void refreshProxyTarget(distro, currentTarget).then((freshTarget) => {
            if (freshTarget === null) writeSocketRejection(clientSocket, status)
            else connect(freshTarget, false)
          }).catch(() => writeSocketRejection(clientSocket, 502))
        } else {
          writeSocketRejection(clientSocket, status >= 400 ? status : 502)
        }
      })
      handshake.once('upgrade', (response, upstream, upstreamHead) => {
        clientSocket.off('close', cancelHandshake)
        if (clientSocket.destroyed) {
          upstream.destroy()
          return
        }
        const cleanup = () => {
          upstream.destroy()
          clientSocket.destroy()
        }
        upstream.setTimeout(0)
        upstream.setNoDelay(true)
        clientSocket.setNoDelay?.(true)
        upstream.once('error', cleanup)
        clientSocket.once('error', cleanup)
        upstream.once('close', cleanup)
        clientSocket.once('close', cleanup)

        const lines = ['HTTP/1.1 101 Switching Protocols']
        for (let i = 0; i < response.rawHeaders.length; i += 2) {
          const name = response.rawHeaders[i]
          if (name.toLowerCase() !== 'set-cookie') lines.push(`${name}: ${response.rawHeaders[i + 1]}`)
        }
        clientSocket.write(`${lines.join('\r\n')}\r\n\r\n`)
        if (upstreamHead.length > 0) clientSocket.write(upstreamHead)
        if (head.length > 0) upstream.write(head)
        upstream.pipe(clientSocket)
        clientSocket.pipe(upstream)
      })
      handshake.end()
    }
    connect(target, true)
  }

  ctx.effect(() => {
    let activeWebServer = null
    let disposePrefix = null

    const clearAllUpgrades = () => {
      for (const dispose of upgradeDisposers.values()) {
        try { dispose() } catch { /* ignore */ }
      }
      upgradeDisposers.clear()
    }

    const syncUpgradeRoute = (distro, running) => {
      const existing = upgradeDisposers.get(distro)
      if (!running || activeWebServer === null || typeof activeWebServer.registerUpgrade !== 'function') {
        if (existing !== undefined) {
          upgradeDisposers.delete(distro)
          try { existing() } catch { /* ignore */ }
        }
        return
      }
      if (existing !== undefined) return
      const upgradePath = `${GUEST_PROXY_PREFIX}/${encodeURIComponent(distro)}${REMOTE_STREAM_MUX_PATH}`
      try {
        const dispose = activeWebServer.registerUpgrade({
          path: upgradePath,
          handler: (req, socket, head, peer) => proxyUpgradeRequest(distro, req, socket, head, peer),
        })
        upgradeDisposers.set(distro, dispose)
      } catch { /* ignore duplicate registration */ }
    }

    const attach = () => {
      const webServer = ctx.get('webServer')
      if (webServer === undefined) {
        if (disposePrefix !== null) {
          try { disposePrefix() } catch { /* ignore */ }
          disposePrefix = null
        }
        clearAllUpgrades()
        activeWebServer = null
        return
      }
      if (activeWebServer === webServer && disposePrefix !== null) return
      if (disposePrefix !== null) {
        try { disposePrefix() } catch { /* ignore */ }
        disposePrefix = null
      }
      clearAllUpgrades()
      activeWebServer = webServer
      disposePrefix = webServer.register({
        kind: 'prefix',
        path: GUEST_PROXY_PREFIX,
        handler: (req, res, peer) => proxyHttpRequest(webServer, req, res, peer),
      })
      if (hostManager.hostsByDistro instanceof Map) {
        for (const [distro, entry] of hostManager.hostsByDistro.entries()) {
          if (entry?.status === 'running') syncUpgradeRoute(distro, true)
        }
      }
    }

    const offHostChange = typeof hostManager.onHostChange === 'function'
      ? hostManager.onHostChange((distro, running) => syncUpgradeRoute(distro, running))
      : () => {}

    const onService = (name) => {
      if (name === 'webServer') attach()
    }

    attach()
    const offService = ctx.on('internal/service', onService)

    return () => {
      offHostChange()
      offService()
      clearAllUpgrades()
      if (disposePrefix !== null) {
        try { disposePrefix() } catch { /* ignore */ }
        disposePrefix = null
      }
      activeWebServer = null
    }
  }, 'dsh-workbench-wsl-bridge: guest reverse proxy')
}
