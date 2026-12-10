export const EMBED_STYLE_TAG_ID = 'dsh-workbench-wsl-bridge-embed'
export const MSG_SOURCE_CONTROLLER = 'dsh-workbench-wsl-controller'
export const MSG_SOURCE_GUEST = 'dsh-workbench-wsl-guest'

export function isLoopbackOrigin(origin) {
  if (typeof origin !== 'string') return false
  return /^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/i.test(origin)
}

/** Origins trusted for controller <-> Guest iframe postMessage (loopback web + Electron desktop `dsh-app://app`). */
export function isTrustedEmbedOrigin(origin) {
  if (typeof origin !== 'string') return false
  return isLoopbackOrigin(origin) || origin === 'dsh-app://app'
}

export function workspaceKey(distro, path) {
  const norm = String(path ?? '').trim().replace(/\\/g, '/').replace(/\/+$/, '') || '/'
  return `${distro}::${norm}`
}

/**
 * Build the Guest iframe URL from either a same-origin reverse-proxy mount path
 * (`/plugin/dsh-workbench/wsl-bridge/guest/<distro>/`) or a direct loopback
 * launch-token URL (`http://127.0.0.1:<port>/?token=...`).
 *
 * Embed hints (`wslb_embed`, `wslb_parent_origin`, `wslb_workspace`, etc.) are
 * placed in the URL fragment (`#...`) so they never interfere with query-based
 * `BrowserAuth` redirects and survive `303 Location: ./`.
 */
export function buildEmbedUrl(baseUrl, {
  workspaceId,
  path,
  sessionId,
  theme,
  parentOrigin,
  parentHostname,
} = {}) {
  const hashParams = new URLSearchParams()
  hashParams.set('wslb_embed', '1')
  if (typeof parentOrigin === 'string' && parentOrigin !== '' && parentOrigin !== 'null') {
    hashParams.set('wslb_parent_origin', parentOrigin)
  }
  if (typeof workspaceId === 'string' && workspaceId !== '') hashParams.set('wslb_workspace', workspaceId)
  if (typeof path === 'string' && path !== '') hashParams.set('wslb_path', path)
  if (typeof sessionId === 'string' && sessionId !== '') hashParams.set('wslb_session', sessionId)
  if (typeof theme === 'string' && theme !== '') hashParams.set('wslb_theme', theme)
  const hash = hashParams.toString()

  if (typeof baseUrl === 'string' && baseUrl.startsWith('/')) {
    const cleanBase = baseUrl.split('#', 1)[0]
    return `${cleanBase}#${hash}`
  }

  try {
    const url = new URL(baseUrl)
    if (parentHostname === 'localhost' && url.hostname === '127.0.0.1') {
      url.hostname = 'localhost'
    }
    url.hash = hash
    return url.toString()
  } catch {
    return `${baseUrl}#${hash}`
  }
}
