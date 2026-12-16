import { randomUUID } from 'node:crypto'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

// Raw output belongs to the Web inspector only. Never replay it in a model
// prompt, or parse it as a DSH tool call. Keep a bounded, in-memory window.
const LIMIT = 4 * 1024 * 1024
const keyOf = (sessionId, route) => JSON.stringify([sessionId, route])
const encode = value => typeof value === 'string' ? value : JSON.stringify(value ?? '')

export async function grokCatalog(roots) {
  async function names(dir, ext) {
    const found = new Set()
    for (const root of roots) {
      const entries = await readdir(join(root, '.grok', dir), { withFileTypes: true }).catch(() => [])
      for (const file of entries) {
        if (!file.isFile() || !file.name.endsWith(ext)) continue
        const name = file.name.slice(0, -ext.length)
        if (/^[a-zA-Z0-9_][\w.-]{0,99}$/.test(name)) found.add(name)
        if (found.size >= 256) break
      }
    }
    return [...found].sort()
  }
  return { workflows: await names('workflows', '.js'), agents: await names('agents', '.md') }
}

export function createActivityStore() {
  const sessions = new Map()
  function begin(sessionId, route) {
    if (!sessionId) return
    const key = keyOf(sessionId, route)
    sessions.get(key)?.close()
    sessions.delete(key)
    const rows = new Map()
    const pending = new Map()
    const data = { id: randomUUID(), version: 0, running: true, truncated: false }
    let size = 0
    let steering
    let cancelChild
    const update = patch => {
      if (data.running || patch?.commands) Object.assign(data, patch, { version: data.version + 1 })
    }

    function record(id, title, value, status, append = false) {
      if (!data.running) return
      id = String(id)
      const old = rows.get(id)
      let text = value == null ? old?.text ?? '' : (append ? old?.text ?? '' : '') + encode(value)
      if (text.length > LIMIT) {
        text = text.slice(-LIMIT)
        data.truncated = true
      }
      size += text.length - (old?.text.length ?? 0)
      rows.set(id, { id, title: String(title || old?.title || id).slice(0, 200), text, status: status ?? old?.status })
      while (rows.size > 256 || size > LIMIT) {
        const first = rows.keys().next().value
        size -= rows.get(first).text.length
        rows.delete(first)
        data.truncated = true
      }
      update()
    }

    function ask(questions, signal) {
      if (signal.aborted || !data.running || !Array.isArray(questions) || !questions.length ||
          questions.length > 32 || pending.size >= 8 || JSON.stringify(questions).length > 64000 ||
          questions.some(q => typeof q?.question !== 'string' ||
            (q.options != null && (!Array.isArray(q.options) || q.options.some(o => typeof o?.label !== 'string'))))) return
      const id = randomUUID()
      return new Promise(resolve => {
        const cancel = () => finish(null)
        const finish = answers => {
          signal.removeEventListener('abort', cancel)
          pending.delete(id)
          update()
          resolve(answers)
        }
        pending.set(id, { id, questions, finish })
        signal.addEventListener('abort', cancel, { once: true })
        update()
      })
    }

    const entry = {
      record, ask, update,
      bindCancel(fn) {
        cancelChild = fn
        update({ canCancel: !!fn })
      },
      bindSteer(fn) {
        steering = fn
        update({ canSteer: !!fn })
      },
      snapshot(body) {
        if (body.id === data.id && body.version === data.version) return { unchanged: true }
        return { ...data, rows: body.details ? [...rows.values()] : undefined, count: rows.size,
          questions: [...pending.values()].map(({ id, questions }) => ({ id, questions })) }
      },
      async submit(body) {
        if (!data.running || body.id !== data.id) throw Error('CLI turn has ended')
        if (body.action === 'cli-cancel-child') {
          if (!cancelChild) throw Error('No active agent')
          return cancelChild(body.childId)
        }
        if (body.action === 'cli-steer') {
          if (!steering || typeof body.text !== 'string' || !body.text.trim()) throw Error('Cannot steer this turn')
          await steering(body.text)
          return
        }
        const req = pending.get(body.requestId)
        const answers = body.answers
        if (!req || (answers !== null && (!Array.isArray(answers) || answers.length !== req.questions.length ||
          answers.some((a, i) => !Array.isArray(a) || !a.length || (!req.questions[i].multiSelect && a.length !== 1) ||
            a.some(x => typeof x !== 'string' || !x.trim()))))) throw Error('Invalid or expired CLI answer')
        req.finish(answers)
      },
      close() {
        for (const q of pending.values()) q.finish(null)
        steering = undefined
        cancelChild = undefined
        update({ running: false, canSteer: false, canCancel: false })
      },
    }
    sessions.set(key, entry)
    for (const [k, item] of sessions) {
      if (sessions.size <= 16) break
      if (!item.snapshot({}).running) sessions.delete(k)
    }
    return entry
  }

  return {
    begin,
    async handle(body) {
      if (typeof body.sessionId !== 'string' || typeof body.route !== 'string') throw Error('Invalid CLI session')
      const entry = sessions.get(keyOf(body.sessionId, body.route))
      if (body.action === 'cli-activity') return entry?.snapshot(body) ?? null
      if (!entry) throw Error('CLI turn unavailable')
      await entry.submit(body)
      return null
    },
    clear() {
      for (const entry of sessions.values()) entry.close()
      sessions.clear()
    },
  }
}

export function observeOutput(activity, p) {
  if (!activity || !p) return
  const { record } = activity
  if (p.type === 'system' && p.subtype === 'init' && Array.isArray(p.slash_commands)) {
    activity.update({ commands: p.slash_commands.filter(name => typeof name === 'string' && /^[\w.:-]{1,100}$/.test(name))
      .slice(0, 512).map(name => ({ name })) })
  } else if (p.type === 'system' && p.task_id) {
    record(p.task_id, p.description, p.summary ?? p.last_tool_name ?? p.description, p.status ?? p.subtype)
  } else if (p.type === 'assistant' || p.type === 'user') {
    for (const b of Array.isArray(p.message?.content) ? p.message.content : []) {
      if (b?.type === 'tool_use') {
        if (b.name === 'TodoWrite') activity.update({ plan: b.input?.todos })
        record(b.id, b.name, b.input, 'running')
      }
      if (b?.type === 'tool_result') record(b.tool_use_id, null, '\n' + encode(b.content), b.is_error ? 'failed' : 'completed', true)
    }
  } else if (p.event === 'step_update' && p.step_update?.step_type === 'tool') {
    const s = p.step_update
    record(s.step_index, s.tool_name ?? s.tool_info?.name, s.tool_info?.output ?? s.tool_info?.parameters, s.state)
  } else if (p.type?.startsWith?.('item.') && p.item) {
    const i = p.item
    if (i.type === 'todo_list') activity.update({ plan: i.items })
    else if (!['reasoning', 'agent_message'].includes(i.type)) {
      record(i.id, i.command ?? i.tool ?? i.type, i.aggregated_output || i.result || i.changes ||
        (i.type === 'command_execution' ? undefined : i), i.exit_code ? 'failed' : i.status ?? p.type)
    }
  } else if (['tool_call', 'tool_use', 'tool_call_update', 'tool_result'].includes(p.type)) {
    record(p.id ?? p.toolCallId ?? p.tool_call_id, p.title ?? p.name, p.output ?? p.result ?? p, p.status ?? p.type)
  }
}

export function nativeCommand(messages, provider, turn, plan) {
  const last = messages.at(-1)
  if (last?.role !== 'user' || last.source?.kind !== 'user') return
  const text = typeof last.content === 'string' ? last.content :
    last.content?.length === 1 && last.content[0]?.type === 'text' ? last.content[0].text : ''
  const match = /^\/cli-([\w.:-]+)(?:[ \t]+([^\r\n]*))?$/.exec(text?.trim() ?? '')
  if (!match) return
  const [, name, args = ''] = match
  if (turn.plan || plan.handoff || plan.deltaMessages?.length > 1) throw Error('请在普通会话中单独发送 CLI 命令。')
  if (provider.id === 'antigravity' && name === 'model') {
    const parsed = /^(\S+)\s+(.+)$/.exec(args)
    if (!parsed) throw Error('/cli-model MODEL PROMPT')
    return { model: parsed[1], text: parsed[2] }
  }
  if (provider.id === 'codex' && turn.codexServer) {
    if (name === 'fork' && !args && plan.resumeEntry?.nativeSessionId) return { fork: true }
    if (name === 'review') {
      if (!args) return { review: { type: 'uncommittedChanges' } }
      if (/^base [^\s-]\S*$/.test(args)) return { review: { type: 'baseBranch', branch: args.slice(5) } }
      if (/^commit [a-f0-9]{7,64}$/i.test(args)) return { review: { type: 'commit', sha: args.slice(7) } }
      throw Error('/cli-review [base main | commit SHA]')
    }
  }
  if (/^(?:permissions?|sandbox|mode|yolo|approve|settings|config|autopilot|bypass|trust)$/i.test(name)) {
    throw Error('请在 DSH 的会话设置中调整权限。')
  }
  if (provider.acp && plan.resumeEntry?.acpSession?.commands?.some(c => c.name === name)) {
    return { acp: '/' + name + (args ? ' ' + args : '') }
  }
  if (provider.id === 'claude' && provider.promptOnStdin && plan.resumeEntry?.commands?.some(c => c.name === name)) {
    return { claude: '/' + name + (args ? ' ' + args : '') }
  }
  throw Error('当前 CLI 会话未提供此命令。请先发送普通消息建立会话，或使用原生终端。')
}
