import assert from 'node:assert/strict'
import test from 'node:test'
import { buildDeltaPrompt, buildPrompt } from '../plugins/cli-bridge/src/host/prompt.js'
import { createRuntimeContext } from '../plugins/cli-bridge/src/host/runtime-context.js'
import { createStreamService } from '../plugins/cli-bridge/src/host/stream.js'

const reminder = '<system-reminder>automatic reminder</system-reminder>'
const messages = [
  { role: 'system', content: 'system policy' },
  { role: 'developer', content: 'developer policy' },
  { role: 'user', source: { kind: 'runtime-context' }, content: 'runtime snapshot' },
  { role: 'user', source: { kind: 'skill-catalog' }, content: 'automatic catalog' },
  { role: 'user', content: reminder },
  { role: 'user', content: [
    { type: 'text', text: reminder },
    { type: 'text', text: 'review this' },
    { type: 'file', attachment: { name: 'notes.txt' } },
    { type: 'image', attachment: { id: 'photo' } },
  ] },
  { role: 'user', source: { kind: 'skill-invocation' }, content: '<skill_content>requested skill</skill_content>' },
]

test('CLI prompts omit automatic instructions on fresh, resumed and cross-vendor turns', async () => {
  const before = structuredClone(messages)
  const config = { cwd: '/repo', permissionMode: 'read-only' }
  const history = [{ role: 'assistant', content: 'earlier reply' }, ...messages]
  const full = await buildPrompt({ system: 'global policy', messages: history }, config)
  const delta = await buildDeltaPrompt(messages, config)
  const handoff = await buildDeltaPrompt(history, { ...config, handoff: { kind: 'cross-vendor-return' } })
  for (const prompt of [full, delta, handoff]) {
    assert.doesNotMatch(prompt, /policy|runtime snapshot|automatic|system-reminder|one model turn|do not ask/i)
    assert.doesNotMatch(prompt, /Session workspace|PERMISSION MODE|\/repo/)
    for (const part of ['review this', 'notes.txt', 'image attachment', 'requested skill']) {
      assert.ok(prompt.includes(part), part)
    }
  }
  assert.match(full, /earlier reply/)
  assert.match(handoff, /earlier reply/)
  assert.deepEqual(messages, before)
})

test('user examples and assistant or tool output containing reminder tags survive', async () => {
  const input = [
    { role: 'user', source: { kind: 'user' }, content: reminder },
    { role: 'user', content: 'Explain ' + reminder },
    { role: 'assistant', content: reminder },
    { role: 'tool', content: reminder },
  ]
  const prompt = await buildPrompt({ messages: input }, { includeSystemPrompt: false })
  assert.equal(prompt.split(reminder).length - 1, 4)
})

test('explicit includeSystemPrompt restores Harness context and reply rules', async () => {
  const rt = createRuntimeContext({}, { stateFile: null, modelCacheFile: null, includeSystemPrompt: true })
  const config = { includeSystemPrompt: rt.includeSystemPrompt, cwd: '/repo' }
  const full = await buildPrompt({ system: 'global policy', messages }, config)
  assert.match(full, /global policy/)
  for (const prompt of [full, await buildDeltaPrompt(messages, config)]) {
    for (const part of ['system policy', 'developer policy', 'automatic catalog', reminder, 'one model turn']) {
      assert.ok(prompt.includes(part), part)
    }
  }
})

test('changing omitted snapshots keeps the native CLI thread and sends only the new request', async () => {
  const rt = createRuntimeContext({ get: () => undefined, effect() {} }, { stateFile: null, modelCacheFile: null })
  assert.equal(rt.includeSystemPrompt, false)
  rt.services.detection = { resolveLocalBinary: () => process.execPath, providerSupportsQuota: () => false }
  const service = createStreamService(rt)
  const codex = rt.providers.find((p) => p.id === 'codex')
  // Echo the actual stdin and resume ID through the Codex JSONL protocol.
  codex.args = (_model, _prompt, { resumeSessionId }) => ['-e', `
    const prompt = require('node:fs').readFileSync(0, 'utf8')
    const text = JSON.stringify({ prompt, resume: process.argv[1] })
    console.log(JSON.stringify({ type: 'thread.started', thread_id: 'thread-1' }))
    console.log(JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text } }))
  `, resumeSessionId ?? 'fresh']
  async function run(system, input) {
    let reply = ''
    const tools = [{ name: 'read', description: system.repeat(1300) }]
    const context = [
      { role: 'system', source: { kind: 'system-prompt' }, content: system },
      { role: 'user', source: { kind: 'system-prompt' }, content: system },
      { role: 'user', source: { kind: 'agent-instructions' }, content: system },
      { role: 'user', source: { kind: 'skill-catalog', entries: [{ name: 'audit', description: system }] }, content: system },
    ]
    for await (const chunk of service.stream(codex, { model: 'default', sessionId: 'session', system, tools, messages: [...context, ...input] })) {
      if (chunk.type === 'text-delta') reply += chunk.text
      if (chunk.type === 'finish') assert.equal(chunk.reason.kind, 'stop', chunk.reason.failure?.message)
    }
    return JSON.parse(reply)
  }
  const request = { role: 'user', content: 'first request' }
  const first = await run('original policy', [request, messages[2]])
  assert.equal(first.resume, 'fresh')
  assert.equal(first.prompt, request.content)
  const next = await run('new policy', [
    request, { ...messages[2], content: 'updated snapshot' },
    { role: 'assistant', content: JSON.stringify(first) },
    { role: 'user', content: 'next request' }, { role: 'user', content: reminder },
  ])
  assert.equal(next.resume, 'thread-1')
  assert.equal(next.prompt, 'next request')
})
