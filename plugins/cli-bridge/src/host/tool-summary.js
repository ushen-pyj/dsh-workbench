/**
 * Human-readable process step summarizer for external vendor CLIs
 * (Codex, Antigravity, Claude Code, Grok Build).
 *
 * Produces a concise single-line summary (`▸ ...`) suitable for DSH's
 * collapsed reasoning preview and cross-vendor action ledger, plus an optional
 * compact detail line shown when the user expands the row.
 */

/** Collapse one value into a single trimmed line capped at `maxLen`. */
export function shortValue(value, maxLen = 160) {
  if (value === undefined || value === null) return ''
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  if (typeof text !== 'string') return ''
  const collapsed = text.replace(/\s+/g, ' ').trim()
  return collapsed.length > maxLen ? `${collapsed.slice(0, maxLen)}…` : collapsed
}

/** Shorten one tool output for the process log. */
export function describeToolOutput(output) {
  if (typeof output !== 'string' || output.trim() === '') return ''
  const text = output.replace(/\r/g, '').replace(/\s+/g, ' ').trim()
  if (text === '') return ''
  return text.length > 240 ? `${text.slice(0, 240)}…` : text
}

/** Wrap a command or detail snippet in Markdown inline code without breaking on backticks. */
function inlineCode(text) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim()
  if (clean === '') return ''
  const ticks = clean.includes('`') ? '``' : '`'
  const padded = (clean.startsWith('`') || clean.endsWith('`')) ? ` ${clean} ` : clean
  return `${ticks}${padded}${ticks}`
}

/** Strip matching outer single or double quotes. */
function unquote(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (trimmed.length >= 2) {
    if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
      return trimmed.slice(1, -1)
    }
  }
  return trimmed
}

/** Shorten a filesystem path to at most the last 2 meaningful segments. */
export function shortPath(rawPath) {
  if (typeof rawPath !== 'string') return ''
  const cleaned = unquote(rawPath).replace(/\\/g, '/').replace(/\/+/g, '/').replace(/^\.\//, '').replace(/\/$/, '')
  if (cleaned === '' || cleaned === '.') return '.'
  if (/^[a-zA-Z]:$/.test(cleaned)) return `${cleaned}/`
  const parts = cleaned.split('/').filter((part) => part !== '' && part !== '.')
  if (parts.length === 0) return cleaned
  if (parts.length <= 2) return parts.join('/')
  return parts.slice(-2).join('/')
}

/** Deduplicate non-empty strings while preserving order. */
function uniqueList(items, limit = 3) {
  const out = []
  const seen = new Set()
  for (const raw of items) {
    const item = typeof raw === 'string' ? raw.trim() : ''
    if (item === '' || seen.has(item)) continue
    seen.add(item)
    out.push(item)
    if (out.length >= limit) break
  }
  return out
}

function formatList(items, totalCount = items.length) {
  if (items.length === 0) return ''
  const extra = totalCount > items.length ? ` 等 ${totalCount} 项` : ''
  return `${items.join('、')}${extra}`
}

function truncateText(text, maxLen = 88) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim()
  if (clean.length <= maxLen) return clean
  return `${clean.slice(0, maxLen)}…`
}

/**
 * Format a tool-start block:
 * - Line 1 (`▸ ...`) stays clean for DSH's collapsed preview and `extractCliActionLine`.
 * - Optional Line 2 uses a Markdown hard break (`  \n`, no blank line) so streaming
 *   `latestCompletedParagraphFirstLine` keeps showing Line 1 while expanding reveals
 *   the original command/arguments on its own line.
 */
export function formatToolBlock(summary, detail = '', prefix = '') {
  const head = `▸ ${prefix}${summary.replace(/^▸\s*/, '').trim()}`
  const cleanDetail = shortValue(detail, 420)
  if (cleanDetail === '' || cleanDetail === summary.trim()) {
    return `${head}\n`
  }
  return `${head}  \n${inlineCode(cleanDetail)}\n`
}

/** Unwrap outer shell invocation wrappers (`/bin/bash -lc "..."`, `powershell.exe -Command '...'`, `cmd /c ...`). */
export function unwrapShellWrapper(command) {
  if (typeof command !== 'string') return ''
  let current = command.replace(/\r\n/g, '\n').trim()
  for (let depth = 0; depth < 3; depth += 1) {
    // POSIX shells: /bin/bash -lc "...", bash -c '...', sh -lc "..."
    const posix = /^(?:\/\S*\/)?(?:ba|z|da|a)?sh(?:\.exe)?\s+(?:-[a-zA-Z]+\s+)*-[a-zA-Z]*c\s+([\s\S]+)$/.exec(current)
    if (posix !== null) {
      const inner = posix[1].trim()
      const unwrapped = unquoteShellArg(inner)
      if (unwrapped !== '' && unwrapped !== current) {
        current = unwrapped
        continue
      }
    }
    // PowerShell: powershell.exe -NoProfile -NonInteractive -Command '...'
    const pwsh = /^(?:powershell(?:\.exe)?|pwsh(?:\.exe)?)\s+(?:-[A-Za-z]+(?:\s+(?!-Command\b|-c\b)\S+)?\s+)*(?:-Command|-c)\s+([\s\S]+)$/i.exec(current)
    if (pwsh !== null) {
      const inner = pwsh[1].trim()
      const unwrapped = unquoteShellArg(inner)
      if (unwrapped !== '' && unwrapped !== current) {
        current = unwrapped
        continue
      }
    }
    // Windows cmd: cmd /c "..."
    const cmd = /^cmd(?:\.exe)?\s+\/[a-zA-Z]*c\s+([\s\S]+)$/i.exec(current)
    if (cmd !== null) {
      const inner = cmd[1].trim()
      const unwrapped = unquoteShellArg(inner)
      if (unwrapped !== '' && unwrapped !== current) {
        current = unwrapped
        continue
      }
    }
    break
  }
  return current.trim()
}

/** Unquote a single wrapped shell argument, unescaping `\"` inside double-quoted strings. */
function unquoteShellArg(raw) {
  if (raw.length < 2) return raw
  const first = raw[0]
  const last = raw[raw.length - 1]
  if (first === "'" && last === "'") {
    return raw.slice(1, -1).replace(/'\\''/g, "'")
  }
  if (first === '"' && last === '"') {
    return raw.slice(1, -1).replace(/\\(["\\$`])/g, '$1')
  }
  return raw
}

/** Split one shell line into quote-aware tokens (up to the first pipe/redirect if requested). */
function tokenizeShell(text) {
  const tokens = []
  let current = ''
  let quote = null
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quote !== null) {
      if (ch === '\\' && quote === '"' && i + 1 < text.length) {
        current += text[i + 1]
        i += 1
        continue
      }
      if (ch === quote) {
        quote = null
        continue
      }
      current += ch
      continue
    }
    if (ch === "'" || ch === '"') {
      quote = ch
      continue
    }
    if (/\s/.test(ch)) {
      if (current !== '') {
        tokens.push(current)
        current = ''
      }
      continue
    }
    if (ch === '\\' && i + 1 < text.length) {
      current += text[i + 1]
      i += 1
      continue
    }
    current += ch
  }
  if (current !== '') tokens.push(current)
  return tokens
}

/** Split a compound shell command on top-level `;` / `&&` / `||`, keeping heredoc bodies attached to their owning command. */
function splitShellSegments(command) {
  const heredocIdx = command.search(/<<-?\s*['"]?[A-Za-z_]\w*['"]?/)
  if (heredocIdx < 0) return splitSimpleSegments(command)

  // Find the last top-level separator (`;`, `&&`, `||`, `\n`) before the heredoc operator.
  let splitAt = -1
  let quote = null
  for (let i = 0; i < heredocIdx; i += 1) {
    const ch = command[i]
    if (quote !== null) {
      if (ch === '\\' && quote === '"' && i + 1 < heredocIdx) { i += 1; continue }
      if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"') { quote = ch; continue }
    if (ch === ';' || ch === '\n') splitAt = i + 1
    else if ((ch === '&' && command[i + 1] === '&') || (ch === '|' && command[i + 1] === '|')) {
      splitAt = i + 2
      i += 1
    }
  }
  if (splitAt > 0) {
    const prefix = splitSimpleSegments(command.slice(0, splitAt))
    const tail = command.slice(splitAt).trim()
    return tail !== '' ? [...prefix, tail] : prefix
  }
  return [command.trim()]
}

function splitSimpleSegments(command) {
  const segments = []
  let cur = ''
  let quote = null
  for (let i = 0; i < command.length; i += 1) {
    const ch = command[i]
    if (quote !== null) {
      if (ch === '\\' && quote === '"' && i + 1 < command.length) {
        cur += ch + command[i + 1]
        i += 1
        continue
      }
      if (ch === quote) quote = null
      cur += ch
      continue
    }
    if (ch === "'" || ch === '"') {
      quote = ch
      cur += ch
      continue
    }
    if (ch === ';' || ch === '\n') {
      if (cur.trim() !== '') segments.push(cur.trim())
      cur = ''
      continue
    }
    if ((ch === '&' && command[i + 1] === '&') || (ch === '|' && command[i + 1] === '|')) {
      if (cur.trim() !== '') segments.push(cur.trim())
      cur = ''
      i += 1
      continue
    }
    cur += ch
  }
  if (cur.trim() !== '') segments.push(cur.trim())
  return segments
}

/** Whether a shell segment is just boilerplate navigation/environment setup. */
function isBoilerplateSegment(segment) {
  return /^(?:pwd|true|echo\s+['"]?[-=]+['"]?|cd\s+\S+|set\s+-[a-zA-Z]+|export\s+\w+=.*|command\s+-v\s+\S+|which\s+\S+|\$[A-Za-z_]\w*\s*=.*)$/i.test(segment.trim())
}

/** Extract path-like string literals from an inline Python/Node snippet. */
function extractScriptPaths(script) {
  const paths = []
  const patterns = [
    /(?:Path|open)\(\s*[rRuUbBfF]?['"]([^'"\n]{1,180})['"]/g,
    /['"]((?:[A-Za-z]:[/\\])?(?:[\w.\u4e00-\u9fff -]+\/)+[\w.\u4e00-\u9fff -]+(?:\.[A-Za-z0-9]+)?)['"]/g,
    /['"]([\w.\u4e00-\u9fff -]+\.(?:lua|ts|tsx|js|jsx|mjs|cjs|json|md|yml|yaml|toml|py|cs|cpp|h|proto|xml|txt|csv|sh|ps1|css|html))['"]/gi,
  ]
  for (const re of patterns) {
    let match
    while ((match = re.exec(script)) !== null) {
      const candidate = match[1].trim()
      if (candidate === '' || candidate.startsWith('http://') || candidate.startsWith('https://')) continue
      if (/^[\w]+$/.test(candidate) || /[=;{}()]/.test(candidate)) continue
      paths.push(shortPath(candidate))
    }
  }
  return uniqueList(paths, 4)
}

/** Extract search keywords/patterns from an inline Python script (e.g. `keys=[...]`, `re.search(...)`). */
function extractScriptKeywords(script) {
  const out = []
  const listMatch = /\b(?:keys|patterns|terms|words|targets|needles|keywords)\s*=\s*\[([^\]]{1,240})\]/i.exec(script)
  if (listMatch !== null) {
    const strRe = /['"]([^'"\n]{1,80})['"]/g
    let m
    while ((m = strRe.exec(listMatch[1])) !== null) out.push(m[1])
  }
  const reMatch = /re\.(?:search|findall|compile|finditer)\(\s*[rR]?['"]([^'"\n]{1,80})['"]/g
  let m
  while ((m = reMatch.exec(script)) !== null) out.push(m[1])
  return uniqueList(out, 3)
}

/** Summarize an inline `python` / `python3` / `node` script invocation. */
function classifyInlineScript(segment) {
  const isPython = /^(?:python3?|py)(?:\.exe)?\b/i.test(segment)
  const isNode = /^node(?:\.exe)?\b/i.test(segment)
  if (!isPython && !isNode) return null
  // Ignore plain script file execution like `python3 scripts/check.py` (no `-c`, `-e`, or heredoc).
  const isInline = /\s-(?:c|e)\s|<<-?\s*['"]?\w+['"]?|\s-\s*<</.test(segment)
  if (!isInline) return null

  const paths = extractScriptPaths(segment)
  const keywords = extractScriptKeywords(segment)

  const writesFile = /\b(?:write_text|write_bytes|writeFileSync|writeFile|unlink|rmtree|rename)\b|open\([^)]*['"][wax+]/i.test(segment)
  const walksDir = /\b(?:os\.walk|rglob|glob|listdir|scandir|readdirSync)\b/i.test(segment)
  const readsFile = /\b(?:read_text|read_bytes|readlines|readline|readFileSync|readFile|open\()\b/i.test(segment)
  const searches = keywords.length > 0 || /\b(?:re\.search|re\.findall|re\.finditer|re\.compile)\b/i.test(segment)

  if (writesFile) {
    return {
      kind: 'edit',
      summary: paths.length > 0 ? `修改 ${formatList(paths.slice(0, 3), paths.length)}` : '运行脚本修改文件',
    }
  }
  if (searches && keywords.length > 0) {
    const target = paths.length > 0 ? `（${formatList(paths.slice(0, 2), paths.length)}）` : ''
    return {
      kind: 'search',
      summary: `搜索 ${keywords.map((k) => `"${truncateText(k, 32)}"`).join(' / ')}${target}`,
    }
  }
  if (walksDir && !readsFile) {
    return {
      kind: 'list',
      summary: paths.length > 0 ? `浏览目录 ${formatList(paths.slice(0, 3), paths.length)}` : '浏览工作区目录',
    }
  }
  if (readsFile || paths.length > 0) {
    if (walksDir) {
      return {
        kind: 'search',
        summary: paths.length > 0 ? `检索 ${formatList(paths.slice(0, 3), paths.length)}` : '检索工作区文件',
      }
    }
    return {
      kind: 'read',
      summary: paths.length > 0 ? `读取 ${formatList(paths.slice(0, 3), paths.length)}` : '读取文件内容',
    }
  }
  return null
}

/** Summarize a PowerShell cmdlet segment. */
function classifyPowerShell(segment) {
  if (/^\s*Get-ChildItem\b/i.test(segment) || /^\s*(?:gci|dir)\s+-/i.test(segment)) {
    const pathMatch = /-(?:LiteralPath|Path)\s+(?:"([^"]+)"|'([^']+)'|(\S+))/i.exec(segment)
    const rawTarget = pathMatch?.[1] ?? pathMatch?.[2] ?? pathMatch?.[3]
    const filterMatch = /-Filter\s+(?:"([^"]+)"|'([^']+)'|(\S+))/i.exec(segment)
    const filter = filterMatch?.[1] ?? filterMatch?.[2] ?? filterMatch?.[3]
    const target = rawTarget ? shortPath(rawTarget) : ''
    if (filter) return { kind: 'find', summary: target ? `在 ${target} 查找 ${filter}` : `查找文件 ${filter}` }
    return { kind: 'list', summary: target ? `列出 ${target}` : '列出目录' }
  }
  if (/^\s*(?:Get-Content|gc|type)\b/i.test(segment)) {
    const pathMatch = /-(?:LiteralPath|Path)\s+(?:"([^"]+)"|'([^']+)'|(\S+))/i.exec(segment)
    const tokens = tokenizeShell(segment)
    const fallback = tokens.slice(1).find((t) => !t.startsWith('-'))
    const target = shortPath(pathMatch?.[1] ?? pathMatch?.[2] ?? pathMatch?.[3] ?? fallback ?? '')
    return { kind: 'read', summary: target ? `读取 ${target}` : '读取文件' }
  }
  if (/^\s*(?:Select-String|sls)\b/i.test(segment)) {
    const patMatch = /-Pattern\s+(?:"([^"]+)"|'([^']+)'|(\S+))/i.exec(segment)
    const pathMatch = /-(?:LiteralPath|Path)\s+(?:"([^"]+)"|'([^']+)'|(\S+))/i.exec(segment)
    const pat = truncateText(patMatch?.[1] ?? patMatch?.[2] ?? patMatch?.[3] ?? '', 48)
    const target = pathMatch ? shortPath(pathMatch[1] ?? pathMatch[2] ?? pathMatch[3]) : ''
    if (pat && target) return { kind: 'search', summary: `在 ${target} 中搜索 "${pat}"` }
    if (pat) return { kind: 'search', summary: `搜索 "${pat}"` }
    return { kind: 'search', summary: '搜索文本' }
  }
  return null
}

/** Return the portion of a shell segment before the first unquoted pipe (`|`) or redirection (`>`, `2>`). */
function stripAfterPipeOrRedirect(segment) {
  let quote = null
  for (let i = 0; i < segment.length; i += 1) {
    const ch = segment[i]
    if (quote !== null) {
      if (ch === '\\' && quote === '"' && i + 1 < segment.length) { i += 1; continue }
      if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"') { quote = ch; continue }
    if (ch === '\\' && i + 1 < segment.length) { i += 1; continue }
    if (ch === '|' && segment[i + 1] !== '|') {
      return segment.slice(0, i).trim()
    }
    if (ch === '>') {
      // Also strip a preceding fd digit like `2>` or `1>`.
      const cut = i > 0 && /[0-9]/.test(segment[i - 1]) && (i === 1 || /\s/.test(segment[i - 2])) ? i - 1 : i
      return segment.slice(0, cut).trim()
    }
  }
  return segment.trim()
}

/** Classify a single non-compound shell command segment into `{ kind, summary }`. */
function classifySingleSegment(rawSegment) {
  const segment = rawSegment.trim()
  if (segment === '') return null

  const inlineScript = classifyInlineScript(segment)
  if (inlineScript !== null) return inlineScript

  const pwsh = classifyPowerShell(segment)
  if (pwsh !== null) return pwsh

  // Focus on the primary command before unquoted pipes/redirects (`| head`, `2>/dev/null`).
  const beforePipe = stripAfterPipeOrRedirect(segment)
  const tokens = tokenizeShell(beforePipe)
  if (tokens.length === 0) return null

  // Skip leading `env FOO=bar` assignments.
  let idx = 0
  while (idx < tokens.length && (/^[A-Za-z_]\w*=/.test(tokens[idx]) || tokens[idx] === 'env')) {
    idx += 1
  }
  const cmd = (tokens[idx] ?? '').replace(/^.*\//, '').replace(/\.exe$/i, '').toLowerCase()
  const args = tokens.slice(idx + 1)
  if (cmd === '') return null

  // ripgrep (`rg`)
  if (cmd === 'rg') {
    let filesOnly = false
    const globs = []
    const positional = []
    const valueFlags = new Set(['-g', '--glob', '--iglob', '-t', '--type', '-T', '--type-not', '-m', '--max-count', '-A', '-B', '-C', '--context', '-f', '--file', '-e', '--regexp', '--max-depth'])
    const patterns = []
    for (let i = 0; i < args.length; i += 1) {
      const arg = args[i]
      if (arg === '--files') {
        filesOnly = true
        continue
      }
      if (arg === '--') {
        positional.push(...args.slice(i + 1))
        break
      }
      if (arg === '-g' || arg === '--glob' || arg === '--iglob') {
        const val = args[++i]
        const cleaned = val ? unquote(val).replace(/^["']+|["']+$/g, '') : ''
        if (cleaned && !cleaned.startsWith('!')) globs.push(cleaned)
        continue
      }
      if (arg === '-e' || arg === '--regexp') {
        const val = args[++i]
        if (val) patterns.push(val)
        continue
      }
      if (valueFlags.has(arg)) {
        i += 1
        continue
      }
      if (arg.startsWith('-')) continue
      positional.push(arg)
    }
    if (filesOnly) {
      const target = positional.length > 0 ? shortPath(positional[0]) : ''
      const globText = formatList(uniqueList(globs, 3), globs.length)
      if (globText && target) return { kind: 'find', summary: `在 ${target} 查找文件 ${globText}` }
      if (globText) return { kind: 'find', summary: `查找文件 ${globText}` }
      if (target) return { kind: 'list', summary: `列出 ${target} 的文件` }
      return { kind: 'list', summary: '列出工作区文件' }
    }
    const query = truncateText(patterns[0] ?? positional[0] ?? '', 48)
    const searchPaths = patterns.length > 0 ? positional : positional.slice(1)
    const target = searchPaths.length > 0 ? formatList(uniqueList(searchPaths.map(shortPath), 2), searchPaths.length) : ''
    if (query && target) return { kind: 'search', summary: `在 ${target} 中搜索 "${query}"` }
    if (query) return { kind: 'search', summary: `搜索 "${query}"` }
    return { kind: 'search', summary: '搜索文件内容' }
  }

  // grep / egrep / fgrep / git grep
  if (cmd === 'grep' || cmd === 'egrep' || cmd === 'fgrep') {
    const patterns = []
    const positional = []
    const valueFlags = new Set(['-e', '-f', '-m', '-A', '-B', '-C', '--include', '--exclude', '--exclude-dir'])
    for (let i = 0; i < args.length; i += 1) {
      const arg = args[i]
      if (arg === '-e') {
        const val = args[++i]
        if (val) patterns.push(val)
        continue
      }
      if (valueFlags.has(arg)) {
        i += 1
        continue
      }
      if (arg.startsWith('-')) continue
      positional.push(arg)
    }
    const query = truncateText(patterns[0] ?? positional[0] ?? '', 48)
    const searchPaths = patterns.length > 0 ? positional : positional.slice(1)
    const target = searchPaths.length > 0 ? formatList(uniqueList(searchPaths.map(shortPath), 2), searchPaths.length) : ''
    if (query && target) return { kind: 'search', summary: `在 ${target} 中搜索 "${query}"` }
    if (query) return { kind: 'search', summary: `搜索 "${query}"` }
    return { kind: 'search', summary: '搜索文件内容' }
  }

  // cat / head / tail / nl / less / bat
  if (cmd === 'cat' || cmd === 'head' || cmd === 'tail' || cmd === 'nl' || cmd === 'bat') {
    const valueFlags = new Set(['-n', '-c', '-b', '-w', '-s', '--lines', '--bytes'])
    const files = []
    for (let i = 0; i < args.length; i += 1) {
      const arg = args[i]
      if (valueFlags.has(arg)) { i += 1; continue }
      if (arg.startsWith('-')) continue
      files.push(shortPath(arg))
    }
    const unique = uniqueList(files, 3)
    if (unique.length > 0) return { kind: 'read', summary: `读取 ${formatList(unique, files.length)}` }
    return { kind: 'read', summary: '读取文件' }
  }

  // sed -n '1,100p' file
  if (cmd === 'sed') {
    const hasInPlace = args.some((a) => a === '-i' || a.startsWith('-i'))
    if (!hasInPlace) {
      let range = ''
      const files = []
      for (let i = 0; i < args.length; i += 1) {
        const arg = args[i]
        if (arg === '-e' || arg === '-f') {
          const expr = args[++i] ?? ''
          const m = /^(\d+),(\d+)p$/.exec(expr.trim())
          if (m) range = `:${m[1]}-${m[2]}`
          continue
        }
        if (arg.startsWith('-')) continue
        const m = /^(\d+),(\d+)p$/.exec(arg.trim())
        if (m && range === '' && files.length === 0) {
          range = `:${m[1]}-${m[2]}`
          continue
        }
        if (range === '' && files.length === 0 && /[psdg/!]$/.test(arg) && !arg.includes('.')) {
          continue
        }
        files.push(shortPath(arg))
      }
      const unique = uniqueList(files, 2)
      if (unique.length > 0) return { kind: 'read', summary: `读取 ${unique[0]}${range}${unique.length > 1 ? ` 等 ${files.length} 个文件` : ''}` }
    }
  }

  // ls / dir / tree
  if (cmd === 'ls' || cmd === 'dir' || cmd === 'tree') {
    const targets = args.filter((a) => !a.startsWith('-')).map(shortPath)
    const unique = uniqueList(targets, 3)
    if (unique.length > 0) return { kind: 'list', summary: `列出 ${formatList(unique, targets.length)}` }
    return { kind: 'list', summary: '列出当前目录' }
  }

  // find / fd
  if (cmd === 'find' || cmd === 'fd') {
    const dirs = []
    const names = []
    for (let i = 0; i < args.length; i += 1) {
      const arg = args[i]
      if (arg === '-name' || arg === '-iname' || arg === '-path') {
        const val = args[++i]
        if (val) names.push(val)
        continue
      }
      if (arg.startsWith('-') || arg === '(' || arg === ')' || arg === '!') continue
      if (dirs.length < 2 && names.length === 0) dirs.push(shortPath(arg))
    }
    const dirText = formatList(uniqueList(dirs, 2), dirs.length)
    const nameText = formatList(uniqueList(names, 2), names.length)
    if (nameText && dirText && dirText !== '.') return { kind: 'find', summary: `在 ${dirText} 查找 ${nameText}` }
    if (nameText) return { kind: 'find', summary: `查找文件 ${nameText}` }
    if (dirText) return { kind: 'find', summary: `查找 ${dirText} 中的文件` }
    return { kind: 'find', summary: '查找文件' }
  }

  // VCS / build / test commands get crisp direct phrasing
  if (cmd === 'git' || cmd === 'svn') {
    const vcsValueFlags = new Set(['-C', '-r', '-c', '-m', '-n', '--show-item', '--format', '--pretty', '--limit', '-l'])
    const positional = []
    for (let i = 0; i < args.length; i += 1) {
      const arg = args[i]
      if (vcsValueFlags.has(arg)) { i += 1; continue }
      if (arg.startsWith('-')) continue
      positional.push(arg)
    }
    const sub = positional[0] ?? ''
    const rest = positional.slice(1, 3).map(shortPath)
    const suffix = rest.length > 0 ? ` ${rest.join(' ')}` : ''
    return { kind: 'run', summary: `运行 ${cmd}${sub ? ` ${sub}` : ''}${suffix}` }
  }
  if (cmd === 'pnpm' || cmd === 'npm' || cmd === 'yarn' || cmd === 'pytest' || cmd === 'cargo' || cmd === 'go' || cmd === 'mvn' || cmd === 'gradle') {
    const compact = [cmd, ...args.slice(0, 3)].join(' ')
    return { kind: 'run', summary: `运行 ${truncateText(compact, 72)}` }
  }

  return { kind: 'run', summary: `运行 ${truncateText(beforePipe, 84)}` }
}

/**
 * Describe a shell command (`codex` `command_execution`, Claude `Bash`, Antigravity `run_command`, etc.).
 * Returns `{ summary, detail }` where `detail` is omitted when redundant with `summary`.
 */
export function describeShellCommand(rawCommand, hint = '') {
  const cleanRaw = typeof rawCommand === 'string' ? rawCommand.replace(/\s+/g, ' ').trim() : ''
  const cleanHint = typeof hint === 'string' ? hint.replace(/\s+/g, ' ').trim() : ''
  if (cleanRaw === '') {
    return { summary: cleanHint !== '' ? cleanHint : '运行命令', detail: '' }
  }

  const unwrapped = unwrapShellWrapper(rawCommand)
  const allSegments = splitShellSegments(unwrapped)
  const meaningful = allSegments.filter((seg) => !isBoilerplateSegment(seg))
  const activeSegments = meaningful.length > 0 ? meaningful : allSegments

  const classified = activeSegments
    .map((seg) => classifySingleSegment(seg))
    .filter((entry) => entry !== null)

  let summary = ''
  if (classified.length === 1) {
    summary = classified[0].summary
  } else if (classified.length > 1) {
    // Merge same-kind lists (e.g. `ls -la; ls -la docs`) or join top 2 summaries.
    const uniqueSummaries = uniqueList(classified.map((c) => c.summary), 3)
    if (classified.every((c) => c.kind === 'list')) {
      const merged = uniqueList(
        classified.map((c) => c.summary.replace(/^列出\s*/, '')).filter((s) => s !== '当前目录'),
        3,
      )
      summary = merged.length > 0 ? `列出 ${formatList(merged, merged.length)}` : '列出目录'
    } else if (classified.every((c) => c.kind === 'read')) {
      const merged = uniqueList(classified.map((c) => c.summary.replace(/^读取\s*/, '')), 3)
      summary = `读取 ${formatList(merged, merged.length)}`
    } else if (uniqueSummaries.length <= 2) {
      summary = uniqueSummaries.join('；')
    } else {
      summary = `${uniqueSummaries.slice(0, 2).join('；')} 等 ${classified.length} 步`
    }
  } else if (cleanHint !== '') {
    summary = truncateText(cleanHint, 88)
  } else {
    summary = `运行 ${truncateText(unwrapped || cleanRaw, 84)}`
  }

  // If the caller provided a clean semantic hint (e.g. Claude Bash description / Antigravity toolSummary)
  // and our command classification fell back to generic `运行 ...`, prefer the hint.
  if (cleanHint !== '' && classified.length > 0 && classified.every((c) => c.kind === 'run')) {
    summary = `运行 · ${truncateText(cleanHint, 80)}`
  }

  // Avoid showing a redundant detail line if summary already contains the exact command.
  const unwrappedCompact = unwrapped.replace(/\s+/g, ' ').trim()
  const redundant = summary === `运行 ${unwrappedCompact}` || summary === unwrappedCompact
  return {
    summary,
    detail: redundant ? '' : (unwrappedCompact || cleanRaw),
  }
}

/** Pick the first non-empty string value among candidate parameter keys. */
function pickParam(params, keys) {
  if (params === null || typeof params !== 'object') return ''
  for (const key of keys) {
    const val = params[key]
    if (typeof val === 'string' && val.trim() !== '') return val.trim()
  }
  return ''
}

function pickNumber(params, keys) {
  if (params === null || typeof params !== 'object') return null
  for (const key of keys) {
    const num = Number(params[key])
    if (Number.isFinite(num) && num > 0) return Math.floor(num)
  }
  return null
}

function formatLineRange(params) {
  const start = pickNumber(params, ['StartLine', 'start_line', 'startLine', 'offset', 'line'])
  const end = pickNumber(params, ['EndLine', 'end_line', 'endLine'])
  const limit = pickNumber(params, ['limit'])
  if (start !== null && end !== null && end >= start) return `:${start}-${end}`
  if (start !== null && limit !== null) return `:${start}-${start + limit - 1}`
  if (start !== null) return `:${start}`
  return ''
}

function normalizeParams(raw) {
  if (raw === null || raw === undefined) return null
  if (typeof raw === 'object') return raw
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (parsed !== null && typeof parsed === 'object') return parsed
      } catch {
        /* non-JSON argument string */
      }
    }
  }
  return null
}

/**
 * Render one structured CLI tool step (`read_file`, `grep_search`, `run_command`,
 * Claude `Read`/`Edit`/`Bash`, Grok tools, MCP tools, etc.) into a clean block.
 */
export function describeToolStep(name, parameters, prefix = '') {
  const rawName = String(name ?? 'tool').trim()
  const lower = rawName.toLowerCase()
  const params = normalizeParams(parameters)

  // Shell / terminal execution tools
  if (/^(?:run_command|bash|shell|execute_command|exec_command|terminal|powershell|pwsh|command_execution)$/.test(lower)) {
    const cmd = pickParam(params, ['CommandLine', 'command', 'cmd', 'script', 'input'])
    const hint = pickParam(params, ['toolSummary', 'description', 'summary', 'title'])
    const { summary, detail } = describeShellCommand(cmd, hint)
    return formatToolBlock(summary, detail, prefix)
  }

  // File read / inspect tools
  if (/^(?:read_file|read|view_file|view_file_outline|view_code_item|file_read|get_file_contents)$/.test(lower)) {
    const target = shortPath(pickParam(params, ['Path', 'path', 'file_path', 'AbsolutePath', 'File', 'target_file', 'filename']))
    const range = formatLineRange(params)
    const summary = target ? `读取 ${target}${range}` : `读取文件`
    const fullPath = pickParam(params, ['Path', 'path', 'file_path', 'AbsolutePath', 'File', 'target_file', 'filename'])
    const detail = fullPath && fullPath !== target ? fullPath : ''
    return formatToolBlock(summary, detail, prefix)
  }

  // File edit / patch tools
  if (/^(?:edit_file|edit|multiedit|multi_edit|replace_file_content|multi_replace_file_content|str_replace_editor|apply_patch|patch_file|notebookedit)$/.test(lower)) {
    const target = shortPath(pickParam(params, ['Path', 'path', 'file_path', 'TargetFile', 'target_file', 'notebook_path']))
    const summary = target ? `编辑 ${target}` : '编辑文件'
    const fullPath = pickParam(params, ['Path', 'path', 'file_path', 'TargetFile', 'target_file', 'notebook_path'])
    return formatToolBlock(summary, fullPath && fullPath !== target ? fullPath : '', prefix)
  }

  // File write / create tools
  if (/^(?:write_file|write|write_to_file|create_file)$/.test(lower)) {
    const target = shortPath(pickParam(params, ['Path', 'path', 'file_path', 'TargetFile', 'target_file']))
    const summary = target ? `写入 ${target}` : '写入文件'
    const fullPath = pickParam(params, ['Path', 'path', 'file_path', 'TargetFile', 'target_file'])
    return formatToolBlock(summary, fullPath && fullPath !== target ? fullPath : '', prefix)
  }

  // File delete tools
  if (/^(?:delete_file|remove_file|rm_file)$/.test(lower)) {
    const target = shortPath(pickParam(params, ['Path', 'path', 'file_path', 'target_file']))
    return formatToolBlock(target ? `删除 ${target}` : '删除文件', '', prefix)
  }

  // Search / grep tools
  if (/^(?:grep_search|grep|search_files|ripgrep|codebase_search|search_content)$/.test(lower)) {
    const query = truncateText(pickParam(params, ['Query', 'query', 'pattern', 'Pattern', 'regex', 'text']), 48)
    const dir = shortPath(pickParam(params, ['SearchPath', 'path', 'directory', 'dir', 'root']))
    let summary = '搜索文件'
    if (query && dir && dir !== '.') summary = `在 ${dir} 中搜索 "${query}"`
    else if (query) summary = `搜索 "${query}"`
    else if (dir) summary = `搜索 ${dir}`
    return formatToolBlock(summary, '', prefix)
  }

  // Find / glob tools
  if (/^(?:find_by_name|glob|find_files|file_search)$/.test(lower)) {
    const pattern = truncateText(pickParam(params, ['Pattern', 'pattern', 'glob', 'name', 'query']), 48)
    const dir = shortPath(pickParam(params, ['SearchDirectory', 'path', 'directory', 'dir', 'root']))
    let summary = '查找文件'
    if (pattern && dir && dir !== '.') summary = `在 ${dir} 查找 ${pattern}`
    else if (pattern) summary = `查找文件 ${pattern}`
    else if (dir) summary = `查找 ${dir} 中的文件`
    return formatToolBlock(summary, '', prefix)
  }

  // Directory listing tools
  if (/^(?:list_dir|ls|list_files|read_dir|list_directory)$/.test(lower)) {
    const dir = shortPath(pickParam(params, ['DirectoryPath', 'Path', 'path', 'directory', 'dir']))
    return formatToolBlock(dir ? `列出目录 ${dir}` : '列出目录', '', prefix)
  }

  // Web search / fetch
  if (/^(?:search_web|web_search|websearch)$/.test(lower)) {
    const query = truncateText(pickParam(params, ['query', 'Query', 'q']), 60)
    return formatToolBlock(query ? `联网搜索 "${query}"` : '联网搜索', '', prefix)
  }
  if (/^(?:web_fetch|webfetch|read_url_content|fetch_url)$/.test(lower)) {
    const url = truncateText(pickParam(params, ['url', 'Url', 'uri']), 72)
    return formatToolBlock(url ? `读取网页 ${url}` : '读取网页', '', prefix)
  }

  // Subagent / task delegation / todo / skill
  if (/^(?:invoke_subagent|agent|task|subagent|subagent_fork)$/.test(lower)) {
    const label = truncateText(pickParam(params, ['Role', 'role', 'description', 'title', 'Prompt', 'prompt']), 64)
    return formatToolBlock(label ? `子任务 · ${label}` : '委派子任务', '', prefix)
  }
  if (/^(?:update_steps|todowrite|todo_write|todo)$/.test(lower)) {
    return formatToolBlock('更新任务清单', '', prefix)
  }
  if (/^(?:skill|load_skill)$/.test(lower)) {
    const skillName = pickParam(params, ['name', 'skill', 'skill_name'])
    return formatToolBlock(skillName ? `加载技能 ${skillName}` : '加载技能', '', prefix)
  }

  // Fallback for MCP and other tools: concise `name arg1 · arg2`
  const args = params !== null
    ? Object.values(params).map((value) => shortValue(value, 80)).filter((value) => value !== '')
    : []
  const detail = args.length === 0 ? '' : ` ${args.slice(0, 2).join(' · ')}`
  return formatToolBlock(`${rawName}${detail}`, '', prefix)
}

/** Describe Codex `file_change` item summary / completed changes. */
export function describeFileChanges(changes) {
  if (!Array.isArray(changes) || changes.length === 0) return ''
  const kindLabel = (kind) => {
    const k = String(kind ?? '').toLowerCase()
    if (k === 'add' || k === 'create' || k === 'new') return '新增'
    if (k === 'delete' || k === 'remove') return '删除'
    return '编辑'
  }
  const formatted = changes
    .map((c) => {
      const p = shortPath(c?.path ?? '')
      return p ? `${kindLabel(c?.kind)} ${p}` : ''
    })
    .filter(Boolean)
  return formatList(uniqueList(formatted, 4), formatted.length)
}

/** Describe an ACP `tool_call` update (`title`, `kind`, `locations`, `rawInput` / `args`, `name`). */
export function describeAcpToolCall(update) {
  if (update === null || typeof update !== 'object') return formatToolBlock('执行工具')
  const name = typeof update.name === 'string' && update.name.trim() !== '' ? update.name.trim() : ''
  const params = normalizeParams(update.rawInput) ?? normalizeParams(update.args)
  const title = typeof update.title === 'string' ? update.title.trim() : ''
  const kind = typeof update.kind === 'string' ? update.kind.trim().toLowerCase() : ''
  const firstLoc = Array.isArray(update.locations) && update.locations.length > 0 ? update.locations[0] : null
  const locPath = typeof firstLoc?.path === 'string' && firstLoc.path.trim() !== '' ? shortPath(firstLoc.path) : ''
  const locLine = Number.isFinite(firstLoc?.line) && firstLoc.line > 0 ? `:${Math.floor(firstLoc.line)}` : ''

  // If we have a known tool name with parameters, prefer the structured describer.
  if (name !== '' && params !== null) {
    return describeToolStep(name, params)
  }

  // If ACP `kind === 'execute'` or title looks like a raw shell command, classify the shell command.
  const rawCmd = pickParam(params, ['CommandLine', 'command', 'cmd'])
  if (kind === 'execute' || /^(?:\/\S*\/)?(?:ba|z|da|a)?sh(?:\.exe)?\s+-[a-zA-Z]*c\b|^(?:powershell|pwsh|cmd)(?:\.exe)?\s+/i.test(title)) {
    const cmdSource = rawCmd || title
    const hint = rawCmd && title && title !== rawCmd ? title : ''
    const { summary, detail } = describeShellCommand(cmdSource, hint)
    return formatToolBlock(summary, detail)
  }

  // Map ACP standard kinds (`read` / `edit` / `delete` / `search` / `fetch`) with locations when available.
  if (kind === 'read' && locPath) {
    return formatToolBlock(`读取 ${locPath}${locLine}`, firstLoc.path !== locPath ? firstLoc.path : '')
  }
  if (kind === 'edit' && locPath) {
    return formatToolBlock(`编辑 ${locPath}${locLine}`, firstLoc.path !== locPath ? firstLoc.path : '')
  }
  if (kind === 'delete' && locPath) {
    return formatToolBlock(`删除 ${locPath}`, firstLoc.path !== locPath ? firstLoc.path : '')
  }
  if (kind === 'search') {
    const query = truncateText(pickParam(params, ['Query', 'query', 'pattern']), 48)
    if (query) return formatToolBlock(locPath ? `在 ${locPath} 中搜索 "${query}"` : `搜索 "${query}"`)
  }
  if (kind === 'fetch') {
    const url = truncateText(pickParam(params, ['url', 'Url', 'uri']), 72)
    if (url) return formatToolBlock(`读取网页 ${url}`)
  }

  if (title !== '') {
    return formatToolBlock(truncateText(title, 120), rawCmd && rawCmd !== title ? rawCmd : '')
  }
  if (name !== '') {
    return describeToolStep(name, params)
  }
  return formatToolBlock('执行工具')
}
