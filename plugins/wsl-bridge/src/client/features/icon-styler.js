import { bootInfo, getSharedState, storeListeners, STYLE_TAG_ID } from '../api.js'

export const WSL_PATH_RE = /^(?:\\\\|\/\/)wsl(?:\.localhost|\$)(?:\\|\/)([^\\/]+)/i

export function extractWslDistroFromPath(rawPath) {
  if (typeof rawPath !== 'string') return null
  const match = WSL_PATH_RE.exec(rawPath.trim())
  return match !== null ? match[1] : null
}

function fallbackColorForDistro(name) {
  const n = String(name ?? '').toLowerCase()
  if (n.includes('ubuntu')) return '#E95420'
  if (n.includes('debian')) return '#D70A53'
  if (n.includes('arch') || n.includes('manjaro')) return '#1793D1'
  if (n.includes('fedora')) return '#3C6EB4'
  if (n.includes('suse')) return '#73BA25'
  if (n.includes('claude')) return '#D97757'
  const palette = ['#10B981', '#14B8A6', '#0EA5E9', '#8B5CF6', '#F59E0B', '#EC4899']
  let hash = 0
  for (let i = 0; i < n.length; i += 1) hash = ((hash << 5) - hash + n.charCodeAt(i)) | 0
  return palette[Math.abs(hash) % palette.length]
}

export function colorForDistro(data, distro) {
  const settings = data?.settings
  if (settings?.iconColorMode === 'unified' && typeof settings.iconColor === 'string') {
    return settings.iconColor
  }
  const listed = (data?.distros ?? []).find((d) => d.name.toLowerCase() === String(distro).toLowerCase())
  if (typeof listed?.color === 'string') return listed.color
  const custom = settings?.distroColors?.[distro]
  if (typeof custom === 'string' && custom !== '') return custom
  if (data?.mode === 'guest' && typeof settings?.iconColor === 'string') return settings.iconColor
  return fallbackColorForDistro(distro)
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

  let wslByTitle = new Map()
  let wslByPath = new Map()

  const tintPickerMenuItems = () => {
    if (wslByPath.size === 0 && wslByTitle.size === 0) return
    const sharedState = getSharedState()
    const menuItems = document.querySelectorAll('[role="menuitem"], [role="option"]')
    for (const el of menuItems) {
      const titled = el.querySelector('[title]')
      const titleAttr = titled?.getAttribute('title') ?? el.getAttribute('title') ?? ''
      let hit = titleAttr !== '' ? wslByPath.get(titleAttr.toLowerCase()) : undefined
      if (hit === undefined && titleAttr !== '') {
        const distro = extractWslDistroFromPath(titleAttr)
        if (distro !== null) hit = { distro, color: colorForDistro(sharedState.data, distro) }
      }
      if (hit === undefined) {
        const text = (el.textContent ?? '').trim()
        if (text !== '' && wslByTitle.has(text)) hit = wslByTitle.get(text)
      }
      const svg = el.querySelector('svg')
      if (svg !== null) {
        if (hit !== undefined) {
          svg.style.color = hit.color
        } else if (svg.dataset.wslbTinted === '1') {
          svg.style.color = ''
          delete svg.dataset.wslbTinted
        }
        if (hit !== undefined) svg.dataset.wslbTinted = '1'
      }
    }
  }

  const rebuildStyles = () => {
    const data = getSharedState().data
    const isGuest = data?.mode === 'guest' || bootInfo.mode === 'guest'
    const guestDistro = data?.guestDistro ?? bootInfo.guestDistro ?? 'WSL'
    const showBadge = data?.settings?.showDistroBadge !== false
    const items = context?.workspaces?.list?.getSnapshot?.()?.items ?? []

    wslByTitle = new Map()
    wslByPath = new Map()

    const rules = []
    for (const ws of items) {
      const distro = isGuest ? guestDistro : extractWslDistroFromPath(ws.path)
      if (distro === null) continue
      const color = colorForDistro(data, distro)
      const rowKey = escapeCssAttr(`workspace:${ws.workspaceId}`)
      wslByPath.set(String(ws.path).toLowerCase(), { distro, color })
      if (typeof ws.title === 'string' && ws.title !== '') {
        wslByTitle.set(ws.title, { distro, color })
      }
      rules.push(
        `div[data-row-key="${rowKey}"] > span:first-child { color: color-mix(in srgb, ${color} 82%, var(--dsw-alias-label-secondary)) !important; }`,
        `div[data-row-key="${rowKey}"] > span:first-child[class*="folderActive"] { color: ${color} !important; }`,
      )
      if (showBadge) {
        rules.push(
          `div[data-row-key="${rowKey}"] [class*="title"]::after {`
          + ` content: "${escapeCssContent(distro)}";`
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
    tintPickerMenuItems()
  }

  let rafId = 0
  const scheduleTint = () => {
    if (rafId !== 0) return
    rafId = requestAnimationFrame(() => {
      rafId = 0
      tintPickerMenuItems()
    })
  }

  const observer = new MutationObserver(scheduleTint)
  observer.observe(document.body, { childList: true, subtree: true })

  const unsubWorkspaces = context?.workspaces?.list?.subscribe?.(rebuildStyles)
  storeListeners.add(rebuildStyles)
  rebuildStyles()

  return () => {
    observer.disconnect()
    if (rafId !== 0) cancelAnimationFrame(rafId)
    storeListeners.delete(rebuildStyles)
    if (typeof unsubWorkspaces === 'function') unsubWorkspaces()
    if (styleEl.parentNode !== null) styleEl.parentNode.removeChild(styleEl)
  }
}
