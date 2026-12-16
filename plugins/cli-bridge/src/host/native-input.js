import { pipeline } from 'node:stream/promises'
import { createWriteStream, readFileSync, writeFileSync } from 'node:fs'
import { extname, join, posix, win32 } from 'node:path'
import { pathToFileURL } from 'node:url'

const skillName = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const skillToken = (provider, name) => (provider === 'codex' ? '$' : '/') + name

// Only use the host's structured catalog, never forward instructions for the
// DSH-only skill tool to a CLI. A replacement (including an empty one) wins.
export function nativeSkillCatalog(messages) {
  const source = messages?.findLast((m) => m?.source?.kind === 'skill-catalog')?.source
  if (!Array.isArray(source?.entries)) return ''
  // A catalog must not turn every listed name into an explicit invocation.
  const lines = source.entries.filter((e) => typeof e?.name === 'string' && skillName.test(e.name))
    .map((e) => '- ' + e.name + ' — ' + String(e.description ?? '').replace(/\s+/g, ' ').trim())
  return lines.length ? ['Workspace skills (use locally available skills or the supplied instructions):', ...lines].join('\n') : ''
}

function displayPath(path, translatePath) {
  return translatePath && /^(?:[A-Za-z]:[\\/]|\\\\wsl[.$])/i.test(path) ? translatePath(path) : path
}

function skillText(message, label, translatePath) {
  const name = message.source.name
  const raw = !Array.isArray(message.content) ? String(message.content ?? '') :
    message.content.map((b) => b?.type === 'text' ? b.text : '').join('\n')
  const match = /^<skill_content name="([^"]+)">\s*<skill_resources>([\s\S]*?)<\/skill_resources>\s*<skill_instructions>\r?\n?([\s\S]*)<\/skill_instructions>\s*<\/skill_content>\s*$/.exec(raw)
  if (!match || match[1] !== name) return raw
  const resources = match[2].trim().replace(/^Base directory for this skill: (.+)$/m, (_, path) =>
    'Base directory: ' + displayPath(path.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&'), translatePath))
  return ['Skill ' + label + ' (instructions supplied for this request)', resources, match[3].trim()].join('\n')
}

// DSH's LLM service projects a file to a separate text block before dispatch.
// Match that complete envelope only. Paths and file names are JSON strings.
const fileHandle = /^\[File ("(?:[^"\\]|\\.)*") \((\d+) bytes, sha256:([a-f0-9]{8})\): verbatim read-only copy saved at ("(?:[^"\\]|\\.)*")\. Read that path [^\r\n]*\]$/i

function fileText(name, path, native, translatePath, info = '') {
  if (!path) return '[file attachment unavailable: ' + name + ']'
  const file = displayPath(path, translatePath)
  const mention = /\s/.test(file) ? '@"' + file + '"' : '@' + file
  const marker = '[Read-only file ' + JSON.stringify(name) + info + '] ' + mention
  native.files.push({ name, path: file, marker })
  return marker
}

function userText(text, skills, native, translatePath) {
  const handle = fileHandle.exec(text)
  if (handle) {
    try {
      return fileText(JSON.parse(handle[1]), JSON.parse(handle[4]), native, translatePath,
        ' (' + handle[2] + ' bytes, sha256:' + handle[3] + ')')
    } catch { return text }
  }
  // The composer and stored transcript always use /name. Translate only the
  // outgoing copy of a gesture that DSH resolved in this batch.
  if (skills.size) {
    text = text.replace(/(^|\s)\/([a-z0-9-]+)(?=\s|$)/g, (all, space, name) => {
      if (!skills.has(name)) return all
      skills.set(name, true)
      return space + skillToken(native.provider, name)
    })
  }
  return text.replace(/(^|\s)@(?:"([^"\r\n]+)"|([^\s"]+))/g, (all, space, quoted, plain) => {
    const raw = quoted ?? plain
    const path = translatePath && !win32.isAbsolute(raw) ? raw.replaceAll('\\', '/') : displayPath(raw, translatePath)
    const marker = quoted ? '@"' + path + '"' : '@' + path
    if (quoted || /[./\\]/.test(path) || /^[A-Z][A-Z0-9_-]+$/.test(path)) {
      native.files.push({ name: win32.basename(path), path, marker })
    }
    return space + marker
  })
}

async function filePath(ref, attachments, tempDir, index) {
  try {
    const path = attachments?.fileHostPath?.(ref)
    if (path) return path
  } catch { /* try the stream below */ }
  if (ref?.path) return ref.path
  if (!tempDir || !attachments?.readFileStream || !ref?.attachmentId) return
  const extension = extname(String(ref.name ?? ''))
  const path = join(tempDir, 'file-' + index + (/^\.[\w-]{1,16}$/.test(extension) ? extension : ''))
  try {
    await pipeline(attachments.readFileStream(ref), createWriteStream(path, { flags: 'wx', mode: 0o600 }))
    return path
  } catch { /* surface an unavailable file marker */ }
}

export async function nativeMessages(messages, { native, attachments, translatePath, tempDir }) {
  let fileIndex = 0
  const result = messages.slice()
  for (let start = 0; start < messages.length;) {
    if (messages[start]?.role !== 'user') {
      start++
      continue
    }
    // The instruction block may appear on either side of a user message
    // after a history rebuild. Never let a name cross a turn boundary.
    const skills = new Map()
    const injections = []
    let end = start
    while (messages[end]?.role === 'user') {
      const source = messages[end].source
      if (source?.kind === 'skill-invocation' && typeof source.name === 'string' && skillName.test(source.name)) {
        skills.set(source.name, false)
        injections.push(end)
      }
      end++
    }
    const convert = (text) => userText(text, skills, native, translatePath)
    for (let i = start; i < end; i++) {
      const message = messages[i]
      const source = message.source?.kind
      if (source && source !== 'user') continue
      if (typeof message.content === 'string') {
        result[i] = { ...message, content: convert(message.content) }
        continue
      }
      if (!Array.isArray(message.content)) continue
      const content = []
      for (const block of message.content) {
        if (block?.type === 'text') {
          content.push({ ...block, text: convert(String(block.text ?? '')) })
        } else if (block?.type === 'file') {
          const ref = block.attachment
          const path = await filePath(ref, attachments, tempDir, ++fileIndex)
          content.push({ type: 'text', text: fileText(ref?.name ?? 'unnamed', path, native, translatePath) })
        } else {
          content.push(block)
        }
      }
      result[i] = { ...message, content }
    }
    for (const i of injections) {
      const message = messages[i]
      const { name } = message.source
      // Avoid invoking the same skill again in the instruction heading.
      const label = skills.get(name) ? name : skillToken(native.provider, name)
      result[i] = { ...message, content: skillText(message, label, translatePath) }
    }
    start = end
  }
  return result
}

function resourceLink(file, cwd) {
  const windows = win32.isAbsolute(cwd) && !posix.isAbsolute(cwd)
  const path = windows ? win32 : posix
  if (!path.isAbsolute(file.path) && !path.isAbsolute(cwd)) return null
  const absolute = path.resolve(cwd, file.path)
  return { type: 'resource_link', name: file.name, uri: pathToFileURL(absolute, { windows }).href }
}

// Replace inline image markers only after history trimming and ACP negotiation.
// Keep text paths for agents without vision and for headless fallback.
function imageBlocks(prompt, images, claude) {
  const blocks = []
  let offset = 0
  for (const image of images) {
    const index = prompt.indexOf(image.marker, offset)
    if (index < 0) continue
    let data
    try { data = readFileSync(image.hostPath).toString('base64') } catch { continue }
    if (index > offset) blocks.push({ type: 'text', text: prompt.slice(offset, index) })
    blocks.push(claude
      ? { type: 'image', source: { type: 'base64', media_type: image.mimeType, data } }
      : { type: 'image', mimeType: image.mimeType, data })
    offset = index + image.marker.length
  }
  if (offset < prompt.length) blocks.push({ type: 'text', text: prompt.slice(offset) })
  return blocks
}

export function acpContent(prompt, native, cwd, capabilities) {
  const vision = capabilities?.image === true
  const blocks = imageBlocks(prompt, vision ? native.images : [], false)
  const seen = new Set()
  const files = vision ? native.files : [...native.files, ...native.images]
  for (const file of files) {
    if (!prompt.includes(file.marker)) continue
    let link
    try { link = resourceLink(file, cwd) } catch { continue }
    if (link && !seen.has(link.uri)) {
      if (file.mimeType) link.mimeType = file.mimeType
      blocks.push(link)
      seen.add(link.uri)
    }
  }
  return blocks
}

export function headlessInput(provider, prompt, native, tempDir, translatePath) {
  if (provider.id === 'claude' && provider.promptOnStdin) {
    const content = imageBlocks(prompt, native.images, true)
    const message = { type: 'user', message: { role: 'user', content }, parent_tool_use_id: null, session_id: '' }
    return { streamInput: true, stdinText: JSON.stringify(message) + '\n' }
  }
  if (provider.id === 'grok' && Buffer.byteLength(prompt) > 16000) {
    const file = join(tempDir, 'prompt.txt')
    writeFileSync(file, prompt, { mode: 0o600 })
    return { promptFile: displayPath(file, translatePath) }
  }
  return { stdinText: provider.promptOnStdin ? prompt : undefined }
}
