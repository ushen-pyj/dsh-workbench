import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { buildSshArgs, parseSshConfig } from '../../../../shared/ssh.js'
import { cleanOutput } from '../../../../shared/wsl.js'

/**
 * `@deepseek-ai/dsh` on npm requires Node.js >= 24.9.0: its installed `bin.js`
 * dispatches through `import.meta.main`, which older Node runtimes leave undefined.
 */
export function nodeSupportsDsh(text) {
  const match = /^v?(\d+)(?:\.(\d+))?/.exec(String(text ?? ''))
  if (match === null) return false
  const major = Number(match[1])
  const minor = Number(match[2] ?? 0)
  return major > 24 || (major === 24 && minor >= 9)
}

/** Load OpenSSH hosts discovered from `~/.ssh/config` (including `Include` directives). */
export function loadSshConfigHosts(configPath = join(homedir(), '.ssh', 'config')) {
  if (!existsSync(configPath)) return []
  try {
    const content = readFileSync(configPath, 'utf8')
    return parseSshConfig(content, { baseDir: dirname(configPath) })
  } catch {
    return []
  }
}

/** Produce a clear diagnostic message when non-interactive SSH fails. */
export function formatSshError(stderr, code) {
  const clean = cleanOutput(stderr).trim()
  if (/permission denied/i.test(clean)) {
    return `${clean}\n(Tip: configure SSH key auth / ssh-agent for passwordless login)`
  }
  if (/host key verification failed/i.test(clean)) {
    return `${clean}\n(Tip: verify the remote host key in ~/.ssh/known_hosts or adjust StrictHostKeyChecking in Remote SSH settings)`
  }
  if (clean !== '') return clean
  return `SSH exited with code ${code}`
}

/**
 * Run a one-shot remote command via OpenSSH capturing stdout/stderr safely.
 * Supports passing UTF-8 `stdinText` or binary `stdinBuffer` (e.g. `.tar.gz`).
 */
export function runSsh(hostSpec, remoteCommand, {
  sshBinary = 'ssh',
  strictHostKeyChecking = 'accept-new',
  connectTimeout = 15,
  timeoutMs = 20_000,
  stdinText,
  stdinBuffer,
} = {}) {
  const sshArgs = [
    ...buildSshArgs(hostSpec, {
      strictHostKeyChecking,
      connectTimeout,
      batchMode: true,
    }),
    remoteCommand,
  ]

  return new Promise((resolveWait) => {
    const stdoutChunks = []
    const stderrChunks = []
    const hasStdin = stdinText !== undefined || stdinBuffer !== undefined
    let child
    try {
      child = spawn(sshBinary || 'ssh', sshArgs, {
        stdio: [hasStdin ? 'pipe' : 'ignore', 'pipe', 'pipe'],
        windowsHide: true,
      })
    } catch (error) {
      resolveWait({ ok: false, code: -1, out: '', err: error instanceof Error ? error.message : String(error) })
      return
    }

    if (hasStdin && child.stdin !== null) {
      child.stdin.on('error', () => {})
      if (stdinBuffer !== undefined) {
        child.stdin.end(stdinBuffer)
      } else {
        child.stdin.end(String(stdinText).replace(/\r\n/g, '\n').replace(/\r/g, '\n'), 'utf8')
      }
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
          out: cleanOutput(Buffer.concat(stdoutChunks).toString('utf8')),
          err: `SSH command timed out after ${Math.round(timeoutMs / 1000)}s`,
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
      const out = cleanOutput(Buffer.concat(stdoutChunks).toString('utf8'))
      const rawErr = cleanOutput(Buffer.concat(stderrChunks).toString('utf8'))
      resolveWait({
        ok: code === 0,
        code: code ?? -1,
        out,
        err: code === 0 ? rawErr : formatSshError(rawErr, code ?? -1),
      })
    })
  })
}

/** Pick an available local IPv4 loopback port starting near `preferred`. */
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
 * (e.g. `dsh web: http://127.0.0.1:17920/?token=...`) from one line of output.
 */
export function extractAuthenticatedUrl(text, port) {
  if (typeof text !== 'string' || text === '') return null
  const clean = cleanOutput(text)
  const portPart = Number.isInteger(port) ? String(port) : '\\d+'
  const re = new RegExp(`https?://(?:127\\.0\\.0\\.1|localhost):${portPart}/?\\?[^\\s"'<>]*\\btoken=[A-Za-z0-9_-]+`, 'i')
  const match = re.exec(clean)
  return match ? match[0] : null
}

/** Rewrite the port of a loopback URL (e.g., remote DSH port -> local SSH tunnel port). */
export function rewriteUrlPort(rawUrl, targetPort) {
  if (typeof rawUrl !== 'string' || rawUrl === '' || !Number.isInteger(targetPort)) return rawUrl
  try {
    const parsed = new URL(rawUrl)
    parsed.hostname = '127.0.0.1'
    parsed.port = String(targetPort)
    return parsed.toString()
  } catch {
    return rawUrl
  }
}

/** Check if an HTTP loopback URL responds (any non-network-error HTTP response). */
export function probeHttp(url, timeoutMs = 1500, hostHeader = null) {
  return new Promise((resolveWait) => {
    let settled = false
    const finish = (ok, status = 0) => {
      if (settled) return
      settled = true
      resolveWait({ ok, status })
    }
    let parsed
    try {
      parsed = new URL(url)
    } catch {
      finish(false, 0)
      return
    }
    const headers = {}
    if (typeof hostHeader === 'string' && hostHeader !== '') headers.host = hostHeader
    const req = http.get({
      hostname: parsed.hostname,
      port: parsed.port,
      path: `${parsed.pathname}${parsed.search}`,
      headers,
      timeout: timeoutMs,
    }, (res) => {
      res.resume()
      finish(res.statusCode !== undefined && res.statusCode >= 200 && res.statusCode < 500, res.statusCode ?? 0)
    })
    req.on('timeout', () => { req.destroy(); finish(false, 0) })
    req.on('error', () => finish(false, 0))
  })
}

/**
 * Exchange a `dsh web` launch-token URL for its signed `dsh-auth-*` browser
 * session cookie server-side without following the `303 Location: ./` redirect.
 * Supports passing `remotePort` so the HTTP `Host` header matches the remote DSH
 * server when accessed through an SSH local port forward (`localPort -> remotePort`).
 */
export function exchangeLaunchCookie(authUrl, timeoutMs = 4000, { remotePort = null } = {}) {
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
    let parsed
    try {
      parsed = new URL(authUrl)
    } catch {
      finish({ ok: false, status: 0, cookie: null })
      return
    }
    const headers = {}
    if (Number.isInteger(remotePort)) {
      headers.host = `127.0.0.1:${remotePort}`
    }
    let req
    try {
      req = http.get({
        hostname: parsed.hostname,
        port: parsed.port,
        path: `${parsed.pathname}${parsed.search}`,
        headers,
        timeout: timeoutMs,
      }, (res) => {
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

/** Send an authenticated JSON POST to a running Remote SSH Guest plugin endpoint through the SSH tunnel. */
export function postLoopbackJson(localPort, path, payload, headers = {}, timeoutMs = 10_000, { remotePort = null } = {}) {
  return new Promise((resolveWait) => {
    const body = JSON.stringify(payload ?? {})
    const reqHeaders = {
      'content-type': 'application/json',
      'content-length': Buffer.byteLength(body),
      accept: 'application/json',
      ...headers,
    }
    if (Number.isInteger(remotePort)) {
      reqHeaders.host = `127.0.0.1:${remotePort}`
    }
    const req = http.request({
      hostname: '127.0.0.1',
      port: localPort,
      path,
      method: 'POST',
      timeout: timeoutMs,
      headers: reqHeaders,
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
