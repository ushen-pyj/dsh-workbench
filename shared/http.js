/** Send a UTF-8 JSON response with no-store caching. */
export function jsonResponse(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

/** Read a UTF-8 request body up to `maxBytes`. */
export function readBody(req, maxBytes = 64_000) {
  return new Promise((resolveWait, reject) => {
    let raw = ''
    req.setEncoding('utf8')
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > maxBytes) {
        reject(new Error('request body too large'))
        req.destroy()
      }
    })
    req.on('end', () => resolveWait(raw))
    req.on('error', reject)
  })
}

/**
 * Create a loopback request guard: GET is always open; writes need either the
 * injected nonce header, an optional custom check (e.g. WSL guest token), or a
 * matching same-origin `Origin` header from `ctx.get('webServer')`.
 */
export function createRequestAllowed({ ctx, headerName, nonce, extraCheck = null }) {
  return function requestAllowed(req) {
    if (req.method === 'GET') return true
    if (typeof extraCheck === 'function' && extraCheck(req) === true) return true
    const header = req.headers[headerName]
    if (typeof header === 'string' && header === nonce) return true
    const origin = req.headers.origin
    if (typeof origin !== 'string') return false
    try {
      const webServer = ctx.get('webServer')
      return webServer !== undefined && origin === webServer.getOrigin()
    } catch {
      return false
    }
  }
}
