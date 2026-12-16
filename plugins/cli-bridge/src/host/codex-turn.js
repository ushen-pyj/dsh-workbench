import { isDefaultModel } from './process.js'

// One app-server per turn. Server requests and client RPCs have independent id spaces.
export function codexTurn({ cwd, model, prompt, imageFiles, effort, serviceTier, resumeSessionId,
  persistSession, approve, writableRoots, activity, ask, permissionMode = 'workspace-write', command }) {
  const initial = { id: 1, method: 'initialize', params: { clientInfo: { name: 'dsh_cli_bridge', version: '1.0.0' } } }
  const base = { cwd, approvalPolicy: permissionMode === 'workspace-write' ? 'on-request' : 'never', sandbox: permissionMode }
  if (!isDefaultModel(model)) base.model = model
  const streamed = new Set()
  const summaries = new Map()
  const pending = new Map()
  const inputs = new Map()
  let serial = 4
  let hasText = false
  let threadId
  let turnId
  let usage
  let done = false
  let submitted = false
  let restricted = false

  return {
    initial: JSON.stringify(initial) + '\n',
    get done() { return done },
    get submitted() { return submitted },
    handle(packet, send, emit, signal) {
      if (done || !packet) return
      const { id, method, params, result, error } = packet
      if (!method && pending.has(id)) {
        pending.get(id)(error)
        return
      }
      const fail = (message) => {
        done = true
        emit({ type: 'turn.failed', error: { message } })
      }
      if (!method && error) return fail(error.message ?? 'Codex app-server failed')
      if (!method && id === 1) {
        send({ method: 'initialized', params: {} })
        send(resumeSessionId
          ? { id: 2, method: command?.fork ? 'thread/fork' : 'thread/resume', params: { ...base, threadId: resumeSessionId } }
          : { id: 2, method: 'thread/start', params: { ...base, ephemeral: !persistSession } })
        return
      }
      if (!method && id === 2) {
        threadId = result?.thread?.id
        if (!threadId) return fail('Codex returned no thread id')
        emit({ type: 'thread.started', thread_id: threadId })
        restricted = permissionMode === 'read-only' || result.sandbox?.type === 'readOnly'
        if (restricted && permissionMode !== 'read-only') emit({ type: 'bridge.notice', text: 'Codex 启动时返回只读权限，本次按只读运行。' })
        if (command?.fork) {
          done = true
          emit({ type: 'text', text: 'Codex 已切换至新分支 `' + threadId + '`，原线程 `' + resumeSessionId + '`。' })
          emit({ type: 'turn.completed' })
          return
        }
        const input = [{ type: 'text', text: prompt }, ...imageFiles.map(path => ({ type: 'localImage', path }))]
        submitted = true
        if (command?.review) {
          send({ id: 3, method: 'review/start', params: { threadId, target: command.review, delivery: 'inline' } })
          return
        }
        send({ id: 3, method: 'turn/start', params: {
          threadId, input, cwd, effort, serviceTier, approvalPolicy: base.approvalPolicy,
          sandboxPolicy: restricted ? { type: 'readOnly', networkAccess: false }
            : permissionMode === 'danger-full-access' && result.sandbox?.type === 'dangerFullAccess' ? { type: 'dangerFullAccess' }
            : { type: 'workspaceWrite', writableRoots, networkAccess: false },
        } })
        return
      }
      if (!method && id === 3) {
        turnId = result?.turn?.id
        if (turnId && !command) activity?.bindSteer(text => new Promise((resolve, reject) => {
          if (done || signal.aborted) return reject(Error('Codex turn ended'))
          const id = serial++
          const abort = () => finish(Error('Codex turn ended'))
          const timer = setTimeout(() => finish(Error('Codex steer acknowledgement timed out')), 15000)
          function finish(error) {
            clearTimeout(timer)
            signal.removeEventListener('abort', abort)
            pending.delete(id)
            if (error) reject(Error(error.message))
            else {
              activity.record('steer:' + id, 'turn/steer', text, 'accepted')
              resolve()
            }
          }
          pending.set(id, finish)
          signal.addEventListener('abort', abort, { once: true })
          send({ id, method: 'turn/steer', params: { threadId, expectedTurnId: turnId, input: [{ type: 'text', text }] } })
        }))
        return
      }
      const sameTurn = threadId && params?.threadId === threadId && (!turnId || !params.turnId || params.turnId === turnId)
      if (method && id != null) {
        if (sameTurn && method === 'item/tool/requestUserInput') {
          const scope = new AbortController()
          inputs.set(id, scope)
          const requestSignal = AbortSignal.any([signal, scope.signal])
          const reply = values => {
            inputs.delete(id)
            if (requestSignal.aborted || done) return
            const answers = values ? Object.fromEntries(params.questions.map((q, i) => [q.id, { answers: values[i] }])) : {}
            send({ id, result: { answers } })
          }
          Promise.resolve().then(() => ask?.(params.questions, requestSignal)).then(reply, () => reply(null))
          return
        }
        const permissions = method === 'item/permissions/requestApproval'
        const supported = permissions || method === 'item/commandExecution/requestApproval' || method === 'item/fileChange/requestApproval'
        if (!supported || !sameTurn) {
          send({ id, error: { code: -32601, message: 'Unsupported or unrelated request' } })
          return
        }
        const respond = (ok) => {
          if (signal.aborted || done) return
          send({ id, result: permissions
            ? { permissions: ok ? params.permissions : {}, scope: 'turn' }
            : { decision: ok ? 'accept' : 'decline' } })
        }
        if (restricted) respond(false)
        else Promise.resolve().then(() => approve(method, params, signal)).then(respond, () => respond(false))
        return
      }
      if (!sameTurn) return
      if (method === 'serverRequest/resolved') {
        inputs.get(params.requestId)?.abort()
      } else if (method === 'item/agentMessage/delta' && params.delta) {
        hasText = true
        streamed.add(params.itemId)
        emit({ type: 'text', text: params.delta })
      } else if (method === 'turn/plan/updated') {
        activity?.update({ plan: params.plan, explanation: params.explanation })
      } else if (method === 'turn/diff/updated') {
        activity?.record('turn:diff', 'Diff', params.diff)
      } else if (method === 'item/commandExecution/outputDelta' || method === 'item/fileChange/outputDelta') {
        activity?.record(params.itemId, null, params.delta, 'running', true)
      } else if (method === 'item/reasoning/summaryTextDelta') {
        summaries.set(params.itemId, (summaries.get(params.itemId) ?? '') + params.delta)
        activity?.record('summary:' + params.itemId, 'Codex', params.delta, null, true)
      } else if (method === 'item/plan/delta') {
        activity?.record(params.itemId, 'Plan', params.delta, null, true)
      } else if (method === 'item/started' || method === 'item/completed') {
        const item = params.item
        if (!item || (item.type === 'agentMessage' && streamed.has(item.id))) return
        if (item.type === 'reasoning') {
          if (method === 'item/completed') {
            const text = item.summary?.join('\n') || summaries.get(item.id)
            summaries.delete(item.id)
            if (text) emit({ type: 'reasoning', text })
          }
          return
        }
        if (item.type === 'exitedReviewMode' && method === 'item/completed' && !hasText && item.review) {
          emit({ type: 'text', text: item.review })
          return
        }
        if (item.type === 'agentMessage' && item.text) hasText = true
        if (['collabAgentToolCall', 'plan', 'imageGeneration', 'dynamicToolCall'].includes(item.type)) {
          activity?.record(item.id, item.tool ?? item.type, item.text ?? item, item.status ?? method)
        }
        const type = { agentMessage: 'agent_message', commandExecution: 'command_execution',
          fileChange: 'file_change', mcpToolCall: 'mcp_tool_call', webSearch: 'web_search' }[item.type]
        if (type) emit({ type: method.replace('/', '.'), item: {
          ...item, type, exit_code: item.exitCode, aggregated_output: item.aggregatedOutput,
        } })
      } else if (method === 'thread/tokenUsage/updated') {
        const tokens = params.tokenUsage?.last
        if (tokens) usage = { input_tokens: tokens.inputTokens, output_tokens: tokens.outputTokens,
          cached_input_tokens: tokens.cachedInputTokens, total_tokens: tokens.totalTokens }
      } else if (method === 'turn/completed' && (!turnId || params.turn?.id === turnId)) {
        if (params.turn?.status !== 'completed') return fail(params.turn?.error?.message ?? 'Codex turn failed')
        for (const text of summaries.values()) emit({ type: 'reasoning', text })
        done = true
        emit({ type: 'turn.completed', usage })
      }
    },
  }
}
