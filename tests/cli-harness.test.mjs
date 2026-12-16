import assert from 'node:assert/strict'
import test from 'node:test'
import { createRuntimeContext } from '../plugins/cli-bridge/src/host/runtime-context.js'
import { createStreamService } from '../plugins/cli-bridge/src/host/stream.js'
import { createToolChannel, harnessTools } from '../plugins/cli-bridge/src/host/harness.js'
import { effectiveSandboxMode } from '../plugins/cli-bridge/src/host/constants.js'
import { createAcpSession } from '../plugins/cli-bridge/src/host/acp.js'

const input = { role: 'user', source: { kind: 'user' }, content: 'please check' }
const tools = ['mcp__notes__get', 'subagent', 'custom', 'exit_plan_mode'].map(name =>
  ({ name, description: name, parameters: { type: 'object', properties: {} } }))

function fixture(t, settings = {}) {
  const session = { id: 'demo', header: { cwd: process.cwd() } }
  const agent = { session, inbox: { nextStep: [] } }
  const listeners = new Set()
  const asks = []
  const services = {
    sandboxPolicy: { resolve: () => ({ mode: settings.mode }) },
    sessions: { get: () => session }, agents: { get: () => agent },
    planMode: { get: () => ({ active: settings.plan }) },
    approval: { request: async req => { asks.push(req); return settings.decision } },
  }
  const rt = createRuntimeContext({
    get: name => services[name], effect() {},
    on(kind, cb) {
      assert.equal(kind, 'session/event')
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
  }, { stateFile: null, modelCacheFile: null, thoughts: false, timeoutMs: 4000, ...settings.config })
  rt.services.detection = { resolveLocalBinary: () => process.execPath, providerSupportsQuota: () => false }
  const service = createStreamService(rt)
  const provider = rt.providers.find(p => p.id === (settings.provider ?? 'codex'))
  t.after(() => rt.sessionStore.clear())
  async function run(messages = [input], extra = {}, onChunk) {
    const chunks = []
    for await (const chunk of service.stream(provider, { sessionId: 'demo', model: 'default', messages, ...extra })) {
      chunks.push(chunk)
      onChunk?.(chunk)
    }
    assert.equal(listeners.size, 0)
    return { chunks, finish: chunks.at(-1).reason, text: chunks.filter(c => c.type === 'text-delta').map(c => c.text).join('') }
  }
  return { rt, provider, run, asks, listeners, session, agent }
}

test('missing and invalid sandbox presets never grant access, and explicit modes map for all CLIs', t => {
  const { rt } = fixture(t)
  assert.equal(rt.permissionModeOf({ sessionId: 'demo' }), 'read-only')
  assert.equal(rt.permissionModeOf({}), 'read-only')
  assert.equal(effectiveSandboxMode('unrecognized'), 'read-only')
  for (const p of rt.providers) {
    const args = p.args('default', 'prompt', {})
    assert.match(args.join(' '), /read-only|plan/)
    const restricted = { permissionMode: 'workspace-write' }
    for (const list of [args, p.args('default', 'prompt', restricted), p.acpArgs?.({}), p.acpArgs?.(restricted)]) {
      assert.doesNotMatch(list?.join(' ') ?? '', /always-approve|bypassPermissions|full-access|skip-permissions|sandbox off/)
    }
  }
})

test('a failed ACP prompt after an approval request is never replayed on the fallback CLI', async t => {
  const { provider, run, asks } = fixture(t, { provider: 'grok', mode: 'workspace-write', decision: 'rejected' })
  provider.extraArgs = ['-e', `
    const send = data => console.log(JSON.stringify({jsonrpc:'2.0',...data}))
    let prompt
    require('node:readline').createInterface({input:process.stdin}).on('line', line => {
      const {method,id,result} = JSON.parse(line)
      if(method==='initialize') send({id,result:{protocolVersion:1}})
      if(method==='session/new') send({id,result:{sessionId:'first'}})
      if(method==='session/prompt') {
        prompt=id
        send({id:200,method:'session/request_permission',params:{toolCall:{title:'change'},
          options:[{kind:'allow_once',optionId:'yes'},{kind:'reject_once',optionId:'no'}]}})
      }
      if(id===200) send({id:prompt,error:{code:-1,message:result.outcome.optionId}})
    })
  `, '--']
  provider.args = () => { throw new Error('replayed a submitted prompt') }
  const result = await run()
  assert.equal(asks.length, 1)
  assert.equal(result.finish.failure.code, 'ACP_FAILED')
  assert.match(result.finish.failure.message, /no$/)
})

test('a user stop stays an abort and produces no queued tool call', async t => {
  const { provider, run } = fixture(t)
  const stop = new AbortController()
  provider.args = () => ['-e', 'console.log(JSON.stringify({type:"text",text:"started"}));setInterval(()=>{},5000)']
  const reply = await run([input], { tools, signal: stop.signal }, chunk => {
    if (chunk.type === 'text-delta') stop.abort()
  })
  assert.equal(reply.finish.kind, 'aborted')
  assert.equal(reply.chunks.some(c => c.type === 'tool-call-delta'), false)
})

test('Codex app-server passes workspace approvals to DSH, respects stricter grants and resumes', async t => {
  for (const sandbox of ['readOnly', 'workspaceWrite']) {
    const { provider, run, asks } = fixture(t, { mode: 'workspace-write', decision: 'allowed-once' })
    provider.extraArgs = ['-e', `
      const send = obj => console.log(JSON.stringify(obj))
      const session = { threadId:'thread-1', turnId:'turn-1' }
      const sandbox = process.argv[1]
      let resumed = false
      require('node:readline').createInterface({input:process.stdin}).on('line', line => {
        const {method,id,params,result} = JSON.parse(line)
        if(method === 'initialize') send({id,result:{}})
        if(method === 'thread/start' || method === 'thread/resume') {
          resumed = params.threadId === session.threadId
          send({id,result:{thread:{id:session.threadId},sandbox:{type:sandbox}}})
        }
        if(method === 'turn/start') {
          if(params.sandboxPolicy.type !== sandbox || params.approvalPolicy !== 'on-request') process.exit(1)
          const expected = [{type:'text', text:resumed?'continue':'please check'}]
          require('node:assert/strict').deepEqual(params.input, expected)
          send({id,result:{turn:{id:session.turnId}}})
          send({id:50,method:'item/commandExecution/requestApproval',params:{...session,command:'example'}})
        }
        if (id === 50) {
          const text = (resumed?'resume ':'new ') + result.decision
          send({method:'item/agentMessage/delta',params:{...session,itemId:'a',delta:text}})
          send({method:'item/completed',params:{...session,item:{id:'a',type:'agentMessage',text}}})
          send({method:'turn/completed',params:{...session,turn:{id:session.turnId,status:'completed'}}})
        }
      })
    `, sandbox]
    const first = await run([input], { tools })
    const decision = sandbox === 'readOnly' ? 'decline' : 'accept'
    assert.equal(first.text, 'new ' + decision)
    const second = await run([input, {role:'assistant',content:first.text}, {role:'user',content:'continue'}], { tools })
    assert.equal(second.text, 'resume ' + decision)
    assert.equal(asks.length, sandbox === 'readOnly' ? 0 : 2)
  }
})

test('Claude effort and fast mode respect model selection and Grok ACP receives effort', t => {
  const { rt } = fixture(t)
  const claude = rt.providers.find(p => p.id === 'claude')
  rt.state.fastMode = { [claude.route]: true }
  assert.equal(rt.resolveServiceTier(claude, 'sonnet'), undefined)
  assert.equal(rt.resolveServiceTier(claude, 'opus'), 'fast')
  const argv = claude.args('opus', '', { serviceTier: 'fast', effort: 'high' })
  assert.equal(argv[argv.indexOf('--effort') + 1], 'high')
  assert.deepEqual(JSON.parse(argv[argv.indexOf('--settings') + 1]), { fastMode: true })
  assert.ok(!claude.args('haiku', '', { effort: 'high', serviceTier: 'fast' }).includes('--effort'))
  const grok = rt.providers.find(p => p.id === 'grok')
  assert.match(grok.acpArgs({ effort: 'high' }).join(' '), /--reasoning-effort high agent stdio/)
})

test('tool channel accepts only a complete current response and offered tools', () => {
  const offered = harnessTools({ tools }, false, true)
  assert.ok(offered.has('subagent') && offered.has('custom'))
  assert.ok(!offered.has('exit_plan_mode'))
  assert.equal(harnessTools({ tools }, false, false).size, 0)
  const make = () => createToolChannel(offered, false, { maxPromptChars: 120000 })
  for (const name of ['custom', 'subagent', 'not_offered']) {
    const ch = make()
    const marker = ch.instructions.match(/DSH_CALL_\w+ /)[0]
    const wire = marker + JSON.stringify({ name, arguments: { input: 1 } })
    for (const part of [wire.slice(0, 7), wire.slice(7)]) assert.equal(ch.filter(part), '')
    assert.equal(ch.call()?.name, offered.has(name) ? name : undefined)
    for (const response of [wire, 'example ' + wire, wire + ' trailing']) {
      const other = make()
      other.filter(response)
      assert.equal(other.call(), undefined)
    }
    const plain = make()
    assert.equal(plain.filter(wire, false), wire)
    assert.equal(plain.call(), undefined)
  }
})

const mockRequest = String.raw`
const prompt = require('node:fs').readFileSync(0, 'utf8')
const marker = prompt.match(/DSH_CALL_\w+ /)?.[0]
const reply = prompt.includes('TOOL RESULT') || !marker ? prompt :
  marker + JSON.stringify({name:process.argv[1], arguments:{plan:'# Demo'}})
console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:reply}}))
`
test('model request becomes a DSH tool call, then result and typed instructions reach the CLI', async t => {
  const { run, provider } = fixture(t, { config: { harnessTools: true, includeSessionInstructions: true } })
  provider.args = () => ['-e', mockRequest, 'mcp__notes__get']
  const messages = [
    { role: 'system', source: { kind: 'system-prompt' }, content: 'system rule' },
    { role: 'user', source: { kind: 'agent-instructions' }, content: 'project rule' },
    { role: 'user', source: { kind: 'time-context' }, content: 'time noise' }, input,
  ]
  const first = await run(messages, { tools })
  assert.equal(first.finish.kind, 'tool-calls')
  assert.equal(first.text, '')
  const call = first.chunks.find(c => c.type === 'block-end').block
  assert.equal(call.name, 'mcp__notes__get')
  assert.equal(call.type, 'tool-call')
  assert.equal(call.arguments, '{"plan":"# Demo"}')
  const reply = await run([...messages, { role: 'assistant', content: [call] },
    { role: 'tool', toolCallId: call.id, content: 'result from DSH' }], { tools })
  assert.ok(reply.text.includes('TOOL RESULT ' + call.id))
  for (const phrase of ['result from DSH', 'system rule', 'project rule']) assert.ok(reply.text.includes(phrase))
  assert.doesNotMatch(reply.text, /time noise/)
})

test('native plan turns stay read-only without adding a DSH request protocol', async t => {
  const { run, provider } = fixture(t, { plan: true, mode: 'danger-full-access' })
  provider.args = (model, prompt, options) => {
    assert.equal(options.permissionMode, 'read-only')
    return ['-e', mockRequest, 'exit_plan_mode']
  }
  const response = await run([input], { tools })
  assert.equal(response.finish.kind, 'stop')
  assert.equal(response.text, input.content)
})

test('plan overrides unrestricted permissions and routes plan review through DSH', async t => {
  const { run, provider } = fixture(t, { plan: true, mode: 'danger-full-access', config: { harnessTools: true } })
  let mode
  provider.args = (model, prompt, options) => {
    mode = options.permissionMode
    return ['-e', mockRequest, 'exit_plan_mode']
  }
  const response = await run([input], { tools })
  assert.equal(mode, 'read-only')
  assert.equal(response.finish.kind, 'tool-calls')
  assert.equal(response.chunks.find(c => c.type === 'tool-call-delta').name, 'exit_plan_mode')
  assert.deepEqual([...harnessTools({ tools }, true, true).keys()], ['exit_plan_mode'])
})

test('only a same-session next-step user message interrupts a running CLI and the inbox stays owned by DSH', async t => {
  const { provider, run, session, listeners, agent } = fixture(t)
  provider.args = () => ['-e', 'console.log(JSON.stringify({type:"text",text:"started"}));setInterval(()=>{},5000)']
  const reply = await run([input], {}, chunk => {
    if (chunk.type !== 'text-delta') return
    const data = { target: 'next-step', inserted: [input] }
    for (const notify of listeners) {
      notify({}, { type: 'agent/inbox/spliced', data })
      notify(session, { type: 'agent/inbox/spliced', data: { ...data, target: 'next-turn' } })
      agent.inbox.nextStep.push(input)
      notify(session, { type: 'agent/inbox/spliced', data })
    }
  })
  assert.equal(reply.finish.kind, 'stop')
  assert.deepEqual(agent.inbox.nextStep, [input])
  assert.ok(reply.chunks.some(c => c.type === 'reasoning-delta' && c.text.includes('插话')))
})

test('Claude stdio permission requests use the DSH decision once', async t => {
  for (const decision of ['allowed-once', 'unavailable']) {
    const { run, provider, asks } = fixture(t, { provider: 'claude', mode: 'workspace-write', decision })
    provider.extraArgs = ['-e', String.raw`
      const send = data => console.log(JSON.stringify(data))
      require('node:readline').createInterface({input:process.stdin}).on('line', line => {
        const req = JSON.parse(line)
        if (req.type === 'user') send({ type:'control_request', request_id:'r1',
          request:{subtype:'can_use_tool',tool_name:'Edit',input:{file:'hello'}}})
        else send({type:'result',result:req.response.response.behavior})
      })
    `, '--']
    const reply = await run()
    assert.equal(asks.length, 1)
    assert.match(asks[0].reason, /hello/)
    assert.equal(reply.text, decision === 'allowed-once' ? 'allow' : 'deny')
  }
})

test('ACP read-only cancels when no rejection is offered, and workspace approval cannot persist', async () => {
  const mock = String.raw`
    const send = data => console.log(JSON.stringify({jsonrpc:'2.0',...data}))
    let prompt
    require('node:readline').createInterface({input:process.stdin}).on('line', line => {
      const {method,id,result} = JSON.parse(line)
      if(method==='initialize') send({id,result:{protocolVersion:1}})
      if(method==='session/new') send({id,result:{sessionId:'one'}})
      if(method==='session/prompt') {
        prompt=id
        send({id:100,method:'session/request_permission',params:{toolCall:{title:'edit'},
          options:[{kind:'allow_always',optionId:'forever'},{kind:'allow_once',optionId:'once'}]}})
      }
      if(id===100) {
        send({method:'session/update',params:{update:{sessionUpdate:'agent_message_chunk',content:{text:result.outcome.optionId || result.outcome.outcome}}}})
        send({id:prompt,result:{stopReason:'end_turn'}})
      }
    })
  `
  for (const permissionMode of ['read-only', 'workspace-write']) {
    const session = createAcpSession({ binPath:process.execPath, acpArgv:['-e',mock], cwd:process.cwd(), env:process.env })
    let text = ''
    for await (const event of session.runTurn({ prompt:'check', permissionMode, approve: async () => true, timeoutMs:4000, keepAlive:false })) {
      if (event.kind === 'acp-text') text += event.text
    }
    assert.equal(text, permissionMode === 'read-only' ? 'cancelled' : 'once')
  }
})
