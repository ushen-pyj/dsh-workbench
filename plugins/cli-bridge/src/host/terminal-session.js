import { mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { readdir, readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { parseWslUncPath, readJson } from '../../../../shared/wsl.js'
import { extractAssistantPlainText, hashText } from './prompt.js'

const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_][a-zA-Z0-9._-]{0,127}$/.test(id)

// Terminal handoff survives activity eviction and ACP teardown. Never use these
// IDs to bypass the stricter prefix/permission checks on chat continuation.
export function createTerminalBindings(stateFile) {
  const root = stateFile ? stateFile + '.terminals' : null
  const memory = new Map()
  const key = (sessionId, route, cwd) => hashText(JSON.stringify([sessionId, route, cwd]))
  return {
    save(sessionId, route, cwd, text, nativeId) {
      if (!sessionId || !validId(nativeId) || !text) return
      const id = key(sessionId, route, cwd)
      const entry = { nativeId, answer: hashText(text) }
      memory.set(id, entry)
      if (memory.size > 256) memory.delete(memory.keys().next().value)
      if (!root) return
      try {
        mkdirSync(root, { recursive: true, mode: 0o700 })
        const path = join(root, id + '.json')
        const temp = path + '.' + process.pid + '.tmp'
        writeFileSync(temp, JSON.stringify(entry), { mode: 0o600 })
        renameSync(temp, path)
      } catch { /* Keep the in-memory binding if the profile is read-only. */ }
    },
    lookup(sessionId, route, cwd, text) {
      const id = key(sessionId, route, cwd)
      const entry = memory.get(id) ?? (root && readJson(join(root, id + '.json')))
      return validId(entry?.nativeId) && entry.answer === hashText(text) ? entry.nativeId : null
    },
  }
}

// Older Antigravity tool output links point into the native conversation's
// brain directory. Treat the link as a hint only, and verify the actual reply.
async function legacyAntigravityId(root, message, text, time) {
  if (!root || !text || !Array.isArray(message.content)) return null
  const ids = new Set()
  for (const block of message.content) {
    if (block.type !== 'reasoning' || typeof block.text !== 'string') continue
    for (const match of block.text.replaceAll('\\', '/').matchAll(/antigravity-cli\/brain\/([a-f\d-]{36})\/\.system_generated\/steps\//gi)) {
      ids.add(match[1])
    }
  }
  if (ids.size !== 1) return null
  const [id] = ids
  try {
    const file = join(root, id, '.system_generated', 'logs', 'transcript.jsonl')
    if ((await stat(file)).size > 16 * 1024 * 1024) return null
    const lines = (await readFile(file, 'utf8')).trim().split('\n')
    const last = JSON.parse(lines.at(-1))
    if (last.type === 'PLANNER_RESPONSE' && last.source === 'MODEL' &&
        Math.abs(Date.parse(last.created_at) - time) < 120000 &&
        hashText(last.content) === hashText(text)) return id
  } catch { /* Removed or incomplete native transcript. */ }
  return null
}

// Rollouts are filed by local thread start time, even for a later resumed turn.
// Only inspect files created around a user turn in this conversation.
async function legacyCodexId(home, cwd, turns, time, text) {
  if (!text || !cwd || !Number.isFinite(time)) return null
  const minutes = new Map()
  for (const turn of turns) {
    if (!Number.isFinite(turn)) continue
    for (let offset = -1; offset <= 2; offset++) {
      const date = new Date(turn + offset * 60000)
      const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString()
      const day = local.slice(0, 10)
      if (!minutes.has(day)) minutes.set(day, new Set())
      minutes.get(day).add(local.slice(0, 16).replace(':', '-'))
    }
  }
  const digest = hashText(text)
  let match = null
  for (const [day, starts] of minutes) {
    const dir = join(home, 'sessions', ...day.split('-'))
    const files = await readdir(dir, { withFileTypes: true }).catch(() => [])
    for (const file of files) {
      if (!file.isFile() || !file.name.startsWith('rollout-') || !starts.has(file.name.slice(8, 24)) ||
          !file.name.endsWith('.jsonl')) continue
      try {
        const path = join(dir, file.name)
        if ((await stat(path)).size > 32 * 1024 * 1024) continue
        const lines = (await readFile(path, 'utf8')).trim().split('\n')
        const { type, payload: meta } = JSON.parse(lines[0])
        if (type !== 'session_meta' || meta.originator !== 'dsh_cli_bridge' || meta.cwd !== cwd ||
            !validId(meta.id) || !file.name.endsWith('-' + meta.id + '.jsonl')) continue
        // DSH concatenates commentary and the final answer. task_complete's
        // last_agent_message alone omits those earlier assistant blocks.
        let answer = ''
        let completed = null
        for (const line of lines.slice(1)) {
          const { type, payload, timestamp } = JSON.parse(line)
          if (type === 'event_msg' && payload.type === 'task_started') {
            answer = ''
            completed = null
          } else if (type === 'response_item' && payload.type === 'message' && payload.role === 'assistant') {
            for (const block of payload.content) if (block.type === 'output_text') answer += block.text
          } else if (type === 'event_msg' && payload.type === 'task_complete') {
            completed = Date.parse(timestamp)
          }
        }
        if (!Number.isFinite(completed) || Math.abs(completed - time) > 10000 || hashText(answer) !== digest) continue
        if (match && match !== meta.id) return null
        match = meta.id
      } catch { /* A partial or removed rollout is not a match. */ }
    }
  }
  return match
}

export async function terminalSession(rt, { sessionId, route }) {
  const target = rt.resolveRoute(route)
  if (!target || typeof sessionId !== 'string' || !sessionId) throw Error('Invalid CLI session')
  const { ctx, services, terminalBindings } = rt
  const activity = await services.activity.handle({ action: 'cli-activity', sessionId, route })
  if (activity?.running) return { status: 'running' }
  const session = ctx.get('sessions')?.get(sessionId) ??
    await ctx.get('sessionData')?.open(sessionId, { mode: 'read' })
  if (!session?.readEvents) return { status: 'missing' }
  const cwd = rt.cfg.cwd || session.header.cwd
  const distro = target.distro ?? parseWslUncPath(cwd)?.distro
  const events = await session.readEvents()
  const visible = session.surface?.nodes && new Set(session.surface.nodes)
  const isChat = e => e.type === 'assistant/message' || e.type === 'user/message'
  const latest = events.findLast(e => isChat(e) && (!visible || visible.has(e.seq)))
  if (!latest && events.some(isChat)) return { status: 'missing' }
  let nativeId = null
  if (latest) {
    const message = latest.data.message
    if (!rt.nativeSessionsEnabled || target.provider.nativeSession === false || latest.seq < session.inheritedEventCount ||
        latest.type !== 'assistant/message' || message?.source?.provider !== route) return { status: 'missing' }
    const text = extractAssistantPlainText(message)
    nativeId = terminalBindings.lookup(sessionId, route, cwd, text)
    if (!nativeId && !distro) {
      if (target.provider.id === 'antigravity') {
        nativeId = await legacyAntigravityId(rt.thoughtRoot, message, text, latest.time)
      } else if (target.provider.id === 'codex') {
        const home = target.provider.env?.CODEX_HOME || process.env.CODEX_HOME || join(homedir(), '.codex')
        const turns = events.filter(e => e.type === 'user/message' && (!visible || visible.has(e.seq)) &&
          e.seq >= (session.inheritedEventCount ?? 0)).map(e => e.time)
        nativeId = await legacyCodexId(home, cwd, turns, latest.time, text)
      }
      if (nativeId) terminalBindings.save(sessionId, route, cwd, text, nativeId)
    }
    if (!nativeId) return { status: 'missing' }
  }
  const binPath = distro ? rt.wslProbeCache.get(distro)?.providers?.[target.provider.id]?.binPath
    : await services.detection.resolveLocalBinary(target.provider)
  if (!binPath && !distro) return { status: 'unavailable' }
  return { status: nativeId ? 'resume' : 'blank', nativeId, messageId: latest?.data.message.id ?? null, binPath, cwd }
}
