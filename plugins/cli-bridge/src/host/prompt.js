import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { nativeMessages } from './native-input.js'
import { DEFAULT_MAX_PROMPT_CHARS } from './constants.js'

/** Normalize text for stable hashing (LF line endings, trimmed). */
export function normalizeTextForHash(text) {
  return String(text ?? '').replace(/\r\n/g, '\n').trim()
}

/** SHA-256 hex digest of normalized text. */
export function hashText(text) {
  return createHash('sha256').update(normalizeTextForHash(text), 'utf8').digest('hex')
}

/** Extract concatenated plain text from one assistant message (ignoring reasoning blocks). */
export function extractAssistantPlainText(message) {
  if (message === null || typeof message !== 'object') return ''
  if (typeof message.content === 'string') return normalizeTextForHash(message.content)
  if (!Array.isArray(message.content)) return ''
  const parts = []
  for (const block of message.content) {
    if (block?.type === 'text') parts.push(String(block.text ?? ''))
  }
  return normalizeTextForHash(parts.join(''))
}

/**
 * Deterministic fingerprint of a message prefix (`options.messages.slice(0, count)`).
 * Reasoning blocks are excluded so host-side trimming of older reasoning rows
 * never triggers spurious cache misses, while any edit to user text, assistant
 * answers, tool calls, or attachments changes the digest immediately.
 */
export function hashMessages(messages) {
  const hash = createHash('sha256')
  const list = Array.isArray(messages) ? messages : []
  hash.update(`len:${list.length}\n`, 'utf8')
  for (const message of list) {
    if (message === null || typeof message !== 'object') {
      hash.update('null\n', 'utf8')
      continue
    }
    const role = String(message.role ?? '')
    const canonicalBlocks = []
    if (typeof message.content === 'string') {
      canonicalBlocks.push(['text', message.content.replace(/\r\n/g, '\n')])
    } else if (Array.isArray(message.content)) {
      for (const block of message.content) {
        if (block === null || typeof block !== 'object') continue
        if (block.type === 'text') {
          canonicalBlocks.push(['text', String(block.text ?? '').replace(/\r\n/g, '\n')])
        } else if (block.type === 'tool-call') {
          canonicalBlocks.push(['tool-call', block.id, String(block.name ?? ''), String(block.arguments ?? '')])
        } else if (block.type === 'image') {
          const att = block.attachment ?? {}
          canonicalBlocks.push(['image', String(att.attachmentId ?? att.id ?? att.path ?? att.name ?? att.mediaType ?? '')])
        } else if (block.type === 'file') {
          const att = block.attachment ?? {}
          canonicalBlocks.push(['file', String(att.attachmentId ?? att.id ?? att.path ?? att.name ?? '')])
        }
      }
    }
    hash.update(JSON.stringify([role, message.source?.kind, message.source?.name, message.toolCallId, message.isError, canonicalBlocks]) + '\n', 'utf8')
  }
  return hash.digest('hex')
}

// DSH stores automatic context alongside real user messages. Keep the original
// session immutable, including user-authored examples that quote reminder tags.
const automaticSources = new Set(['runtime-context', 'skill-catalog', 'agent-instructions', 'system-prompt', 'time-context', 'latest-reminder'])

function isReminder(text) {
  if (typeof text !== 'string') return false
  const trimmed = text.trim()
  return trimmed.startsWith('<system-reminder>') && trimmed.endsWith('</system-reminder>')
}

export function selectCliMessages(messages, includeSystemPrompt = false, sessionInstructions = false) {
  if (!Array.isArray(messages)) return []
  if (includeSystemPrompt) return messages
  const selected = []
  for (const message of messages) {
    if (!message) continue
    if (sessionInstructions && (message.source?.kind === 'agent-instructions' || message.source?.kind === 'system-prompt')) {
      selected.push(message)
      continue
    }
    if (message.role === 'system' || message.role === 'developer') continue
    const kind = message.source?.kind
    if (message.role === 'user' && kind !== 'user' && kind !== 'skill-invocation') {
      if (automaticSources.has(kind)) continue
      // Older transcripts may lack source metadata. Only discard whole
      // reminder blocks, never text embedded in a request or an attachment.
      if (isReminder(message.content)) continue
      if (Array.isArray(message.content)) {
        const content = message.content.filter((block) => block?.type !== 'text' || !isReminder(block.text))
        if (content.length === 0) continue
        if (content.length !== message.content.length) {
          selected.push({ ...message, content })
          continue
        }
      }
    }
    selected.push(message)
  }
  return selected
}

/** Cheap character estimate of the full conversation context for occupancy reporting. */
export function estimateMessagesChars(options, includeSystemPrompt = false) {
  let chars = 0
  if (includeSystemPrompt && typeof options?.system === 'string') chars += options.system.length
  for (const message of options?.messages ?? []) {
    if (message === null || typeof message !== 'object') continue
    if (typeof message.content === 'string') {
      chars += message.content.length
      continue
    }
    if (!Array.isArray(message.content)) continue
    for (const block of message.content) {
      if (block?.type === 'text') chars += String(block.text ?? '').length
      else if (block?.type === 'tool-call') chars += String(block.name ?? '').length + String(block.arguments ?? '').length
      else if (block?.type === 'reasoning') {
        const raw = String(block.text ?? '').trim()
        if (raw.startsWith('▸')) chars += Math.min(raw.length, 320)
      }
    }
  }
  return chars
}

/**
 * Condense one CLI tool-step reasoning block (`▸ ...`) into a compact action ledger line.
 * Thought summaries (`✻ ...`) and transport notices (`⋯ ...`) return null and stay omitted.
 */
export function extractCliActionLine(reasoningText) {
  if (typeof reasoningText !== 'string') return null
  const trimmed = reasoningText.trim()
  if (!trimmed.startsWith('▸')) return null
  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line !== '')
  if (lines.length === 0) return null
  const joined = lines.length === 1 ? lines[0] : `${lines[0]} => ${lines.slice(1).join(' | ')}`
  return joined.length > 320 ? `${joined.slice(0, 320)}…` : joined
}

export const MAX_ACTION_LEDGER_LINES = 24
export const MAX_ACTION_LEDGER_CHARS = 4000

/** Flatten one DSH content-block array into prompt text, with optional inline image placeholders and tool action ledger. */
export function blocksToText(blocks, { images, imageSlots, preserveToolLedger = true } = {}) {
  if (typeof blocks === 'string') return blocks.trim()
  if (!Array.isArray(blocks)) return ''
  const parts = []
  const actions = []
  for (const block of blocks) {
    switch (block?.type) {
      case 'text':
        parts.push(String(block.text ?? ''))
        break
      case 'tool-call':
        parts.push(`[assistant called tool "${block.name}"${block.id ? ` (${block.id})` : ''} with ${String(block.arguments ?? '').slice(0, 2000)}]`)
        break
      case 'image':
        // A provider that cannot read images still gets a marker, so the model
        // knows the user attached something it cannot see.
        if (imageSlots !== undefined && block?.attachment !== undefined) {
          const slotIndex = imageSlots.length + 1
          const token = `[[DSH_IMAGE_${slotIndex}]]`
          imageSlots.push({ index: slotIndex, token, attachment: block.attachment })
          parts.push(token)
        } else if (images !== undefined && block?.attachment !== undefined) {
          images.push(block.attachment)
        } else {
          parts.push('[image attachment omitted: this route accepts text only]')
        }
        break
      case 'file': {
        const name = String(block.attachment?.name ?? 'unnamed')
        const pathHint = typeof block.attachment?.path === 'string' && block.attachment.path !== ''
          ? ` (${block.attachment.path})`
          : ''
        parts.push(`[file attachment: ${name}${pathHint}]`)
        break
      }
      case 'reasoning':
        // Keep concise CLI tool action rows (`▸ ...`) so switching models/vendors
        // preserves which files were inspected/edited and which commands ran,
        // while still stripping private thought summaries (`✻ ...`).
        if (preserveToolLedger) {
          const action = extractCliActionLine(block.text)
          if (action !== null) actions.push(action)
        }
        break
      default:
        break
    }
  }
  if (actions.length > 0) {
    let selected = actions
    if (selected.length > MAX_ACTION_LEDGER_LINES) {
      const head = selected.slice(0, 6)
      const tail = selected.slice(-18)
      selected = [...head, `[... ${selected.length - head.length - tail.length} tool steps omitted ...]`, ...tail]
    }
    const ledgerLines = []
    let ledgerChars = 0
    for (const line of selected) {
      if (ledgerChars + line.length + 3 > MAX_ACTION_LEDGER_CHARS && ledgerLines.length > 0) {
        ledgerLines.push('- [... additional tool steps truncated ...]')
        break
      }
      ledgerLines.push(`- ${line}`)
      ledgerChars += line.length + 3
    }
    parts.unshift(`[CLI tool actions in this turn:\n${ledgerLines.join('\n')}\n]`)
  }
  return parts.filter((part) => part.trim() !== '').join('\n').trim()
}

export const IMAGE_EXTENSIONS = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

/**
 * Copy one durable attachment onto the local disk so a vendor CLI's file-reading
 * tool can open it. `imageHostPath` is the cheap path; `readImage` decodes the
 * stored bytes when the provider has no host file.
 */
export async function saveImageToDisk(attachments, ref, dir, index) {
  const extension = IMAGE_EXTENSIONS[ref?.mediaType] ?? 'png'
  const file = join(dir, `image-${index}.${extension}`)
  try {
    const hostPath = typeof attachments?.imageHostPath === 'function'
      ? attachments.imageHostPath(ref)
      : undefined
    if (typeof hostPath === 'string' && hostPath !== '' && existsSync(hostPath)) {
      copyFileSync(hostPath, file)
      return file
    }
  } catch { /* a backing path may be inaccessible even if the store can read it */ }
  try {
    if (typeof attachments?.readImage === 'function') {
      const stored = await attachments.readImage(ref)
      if (stored?.data !== undefined && stored.data !== null) {
        writeFileSync(file, stored.data)
        return file
      }
    }
  } catch {
    /* an unreadable attachment must not fail the whole turn */
  }
  return undefined
}

/** Slice a single oversized text block cleanly, preferring newline boundaries. */
export function sliceOversizedText(text, budget) {
  if (text.length <= budget) return text
  if (budget <= 120) return text.slice(Math.max(0, text.length - budget))
  const headSize = Math.floor(budget * 0.3)
  const tailSize = Math.max(0, budget - headSize - 120)
  let head = text.slice(0, headSize)
  const headNl = head.lastIndexOf('\n')
  if (headNl > headSize * 0.6) head = head.slice(0, headNl)
  let tail = text.slice(text.length - tailSize)
  const tailNl = tail.indexOf('\n')
  if (tailNl >= 0 && tailNl < tailSize * 0.3) tail = tail.slice(tailNl + 1)
  const omitted = Math.max(0, text.length - head.length - tail.length)
  return `${head}\n\n[... trimmed by CLI Bridge: ${omitted} characters omitted ...]\n\n${tail}`
}

/**
 * Trim formatted transcript entries along message boundaries rather than slicing
 * mid-code-block: preserves the first user goal (when space allows) plus as many
 * most-recent messages as fit in `budget`.
 */
export function trimTranscriptEntries(entries, budget) {
  if (entries.length === 0) return ''
  const full = entries.map((entry) => entry.text).join('\n\n')
  if (full.length <= budget) return full

  const lastIndex = entries.length - 1
  const lastEntry = entries[lastIndex]
  if (lastEntry.text.length + 120 >= budget) {
    return sliceOversizedText(lastEntry.text, budget)
  }

  const firstUserIndex = entries.findIndex((entry) => entry.role === 'user')
  const includeFirstUser = firstUserIndex >= 0 && firstUserIndex < lastIndex
  const markerReserve = 120

  let headText = null
  let remaining = budget - markerReserve
  if (includeFirstUser) {
    const headCap = Math.min(Math.floor(budget * 0.2), 6000)
    const rawFirst = entries[firstUserIndex].text
    if (rawFirst.length <= headCap && rawFirst.length + lastEntry.text.length + 4 <= remaining) {
      headText = rawFirst
      remaining -= headText.length + 2
    } else if (headCap > 300 && headCap + lastEntry.text.length + 4 <= remaining) {
      headText = sliceOversizedText(rawFirst, headCap)
      remaining -= headText.length + 2
    }
  }

  const tailEntries = []
  let tailChars = 0
  const stopAt = headText !== null ? firstUserIndex + 1 : 0
  for (let i = lastIndex; i >= stopAt; i -= 1) {
    const candidate = entries[i].text
    const addLen = candidate.length + (tailEntries.length > 0 ? 2 : 0)
    if (tailEntries.length > 0 && tailChars + addLen > remaining) break
    tailEntries.push(candidate)
    tailChars += addLen
  }
  tailEntries.reverse()

  const keptStartIndex = lastIndex - tailEntries.length + 1
  const omittedCount = keptStartIndex - (headText !== null ? firstUserIndex + 1 : 0)
  const parts = []
  if (headText !== null) parts.push(headText)
  if (omittedCount > 0) {
    parts.push(`[... ${omittedCount} earlier message(s) omitted by CLI Bridge to stay within prompt budget ...]`)
  }
  parts.push(...tailEntries)
  const joined = parts.join('\n\n')
  return joined.length <= budget ? joined : sliceOversizedText(joined, budget)
}

/** Format a concise cross-vendor handoff notice when another CLI/model handled prior turns. */
export function formatHandoffSection(handoff) {
  if (handoff === null || handoff === undefined || typeof handoff !== 'object') return null
  const toLabel = handoff.toModel
    ? `${handoff.toProviderName} (${handoff.toModel})`
    : String(handoff.toProviderName ?? 'this CLI')
  const fromLabel = handoff.fromModel
    ? `${handoff.fromProviderName} (${handoff.fromModel})`
    : String(handoff.fromProviderName ?? 'another agent')

  if (handoff.kind === 'cross-vendor') {
    return [
      '### HANDOFF CONTEXT',
      `Earlier turns in this conversation were handled by ${fromLabel}. You (${toLabel}) are now continuing this session.`,
      'Concise summaries of prior CLI tool actions are included inline where available. Workspace files on disk may already reflect earlier edits; rely on your own tools and inspect current files directly rather than assuming the previous agent\'s tools, MCP servers, or internal state.',
    ].join('\n')
  }
  if (handoff.kind === 'cross-vendor-return') {
    return [
      '### HANDOFF CONTEXT',
      `Your native CLI session is being resumed. Between your previous turn and now, intervening turn(s) were handled by ${fromLabel} (shown below).`,
      'Workspace files on disk may have changed during those intervening turns; inspect current file contents before making further edits.',
    ].join('\n')
  }
  if (handoff.kind === 'external-history') {
    return [
      '### HANDOFF CONTEXT',
      `Earlier turns in this conversation were handled by another model or agent in DeepSeek Harness. You (${toLabel}) are now continuing this session.`,
      'Workspace files on disk may already reflect earlier changes; rely on your own tools and inspect current files directly rather than assuming the previous agent\'s tools or internal state.',
    ].join('\n')
  }
  return null
}

/** Persist queued image slots to disk, substitute inline markers in entries, and return the `### IMAGES` section if any. */
export async function materializeImageSlots(entries, imageSlots, { images, tempDir, attachments, savedImages, translatePath, native }) {
  if (images !== true || imageSlots.length === 0 || tempDir === undefined) {
    return null
  }
  const saved = []
  const replacements = new Map()
  for (const slot of imageSlots) {
    const rawFile = await saveImageToDisk(attachments, slot.attachment, tempDir, slot.index)
    if (rawFile !== undefined) {
      const displayFile = typeof translatePath === 'function' ? translatePath(rawFile) : rawFile
      saved.push(displayFile)
      const marker = `[Attached image #${slot.index}: ${displayFile}]`
      native?.images.push({
        marker, hostPath: rawFile, path: displayFile,
        name: slot.attachment.name || 'image-' + slot.index,
        mimeType: slot.attachment.mediaType ?? 'image/png',
      })
      replacements.set(slot.token, marker)
    } else {
      replacements.set(slot.token, `[image attachment #${slot.index} unavailable]`)
    }
  }
  for (const entry of entries) {
    for (const [token, replacement] of replacements) {
      if (entry.text.includes(token)) entry.text = entry.text.split(token).join(replacement)
    }
  }
  if (Array.isArray(savedImages)) savedImages.push(...saved)
  if (native || saved.length === 0) return null
  return [
    `### IMAGES (${saved.length})`,
    'The user attached these image files to the conversation (also referenced inline at each turn). Open each one with',
    'your file-reading tool before answering, and describe what it shows instead of talking about the file itself:',
    ...saved.map((file, index) => `${index + 1}. ${file}`),
  ].join('\n')
}

/** Format a list of DSH messages into transcript entries, collecting image slots when `images === true`. */
export function formatTranscriptEntries(messages, { includeSystemPrompt, images, imageSlots, preserveToolLedger, simple = false }) {
  const entries = []
  for (const message of messages ?? []) {
    if (message === null || typeof message !== 'object') continue
    const blockOpts = {
      imageSlots: images === true ? imageSlots : undefined,
      preserveToolLedger,
    }
    if (message.role === 'system' || message.role === 'developer' || (includeSystemPrompt && message.source?.kind === 'agent-instructions')) {
      if (!includeSystemPrompt) continue
      const text = blocksToText(message.content, blockOpts)
      if (text !== '') entries.push({ role: 'system', text: `### SYSTEM\n${text}` })
      continue
    }
    if (message.role === 'user') {
      const text = blocksToText(message.content, blockOpts)
      if (text !== '') entries.push({ role: 'user', skill: message.source?.kind === 'skill-invocation', text: simple ? text : `### USER\n${text}` })
      continue
    }
    if (message.role === 'assistant') {
      const text = blocksToText(message.content, blockOpts)
      if (text !== '') entries.push({ role: 'assistant', text: `### ASSISTANT\n${text}` })
      continue
    }
    if (message.role === 'tool') {
      const text = blocksToText(message.content, blockOpts)
      const id = message.toolCallId ?? message.source?.callId
      const label = message.isError ? 'TOOL ERROR' : 'TOOL RESULT'
      entries.push({ role: 'tool', text: `### ${label}${id ? ' ' + id : ''}\n${text || '[empty result]'}` })
    }
  }
  return entries
}

/** Format permission mode guidance section when restricted. */
export function formatPermissionSection(permissionMode) {
  if (permissionMode === 'read-only') {
    return [
      '### PERMISSION MODE: READ-ONLY',
      'This session is read-only. Do not create, modify, or delete files, and do not run',
      'commands that change system or repository state. Investigate and answer only.',
    ].join('\n')
  }
  if (permissionMode === 'workspace-write') {
    return [
      '### PERMISSION MODE: WORKSPACE WRITE',
      'You may change files inside the session workspace, but not outside it, and not the',
      'system configuration it depends on.',
    ].join('\n')
  }
  return null
}

// Budget the latest user messages and their skill injections as one unit.
// Large instructions remain readable for the lifetime of this CLI request.
function budgetNativeTurn(entries, budget, { native, tempDir, translatePath }) {
  const start = entries.findLastIndex((e) => e.role === 'assistant' || e.role === 'tool') + 1
  const current = entries.slice(start)
  if (!current.some((entry) => entry.role === 'user')) return entries
  const combined = () => current.map((entry) => entry.text).join('\n\n')
  if (tempDir && combined().length > budget) {
    const spill = (name, text) => {
      const hostPath = join(tempDir, name)
      writeFileSync(hostPath, text, { mode: 0o600 })
      const path = translatePath ? translatePath(hostPath) : hostPath
      const marker = 'Read the full ' + name + ' before answering: ' + JSON.stringify(path)
      native.files.push({ name, path, marker })
      return marker
    }
    let index = 0
    for (const entry of current) {
      if (entry.skill && combined().length > budget) {
        entry.text = spill('skill-' + (++index) + '.md', entry.text)
      }
    }
    if (combined().length > budget) {
      const full = combined()
      const ref = spill('request.md', full)
      if (budget < ref.length) throw new Error('maxPromptChars is too small for the request file path.')
      // Preserve the native attachments even when the corresponding marker
      // sits in the omitted middle. The complete text is also in request.md.
      let preview = full
      const kept = [ref]
      let remaining = budget - ref.length
      for (const { marker } of [...native.images, ...native.files]) {
        if (!preview.includes(marker) || marker.length + 2 > remaining) continue
        kept.push(marker)
        remaining -= marker.length + 2
        preview = preview.replaceAll(marker, '')
      }
      kept.push(sliceOversizedText(preview, Math.max(0, remaining - 2)))
      return [{ role: 'user', text: kept.filter(Boolean).join('\n\n') }]
    }
  }
  return [...entries.slice(0, start), { role: 'user', text: combined() }]
}

async function composePrompt(options, config, delta) {
  const { cwd, includeSystemPrompt, maxPromptChars, images, preserveToolLedger = true,
    permissionMode, handoff = null, native, skillCatalog } = config
  const limit = Number.isFinite(maxPromptChars) && maxPromptChars > 0 ? maxPromptChars : DEFAULT_MAX_PROMPT_CHARS
  const list = selectCliMessages(options.messages, includeSystemPrompt, config.sessionInstructions)
  const simple = !handoff && list.every((m) => m?.role === 'user')
  const imageSlots = []
  let entries = formatTranscriptEntries(native ? await nativeMessages(list, config) : list, {
    includeSystemPrompt: includeSystemPrompt || config.sessionInstructions, images, imageSlots, preserveToolLedger, simple,
  })
  const imageSection = await materializeImageSlots(entries, imageSlots, config)

  const prefix = []
  const system = typeof options.system === 'string' ? options.system.trim() : ''
  if (!delta && includeSystemPrompt && system) {
    const cap = Math.floor(limit * 0.25)
    prefix.push('<harness_system_prompt>\n' + sliceOversizedText(system, cap) + '\n</harness_system_prompt>')
  }
  if (!delta && skillCatalog) {
    const cap = Math.min(16000, Math.floor(limit * 0.15))
    if (cap > 120) {
      const catalog = skillCatalog.length > cap ? skillCatalog.slice(0, skillCatalog.lastIndexOf('\n', cap)) : skillCatalog
      if (catalog.includes('\n')) prefix.push(catalog)
    }
  }
  const notice = formatHandoffSection(handoff)
  if (notice) prefix.push(notice)

  // The CLI already receives cwd and sandbox policy via its native transport.
  const suffix = [imageSection, config.toolInstructions].filter(Boolean)
  if (includeSystemPrompt) {
    const permission = formatPermissionSection(permissionMode)
    if (permission) suffix.push(permission)
    suffix.push([
      delta ? 'DeepSeek Harness is continuing this session with one model turn.' : 'DeepSeek Harness is routing one model turn to you.',
      'Session workspace: ' + cwd,
      'Reply with the assistant message for this session, in the language of the last USER message.',
      'Do not echo the transcript, do not print section headers, and do not ask interactive follow-up questions.',
      'If the request needs file edits or commands, do them in the session workspace.',
    ].join('\n'))
  }

  const overhead = [...prefix, ...suffix].reduce((sum, section) => sum + section.length + 2, 0)
  if (config.toolInstructions && overhead >= limit) throw new Error('maxPromptChars is too small for tool and permission instructions.')
  const budget = Math.max(0, limit - overhead)
  if (native) entries = budgetNativeTurn(entries, budget, config)
  const body = trimTranscriptEntries(entries, budget)
  let prompt = [...prefix, body, ...suffix].filter(Boolean).join('\n\n')
  if (native) {
    native.images = native.images.filter((image) => prompt.includes(image.marker))
    if (config.savedImages) config.savedImages.splice(0, config.savedImages.length, ...native.images.map((i) => i.path))
    // Both Codex transports attach images separately (-i or localImage).
    if (native.provider === 'codex' && native.images.length) {
      for (const image of native.images) prompt = prompt.replace(image.marker, '')
      prompt = prompt.trim()
    }
  }
  return sliceOversizedText(prompt, limit)
}

export function buildPrompt(options, config) {
  return composePrompt(options, config, false)
}

export function buildDeltaPrompt(messages, config) {
  return composePrompt({ messages }, config, true)
}

