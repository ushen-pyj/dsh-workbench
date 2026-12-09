import { React, ReactDOM, h } from '../../../../../shared/client/react.js'
import { ensureBridgeStateLoaded, refreshQuotaForRoute, useQuotaStore } from '../stores/quota.js'
import { useSessionModelSelection } from './codex-fast.js'

export const QUOTA_SCOPES = {
  'Gemini Models': 'scopeGemini',
  'Claude and GPT models': 'scopeClaude',
}

export function scopeLabel(scope, t) {
  const key = QUOTA_SCOPES[scope]
  if (key !== undefined) return t(key)
  if (/gemini/i.test(scope)) return t('scopeGemini')
  if (/claude/i.test(scope)) return t('scopeClaude')
  return scope
}

/** Which limit a row describes, independent of the CLI's exact wording. */
export function quotaKind(label) {
  if (/five|5[\s-]*hour/i.test(label)) return 'fiveHour'
  if (/daily|24[\s-]*hour|\b1[\s-]*day\b/i.test(label)) return 'daily'
  if (/week|7[\s-]*day/i.test(label)) return 'weekly'
  if (/month|(?:28|29|30|31)[\s-]*day/i.test(label)) return 'monthly'
  return 'generic'
}

const QUOTA_KIND_ORDER = { fiveHour: 1, daily: 2, weekly: 3, monthly: 4, generic: 5 }

export function sortQuotaRows(rows) {
  return [...rows].sort((a, b) => {
    const oa = QUOTA_KIND_ORDER[quotaKind(a.label)] ?? 9
    const ob = QUOTA_KIND_ORDER[quotaKind(b.label)] ?? 9
    return oa - ob
  })
}

export function quotaLabel(row, t) {
  if (typeof row.label !== 'string' || row.label.trim() === '') return t('limitGeneric')
  const kind = quotaKind(row.label)
  if (kind === 'fiveHour') return t('limitFiveHour')
  if (kind === 'daily') return t('limitDaily')
  if (kind === 'weekly') return t('limitWeekly')
  if (kind === 'monthly') return t('limitMonthly')
  return row.label
}

export function quotaShortTag(row, t) {
  const kind = quotaKind(row.label ?? '')
  if (kind === 'fiveHour') return t('quotaShortFiveHour')
  if (kind === 'daily') return t('quotaShortDaily')
  if (kind === 'weekly') return t('quotaShortWeekly')
  if (kind === 'monthly') return t('quotaShortMonthly')
  const raw = typeof row.label === 'string' ? row.label.trim() : ''
  const hourMatch = /^(\d+)[\s-]*hour/i.exec(raw)
  if (hourMatch !== null) return `${hourMatch[1]}h`
  const dayMatch = /^(\d+)[\s-]*day/i.exec(raw)
  if (dayMatch !== null) return `${dayMatch[1]}d`
  return t('quotaShortGeneric')
}

export function quotaTone(percent) {
  if (percent <= 10) return 'error'
  if (percent <= 25) return 'warn'
  return 'ok'
}

export function quotaStrokeColor(percent) {
  const tone = quotaTone(percent)
  if (tone === 'error') return 'var(--dsw-alias-state-error-primary)'
  if (tone === 'warn') return 'var(--dsw-alias-state-warn-primary)'
  return 'var(--dsw-alias-state-success-primary)'
}

/** Pick the quota scope relevant to the currently selected model when a CLI reports multiple buckets. */
export function selectQuotaScopeForModel(quota, modelId) {
  if (!Array.isArray(quota) || quota.length === 0) {
    return { scope: null, rows: [], multiScope: false }
  }
  const groups = quotaGroups(quota)
  if (groups.length === 0) return { scope: null, rows: [], multiScope: false }
  if (groups.length === 1) {
    return { scope: groups[0].scope, rows: sortQuotaRows(groups[0].rows), multiScope: false }
  }
  const id = String(modelId ?? '').trim().toLowerCase()
  let matched = null
  if (id !== '') {
    matched = groups.find((g) => {
      const s = String(g.scope ?? '').trim().toLowerCase()
      return s !== '' && (s === id || id.includes(s) || s.includes(id))
    }) ?? null
    if (matched === null && /gemini|orchestrator/i.test(id)) {
      matched = groups.find((g) => /gemini/i.test(String(g.scope ?? ''))) ?? null
    }
    if (matched === null && /claude/i.test(id)) {
      matched = groups.find((g) => /claude/i.test(String(g.scope ?? ''))) ?? null
    }
    if (matched === null && /(?:^|[-_\s])gpt(?:[-_\s\d]|$)|openai/i.test(id)) {
      matched = groups.find((g) => /\bgpt\b/i.test(String(g.scope ?? ''))) ?? null
    }
  }
  if (matched === null) {
    matched = groups.find((g) => String(g.scope ?? '').trim().toLowerCase() === 'codex') ?? groups[0]
  }
  return { scope: matched.scope, rows: sortQuotaRows(matched.rows), multiScope: true }
}

/** Format an exact local clock/date string for the next quota reset. */
export function formatResetClock(resetAtIso, now, t) {
  if (typeof resetAtIso !== 'string' || resetAtIso === '') return null
  const ts = Date.parse(resetAtIso)
  if (!Number.isFinite(ts)) return null
  const date = new Date(ts)
  const nowDate = new Date(now)
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  const hm = `${hh}:${mm}`
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const dayDiff = Math.round((startOfDay(date) - startOfDay(nowDate)) / 86_400_000)
  if (dayDiff === 0) return t('quotaToday', { time: hm })
  if (dayDiff === 1) return t('quotaTomorrow', { time: hm })
  try {
    const isZh = t('quotaShortWeekly') === '周'
    const opts = date.getFullYear() === nowDate.getFullYear()
      ? { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }
      : { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }
    return new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-US', opts).format(date)
  } catch {
    return `${date.getMonth() + 1}/${date.getDate()} ${hm}`
  }
}

/** Whole-unit countdown for one quota reset, in the reader's own words. */
export function formatRemaining(milliseconds, t) {
  const totalMinutes = Math.max(0, Math.round(milliseconds / 60_000))
  if (totalMinutes < 1) return t('lessThanMinute')
  const days = Math.floor(totalMinutes / 1440)
  const hours = Math.floor((totalMinutes % 1440) / 60)
  const minutes = totalMinutes % 60
  const parts = []
  if (days > 0) parts.push(t('unitDay', { n: days }))
  if (hours > 0) parts.push(t('unitHour', { n: hours }))
  if (days === 0 && minutes > 0) parts.push(t('unitMinute', { n: minutes }))
  return parts.join(t('unitSeparator'))
}

export function quotaDetail(row, t, now) {
  if (row.resetAt === null) return t('quotaUnlimited')
  const resetAt = Date.parse(row.resetAt)
  if (!Number.isFinite(resetAt)) return t('quotaUnknown')
  if (resetAt <= now - 60_000) return t('quotaResetSoon')
  const time = formatRemaining(resetAt - now, t)
  if (row.percent >= 100) return t('quotaUnusedReset', { time })
  if (row.percent <= 0) return t('quotaExhausted', { time })
  const kind = quotaKind(row.label)
  const key = kind === 'fiveHour'
    ? 'usedFiveHour'
    : kind === 'daily'
      ? 'usedDaily'
      : kind === 'weekly'
        ? 'usedWeekly'
        : kind === 'monthly'
          ? 'usedMonthly'
          : 'usedGeneric'
  return t(key, { time })
}

/** Display name for one advertised model. */
export function modelName(model) {
  return typeof model.name === 'string' && model.name !== '' ? model.name : model.id
}

export function QuotaRing({ percent }) {
  const radius = 14
  const circumference = 2 * Math.PI * radius
  const filled = Math.max(0, Math.min(100, percent)) / 100 * circumference
  const tone = quotaStrokeColor(percent)
  return h('svg', { className: 'clib-ring', width: 36, height: 36, viewBox: '0 0 36 36', 'aria-hidden': true }, [
    h('circle', {
      key: 'track',
      cx: 18, cy: 18, r: radius, fill: 'none',
      stroke: 'var(--dsw-alias-border-l2)', strokeWidth: 3.5,
    }),
    h('circle', {
      key: 'value',
      cx: 18, cy: 18, r: radius, fill: 'none',
      stroke: tone, strokeWidth: 3.5, strokeLinecap: 'round',
      strokeDasharray: `${filled} ${circumference}`,
      transform: 'rotate(-90 18 18)',
    }),
  ])
}

export function MiniQuotaRing({ percent, size = 16 }) {
  const center = size / 2
  const strokeWidth = 2.1
  const radius = center - strokeWidth / 2 - 0.5
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0))
  const filled = (clamped / 100) * circumference
  const tone = quotaStrokeColor(clamped)
  return h('svg', {
    className: 'clib-quota-mini-ring',
    width: size,
    height: size,
    viewBox: `0 0 ${size} ${size}`,
    'aria-hidden': true,
    focusable: 'false',
  }, [
    h('circle', {
      key: 'track',
      cx: center,
      cy: center,
      r: radius,
      fill: 'none',
      stroke: 'var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.3))',
      strokeWidth,
    }),
    clamped > 0
      ? h('circle', {
        key: 'value',
        className: 'clib-quota-mini-arc',
        cx: center,
        cy: center,
        r: radius,
        fill: 'none',
        stroke: tone,
        strokeWidth,
        strokeLinecap: 'round',
        strokeDasharray: `${filled} ${circumference}`,
        transform: `rotate(-90 ${center} ${center})`,
      })
      : null,
  ])
}

export function QuotaTooltipPortal({ anchorRect, row, scope, multiScope, refreshing, now, t }) {
  const tipRef = React.useRef(null)
  const [pos, setPos] = React.useState(null)

  React.useLayoutEffect(() => {
    if (anchorRect === null || tipRef.current === null) return
    const tipRect = tipRef.current.getBoundingClientRect()
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768
    const pad = 10
    const gap = 8
    const idealLeft = anchorRect.left + anchorRect.width / 2 - tipRect.width / 2
    const left = Math.max(pad, Math.min(vw - tipRect.width - pad, idealLeft))
    const aboveTop = anchorRect.top - tipRect.height - gap
    const top = aboveTop >= pad ? aboveTop : Math.min(vh - tipRect.height - pad, anchorRect.bottom + gap)
    setPos({ left: Math.round(left), top: Math.round(top) })
  }, [anchorRect, row, refreshing, now])

  if (anchorRect === null || ReactDOM === null || typeof ReactDOM.createPortal !== 'function' || typeof document === 'undefined' || !document.body) {
    return null
  }

  const pct = Math.round(row.percent)
  const tone = quotaTone(row.percent)
  const clock = formatResetClock(row.resetAt, now, t)
  const detail = quotaDetail(row, t, now)
  const style = pos !== null
    ? { left: `${pos.left}px`, top: `${pos.top}px`, opacity: 1 }
    : { left: `${Math.round(anchorRect.left)}px`, top: `${Math.max(10, Math.round(anchorRect.top - 80))}px`, opacity: 0 }

  return ReactDOM.createPortal(
    h('div', {
      ref: tipRef,
      role: 'tooltip',
      className: 'clib-quota-tip',
      style,
    }, [
      h('div', { className: 'clib-quota-tip-head', key: 'head' }, [
        h('span', { className: 'clib-quota-tip-title', key: 'title' }, quotaLabel(row, t)),
        h('span', { className: 'clib-quota-tip-pct', 'data-tone': tone, key: 'pct' }, `${pct}%`),
      ]),
      multiScope && typeof scope === 'string' && scope !== ''
        ? h('div', { className: 'clib-quota-tip-scope', key: 'scope' }, scopeLabel(scope, t))
        : null,
      h('div', { className: 'clib-quota-tip-detail', key: 'detail' }, detail),
      clock !== null
        ? h('div', { className: 'clib-quota-tip-next', key: 'next' }, t('quotaNextRefresh', { time: clock }))
        : null,
      h('div', { className: 'clib-quota-tip-foot', key: 'foot' }, refreshing ? t('quotaRefreshing') : t('quotaClickToRefresh')),
    ]),
    document.body,
  )
}

export function ComposerQuotaButton({ sessionId, subscribeModelDir, getDirectory, useProjection, useSession, useSessions, t }) {
  const quotaState = useQuotaStore()
  const selection = useSessionModelSelection(sessionId, subscribeModelDir, getDirectory, useProjection)
  const [hoveredKey, setHoveredKey] = React.useState(null)
  const [anchorRect, setAnchorRect] = React.useState(null)
  const [now, setNow] = React.useState(() => Date.now())
  const prevRunningRef = React.useRef(false)
  const autoRequestedRef = React.useRef({})

  let isSubagent = false
  let isRunning = false
  if (typeof useSession === 'function') {
    try {
      if (useSession((s) => s?.subagent !== null)) isSubagent = true
    } catch {
      /* ignore */
    }
    try {
      if (useSession((s) => s?.running === true)) isRunning = true
    } catch {
      /* ignore */
    }
  }
  if (typeof useSessions === 'function') {
    try {
      if (useSessions((s) => s?.byId?.[sessionId]?.origin === 'subagent')) isSubagent = true
    } catch {
      /* ignore */
    }
  }

  const route = !isSubagent && typeof selection?.provider === 'string' && selection.provider.startsWith('dsh-workbench-')
    ? selection.provider
    : null
  const modelId = typeof selection?.model === 'string' ? selection.model : ''
  const entry = route !== null ? (quotaState.byRoute[route] ?? null) : null
  const refreshing = route !== null && quotaState.refreshing[route] === true
  const { scope, rows, multiScope } = React.useMemo(
    () => selectQuotaScopeForModel(entry?.quota ?? [], modelId),
    [entry?.quota, modelId],
  )

  // Initial Host state sync whenever a CLI provider is active.
  React.useEffect(() => {
    if (route !== null) ensureBridgeStateLoaded()
  }, [route])

  // Trigger one lazy quota fetch if this CLI supports quota but hasn't reported yet.
  React.useEffect(() => {
    if (route === null || !quotaState.loaded) return
    if (entry === null || entry.supportsQuota !== true) return
    if (rows.length > 0) return
    const lastAttempt = autoRequestedRef.current[route] ?? 0
    if (Date.now() - lastAttempt < 60_000) return
    autoRequestedRef.current[route] = Date.now()
    void refreshQuotaForRoute(route, { force: false })
  }, [route, quotaState.loaded, entry?.supportsQuota, rows.length])

  // Auto-refresh shortly after a turn finishes on this route.
  React.useEffect(() => {
    const wasRunning = prevRunningRef.current
    prevRunningRef.current = isRunning
    if (!wasRunning || isRunning) return undefined
    if (route === null || entry?.supportsQuota !== true) return undefined
    const timer = setTimeout(() => {
      void refreshQuotaForRoute(route, { force: true })
    }, 1200)
    return () => clearTimeout(timer)
  }, [isRunning, route, entry?.supportsQuota])

  // Keep countdown labels fresh and refresh quota periodically while visible.
  React.useEffect(() => {
    if (route === null || rows.length === 0) return undefined
    const tick = setInterval(() => setNow(Date.now()), 30_000)
    const poll = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      void refreshQuotaForRoute(route, { force: false })
    }, 120_000)
    return () => {
      clearInterval(tick)
      clearInterval(poll)
    }
  }, [route, rows.length])

  // If any cached reset time has passed, refresh once to pick up the renewed window.
  React.useEffect(() => {
    if (route === null || rows.length === 0 || entry === null) return
    const staleReset = rows.some((row) => {
      if (typeof row.resetAt !== 'string' || row.resetAt === '') return false
      const ts = Date.parse(row.resetAt)
      return Number.isFinite(ts) && ts <= now
    })
    if (!staleReset) return
    if (typeof entry.quotaUpdatedAt === 'number' && now - entry.quotaUpdatedAt < 60_000) return
    void refreshQuotaForRoute(route, { force: false })
  }, [route, rows, now, entry?.quotaUpdatedAt])

  // Clear tooltip when route, model, or displayed rows change.
  React.useEffect(() => {
    setHoveredKey(null)
    setAnchorRect(null)
  }, [route, modelId, rows.length])

  if (route === null || rows.length === 0) return null

  const canPortal = ReactDOM !== null && typeof ReactDOM.createPortal === 'function'
  const activeRow = hoveredKey !== null
    ? rows.find((row) => `${row.scope}:${row.label}` === hoveredKey) ?? null
    : null

  const openTip = (rowKey, target) => {
    setNow(Date.now())
    setHoveredKey(rowKey)
    if (target && typeof target.getBoundingClientRect === 'function') {
      setAnchorRect(target.getBoundingClientRect())
    }
  }
  const closeTip = (rowKey) => {
    setHoveredKey((current) => {
      if (current !== rowKey) return current
      setAnchorRect(null)
      return null
    })
  }

  return h('div', {
    className: 'clib-quota-bar',
    role: 'group',
    'aria-label': t('capQuota'),
  }, [
    ...rows.map((row) => {
      const rowKey = `${row.scope}:${row.label}`
      const pct = Math.round(row.percent)
      const tone = quotaTone(row.percent)
      const tag = quotaShortTag(row, t)
      const clock = formatResetClock(row.resetAt, now, t)
      const plainTip = [
        `${quotaLabel(row, t)}: ${pct}%`,
        quotaDetail(row, t, now),
        clock !== null ? t('quotaNextRefresh', { time: clock }) : null,
      ].filter(Boolean).join('\n')
      return h('button', {
        key: rowKey,
        type: 'button',
        className: 'clib-quota-chip',
        'data-refreshing': refreshing ? 'true' : 'false',
        'aria-label': plainTip,
        title: canPortal ? undefined : plainTip,
        onMouseDown: (event) => { event.preventDefault() },
        onMouseEnter: (event) => { openTip(rowKey, event.currentTarget) },
        onMouseLeave: () => { closeTip(rowKey) },
        onFocus: (event) => { openTip(rowKey, event.currentTarget) },
        onBlur: () => { closeTip(rowKey) },
        onClick: () => { void refreshQuotaForRoute(route, { force: true }) },
      }, [
        h(MiniQuotaRing, { key: 'ring', percent: row.percent, size: 16 }),
        h('span', { key: 'tag', className: 'clib-quota-chip-tag' }, tag),
        h('span', { key: 'pct', className: 'clib-quota-chip-pct', 'data-tone': tone }, `${pct}%`),
      ])
    }),
    activeRow !== null && anchorRect !== null
      ? h(QuotaTooltipPortal, {
        key: 'tooltip',
        anchorRect,
        row: activeRow,
        scope,
        multiScope,
        refreshing,
        now,
        t,
      })
      : null,
  ])
}

export function quotaGroups(quota) {
  const groups = []
  const index = new Map()
  for (const row of quota) {
    if (!index.has(row.scope)) {
      index.set(row.scope, groups.length)
      groups.push({ scope: row.scope, rows: [] })
    }
    groups[index.get(row.scope)].rows.push(row)
  }
  return groups
}

export function QuotaBlock({ quota, t, now }) {
  const groups = quotaGroups(quota)
  const showScope = groups.length > 1
  return h('div', { className: 'clib-quota' }, groups.map((group) => h('div', { key: group.scope },
    showScope
      ? h('div', { className: 'clib-quota-scope' }, scopeLabel(group.scope, t))
      : null,
    group.rows.map((row) => h('div', { className: 'clib-quota-row', key: `${group.scope}:${row.label}` }, [
      h('div', { className: 'clib-quota-text', key: 'text' }, [
        h('div', { className: 'clib-quota-label', key: 'label' }, quotaLabel(row, t)),
        h('div', { className: 'clib-quota-detail', key: 'detail' }, quotaDetail(row, t, now)),
      ]),
      h('div', { className: 'clib-quota-meter', key: 'meter' }, [
        h('span', { className: 'clib-quota-percent', key: 'p' }, `${Math.round(row.percent)}%`),
        h(QuotaRing, { key: 'r', percent: row.percent }),
      ]),
    ])))))
}
