import assert from 'node:assert/strict'
import test from 'node:test'
import { Readable } from 'node:stream'
import { registerHttpRoute } from '../plugins/cli-bridge/src/host/http.js'
import { createRuntimeContext } from '../plugins/cli-bridge/src/host/runtime-context.js'
import { createStreamService } from '../plugins/cli-bridge/src/host/stream.js'
import { createActivityStore, nativeCommand, observeOutput } from '../plugins/cli-bridge/src/host/activity.js'
import { codexTurn } from '../plugins/cli-bridge/src/host/codex-turn.js'
import { runCli } from '../plugins/cli-bridge/src/host/process.js'
import { createAcpSession } from '../plugins/cli-bridge/src/host/acp.js'
import { cliSource, commandRows, launchers, prepareTerminal, vendorOf } from '../plugins/cli-bridge/src/client/features/cli-commands.js'

const address = { sessionId: 's1', route: 'dsh-workbench-codex' }
const msg = content => ({ role: 'user', source: { kind: 'user' }, content })
const questions = [{ id: 'a', question: 'Choose', options: [{ label: 'yes' }] }]

function setup(command, mode = 'workspace-write') {
  const store = createActivityStore()
  const activity = store.begin(address.sessionId, address.route)
  const abort = new AbortController()
  const sent = [], events = []
  const protocol = codexTurn({ command, permissionMode: mode, prompt: 'check', imageFiles: [], activity,
    resumeSessionId: command?.fork ? 'prev' : undefined, ask: activity.ask })
  function handle(packet) {
    protocol.handle(packet, p => sent.push(p), p => { observeOutput(activity, p); events.push(p) }, abort.signal)
  }
  const notify = (method, params, id) => handle({ method, id, params: { threadId: 't', turnId: 'u', ...params } })
  handle({ id: 1, result: {} })
  handle({ id: 2, result: { thread: { id: 't' }, sandbox: { type: 'workspaceWrite' } } })
  handle({ id: 3, result: { turn: { id: 'u' } } })
  return { sent, events, activity, notify, handle, store, abort }
}

test('Codex RPC answers are scoped, single-use, cancellable and independent of approvals', async () => {
  const { sent, activity, notify, store, abort } = setup(null, 'read-only')
  assert.equal(sent.at(-1).params.sandboxPolicy.type, 'readOnly')
  notify('item/tool/requestUserInput', { questions, threadId: 'other' }, 30)
  assert.equal(sent.at(-1).error.code, -32601)
  notify('item/tool/requestUserInput', { questions }, 31)
  await Promise.resolve()
  const snap = activity.snapshot({})
  const answer = { ...address, action: 'cli-answer', id: snap.id, requestId: snap.questions[0].id, answers: [['yes']] }
  await assert.rejects(store.handle({ ...answer, sessionId: 'elsewhere' }))
  await assert.rejects(store.handle({ ...answer, answers: [['one', 'two']] }))
  await store.handle(answer)
  assert.deepEqual(sent.at(-1), { id: 31, result: { answers: { a: { answers: ['yes'] } } } })
  await assert.rejects(store.handle(answer))
  notify('item/tool/requestUserInput', { questions }, 32)
  await Promise.resolve()
  notify('serverRequest/resolved', { requestId: 32 })
  assert.equal(activity.snapshot({}).questions.length, 0)
  notify('item/tool/requestUserInput', { questions }, 33)
  await Promise.resolve()
  abort.abort()
  assert.equal(activity.snapshot({}).questions.length, 0)
  assert.ok(!sent.some(p => p.id === 32 || p.id === 33))
})

test('Codex steering acknowledgement, plan, cumulative diff and output deltas', async () => {
  const { sent, events, activity, notify, handle, store } = setup()
  const body = { ...address, action: 'cli-steer', id: activity.snapshot({}).id, text: 'focus' }
  const request = store.handle(body)
  assert.equal(sent.at(-1).method, 'turn/steer')
  assert.equal(sent.at(-1).params.expectedTurnId, 'u')
  handle({ id: sent.at(-1).id, result: { turnId: 'u' } })
  await request
  const second = store.handle(body)
  handle({ id: sent.at(-1).id, error: { message: 'rejected' } })
  await assert.rejects(second, /rejected/)
  notify('turn/plan/updated', { plan: [{ step: 'check', status: 'inProgress' }] })
  notify('turn/diff/updated', { diff: 'first' })
  notify('turn/diff/updated', { diff: '+second' })
  notify('item/started', { item: { type: 'commandExecution', id: 'cmd', command: 'test' } })
  notify('item/commandExecution/outputDelta', { itemId: 'cmd', delta: 'x'.repeat(500) })
  notify('item/commandExecution/outputDelta', { itemId: 'cmd', delta: '\nlast' })
  notify('item/completed', { item: { type: 'commandExecution', id: 'cmd', exitCode: 0 } })
  notify('item/reasoning/summaryTextDelta', { itemId: 'r', delta: 'summary' })
  notify('turn/completed', { turn: { id: 'u', status: 'completed' } })
  const snapshot = activity.snapshot({ details: true })
  assert.equal(snapshot.plan[0].step, 'check')
  assert.equal(snapshot.rows.find(r => r.id === 'turn:diff').text, '+second')
  assert.equal(snapshot.rows.find(r => r.id === 'cmd').text, 'x'.repeat(500) + '\nlast')
  assert.ok(events.some(e => e.type === 'reasoning' && e.text === 'summary'))
  assert.equal(activity.snapshot(snapshot).unchanged, true)
  store.clear()
  await assert.rejects(store.handle(body))
})

test('review targets and fork never silently degrade to a prompt', () => {
  const parse = (text, plan = {}) => nativeCommand([msg(text)], { id: 'codex' }, { codexServer: true }, plan)
  for (const [args, type] of [['', 'uncommittedChanges'], [' base main', 'baseBranch'], [' commit 0ab1234', 'commit']]) {
    const { sent } = setup(parse('/cli-review' + args))
    assert.equal(sent.at(-1).method, 'review/start')
    assert.equal(sent.at(-1).params.target.type, type)
  }
  assert.throws(() => parse('/cli-review commit -a'))
  assert.throws(() => parse('/cli-fork'))
  const fork = setup(parse('/cli-fork', { resumeEntry: { nativeSessionId: 'prev' } }))
  assert.equal(fork.sent.at(-1).method, 'thread/fork')
  assert.equal(fork.events.at(-1).type, 'turn.completed')
  assert.equal(nativeCommand([{ role: 'tool', content: '/cli-fork' }]), undefined)
})

test('Claude stream-json returns original questions plus multi-select and custom answers', async () => {
  const script = String.raw`
    const rl = require('node:readline').createInterface({input:process.stdin})
    rl.on('line', raw => {
      const packet = JSON.parse(raw)
      if (packet.type === 'user') console.log(JSON.stringify({type:'control_request',request_id:'abc',
        request:{subtype:'can_use_tool',tool_name:'AskUserQuestion',input:{questions:[{question:'Pick',multiSelect:true},{question:'Name'}]}}}))
      else console.log(JSON.stringify({type:'result',result:packet.response.response}))
    })
  `
  const result = []
  for await (const e of runCli({ binPath: process.execPath, argv: ['-e', script], stdinText: '{"type":"user"}\n',
    approve: () => false, ask: () => [['a', 'b'], ['custom']], timeoutMs: 3000 })) {
    if (e.kind === 'data') result.push(JSON.parse(e.text).result)
  }
  assert.deepEqual(result[0].updatedInput.answers, { Pick: 'a, b', Name: 'custom' })
  assert.equal(result[0].updatedInput.questions.length, 2)
})

test('ACP dynamic catalog, plan, tool content and native dispatch share one session', async t => {
  const script = `
    const send = obj => console.log(JSON.stringify({jsonrpc:'2.0', ...obj}))
    const update = change => send({method:'session/update',params:{sessionId:'sess',update:change}})
    require('node:readline').createInterface({input:process.stdin}).on('line', line => {
      const {id,method,params} = JSON.parse(line)
      if(method==='initialize') send({id,result:{protocolVersion:1}})
      if(method==='session/new') send({id,result:{sessionId:'sess'}})
      if(method==='session/prompt'){
        update({sessionUpdate:'available_commands_update',availableCommands:[{name:'workflow', input:{hint:'runs'}}]})
        update({sessionUpdate:'plan',entries:[{content:'deploy',status:'pending'}]})
        update({sessionUpdate:'tool_call_update',toolCallId:'f',content:[{type:'diff',path:'file',newText:'after'}]})
        update({sessionUpdate:'subagent_update',sessionId:'worker',title:'Review',state:{state:'running'}})
        for (const sessionId of ['worker', 'unrelated']) send({method:'session/update',params:{sessionId,
          update:{sessionUpdate:'agent_message_chunk',content:{text:'private ' + sessionId}}}})
        update({sessionUpdate:'subagent_update',sessionId:'worker',state:{state:'idle'}})
        update({sessionUpdate:'agent_message_chunk',content:{text:params.prompt[0].text}})
        send({id,result:{stopReason:'end_turn'}})
      }
    })
  `
  const session = createAcpSession({ binPath: process.execPath, acpArgv: ['-e',script], cwd: process.cwd(), env: process.env })
  t.after(() => session.destroy())
  const activity = createActivityStore().begin('session','grok')
  const run = async nativeCommand => {
    let text = ''
    for await (const event of session.runTurn({ activity, prompt: nativeCommand || 'hello', nativeCommand, timeoutMs: 3000 })) {
      if (event.kind === 'acp-text') text += event.text
    }
    return text
  }
  assert.equal(await run(), 'hello')
  const snapshot = activity.snapshot({ details: true })
  assert.equal(snapshot.commands[0].hint, 'runs')
  assert.equal(snapshot.plan[0].content, 'deploy')
  assert.match(snapshot.rows[0].text, /after/)
  assert.equal(snapshot.rows.find(r => r.id === 'agent:worker').status, 'idle')
  assert.equal(snapshot.rows.find(r => r.id === 'child-output:worker').text, 'private worker')
  assert.doesNotMatch(JSON.stringify(snapshot), /unrelated/)
  const cmd = nativeCommand([msg('/cli-workflow runs')], { acp: true }, {}, { resumeEntry: { acpSession: session } })
  assert.equal(await run(cmd.acp), '/workflow runs')
})

test('slash commands and terminal launches separate typed input from shell instructions', async () => {
  assert.equal(vendorOf('dsh-workbench-wsl-ubuntu-grok'), 'grok')
  assert.equal(vendorOf('other-grok'), undefined)
  const rows = commandRows('grok', { commands: [{ name: 'workflow' }] }, { workflows: ['ship'] }, k => k)
  const session = { sessionId: 's' }
  const menu = cliSource(new Map([['s', { rows }]]))
  const [candidate] = await menu.candidates(session, { position:'leading', query:'workflow' })
  assert.deepEqual(menu.onPick({ session, candidate }), { text: '/cli-workflow ' })
  assert.ok(rows.some(c => c.value === '/ship'))
  assert.deepEqual(launchers('codex', 'bad\ncommand'), ['codex'])
  assert.throws(() => prepareTerminal(null, 's', 'grok; echo'))
  const written = [], tabs = []
  const services = {
    sidebarRight: { tabsIn: () => tabs, openTabIn: () => tabs.push({ kind:'terminal', id:'new' }) },
    webTerminals: { view: () => ({ state: { subscribe: () => () => {}, getSnapshot: () => ({writable:true}) },
      write: text => written.push(text) }) },
  }
  await prepareTerminal({ get: key => services[key] }, 's', 'codex resume a-1')
  assert.deepEqual(written, ['codex resume a-1'])
})

test('large logs have explicit bounds, stale forms cannot answer a new step', async () => {
  const store = createActivityStore()
  const old = store.begin('s1', address.route)
  const pending = old.ask(questions, new AbortController().signal)
  const { id, questions: [q] } = old.snapshot({})
  const latest = store.begin('s1', address.route)
  assert.equal(await pending, null)
  await assert.rejects(store.handle({ ...address, action: 'cli-answer', id, requestId: q.id, answers: [['yes']] }))
  for (let i = 0; i < 300; i++) latest.record(i, 'tool', 'abc')
  assert.equal(latest.snapshot({}).truncated, true)
  assert.equal(latest.snapshot({}).rows, undefined)
  assert.equal(latest.snapshot({ details: true }).rows.length, 256)
})

test('Antigravity override requires an explicit user message and both arguments', () => {
  const parse = text => nativeCommand([msg(text)], { id: 'antigravity' }, {}, {})
  assert.deepEqual(parse('/cli-model model-a inspect docs'), { model: 'model-a', text: 'inspect docs' })
  assert.throws(() => parse('/cli-model model-a'))
  assert.throws(() => parse('/cli-yolo'))
})

test('Web route to live read-only adapter, with scoped question and isolated logs', async t => {
  let handler, onQuestion
  const ready = new Promise(resolve => { onQuestion = resolve })
  const origin = 'http://127.0.0.1:7777'
  const agent = { session: { header: { cwd: process.cwd() } } }
  const services = {
    webServer: { register(spec) { handler = spec.handler; return () => {} }, getOrigin: () => origin },
    sessions: { get: () => agent.session }, agents: { get: () => agent },
  }
  const ctx = { get: k => services[k], on: () => () => {}, effect(fn, label) {
    if (label.endsWith('settings route')) t.after(fn())
  } }
  const rt = createRuntimeContext(ctx, { timeoutMs: 3000, stateFile: null, modelCacheFile: null })
  const store = createActivityStore()
  rt.services.activity = { ...store, begin(...args) {
    const step = store.begin(...args)
    const ask = step.ask
    step.ask = (...params) => { const result = ask(...params); onQuestion(); return result }
    return step
  } }
  rt.services.detection = { resolveLocalBinary: () => process.execPath, providerSupportsQuota: () => false }
  registerHttpRoute(rt)
  const post = async (body, source = origin) => {
    const req = Object.assign(Readable.from([JSON.stringify({ ...address, ...body })]), { method: 'POST', headers: { origin: source } })
    const res = { writeHead(status) { this.status = status }, end(data) { this.body = JSON.parse(data) } }
    await handler(req, res)
    return res
  }
  const provider = rt.providers.find(p => p.id === 'codex')
  provider.extraArgs = ['-e', `
    const send = obj => console.log(JSON.stringify(obj))
    const params = { threadId: 't', turnId: 'u' }
    require('node:readline').createInterface({input:process.stdin}).on('line', line => {
      const {id, method, result} = JSON.parse(line)
      if (method === 'initialize') send({ id, result:{} })
      if (method === 'thread/start') send({ id, result:{ thread:{ id:'t' },sandbox:{type:'readOnly'} } })
      if (method === 'turn/start') {
        send({id,result:{turn:{id:'u'}}})
        send({method:'turn/diff/updated',params:{...params,diff:'private diff'}})
        send({id:40,method:'item/tool/requestUserInput',params:{...params,questions:[{id:'a',question:'name?'}]}})
      }
      if (id===40) {
        send({method:'item/agentMessage/delta',params:{...params,delta:result.answers.a.answers[0]}})
        send({method:'turn/completed',params:{...params,turn:{id:'u',status:'completed'}}})
      }
    })
  `]
  const stream = createStreamService(rt).stream(provider, { sessionId: 's1', messages: [msg('test')], model: 'default' })
  const done = Array.fromAsync(stream)
  await Promise.race([ready, done.then(() => { throw Error('No form') })])
  assert.equal((await post({ action: 'cli-activity' }, 'https://example.org')).status, 403)
  const { activity } = (await post({ action: 'cli-activity', details: true })).body
  assert.equal((await post({ action: 'cli-terminal' })).body.terminal.status, 'running')
  assert.equal(activity.rows[0].text, 'private diff')
  assert.equal((await post({ action: 'cli-answer', id: activity.id, requestId: activity.questions[0].id, answers: [['hello']] })).status, 200)
  const chunks = await done
  assert.equal(chunks.at(-1).reason.kind, 'stop')
  assert.equal(chunks.find(x => x.type === 'text-delta').text, 'hello')
  assert.doesNotMatch(JSON.stringify(chunks), /private diff/)
  assert.equal((await post({ action: 'cli-activity' })).body.activity.running, false)
  rt.sessionStore.clear()
  store.clear()
  agent.session.readEvents = async () => [{
    type: 'assistant/message', seq: 1, data: { message: { content: 'hello', source: { provider: address.route } } },
  }]
  const { terminal } = (await post({ action: 'cli-terminal' })).body
  assert.equal(terminal.status, 'resume')
  assert.equal(terminal.nativeId, 't')
  assert.equal(terminal.binPath, process.execPath)
})
