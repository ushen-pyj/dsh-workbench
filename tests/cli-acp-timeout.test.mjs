import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createAcpSession } from '../plugins/cli-bridge/src/host/acp.js'
import { DEFAULT_TIMEOUT_MS } from '../plugins/cli-bridge/src/host/constants.js'
import { createRuntimeContext } from '../plugins/cli-bridge/src/host/runtime-context.js'
import { createStreamService } from '../plugins/cli-bridge/src/host/stream.js'

function createFakeAcpScript(dir, name, body) {
  const file = join(dir, name)
  writeFileSync(file, body, 'utf8')
  return file
}

test('cli-bridge disables default per-turn timeout while still honoring explicit positive timeoutMs', () => {
  assert.equal(DEFAULT_TIMEOUT_MS, 0)
  const stubCtx = {
    get: () => undefined,
    on: () => {},
    emit: () => {},
    logger: { warn: () => {}, info: () => {} },
    effect: () => {},
  }
  const defaultRt = createRuntimeContext(stubCtx, { modelCacheFile: null })
  assert.equal(defaultRt.timeoutMs, 0)

  const negativeRt = createRuntimeContext(stubCtx, { modelCacheFile: null, timeoutMs: -100 })
  assert.equal(negativeRt.timeoutMs, 0)

  const customRt = createRuntimeContext(stubCtx, { modelCacheFile: null, timeoutMs: 45_000 })
  assert.equal(customRt.timeoutMs, 45_000)
})

test('createAcpSession reports ACP_SESSION_DEAD when first-turn subprocess exits with code 0 before prompt response', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cli-acp-dead-'))
  try {
    const script = createFakeAcpScript(dir, 'fake-acp-exit0.mjs', `
import readline from 'node:readline'
const rl = readline.createInterface({ input: process.stdin })
rl.on('line', (line) => {
  const msg = JSON.parse(line)
  if (msg.method === 'initialize') {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1 } }))
  } else if (msg.method === 'session/new') {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { sessionId: 'conv-1', modes: { currentModeId: 'auto', availableModes: [{ id: 'auto' }] } } }))
  } else if (msg.method === 'session/prompt') {
    console.log(JSON.stringify({ jsonrpc: '2.0', method: 'session/update', params: { update: { sessionUpdate: 'tool_call', toolCallId: 't1', title: 'Read file' } } }))
    console.log(JSON.stringify({ jsonrpc: '2.0', method: 'session/update', params: { update: { sessionUpdate: 'tool_call_update', toolCallId: 't1', status: 'completed', rawOutput: 'ok' } } }))
    // Exit cleanly with code 0 WITHOUT ever replying to session/prompt
    process.exit(0)
  }
})
`)
    const session = createAcpSession({
      binPath: process.execPath,
      acpArgv: [script],
      cwd: dir,
      env: process.env,
    })

    const events = []
    for await (const ev of session.runTurn({ prompt: 'hello', timeoutMs: 0, keepAlive: false })) {
      events.push(ev)
    }

    assert.ok(events.some((e) => e.kind === 'acp-tool-start'))
    const exitEv = events.find((e) => e.kind === 'exit')
    assert.ok(exitEv, 'must yield exit event')
    assert.equal(exitEv.failure?.code, 'ACP_SESSION_DEAD')
    assert.match(exitEv.failure?.message ?? '', /code 0/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('createAcpSession still yields ACP_FAILED when process exits before session/new completes', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cli-acp-fail-'))
  try {
    const script = createFakeAcpScript(dir, 'fake-acp-no-session.mjs', `process.exit(1)\n`)
    const session = createAcpSession({
      binPath: process.execPath,
      acpArgv: [script],
      cwd: dir,
      env: process.env,
    })

    const events = []
    for await (const ev of session.runTurn({ prompt: 'hello', timeoutMs: 0, keepAlive: false })) {
      events.push(ev)
    }

    const exitEv = events.find((e) => e.kind === 'exit')
    assert.equal(exitEv?.failure?.code, 'ACP_FAILED')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('stream distinguishes CLI_EMPTY_REPLY after tool steps from CLI_NO_OUTPUT when nothing was emitted', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cli-stream-empty-'))
  try {
    const scriptWithSteps = createFakeAcpScript(dir, 'acp-steps-no-text.mjs', `
import readline from 'node:readline'
const rl = readline.createInterface({ input: process.stdin })
rl.on('line', (line) => {
  const msg = JSON.parse(line)
  if (msg.method === 'initialize') {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1 } }))
  } else if (msg.method === 'session/new') {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { sessionId: 'conv-2', modes: { currentModeId: 'auto', availableModes: [{ id: 'auto' }] } } }))
  } else if (msg.method === 'session/set_model' || msg.method === 'session/set_mode') {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: {} }))
  } else if (msg.method === 'session/prompt') {
    console.log(JSON.stringify({ jsonrpc: '2.0', method: 'session/update', params: { update: { sessionUpdate: 'agent_thought_chunk', content: { text: 'Investigating...' } } } }))
    console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { stopReason: 'end_turn' } }))
  }
})
`)
    const stubCtx = {
      llm: { registerAdapter: () => { const h = () => {}; h.replace = () => {}; return h } },
      get: () => undefined,
      on: () => {},
      emit: () => {},
      logger: { warn: () => {}, info: () => {} },
      effect: () => {},
    }
    const rt = createRuntimeContext(stubCtx, {
      modelCacheFile: null,
      thoughts: false,
      providers: {
        antigravity: {
          command: process.execPath,
          acp: true,
        },
      },
    })
    rt.services.detection = { providerSupportsQuota: () => false }
    const agyProvider = rt.providers.find((p) => p.id === 'antigravity')
    agyProvider.acpArgs = () => [scriptWithSteps]

    const streamSvc = createStreamService(rt)
    const chunks = []
    for await (const chunk of streamSvc.stream(agyProvider, {
      model: 'gemini-4-neon',
      messages: [{ role: 'user', content: 'check settings' }],
    })) {
      chunks.push(chunk)
    }

    const finish = chunks.find((c) => c.type === 'finish')
    assert.equal(finish?.reason?.kind, 'error')
    assert.equal(finish?.reason?.failure?.code, 'CLI_EMPTY_REPLY')
    assert.doesNotMatch(finish?.reason?.failure?.message ?? '', /signed in/i)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('stream surfaces ACP_SESSION_DEAD instead of CLI_NO_OUTPUT when first-turn ACP exits mid-turn', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cli-stream-dead-'))
  try {
    const scriptExitMidTurn = createFakeAcpScript(dir, 'acp-exit-mid-turn.mjs', `
import readline from 'node:readline'
const rl = readline.createInterface({ input: process.stdin })
rl.on('line', (line) => {
  const msg = JSON.parse(line)
  if (msg.method === 'initialize') {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1 } }))
  } else if (msg.method === 'session/new') {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { sessionId: 'conv-3', modes: { currentModeId: 'auto', availableModes: [{ id: 'auto' }] } } }))
  } else if (msg.method === 'session/set_model' || msg.method === 'session/set_mode') {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: {} }))
  } else if (msg.method === 'session/prompt') {
    console.log(JSON.stringify({ jsonrpc: '2.0', method: 'session/update', params: { update: { sessionUpdate: 'tool_call', toolCallId: 't1', title: 'Inspect config' } } }))
    process.exit(0)
  }
})
`)
    const stubCtx = {
      llm: { registerAdapter: () => { const h = () => {}; h.replace = () => {}; return h } },
      get: () => undefined,
      on: () => {},
      emit: () => {},
      logger: { warn: () => {}, info: () => {} },
      effect: () => {},
    }
    const rt = createRuntimeContext(stubCtx, {
      modelCacheFile: null,
      thoughts: false,
      providers: {
        antigravity: {
          command: process.execPath,
          acp: true,
        },
      },
    })
    rt.services.detection = { providerSupportsQuota: () => false }
    const agyProvider = rt.providers.find((p) => p.id === 'antigravity')
    agyProvider.acpArgs = () => [scriptExitMidTurn]

    const streamSvc = createStreamService(rt)
    const chunks = []
    for await (const chunk of streamSvc.stream(agyProvider, {
      model: 'gemini-4-neon',
      messages: [{ role: 'user', content: 'check settings' }],
    })) {
      chunks.push(chunk)
    }

    const finish = chunks.find((c) => c.type === 'finish')
    assert.equal(finish?.reason?.kind, 'error')
    assert.equal(finish?.reason?.failure?.code, 'ACP_SESSION_DEAD')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('stream automatically continues a live ACP session that pauses after tool steps without a text reply', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cli-stream-autocontinue-'))
  try {
    const scriptPauseThenReply = createFakeAcpScript(dir, 'acp-pause-then-reply.mjs', `
import readline from 'node:readline'
let promptCount = 0
const rl = readline.createInterface({ input: process.stdin })
rl.on('line', (line) => {
  const msg = JSON.parse(line)
  if (msg.method === 'initialize') {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1 } }))
  } else if (msg.method === 'session/new') {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { sessionId: 'conv-4', modes: { currentModeId: 'auto', availableModes: [{ id: 'auto' }] } } }))
  } else if (msg.method === 'session/set_model' || msg.method === 'session/set_mode') {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: {} }))
  } else if (msg.method === 'session/prompt') {
    promptCount += 1
    if (promptCount === 1) {
      console.log(JSON.stringify({ jsonrpc: '2.0', method: 'session/update', params: { update: { sessionUpdate: 'tool_call', toolCallId: 't1', title: 'Inspect config' } } }))
      console.log(JSON.stringify({ jsonrpc: '2.0', method: 'session/update', params: { update: { sessionUpdate: 'tool_call_update', toolCallId: 't1', status: 'completed', rawOutput: 'done' } } }))
      console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { stopReason: 'end_turn' } }))
    } else {
      console.log(JSON.stringify({ jsonrpc: '2.0', method: 'session/update', params: { update: { sessionUpdate: 'agent_message_chunk', content: { text: 'Recovered final answer!' } } } }))
      console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { stopReason: 'end_turn' } }))
    }
  }
})
`)
    const stubCtx = {
      llm: { registerAdapter: () => { const h = () => {}; h.replace = () => {}; return h } },
      get: () => undefined,
      on: () => {},
      emit: () => {},
      logger: { warn: () => {}, info: () => {} },
      effect: () => {},
    }
    const rt = createRuntimeContext(stubCtx, {
      modelCacheFile: null,
      thoughts: false,
      providers: {
        antigravity: {
          command: process.execPath,
          acp: true,
        },
      },
    })
    rt.services.detection = { providerSupportsQuota: () => false }
    const agyProvider = rt.providers.find((p) => p.id === 'antigravity')
    agyProvider.acpArgs = () => [scriptPauseThenReply]

    const streamSvc = createStreamService(rt)
    const chunks = []
    for await (const chunk of streamSvc.stream(agyProvider, {
      model: 'gemini-4-neon',
      messages: [{ role: 'user', content: 'run long task' }],
    })) {
      chunks.push(chunk)
    }

    const finish = chunks.find((c) => c.type === 'finish')
    assert.equal(finish?.reason?.kind, 'stop')
    const emittedText = chunks.filter((c) => c.type === 'text-delta').map((c) => c.text).join('')
    assert.equal(emittedText, 'Recovered final answer!')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('stream reports the Antigravity ACP network warning as a failure and releases its process', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cli-acp-network-'))
  const ctx = {
    get: () => undefined,
    on: () => {},
    emit: () => {},
    logger: { warn: () => {}, info: () => {} },
    effect: () => {},
  }
  const rt = createRuntimeContext(ctx, {
    modelCacheFile: null,
    thoughts: false,
    providers: { antigravity: { command: process.execPath, acp: true } },
  })
  try {
    const script = createFakeAcpScript(dir, 'acp-network-error.mjs', `
import readline from 'node:readline'
const rl = readline.createInterface({ input: process.stdin })
const send = (message) => console.log(JSON.stringify({ jsonrpc: '2.0', ...message }))
rl.on('line', (line) => {
  const msg = JSON.parse(line)
  if (msg.method === 'initialize') {
    send({ id: msg.id, result: { protocolVersion: 1 } })
  } else if (msg.method === 'session/new') {
    send({ id: msg.id, result: { sessionId: 'conv-network' } })
  } else if (msg.method === 'session/prompt') {
    const warning = '⚠ There was a network issue connecting to the server, please try again.'
    const chunks = msg.params.prompt[0].text.includes('quote the warning')
      ? ['The log contains: ' + warning]
      : ['\\n⚠ There was a network issue', ' connecting to the server, please try again.\\n']
    for (const text of chunks) {
      send({ method: 'session/update', params: { update: { sessionUpdate: 'agent_message_chunk', content: { text } } } })
    }
    send({ id: msg.id, result: { stopReason: 'end_turn' } })
  } else {
    send({ id: msg.id, result: {} })
  }
})
`)
    rt.services.detection = { providerSupportsQuota: () => false }
    const provider = rt.providers.find((item) => item.id === 'antigravity')
    provider.acpArgs = () => [script]
    const service = createStreamService(rt)
    const run = async (sessionId, content) => {
      let finish
      for await (const chunk of service.stream(provider, {
        sessionId,
        model: 'gemini-4-neon',
        messages: [{ role: 'user', content }],
      })) {
        if (chunk.type === 'finish') finish = chunk.reason
      }
      return finish
    }

    assert.equal((await run('failed-turn', 'run the task')).failure?.code, 'CLI_NETWORK_ERROR')
    assert.equal(rt.acpPool.size, 0)
    assert.equal((await run('normal-turn', 'quote the warning')).kind, 'stop')
    assert.equal(rt.acpPool.size, 1)
  } finally {
    rt.acpPool.destroyAll()
    rmSync(dir, { recursive: true, force: true })
  }
})
