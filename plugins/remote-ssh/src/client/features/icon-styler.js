import { bootInfo, getSharedState, storeListeners, STYLE_TAG_ID } from '../api.js'

function fallbackColorForHost(hostId) {
  const n = String(hostId ?? '').toLowerCase()
  const palette = ['#0EA5E9', '#6366F1', '#14B8A6', '#8B5CF6', '#F59E0B', '#EC4899', '#10B981', '#06B6D4']
  let hash = 0
  for (let i = 0; i < n.length; i += 1) hash = ((hash << 5) - hash + n.charCodeAt(i)) | 0
  return palette[Math.abs(hash) % palette.length]
}

export function colorForHost(data, hostId) {
  const settings = data?.settings
  if (settings?.iconColorMode === 'unified' && typeof settings.iconColor === 'string') {
    return settings.iconColor
  }
  const listed = (data?.hosts ?? []).find((h) => h.id.toLowerCase() === String(hostId).toLowerCase())
  if (typeof listed?.color === 'string') return listed.color
  const custom = settings?.hostColors?.[hostId]
  if (typeof custom === 'string' && custom !== '') return custom
  if (data?.mode === 'guest' && typeof settings?.iconColor === 'string') return settings.iconColor
  return fallbackColorForHost(hostId)
}

function escapeCssAttr(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

function escapeCssContent(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

export function installWorkspaceIconStyler(context) {
  let styleEl = document.getElementById(STYLE_TAG_ID)
  if (styleEl === null) {
    styleEl = document.createElement('style')
    styleEl.id = STYLE_TAG_ID
    document.head.appendChild(styleEl)
  }

  const rebuildStyles = () => {
    const data = getSharedState().data
    const isGuest = data?.mode === 'guest' || bootInfo.mode === 'guest'
    if (!isGuest) {
      styleEl.textContent = ''
      return
    }
    const guestHost = data?.guestHost ?? bootInfo.guestHost ?? 'SSH'
    const guestLabel = data?.guestHostLabel ?? bootInfo.guestHostLabel ?? guestHost
    const showBadge = data?.settings?.showHostBadge !== false
    const items = context?.workspaces?.list?.getSnapshot?.()?.items ?? []
    const color = colorForHost(data, guestHost)

    const rules = []
    for (const ws of items) {
      const rowKey = escapeCssAttr(`workspace:${ws.workspaceId}`)
      rules.push(
        `div[data-row-key="${rowKey}"] > span:first-child { color: color-mix(in srgb, ${color} 82%, var(--dsw-alias-label-secondary)) !important; }`,
        `div[data-row-key="${rowKey}"] > span:first-child[class*="folderActive"] { color: ${color} !important; }`,
      )
      if (showBadge) {
        rules.push(
          `div[data-row-key="${rowKey}"] [class*="title"]::after {`
          + ` content: "${escapeCssContent(guestLabel)}";`
          + ` margin-left: 6px; padding: 0 5px; border-radius: 999px;`
          + ` font-size: 10.5px; font-weight: 500; line-height: 15px;`
          + ` display: inline-flex; align-items: center; vertical-align: 1px;`
          + ` color: ${color};`
          + ` background: color-mix(in srgb, ${color} 14%, transparent);`
          + ` border: 1px solid color-mix(in srgb, ${color} 32%, transparent);`
          + ` }`,
        )
      }
    }
    styleEl.textContent = rules.join('\n')
  }

  const unsubWorkspaces = context?.workspaces?.list?.subscribe?.(rebuildStyles)
  storeListeners.add(rebuildStyles)
  rebuildStyles()

  return () => {
    storeListeners.delete(rebuildStyles)
    if (typeof unsubWorkspaces === 'function') unsubWorkspaces()
    if (styleEl.parentNode !== null) styleEl.parentNode.removeChild(styleEl)
  }
}
