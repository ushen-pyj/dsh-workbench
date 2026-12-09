import { readFileSync } from 'node:fs'
import { cleanOutput } from '../../../../shared/wsl.js'
import { isDefaultModel } from './process.js'

/** Parse a Codex `service_tier` scalar value into fast-mode boolean or null when unset/unknown. */
export function parseCodexServiceTierValue(value) {
  if (typeof value !== 'string') return null
  const normalized = value.trim().toLowerCase()
  if (normalized === 'priority' || normalized === 'fast') return true
  if (normalized === 'default' || normalized === 'standard' || normalized === 'flex') return false
  return null
}

/** Read top-level `service_tier` from a Codex `config.toml` file (before any `[section]`). */
export function readCodexConfigFastMode(configPath) {
  try {
    const raw = readFileSync(configPath, 'utf8')
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim()
      if (trimmed === '' || trimmed.startsWith('#')) continue
      if (trimmed.startsWith('[')) break
      const match = /^service_tier\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s#]+))/.exec(trimmed)
      if (match !== null) {
        return parseCodexServiceTierValue(match[1] ?? match[2] ?? match[3] ?? '')
      }
    }
  } catch {
    /* config.toml absent or unreadable */
  }
  return null
}

/** Extract normalized fast-mode tier info from one Codex `models_cache.json` model entry. */
export function parseCodexFastTier(item) {
  if (item === null || typeof item !== 'object') return undefined
  if (item.fastTier === null) return null
  if (item.fastTier !== undefined && typeof item.fastTier === 'object' && typeof item.fastTier.id === 'string' && item.fastTier.id.trim() !== '') {
    return {
      id: item.fastTier.id.trim(),
      name: typeof item.fastTier.name === 'string' && item.fastTier.name.trim() !== '' ? item.fastTier.name.trim() : 'Fast',
      description: typeof item.fastTier.description === 'string' && item.fastTier.description.trim() !== '' ? item.fastTier.description.trim() : null,
    }
  }
  const hasTierFields = Array.isArray(item.service_tiers) || Array.isArray(item.additional_speed_tiers)
  if (!hasTierFields) return undefined
  const serviceTiers = Array.isArray(item.service_tiers) ? item.service_tiers : []
  const picked = serviceTiers.find((tier) => {
    if (tier === null || typeof tier !== 'object') return false
    const id = typeof tier.id === 'string' ? tier.id.trim().toLowerCase() : ''
    const name = typeof tier.name === 'string' ? tier.name.trim().toLowerCase() : ''
    return id === 'priority' || id === 'fast' || name === 'fast'
  }) ?? serviceTiers.find((tier) => tier !== null && typeof tier === 'object' && typeof tier.id === 'string' && tier.id.trim() !== '')
  if (picked !== undefined) {
    return {
      id: String(picked.id).trim(),
      name: typeof picked.name === 'string' && picked.name.trim() !== '' ? picked.name.trim() : 'Fast',
      description: typeof picked.description === 'string' && picked.description.trim() !== '' ? picked.description.trim() : null,
    }
  }
  const speedTiers = Array.isArray(item.additional_speed_tiers) ? item.additional_speed_tiers : []
  if (speedTiers.some((tier) => typeof tier === 'string' && tier.trim().toLowerCase() === 'fast')) {
    return { id: 'fast', name: 'Fast', description: null }
  }
  return null
}

/** Parse `~/.codex/models_cache.json` into visible model metadata entries. */
export function parseCodexModelsCache(raw) {
  let parsed = raw
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw)
    } catch {
      return []
    }
  }
  const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.models) ? parsed.models : [])
  const out = []
  const seen = new Set()
  for (const item of list) {
    if (item === null || typeof item !== 'object') continue
    if (item.visibility === 'hide') continue
    const id = typeof item.slug === 'string' && item.slug.trim() !== ''
      ? item.slug.trim()
      : (typeof item.id === 'string' && item.id.trim() !== '' ? item.id.trim() : null)
    if (id === null || seen.has(id)) continue
    seen.add(id)
    const name = typeof item.display_name === 'string' && item.display_name.trim() !== ''
      ? item.display_name.trim()
      : (typeof item.name === 'string' && item.name.trim() !== '' ? item.name.trim() : id)
    const efforts = Array.isArray(item.reasoningEfforts)
      ? item.reasoningEfforts.filter((e) => typeof e === 'string' && e !== '')
      : Array.isArray(item.supported_reasoning_levels)
        ? item.supported_reasoning_levels
          .map((lvl) => (typeof lvl === 'string' ? lvl : lvl?.effort))
          .filter((e) => typeof e === 'string' && e !== '')
        : []
    const cw = Number(item.contextWindow ?? item.context_window)
    const fastTier = parseCodexFastTier(item)
    const entry = { id, name }
    if (efforts.length > 0) entry.reasoningEfforts = efforts
    if (Number.isFinite(cw) && cw > 0) entry.contextWindow = cw
    if (fastTier !== undefined) entry.fastTier = fastTier
    out.push(entry)
  }
  return out
}

/** Parse `agy models` / `grok models` output (`<model-id>\t<display name>` or JSON/table). */
export function parseModelList(text) {
  const cleaned = cleanOutput(text).trim()
  if (cleaned === '') return []
  if (cleaned.startsWith('[') || cleaned.startsWith('{')) {
    try {
      const parsed = JSON.parse(cleaned)
      const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.models) ? parsed.models : [])
      const out = []
      const seen = new Set()
      for (const item of list) {
        if (typeof item === 'string' && item.trim() !== '') {
          const id = item.trim()
          if (!seen.has(id)) { seen.add(id); out.push({ id, name: id }) }
        } else if (item !== null && typeof item === 'object') {
          const id = String(item.id ?? item.model ?? item.slug ?? '').trim()
          if (id === '' || seen.has(id)) continue
          seen.add(id)
          const name = String(item.name ?? item.display_name ?? item.label ?? id).trim() || id
          out.push({ id, name })
        }
      }
      if (out.length > 0) return out
    } catch {
      /* fall through to line parser */
    }
  }
  const models = []
  const seen = new Set()
  for (const line of cleaned.split('\n')) {
    const trimmed = line.replace(/^[\s*•\-]+/, '').trim()
    if (trimmed === '' || /^[-─═|+]+$/.test(trimmed)) continue
    if (/^(usage|error|fetching|loading|available models?|models?|model\s+id|id\s+name|default\s+model|sign ?in|not (?:logged|signed) in)/i.test(trimmed)) continue
    const match = /^(\S+)(?:\s{2,}(.*))?$/.exec(trimmed) ?? /^(\S+)\s+(.*)$/.exec(trimmed)
    if (match === null) continue
    const id = match[1].replace(/,$/, '')
    if (!/^[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(id)) continue
    if (seen.has(id)) continue
    seen.add(id)
    const label = (match[2] ?? '').replace(/^\(default\)\s*/i, '').trim()
    models.push({ id, name: label || id })
  }
  return models
}

export const SKILL_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Normalize an arbitrary skill id/name into DSH's strict kebab-case skill name grammar. */
export function normalizeSkillName(raw) {
  const normalized = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return SKILL_NAME_RE.test(normalized) ? normalized : null
}

export function parseYamlBool(value) {
  const lower = String(value ?? '').trim().toLowerCase()
  if (lower === 'true' || lower === 'yes' || lower === 'on' || lower === '1') return true
  if (lower === 'false' || lower === 'no' || lower === 'off' || lower === '0') return false
  return null
}

export function unquoteYamlScalar(raw) {
  const value = String(raw ?? '').trim()
  if (value.length >= 2) {
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      return value.slice(1, -1)
    }
  }
  return value
}

/**
 * Parse one `SKILL.md` document (YAML frontmatter + markdown body).
 * Supports single-line scalars as well as YAML folded/literal block scalars (`>`, `>-`, `|`, `|-`).
 */
export function parseSkillDocument(text) {
  const cleaned = String(text ?? '').replace(/^\uFEFF/, '')
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(cleaned)
  const block = match?.[1] ?? ''
  const body = match !== null ? cleaned.slice(match[0].length).replace(/^\s*\r?\n/, '') : cleaned
  const fields = {}
  const lines = block.split(/\r?\n/)
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    const entry = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line)
    if (entry === null) continue
    const key = entry[1]
    const rawVal = entry[2].trim()
    if (/^[>|][+-]?\d*$/.test(rawVal)) {
      const folded = rawVal.startsWith('>')
      const collected = []
      let baseIndent = null
      while (i + 1 < lines.length) {
        const nextLine = lines[i + 1]
        if (nextLine.trim() === '') {
          collected.push('')
          i += 1
          continue
        }
        const indentMatch = /^(\s+)/.exec(nextLine)
        if (indentMatch === null) break
        const indent = indentMatch[1].length
        if (baseIndent === null) baseIndent = indent
        if (indent < baseIndent) break
        collected.push(nextLine.slice(baseIndent))
        i += 1
      }
      while (collected.length > 0 && collected[collected.length - 1] === '') collected.pop()
      let joined
      if (folded) {
        const parts = []
        let para = []
        for (const l of collected) {
          if (l === '') {
            if (para.length > 0) {
              parts.push(para.join(' '))
              para = []
            }
          } else {
            para.push(l.trim())
          }
        }
        if (para.length > 0) parts.push(para.join(' '))
        joined = parts.join('\n')
      } else {
        joined = collected.join('\n')
      }
      fields[key] = joined.trim() === '' ? null : joined.trim()
      continue
    }
    const unquoted = unquoteYamlScalar(rawVal)
    fields[key] = unquoted === '' ? null : unquoted
  }

  const name = typeof fields.name === 'string' && fields.name.trim() !== '' ? fields.name.trim() : null
  const rawDesc = fields.description ?? fields.description_zh ?? fields.description_en ?? null
  let description = typeof rawDesc === 'string' && rawDesc.trim() !== '' ? rawDesc.trim() : null
  if (description === null) {
    for (const line of body.split(/\r?\n/)) {
      const trimmed = line.replace(/^#+\s*/, '').trim()
      if (trimmed !== '') {
        description = trimmed.slice(0, 200)
        break
      }
    }
  }
  const rawWhenToUse = fields['when-to-use'] ?? fields.whenToUse ?? null
  const whenToUse = typeof rawWhenToUse === 'string' && rawWhenToUse.trim() !== '' ? rawWhenToUse.trim() : undefined

  const disableModel = parseYamlBool(fields['disable-model-invocation'])
  const modelInv = parseYamlBool(fields['model-invocable'])
  const userInv = parseYamlBool(fields['user-invocable'])
  const invocation = {
    modelInvocable: disableModel === true ? false : (modelInv !== null ? modelInv : true),
    userInvocable: userInv !== null ? userInv : true,
  }

  return { name, description, whenToUse, invocation, content: body }
}

/**
 * Parse one `SKILL.md` frontmatter block for its display name and description.
 * Only the two fields the inventory shows are read; the body is ignored.
 */
export function parseSkillFrontmatter(text) {
  const doc = parseSkillDocument(text)
  return { name: doc.name, description: doc.description }
}

/** Normalize `agy plugin list --json` into `{ name, version, enabled, source }` rows. */
export function parsePluginInventory(text) {
  let parsed
  try {
    parsed = JSON.parse(String(text ?? '').trim())
  } catch {
    return []
  }
  const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.plugins) ? parsed.plugins : [])
  const rows = []
  for (const item of list) {
    if (typeof item === 'string') {
      if (item.trim() !== '') rows.push({ name: item.trim(), version: null, enabled: null, source: null })
      continue
    }
    if (item === null || typeof item !== 'object') continue
    const name = item.name ?? item.id ?? item.plugin ?? item.slug
    if (typeof name !== 'string' || name.trim() === '') continue
    rows.push({
      name: name.trim(),
      version: typeof item.version === 'string' ? item.version : null,
      enabled: typeof item.enabled === 'boolean' ? item.enabled : null,
      source: typeof item.marketplace === 'string' ? item.marketplace : (typeof item.source === 'string' ? item.source : null),
    })
  }
  return rows
}

/** Normalize `agy mcp list` / `codex mcp list --json` / `grok mcp list --json`. */
export function parseMcpInventory(text) {
  const cleaned = cleanOutput(text ?? '').trim()
  if (cleaned === '') return []
  if (cleaned.startsWith('[') || cleaned.startsWith('{')) {
    try {
      const parsed = JSON.parse(cleaned)
      const list = Array.isArray(parsed)
        ? parsed
        : (Array.isArray(parsed?.servers) ? parsed.servers : (Array.isArray(parsed?.mcpServers) ? parsed.mcpServers : []))
      const rows = []
      for (const item of list) {
        if (typeof item === 'string' && item.trim() !== '') {
          rows.push({ name: item.trim(), enabled: null, transport: null })
        } else if (item !== null && typeof item === 'object') {
          const name = item.name ?? item.id ?? item.server
          if (typeof name !== 'string' || name.trim() === '') continue
          const transportType = typeof item.transport === 'string'
            ? item.transport
            : (typeof item.transport?.type === 'string' ? item.transport.type : null)
          rows.push({
            name: name.trim(),
            enabled: typeof item.enabled === 'boolean' ? item.enabled : null,
            transport: transportType,
          })
        }
      }
      if (rows.length > 0) return rows
    } catch {
      /* fall through to text parser */
    }
  }
  const rows = []
  for (const rawLine of cleaned.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (line === '' || /^no mcp servers/i.test(line)) continue
    rows.push({ name: line, enabled: null, transport: null })
  }
  return rows
}

/**
 * Parse `agy usage` output: `<scope>\t<limit label>\t<percent>%\t<ISO reset>`.
 * The trailing reset stamp is absent for a limit that has not started yet.
 */
export function parseQuota(text) {
  const quota = []
  for (const line of cleanOutput(text).split('\n')) {
    const trimmed = line.trim()
    if (trimmed === '') continue
    const fields = trimmed.split('\t').map((field) => field.trim())
    if (fields.length < 3) continue
    const percentMatch = /^(\d+(?:\.\d+)?)\s*%$/.exec(fields[2])
    if (percentMatch === null) continue
    quota.push({
      scope: fields[0],
      label: fields[1],
      percent: Math.max(0, Math.min(100, Number(percentMatch[1]))),
      resetAt: fields[3] !== undefined && fields[3] !== '' ? fields[3] : null,
    })
  }
  return quota
}

/** Human-readable window label from Codex's `windowDurationMins` (matches client `quotaKind` patterns). */
export function formatCodexWindowLabel(windowDurationMins, fallbackLabel) {
  const mins = Number(windowDurationMins)
  if (!Number.isFinite(mins) || mins <= 0) return fallbackLabel
  if (mins === 300) return '5-hour limit'
  if (mins === 10080) return 'Weekly limit'
  if (mins >= 40320 && mins <= 44640) return 'Monthly limit'
  if (mins % 1440 === 0) {
    const days = mins / 1440
    return days === 1 ? 'Daily limit' : `${days}-day limit`
  }
  if (mins % 60 === 0) return `${mins / 60}-hour limit`
  return `${Math.round(mins)}-minute limit`
}

/**
 * Parse `codex app-server` `account/rateLimits/read` response into the uniform
 * `{ scope, label, percent, resetAt }[]` quota rows rendered by the settings UI.
 * Codex reports `usedPercent`, whereas the UI renders remaining percentage.
 */
export function parseCodexRateLimits(result) {
  if (result === null || typeof result !== 'object') return []
  const snapshots = []
  const byId = result.rateLimitsByLimitId
  if (byId !== null && typeof byId === 'object') {
    const entries = Object.entries(byId).filter(([, snap]) => snap !== null && typeof snap === 'object')
    entries.sort(([a], [b]) => (a === 'codex' ? -1 : b === 'codex' ? 1 : a.localeCompare(b)))
    for (const [key, snap] of entries) {
      snapshots.push({ key, snap })
    }
  }
  if (snapshots.length === 0 && result.rateLimits !== null && typeof result.rateLimits === 'object') {
    snapshots.push({ key: result.rateLimits.limitId ?? 'codex', snap: result.rateLimits })
  }
  const quota = []
  for (const { key, snap } of snapshots) {
    const scope = (typeof snap.limitName === 'string' && snap.limitName.trim() !== '')
      ? snap.limitName.trim()
      : (typeof snap.normalModelSlug === 'string' && snap.normalModelSlug.trim() !== '')
        ? snap.normalModelSlug.trim()
        : (snap.limitId === 'codex' || key === 'codex')
          ? 'Codex'
          : String(snap.limitId || key || 'Codex')
    const seenLabels = new Set()
    const windows = [
      { win: snap.primary, fallback: 'Primary limit' },
      { win: snap.secondary, fallback: 'Secondary limit' },
    ]
    for (const { win, fallback } of windows) {
      if (win === null || typeof win !== 'object') continue
      const used = Number(win.usedPercent)
      if (!Number.isFinite(used)) continue
      const percent = Math.max(0, Math.min(100, 100 - used))
      let label = formatCodexWindowLabel(win.windowDurationMins, fallback)
      if (seenLabels.has(label)) label = `${label} (${fallback === 'Primary limit' ? '1' : '2'})`
      seenLabels.add(label)
      let resetAt = null
      if (typeof win.resetsAt === 'number' && Number.isFinite(win.resetsAt) && win.resetsAt > 0) {
        const ms = win.resetsAt > 1e12 ? win.resetsAt : win.resetsAt * 1000
        try {
          const iso = new Date(ms).toISOString()
          if (typeof iso === 'string' && iso !== '') resetAt = iso
        } catch {
          resetAt = null
        }
      }
      quota.push({ scope, label, percent, resetAt })
    }
  }
  return quota
}

/** Collapse one tool parameter value into a short single line for the process log. */
export function shortValue(value) {
  if (value === undefined || value === null) return ''
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  if (typeof text !== 'string') return ''
  return text.replace(/\s+/g, ' ').trim().slice(0, 160)
}

/** Render one CLI tool step as a readable process line. */
export function describeToolStep(name, parameters, prefix = '') {
  const args = parameters !== null && typeof parameters === 'object'
    ? Object.values(parameters).map(shortValue).filter((value) => value !== '')
    : []
  const detail = args.length === 0 ? '' : ` ${args.slice(0, 2).join(' · ')}`
  return `▸ ${prefix}${String(name ?? 'tool')}${detail}`
}

/** Shorten one tool output for the process log. */
export function describeToolOutput(output) {
  if (typeof output !== 'string' || output.trim() === '') return ''
  const text = output.replace(/\r/g, '').replace(/\s+/g, ' ').trim()
  if (text === '') return ''
  return text.length > 240 ? `${text.slice(0, 240)}…` : text
}
