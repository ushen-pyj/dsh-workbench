/**
 * Create a same-origin HTTP JSON client with automatic CSRF nonce refresh
 * against a Host plugin route.
 */
export function createNonceTransport({
  routePath,
  headerName,
  bootGlobal,
  strictOk = false,
  onBody = null,
}) {
  const bootInfo = (() => {
    const raw = globalThis[bootGlobal]
    return raw !== null && typeof raw === 'object' ? raw : {}
  })()

  let requestNonce = typeof bootInfo.nonce === 'string' ? bootInfo.nonce : null

  function resolveEndpointUrl() {
    if (
      typeof routePath === 'string'
      && routePath.startsWith('/')
      && typeof document !== 'undefined'
      && typeof document?.baseURI === 'string'
      && document.baseURI !== ''
    ) {
      try {
        return new URL(routePath.replace(/^\/+/, ''), document.baseURI).href
      } catch { /* fall back to literal routePath */ }
    }
    return routePath
  }

  async function send(method, payload, nonce) {
    const headers = { [headerName]: nonce ?? '', accept: 'application/json' }
    if (method === 'POST') headers['content-type'] = 'application/json'
    return fetch(resolveEndpointUrl(), {
      method,
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
      body: method === 'POST' ? JSON.stringify(payload ?? {}) : undefined,
    })
  }

  async function request(method, payload) {
    let response = await send(method, payload, requestNonce)
    if (response.status === 403 && method === 'POST') {
      const probe = await send('GET', undefined, requestNonce)
      const probeBody = await probe.json().catch(() => null)
      if (typeof probeBody?.nonce === 'string') {
        requestNonce = probeBody.nonce
        response = await send(method, payload, requestNonce)
      }
    }
    if (strictOk && response.status === 403) {
      const error = new Error('forbidden')
      error.code = 'forbidden'
      throw error
    }
    const body = await response.json().catch(() => null)
    if (typeof body?.nonce === 'string') requestNonce = body.nonce
    const failed = strictOk
      ? body === null || body.ok !== true
      : !response.ok || body === null || body.ok === false
    if (failed) {
      const error = new Error(body?.error ?? `HTTP ${response.status}`)
      if (strictOk) error.code = 'refused'
      throw error
    }
    if (typeof onBody === 'function') onBody(body)
    return body
  }

  return { bootInfo, send, request }
}
