export const EMBED_STYLE_TAG_ID = 'dsh-workbench-remote-ssh-embed'
export const MSG_SOURCE_CONTROLLER = 'dsh-workbench-ssh-controller'
export const MSG_SOURCE_GUEST = 'dsh-workbench-ssh-guest'

export function isLoopbackOrigin(origin) {
  if (typeof origin !== 'string') return false
  return /^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/i.test(origin)
}

/** Origins trusted for controller <-> Guest iframe postMessage (loopback web + Electron desktop `dsh-app://app`). */
export function isTrustedEmbedOrigin(origin) {
  if (typeof origin !== 'string') return false
  return isLoopbackOrigin(origin) || origin === 'dsh-app://app'
}

export function workspaceKey(hostId, path) {
  const norm = String(path ?? '').trim().replace(/\\/g, '/').replace(/\/+$/, '') || '/'
  return `${hostId}::${norm}`
}

/**
 * Build the Guest iframe URL from either a same-origin reverse-proxy mount path
 * (`/plugin/dsh-workbench/remote-ssh/guest/<hostId>/`) or a direct loopback URL.
 *
 * Embed hints (`sshb_embed`, `sshb_parent_origin`, `sshb_workspace`, etc.) live
 * in the URL fragment (`#...`) so they survive `303 Location: ./` auth redirects.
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
  hashParams.set('sshb_embed', '1')
  if (typeof parentOrigin === 'string' && parentOrigin !== '' && parentOrigin !== 'null') {
    hashParams.set('sshb_parent_origin', parentOrigin)
  }
  if (typeof workspaceId === 'string' && workspaceId !== '') hashParams.set('sshb_workspace', workspaceId)
  if (typeof path === 'string' && path !== '') hashParams.set('sshb_path', path)
  if (typeof sessionId === 'string' && sessionId !== '') hashParams.set('sshb_session', sessionId)
  if (typeof theme === 'string' && theme !== '') hashParams.set('sshb_theme', theme)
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
