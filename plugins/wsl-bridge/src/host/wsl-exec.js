import { spawn } from 'node:child_process'
import http from 'node:http'
import net from 'node:net'
import { cleanOutput, decodeWslBuffer } from '../../../../shared/wsl.js'

/**
 * `@deepseek-ai/dsh` on npm requires Node.js >= 24.9.0: its installed `bin.js`
 * dispatches through `import.meta.main`, which Node 22 leaves undefined, so an
 * older runtime installs the CLI and then exits silently without serving.
 */
export function nodeSupportsDsh(text) {
  const match = /^v?(\d+)(?:\.(\d+))?/.exec(String(text ?? ''))
  if (match === null) return false
  const major = Number(match[1])
  const minor = Number(match[2] ?? 0)
  return major > 24 || (major === 24 && minor >= 9)
}

/** Run `wsl.exe` capturing stdout/stderr buffers with timeout. */
export function runWsl(args, { timeoutMs = 15_000, stdinText } = {}) {
  const cleanArgs = args.map((arg) => (typeof arg === 'string' ? arg.replace(/\r\n/g, '\n').replace(/\r/g, '\n') : arg))
  return new Promise((resolveWait) => {
    const stdoutChunks = []
    const stderrChunks = []
    let child
    try {
      child = spawn('wsl.exe', cleanArgs, {
        stdio: [stdinText === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'],
        windowsHide: true,
        env: { ...process.env, WSL_UTF8: '1' },
      })
    } catch (error) {
      resolveWait({ ok: false, code: -1, out: '', err: error instanceof Error ? error.message : String(error) })
      return
    }
    if (stdinText !== undefined && child.stdin !== null) {
      child.stdin.on('error', () => {})
      child.stdin.end(String(stdinText).replace(/\r\n/g, '\n').replace(/\r/g, '\n'), 'utf8')
    }
    let settled = false
    const timer = timeoutMs > 0
      ? setTimeout(() => {
        if (settled) return
        settled = true
        try { child.kill() } catch { /* ignore */ }
        resolveWait({
          ok: false,
          code: -2,
          out: cleanOutput(decodeWslBuffer(Buffer.concat(stdoutChunks))),
          err: `Timed out after ${Math.round(timeoutMs / 1000)}s`,
        })
      }, timeoutMs)
      : undefined
    if (timer !== undefined && typeof timer.unref === 'function') timer.unref()

    child.stdout.on('data', (chunk) => stdoutChunks.push(chunk))
    child.stderr.on('data', (chunk) => stderrChunks.push(chunk))
    child.on('error', (error) => {
      if (settled) return
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      resolveWait({ ok: false, code: -1, out: '', err: error.message })
    })
    child.on('close', (code) => {
      if (settled) return
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      resolveWait({
        ok: code === 0,
        code: code ?? -1,
        out: cleanOutput(decodeWslBuffer(Buffer.concat(stdoutChunks))),
        err: cleanOutput(decodeWslBuffer(Buffer.concat(stderrChunks))),
      })
    })
  })
}

/** Parse `wsl.exe -l -v` output into structured distro rows. */
export function parseDistroList(text) {
  const rows = []
  const lines = cleanOutput(text).split('\n')
  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    if (trimmed === '') continue
    const match = /^(\*)?\s*(.+?)\s{2,}(\S+)\s+(\d+)\s*$/.exec(trimmed)
    if (match === null) continue
    const isDefault = match[1] === '*'
    const name = match[2].trim()
    const state = match[3].trim()
    const version = Number(match[4])
    if (name === '' || !Number.isFinite(version)) continue
    rows.push({
      name,
      state,
      running: /^running$/i.test(state),
      version,
      isDefault,
    })
  }
  return rows
}

/** Pick an available IPv4 loopback port starting near `preferred`. */
export function findFreePort(preferred) {
  const tryPort = (port) => new Promise((resolvePort) => {
    const server = net.createServer()
    server.unref()
    server.on('error', () => resolvePort(null))
    server.listen(port, '127.0.0.1', () => {
      const addr = server.address()
      const bound = typeof addr === 'object' && addr !== null ? addr.port : null
      server.close(() => resolvePort(bound))
    })
  })
  return (async () => {
    if (Number.isInteger(preferred) && preferred >= 1024 && preferred <= 65535) {
      const exact = await tryPort(preferred)
      if (exact !== null) return exact
    }
    const ephemeral = await tryPort(0)
    if (ephemeral !== null) return ephemeral
    throw new Error('Could not allocate a free loopback port.')
  })()
}

/**
 * Extract the authenticated launch URL printed by `dsh --profile web`
 * (e.g. `dsh web: http://127.0.0.1:17820/?token=...`) from one line of output.
 */
export function extractAuthenticatedUrl(text, port) {
  if (typeof text !== 'string' || text === '') return null
  const clean = cleanOutput(text)
  const portPart = Number.isInteger(port) ? String(port) : '\\d+'
  const re = new RegExp(`https?://(?:127\\.0\\.0\\.1|localhost):${portPart}/?\\?[^\\s"'<>]*\\btoken=[A-Za-z0-9_-]+`, 'i')
  const match = re.exec(clean)
  return match ? match[0] : null
}

/** Check if an HTTP loopback URL responds (any non-network-error HTTP response). */
export function probeHttp(url, timeoutMs = 1500) {
  return new Promise((resolveWait) => {
    let settled = false
    const finish = (ok, status = 0) => {
      if (settled) return
      settled = true
      resolveWait({ ok, status })
    }
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      res.resume()
      finish(res.statusCode !== undefined && res.statusCode >= 200 && res.statusCode < 500, res.statusCode ?? 0)
    })
    req.on('timeout', () => { req.destroy(); finish(false, 0) })
    req.on('error', () => finish(false, 0))
  })
}

/**
 * Exchange a `dsh web` launch-token URL (`http://127.0.0.1:<port>/?token=...`)
 * for its signed `dsh-auth-*` browser session cookie server-side without
 * following the `303 Location: ./` redirect.
 */
export function exchangeLaunchCookie(authUrl, timeoutMs = 4000) {
  return new Promise((resolveWait) => {
    if (typeof authUrl !== 'string' || authUrl === '') {
      resolveWait({ ok: false, status: 0, cookie: null })
      return
    }
    let settled = false
    const finish = (result) => {
      if (settled) return
      settled = true
      resolveWait(result)
    }
    let req
    try {
      req = http.get(authUrl, { timeout: timeoutMs }, (res) => {
        res.resume()
        const rawSetCookie = res.headers['set-cookie']
        const entries = Array.isArray(rawSetCookie)
          ? rawSetCookie
          : (typeof rawSetCookie === 'string' ? [rawSetCookie] : [])
        let cookie = null
        for (const item of entries) {
          const end = item.indexOf(';')
          const pair = (end < 0 ? item : item.slice(0, end)).trim()
          if (pair !== '' && pair.includes('=')) {
            cookie = pair
            if (pair.startsWith('dsh-auth-')) break
          }
        }
        const status = res.statusCode ?? 0
        finish({ ok: (status === 303 || status === 302) && cookie !== null, status, cookie })
      })
    } catch {
      finish({ ok: false, status: 0, cookie: null })
      return
    }
    req.on('timeout', () => { req.destroy(); finish({ ok: false, status: 0, cookie: null }) })
    req.on('error', () => finish({ ok: false, status: 0, cookie: null }))
  })
}

/** Send an authenticated JSON POST to a running WSL Guest plugin endpoint. */
export function postLoopbackJson(port, path, payload, headers = {}, timeoutMs = 10_000) {
  return new Promise((resolveWait) => {
    const body = JSON.stringify(payload ?? {})
    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path,
      method: 'POST',
      timeout: timeoutMs,
      headers: {
        'content-type': 'application/json',
        'content-length': Buffer.byteLength(body),
        accept: 'application/json',
        ...headers,
      },
    }, (res) => {
      let raw = ''
      res.setEncoding('utf8')
      res.on('data', (chunk) => { raw += chunk })
      res.on('end', () => {
        try {
          resolveWait({ ok: res.statusCode === 200, status: res.statusCode ?? 0, body: JSON.parse(raw) })
        } catch {
          resolveWait({ ok: false, status: res.statusCode ?? 0, body: null, raw })
        }
      })
    })
    req.on('timeout', () => { req.destroy(); resolveWait({ ok: false, status: 0, body: null }) })
    req.on('error', () => resolveWait({ ok: false, status: 0, body: null }))
    req.end(body)
  })
}
