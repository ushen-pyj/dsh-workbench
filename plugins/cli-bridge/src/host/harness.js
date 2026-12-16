import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

function service(ctx, name) {
  try { return ctx.get?.(name) } catch { return undefined }
}

// DSH owns inbox claims. Stop only this provider step and leave the next-step
// message untouched. The driver will assemble the entire next request once.
export function beginHarnessTurn(rt, options, provider) {
  const { ctx, cfg } = rt
  const id = options.sessionId
  const agent = id ? service(ctx, 'agents')?.get?.(id) : undefined
  const plan = !!agent && service(ctx, 'planMode')?.get?.(agent)?.active === true
  const permissionMode = plan ? 'read-only' : rt.permissionModeOf(options)
  const interrupt = new AbortController()
  const signal = options.signal ? AbortSignal.any([options.signal, interrupt.signal]) : interrupt.signal
  let dispose
  if (agent && cfg.interruptOnSteer !== false && ctx.on) {
    const check = (messages) => {
      if (messages?.some((m) => m.source?.kind === 'user')) interrupt.abort()
    }
    dispose = ctx.on('session/event', (session, event) => {
      if (session === agent.session && event.type === 'agent/inbox/spliced' && event.data.target === 'next-step') {
        check(event.data.inserted)
      }
    })
    check(agent.inbox?.nextStep)
  }
  const approval = agent && service(ctx, 'approval')
  const interactive = permissionMode === 'workspace-write' && !!approval?.request
  const web = !!agent && !!rt.services.activity && !!service(ctx, 'webServer')
  let writableRoots = []
  if (interactive) {
    try {
      const roots = service(ctx, 'sandboxPolicy')?.resolve?.({ session: agent.session })?.additionalWritableRoots
      if (Array.isArray(roots)) writableRoots = roots.filter(path => typeof path === 'string' && path !== '')
    } catch { /* no additional grants */ }
  }
  let asked = false
  const approve = async (tool, input, requestSignal = signal) => {
    asked = true
    if (requestSignal.aborted || permissionMode === 'read-only') return false
    if (permissionMode === 'danger-full-access') return true
    if (!approval?.request) return false
    try {
      const details = JSON.stringify(input ?? {})
      if (details.length > 16000) return false
      const result = await approval.request({
        agent, signal: requestSignal, toolName: provider.id + '.' + tool,
        reason: provider.name + ' · ' + tool + '\n' + details,
      })
      return result === 'allowed-once' && !requestSignal.aborted
    } catch { return false }
  }
  return {
    signal, permissionMode, plan, approve,
    writableRoots,
    web,
    approvalStdio: provider.id === 'claude' && (interactive || web),
    codexServer: provider.id === 'codex' && (interactive || web) && cfg.codexAppServer !== false,
    get asked() { return asked },
    get steered() { return interrupt.signal.aborted && !options.signal?.aborted },
    close() { if (typeof dispose === 'function') dispose() },
  }
}

// Give the vendor only the current step's public tool declarations. MCP server
// credentials, process configuration and tool execution stay inside DSH.
export function harnessTools(options, plan, enabled) {
  const tools = new Map()
  if (!enabled || !Array.isArray(options.tools)) return tools
  for (const tool of options.tools) {
    if (!tool?.name || typeof tool.name !== 'string' || tool.deferLoading) continue
    if (plan && !['exit_plan_mode', 'ask_user_question'].includes(tool.name)) continue
    if (tool.name === 'exit_plan_mode' && !plan) continue
    tools.set(tool.name, { name: tool.name, description: tool.description, parameters: tool.parameters })
  }
  return tools
}

// A vendor turn can end with a single explicit DSH request. Never interpret
// embedded examples, streamed fragments, process notes or tool output as calls.
export function createToolChannel(tools, plan, config) {
  const marker = 'DSH_CALL_' + randomUUID().replaceAll('-', '') + ' '
  const sections = []
  if (plan) {
    sections.push('DSH plan mode is active. Inspect only. Do not implement changes or use a vendor plan approval. ' +
      (tools.has('exit_plan_mode') ? 'Submit the complete Markdown plan starting with # via exit_plan_mode for user review.' : 'Reply with a plan for review.'))
  }
  if (tools.size) {
    let catalog = JSON.stringify([...tools.values()])
    const cap = Math.min(12000, Math.floor(config.maxPromptChars * 0.2))
    if (catalog.length > cap) {
      const hostPath = join(config.tempDir, 'dsh-tools.json')
      writeFileSync(hostPath, catalog, { mode: 0o600 })
      const path = config.translatePath ? config.translatePath(hostPath) : hostPath
      const ref = 'Read the tool schemas at ' + JSON.stringify(path)
      config.native.files.push({ marker: ref, path, name: 'dsh-tools.json' })
      const names = [...tools.keys()].join(', ')
      catalog = ref + (names.length < cap ? '\nAvailable names: ' + names : '')
    }
    sections.push([
      'DSH tools for this step (including any connected MCP tools and subagents). Use these for DSH operations.',
      'To request one, return ONLY the following single line, replacing NAME and the arguments object. No Markdown or explanation.',
      marker + '{"name":"NAME","arguments":{}}',
      'Only use this step’s marker. DSH validates and runs the call, then returns its result on the next step. Otherwise answer normally.',
      catalog,
    ].join('\n'))
  }
  let pending = ''
  let possible = tools.size > 0
  return {
    instructions: sections.join('\n\n'),
    filter(chunk, trusted = true) {
      if (!possible) return chunk
      pending += chunk
      const start = pending.trimStart()
      if (trusted && (marker.startsWith(start) || start.startsWith(marker))) return ''
      possible = false
      const plain = pending
      pending = ''
      return plain
    },
    get pending() { return pending },
    call() {
      const raw = pending.trim()
      if (!raw.startsWith(marker)) return
      let parsed
      try { parsed = JSON.parse(raw.slice(marker.length)) } catch { return }
      if (!tools.has(parsed?.name) || Object.keys(parsed).length !== 2 || !parsed.arguments ||
        typeof parsed.arguments !== 'object' || Array.isArray(parsed.arguments)) return
      return { type: 'tool-call', id: 'call_' + randomUUID().replaceAll('-', ''), name: parsed.name, arguments: JSON.stringify(parsed.arguments) }
    },
  }
}

export function* toolCallEvents(block, index) {
  yield { type: 'block-start', index, blockType: 'tool-call' }
  yield { type: 'tool-call-delta', index, id: block.id, name: block.name, argumentsDelta: block.arguments }
  yield { type: 'block-end', index, block }
}
