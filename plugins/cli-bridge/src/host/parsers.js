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
          if (!isDefaultModel(id) && !seen.has(id)) { seen.add(id); out.push({ id, name: id }) }
        } else if (item !== null && typeof item === 'object') {
          const id = String(item.id ?? item.model ?? item.slug ?? '').trim()
          if (id === '' || isDefaultModel(id) || seen.has(id)) continue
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
    if (/^(?:you are\b|not authenticated\b|unauthenticated\b|please (?:sign|log) ?in\b|authentication required\b|log ?in required\b|sign in required\b)/i.test(trimmed)) continue
    const match = /^(\S+)(?:\s{2,}(.*))?$/.exec(trimmed) ?? /^(\S+)\s+(.*)$/.exec(trimmed)
    if (match === null) continue
    const id = match[1].replace(/,$/, '')
    if (!/^[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(id)) continue
    if (isDefaultModel(id) || seen.has(id)) continue
    seen.add(id)
    const label = (match[2] ?? '').replace(/^\(default\)\s*/i, '').trim()
    models.push({ id, name: label || id })
  }
  return models
}

export const REASONING_EFFORT_ORDER = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']

const REASONING_EFFORT_LABELS = {
  off: 'Off',
  none: 'None',
  minimal: 'Minimal',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  xhigh: 'XHigh',
  max: 'Max',
}

const EFFORT_ID_RE = /^(.+)-(none|minimal|low|medium|high|xhigh|max)$/i

const EFFORT_NAME_ALIASES = {
  none: ['none', 'off'],
  minimal: ['minimal', 'min'],
  low: ['low'],
  medium: ['medium', 'med'],
  high: ['high'],
  xhigh: ['xhigh', 'extra', 'extra high', 'extra-high', 'very high'],
  max: ['max', 'maximum'],
}

/** Human-readable display label for a reasoning effort id (e.g. `xhigh` -> `XHigh`). */
export function formatReasoningEffortName(effortId) {
  if (typeof effortId !== 'string') return ''
  const key = effortId.trim().toLowerCase()
  if (key === '') return ''
  if (key in REASONING_EFFORT_LABELS) return REASONING_EFFORT_LABELS[key]
  return key.charAt(0).toUpperCase() + key.slice(1)
}

/** Parse `<baseId>-<effort>` into `{ baseId, effort }` when the suffix is a known reasoning effort. */
export function parseEffortVariantId(modelId) {
  if (typeof modelId !== 'string') return null
  const match = EFFORT_ID_RE.exec(modelId.trim())
  if (match === null) return null
  const baseId = match[1].trim()
  const effort = match[2].toLowerCase()
  if (baseId === '') return null
  return { baseId, effort }
}

function stripEffortDisplaySuffix(name, effort) {
  if (typeof name !== 'string') return null
  const match = /^(.+?)\s*\(([^()]+)\)\s*$/.exec(name.trim())
  if (match === null) return null
  const paren = match[2].trim().toLowerCase()
  const aliases = EFFORT_NAME_ALIASES[effort] ?? [effort]
  if (!aliases.includes(paren)) return null
  const base = match[1].trim()
  return base !== '' ? base : null
}

/**
 * Pick the concrete variant model id for a requested effort, falling back to
 * the closest available effort or the model's default effort.
 */
export function pickClosestEffortVariant(variants, requestedEffort, defaultEffort = null) {
  if (variants === null || typeof variants !== 'object') return null
  const req = typeof requestedEffort === 'string' ? requestedEffort.trim().toLowerCase() : ''
  if (req !== '' && typeof variants[req] === 'string' && variants[req] !== '') return variants[req]
  const reqIdx = REASONING_EFFORT_ORDER.indexOf(req)
  if (reqIdx >= 0) {
    for (let dist = 1; dist < REASONING_EFFORT_ORDER.length; dist += 1) {
      const lower = REASONING_EFFORT_ORDER[reqIdx - dist]
      if (lower !== undefined && typeof variants[lower] === 'string' && variants[lower] !== '') return variants[lower]
      const higher = REASONING_EFFORT_ORDER[reqIdx + dist]
      if (higher !== undefined && typeof variants[higher] === 'string' && variants[higher] !== '') return variants[higher]
    }
  }
  if (typeof defaultEffort === 'string' && typeof variants[defaultEffort] === 'string' && variants[defaultEffort] !== '') {
    return variants[defaultEffort]
  }
  return Object.values(variants).find((v) => typeof v === 'string' && v !== '') ?? null
}

/**
 * Collapse flat effort-suffixed CLI models (e.g. `gemini-4-neon-high`,
 * `gemini-4-neon-low`) into two-level base models (`gemini-4-neon` with
 * `reasoningEfforts`, `defaultReasoningEffort`, and `effortModelIds`).
 *
 * Only groups with at least two distinct effort variants are collapsed, so
 * standalone models whose names happen to end in `-max` or `-neon` stay intact.
 */
export function collapseEffortVariantModels(models) {
  if (!Array.isArray(models) || models.length === 0) return []
  const groups = new Map()
  const standaloneById = new Map()
  const order = []

  for (const model of models) {
    if (model === null || typeof model !== 'object' || typeof model.id !== 'string' || model.id.trim() === '') continue
    const id = model.id.trim()
    const hasExplicitEfforts = Array.isArray(model.reasoningEfforts) && model.reasoningEfforts.length > 0
    const parsed = hasExplicitEfforts ? null : parseEffortVariantId(id)
    if (parsed === null) {
      if (!standaloneById.has(id)) {
        const entry = { ...model, id }
        standaloneById.set(id, entry)
        order.push({ kind: 'standalone', id, model: entry })
      }
      continue
    }
    let group = groups.get(parsed.baseId)
    if (group === undefined) {
      group = { baseId: parsed.baseId, variants: [], effortOrder: [], effortModelIds: {} }
      groups.set(parsed.baseId, group)
      order.push({ kind: 'group', baseId: parsed.baseId })
    }
    if (!(parsed.effort in group.effortModelIds)) {
      group.effortOrder.push(parsed.effort)
      group.effortModelIds[parsed.effort] = id
      group.variants.push({
        model: { ...model, id },
        effort: parsed.effort,
        strippedName: stripEffortDisplaySuffix(model.name, parsed.effort),
      })
    }
  }

  const out = []
  const emitted = new Set()

  const buildCollapsed = (group, baseOverride = null) => {
    const sortedEfforts = [...group.effortOrder].sort(
      (a, b) => REASONING_EFFORT_ORDER.indexOf(a) - REASONING_EFFORT_ORDER.indexOf(b),
    )
    const firstEffort = group.effortOrder[0]
    const defaultReasoningEffort = (firstEffort !== 'none' && firstEffort !== 'minimal' && firstEffort !== 'low')
      ? firstEffort
      : (sortedEfforts.includes('high')
        ? 'high'
        : (sortedEfforts.includes('medium') ? 'medium' : firstEffort))
    const baseName = (typeof baseOverride?.name === 'string' && baseOverride.name.trim() !== '' && baseOverride.name !== group.baseId)
      ? baseOverride.name.trim()
      : (group.variants.find((v) => v.strippedName !== null)?.strippedName ?? group.baseId)
    const effortModelIds = {}
    for (const effort of sortedEfforts) {
      effortModelIds[effort] = group.effortModelIds[effort]
    }
    const item = {
      id: group.baseId,
      name: baseName,
      reasoningEfforts: sortedEfforts,
      defaultReasoningEffort,
      effortModelIds,
    }
    const cw = baseOverride?.contextWindow ?? group.variants.find((v) => Number.isFinite(v.model.contextWindow) && v.model.contextWindow > 0)?.model.contextWindow
    if (Number.isFinite(cw) && cw > 0) item.contextWindow = cw
    const fastTier = baseOverride?.fastTier !== undefined
      ? baseOverride.fastTier
      : group.variants.find((v) => v.model.fastTier !== undefined)?.model.fastTier
    if (fastTier !== undefined) item.fastTier = fastTier
    return item
  }

  for (const token of order) {
    if (token.kind === 'standalone') {
      if (emitted.has(token.id)) continue
      const matchingGroup = groups.get(token.id)
      if (matchingGroup !== undefined && matchingGroup.variants.length >= 2) {
        emitted.add(token.id)
        out.push(buildCollapsed(matchingGroup, token.model))
      } else {
        emitted.add(token.id)
        out.push(token.model)
      }
      continue
    }
    const group = groups.get(token.baseId)
    if (group === undefined || emitted.has(token.baseId)) continue
    if (group.variants.length < 2) {
      for (const variant of group.variants) {
        if (emitted.has(variant.model.id)) continue
        emitted.add(variant.model.id)
        out.push(variant.model)
      }
      continue
    }
    emitted.add(token.baseId)
    out.push(buildCollapsed(group, standaloneById.get(token.baseId) ?? null))
  }

  return out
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

function normalizeQuotaResetAt(raw) {
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (trimmed !== '' && Number.isFinite(Date.parse(trimmed))) return trimmed
    return null
  }
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    const ms = raw > 1e12 ? raw : raw * 1000
    try {
      const iso = new Date(ms).toISOString()
      return typeof iso === 'string' && iso !== '' ? iso : null
    } catch {
      return null
    }
  }
  return null
}

function formatQuotaPeriodLabel(period, fallback = 'Plan limit') {
  if (typeof period !== 'string' || period.trim() === '') return fallback
  const raw = period.trim()
  const lower = raw.toLowerCase()
  if (/^(?:5[\s_-]*h(?:our)?s?|five[\s_-]*hours?)$/.test(lower)) return '5-hour limit'
  if (/^(?:daily|day|1[\s_-]*d(?:ay)?|24[\s_-]*h(?:our)?s?)$/.test(lower)) return 'Daily limit'
  if (/^(?:weekly|week|7[\s_-]*d(?:ay)?s?)$/.test(lower)) return 'Weekly limit'
  if (/^(?:monthly|month|(?:28|29|30|31)[\s_-]*d(?:ay)?s?)$/.test(lower)) return 'Monthly limit'
  const hourMatch = /^(\d+)[\s_-]*h(?:our)?s?$/.exec(lower)
  if (hourMatch !== null) return `${hourMatch[1]}-hour limit`
  const dayMatch = /^(\d+)[\s_-]*d(?:ay)?s?$/.exec(lower)
  if (dayMatch !== null) return `${dayMatch[1]}-day limit`
  return raw
}

function parseFinitePercent(raw) {
  if (raw === undefined || raw === null || raw === '') return null
  const num = Number(raw)
  return Number.isFinite(num) ? num : null
}

function extractJsonQuotaRow(item, defaultScope) {
  if (item === null || typeof item !== 'object') return null
  const remaining = parseFinitePercent(
    item.remainingPercent ?? item.remaining_percent ?? item.percentRemaining ?? item.percent_remaining,
  )
  const used = parseFinitePercent(
    item.usedPercent ?? item.used_percent ?? item.percentUsed ?? item.percent_used,
  )
  let percent
  if (remaining !== null) percent = Math.max(0, Math.min(100, remaining))
  else if (used !== null) percent = Math.max(0, Math.min(100, 100 - used))
  else return null
  const scope = typeof item.scope === 'string' && item.scope.trim() !== ''
    ? item.scope.trim()
    : defaultScope
  const rawLabel = typeof item.label === 'string' && item.label.trim() !== ''
    ? item.label
    : (item.period ?? item.window ?? '')
  const label = formatQuotaPeriodLabel(rawLabel, 'Plan limit')
  const resetAt = normalizeQuotaResetAt(item.resetsAt ?? item.resetAt ?? item.resets_at ?? item.reset_at)
  return { scope, label, percent, resetAt }
}

function parseQuotaJson(parsed) {
  if (parsed === null || typeof parsed !== 'object') return []
  if (!Array.isArray(parsed) && typeof parsed.status === 'string') {
    const status = parsed.status.trim().toLowerCase()
    if (status !== '' && status !== 'ok' && status !== 'ready' && status !== 'active') return []
  }
  const defaultScope = !Array.isArray(parsed) && typeof parsed.plan === 'string' && parsed.plan.trim() !== ''
    ? parsed.plan.trim()
    : 'Plan'
  const quota = []
  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      const row = extractJsonQuotaRow(item, 'Plan')
      if (row !== null) quota.push(row)
    }
    return quota
  }
  const list = Array.isArray(parsed.limits)
    ? parsed.limits
    : Array.isArray(parsed.windows)
      ? parsed.windows
      : Array.isArray(parsed.quotas)
        ? parsed.quotas
        : null
  if (list !== null) {
    for (const item of list) {
      const row = extractJsonQuotaRow(item, defaultScope)
      if (row !== null) quota.push(row)
    }
  }
  const direct = extractJsonQuotaRow(parsed, defaultScope)
  if (direct !== null) quota.push(direct)
  return quota
}

/**
 * Parse CLI usage output into `{ scope, label, percent, resetAt }[]` rows where
 * `percent` is the remaining percentage (0..100).
 *
 * Supports:
 * - JSON output such as `grok usage --json` (`{ status, plan, period, usedPercent, resetsAt }`)
 * - Tab-separated output such as `agy usage` (`<scope>\t<limit label>\t<percent>%\t<ISO reset>`)
 */
export function parseQuota(text) {
  const cleaned = cleanOutput(text).trim()
  if (cleaned === '') return []
  if (cleaned.startsWith('{') || cleaned.startsWith('[')) {
    try {
      return parseQuotaJson(JSON.parse(cleaned))
    } catch {
      /* fall through to line parser */
    }
  }
  const quota = []
  for (const line of cleaned.split('\n')) {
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

export {
  describeAcpToolCall,
  describeFileChanges,
  describeShellCommand,
  describeToolOutput,
  describeToolStep,
  formatToolBlock,
  shortPath,
  shortValue,
  unwrapShellWrapper,
} from './tool-summary.js'
