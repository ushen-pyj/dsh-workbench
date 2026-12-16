import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { toWslLinuxPath } from '../shared/wsl.js'
import { acpContent, headlessInput, nativeSkillCatalog } from '../plugins/cli-bridge/src/host/native-input.js'
import { buildDeltaPrompt, buildPrompt, hashMessages } from '../plugins/cli-bridge/src/host/prompt.js'
import { createRuntimeContext } from '../plugins/cli-bridge/src/host/runtime-context.js'
import { createStreamService } from '../plugins/cli-bridge/src/host/stream.js'

const user = (content) => ({ role: 'user', source: { kind: 'user' }, content })
const text = (text) => ({ type: 'text', text })
const image = (id) => ({ type: 'image', attachment: { name: 'same.png', attachmentId: id, mediaType: 'image/png' } })
const file = (path) => text('[File "test file.txt" (12 bytes, sha256:abcd1234): verbatim read-only copy saved at ' +
  JSON.stringify(path) + '. Read that path with your file tools when its contents are needed; copy it to a writable location before modifying it.]')
const skill = (body) => ({
  role: 'user', source: { kind: 'skill-invocation', name: 'audit', form: 'instructions' },
  content: [text('<skill_content name="audit">\n<skill_resources>\nBase directory for this skill: C:\\skills\\audit\n</skill_resources>\n\n<skill_instructions>\n' + body + '\n</skill_instructions>\n</skill_content>')],
})
const catalog = {
  role: 'user', source: { kind: 'skill-catalog', entries: [{ name: 'audit', description: 'Inspect changes' }] },
  content: [text('<system-reminder>call the DSH tool</system-reminder>')],
}
const state = (provider) => ({ provider, images: [], files: [] })
function workspace(t, cleanup) {
  const dir = mkdtempSync(join(tmpdir(), 'bridge-input-'))
  t.after(async () => {
    cleanup?.()
    await rm(dir, { recursive: true, force: true, maxRetries: 4 })
  })
  return dir
}

test('switching providers only changes the outgoing skill gesture and keeps DSH history reusable', async () => {
  for (const input of ['/audit 检查 @src/main.js', [text('/audit 检查 @src/main.js')]]) {
    const request = user(input)
    const injection = skill('Inspect carefully')
    for (const messages of [[request, injection], [injection, request]]) {
      const original = structuredClone(messages)
      const digest = hashMessages(messages)
      for (const provider of ['codex', 'claude', 'grok', 'antigravity', 'codex']) {
        const token = provider === 'codex' ? '$audit' : '/audit'
        for (const prompt of [
          await buildPrompt({ messages }, { native: state(provider) }),
          await buildDeltaPrompt(messages, { native: state(provider) }),
        ]) {
          assert.ok(prompt.includes(token + ' 检查 @src/main.js'))
          assert.deepEqual(prompt.match(/[$/]audit(?=\s|$)/g), [token])
          assert.match(prompt, /Inspect carefully/)
        }
        assert.equal(hashMessages(messages), digest)
        assert.deepEqual(messages, original)
      }
    }
  }
})

test('Codex conversion respects turn boundaries, unrelated slash commands and paths', async () => {
  const messages = [
    user('earlier /audit example'),
    { role: 'assistant', content: 'response /audit example' },
    user('/audit /help /tmp /audit/config @src/main.js'),
    skill('Keep /audit inside this instruction'),
  ]
  const prompt = await buildPrompt({ messages }, { native: state('codex') })
  assert.match(prompt, /earlier \/audit example/)
  assert.match(prompt, /response \/audit example/)
  assert.ok(prompt.includes('$audit /help /tmp /audit/config @src/main.js'))
  assert.ok(prompt.includes('Keep /audit inside this instruction'))
})

test('WSL translates projected files, raw files, quoted mentions and skill resources without touching examples', async () => {
  const messages = [
    user([text('/audit @"D:\\project\\test file.txt" @src/main.js /other C:\\keep'), file('D:\\uploads\\test file.txt'),
      { type: 'file', attachment: { name: 'manual.docx', attachmentId: 'x' } }]),
    skill('Keep C:\\example unchanged'),
  ]
  const before = structuredClone(messages)
  for (const delta of [false, true]) {
    const native = state('codex')
    const config = { native, cwd: '/work', translatePath: (p) => toWslLinuxPath('Ubuntu', p),
      attachments: { fileHostPath: () => 'C:\\data\\manual.docx' } }
    const prompt = delta ? await buildDeltaPrompt(messages, config) : await buildPrompt({ messages }, config)
    assert.ok(prompt.includes('$audit @"/mnt/d/project/test file.txt" @src/main.js /other C:\\keep'))
    assert.ok(prompt.includes('Base directory: /mnt/c/skills/audit'))
    assert.ok(prompt.includes('Keep C:\\example unchanged'))
    assert.doesNotMatch(prompt, /skill_content|verbatim read-only/)
    assert.deepEqual(acpContent(prompt, native, config.cwd, {}).slice(1).map((b) => b.uri), [
      'file:///mnt/d/project/test%20file.txt', 'file:///work/src/main.js',
      'file:///mnt/d/uploads/test%20file.txt', 'file:///mnt/c/data/manual.docx',
    ])
  }
  assert.deepEqual(messages, before)
})

test('latest structured catalog replaces old entries and same-name attachment edits change the prefix', () => {
  assert.match(nativeSkillCatalog([catalog]), /- audit — Inspect changes/)
  assert.doesNotMatch(nativeSkillCatalog([catalog]), /\$audit|\/audit/)
  assert.equal(nativeSkillCatalog([catalog, { ...catalog, source: { ...catalog.source, entries: [] } }]), '')
  for (const type of ['image', 'file']) {
    const digest = (id) => hashMessages([user([{ ...image(id), type }])])
    assert.notEqual(digest('a'), digest('b'))
  }
})

test('large skills and requests use request-scoped files, keeping the current task ahead of old turns', async (t) => {
  const dir = workspace(t)
  const config = { tempDir: dir, native: state('antigravity'), maxPromptChars: 650, cwd: dir }
  const messages = [user('old'.repeat(500)), { role: 'assistant', content: 'done' },
    user([text('/audit latest request'), file('C:\\test file.txt')]), skill('instructions'.repeat(800))]
  const prompt = await buildPrompt({ messages }, config)
  assert.ok(prompt.length <= 650)
  assert.match(prompt, /latest request/)
  assert.match(prompt, /test file.txt/)
  assert.match(prompt, /skill-1.md/)
  assert.ok(readFileSync(join(dir, 'skill-1.md'), 'utf8').includes('instructions'.repeat(800)))
  const huge = 'very long request'.repeat(1500)
  const delta = await buildDeltaPrompt([user(huge)], { ...config, native: state('grok') })
  assert.ok(delta.length <= 650)
  assert.match(delta, /request.md/)
  assert.equal(readFileSync(join(dir, 'request.md'), 'utf8'), huge)
  const input = headlessInput({ id: 'grok' }, huge, state('grok'), dir)
  assert.equal(readFileSync(input.promptFile, 'utf8'), huge)
})

test('oversized turns preserve native images and streamed files, including unsafe display names', async (t) => {
  const dir = workspace(t)
  const native = state('grok')
  const config = { tempDir: dir, cwd: dir, native, images: true, maxPromptChars: 900, attachments: {
    async *readFileStream() { yield Buffer.from('binary'); yield Buffer.from(' file') },
    readImage: async () => ({ data: Buffer.from('image') }),
  } }
  const raw = { type: 'file', attachment: { name: '../escape.pdf', attachmentId: 'example' } }
  const message = user([text('a'.repeat(2000)), image('img'), raw, text('b'.repeat(2000))])
  const prompt = await buildDeltaPrompt([message], config)
  assert.ok(prompt.length <= 900)
  assert.equal(readFileSync(join(dir, 'file-1.pdf'), 'utf8'), 'binary file')
  const blocks = acpContent(prompt, native, dir, { image: true })
  assert.equal(blocks.find((item) => item.type === 'image').data, 'aW1hZ2U=')
  assert.equal(blocks.filter((item) => item.type === 'resource_link').length, 2)
})

test('discarded historical images do not leak into the current native image list', async (t) => {
  const native = state('codex')
  const config = { tempDir: workspace(t), native, images: true, maxPromptChars: 500,
    attachments: { readImage: async (ref) => ({ data: Buffer.from(ref.attachmentId) }) } }
  const prompt = await buildPrompt({ messages: [
    user('task'), { role: 'assistant', content: 'done' }, user([image('old')]),
    { role: 'assistant', content: 'x'.repeat(1000) }, user([text('current'), image('new')]),
  ] }, config)
  assert.match(prompt, /current/)
  assert.equal(native.images.length, 1)
  assert.equal(readFileSync(native.images[0].hostPath, 'utf8'), 'new')
})

// The fake process observes actual argv, stdin and ACP traffic without a vendor account.
const mock = String.raw`
const fs = require('node:fs')
const args = process.argv.slice(2)
const send = data => console.log(JSON.stringify(data))
function record(data) { fs.appendFileSync('calls.jsonl', JSON.stringify({args,...data}) + '\n') }
if (args.includes('acp') || args.includes('stdio')) {
  require('node:readline').createInterface({input:process.stdin}).on('line', line => {
    const {method,id,params} = JSON.parse(line)
    let result = {}
    if (method === 'initialize') result = {protocolVersion:1,agentCapabilities:{promptCapabilities:{image:!args.includes('no-images')}}}
    if (method === 'session/new') result.sessionId = 'conversation'
    if (method === 'session/prompt') {
      record({blocks:params.prompt})
      send({jsonrpc:'2.0',method:'session/update',params:{sessionId:'conversation',update:{sessionUpdate:'agent_message_chunk',content:{type:'text',text:'ok'}}}})
      result.stopReason = 'end_turn'
    }
    send({jsonrpc:'2.0',id,result})
  })
} else {
  const prompt = args.includes('streaming-json') ? args[args.indexOf('-p')+1] : fs.readFileSync(0,'utf8')
  const image = args.includes('-i') ? fs.readFileSync(args[args.indexOf('-i')+1],'utf8') : null
  record({prompt,image})
  send({type:'text',text:'ok'})
}
`
for (const route of ['claude', 'codex', 'antigravity', 'grok', 'grok-no-images', 'antigravity-headless', 'grok-headless']) {
  test(route + ' receives native request content and cleans up temporary files', async (t) => {
    let rt
    const dir = workspace(t, () => rt?.sessionStore.clear())
    const script = join(dir, 'cli.cjs')
    writeFileSync(script, mock)
    const ctx = { effect() {}, get: (key) => key === 'attachments' ? {
      readImage: async (ref) => ({ data: Buffer.from(ref.attachmentId) }),
    } : undefined }
    rt = createRuntimeContext(ctx, { cwd: dir, stateFile: null, modelCacheFile: null, thoughts: false, timeoutMs: 5000 })
    rt.services.detection = { resolveLocalBinary: () => process.execPath, providerSupportsQuota: () => false }
    const provider = rt.providers.find((p) => p.id === route.split('-')[0])
    provider.extraArgs = [script]
    if (route.endsWith('no-images')) provider.extraArgs.push('no-images')
    if (route.endsWith('headless')) provider.acp = false
    const service = createStreamService(rt)
    const messages = [catalog, user([text('/audit start'), image('first'), file(join(dir, 'test file.txt'))]), skill('do the audit')]
    async function turn() {
      let finish
      for await (const chunk of service.stream(provider, { model: 'default', sessionId: 'test', messages })) {
        if (chunk.type === 'finish') finish = chunk.reason
      }
      assert.equal(finish?.kind, 'stop', finish?.failure?.message)
      return JSON.parse(readFileSync(join(dir, 'calls.jsonl'), 'utf8').trim().split('\n').at(-1))
    }
    const call = await turn()
    let prompt = call.prompt
    if (route === 'claude') {
      assert.equal(call.args[call.args.indexOf('--input-format') + 1], 'stream-json')
      const packet = JSON.parse(prompt)
      assert.equal(packet.type, 'user')
      assert.equal(packet.message.role, 'user')
      assert.deepEqual(packet.message.content[1].source, { type: 'base64', media_type: 'image/png', data: 'Zmlyc3Q=' })
      prompt = packet.message.content.map((part) => part.text).join('')
    } else if (route === 'codex') {
      assert.equal(call.image, 'first')
      assert.doesNotMatch(prompt, /Attached image|image-1\.png/)
      assert.equal(existsSync(call.args[call.args.indexOf('-i') + 1]), false)
    } else if (provider.acp) {
      prompt = call.blocks.map((part) => part.text).join('')
      assert.ok(call.blocks.some((part) => part.type === 'resource_link' && part.uri.endsWith('test%20file.txt')))
      if (route.endsWith('no-images')) {
        assert.ok(!call.blocks.some((part) => part.type === 'image'))
        assert.match(prompt, /image-1.png/)
        assert.ok(call.blocks.some((b) => b.type === 'resource_link' && b.mimeType === 'image/png'))
      } else {
        assert.deepEqual(call.blocks[1], { type: 'image', mimeType: 'image/png', data: 'Zmlyc3Q=' })
        messages.push({ role: 'assistant', content: 'ok' }, user([text('next'), image('second')]))
        const next = await turn()
        assert.equal(next.blocks[1].data, 'c2Vjb25k')
        assert.doesNotMatch(JSON.stringify(next.blocks), /start|Inspect changes|resource_link/)
      }
    } else {
      assert.match(prompt, /image-1.png/)
    }
    assert.ok(prompt.includes(route === 'codex' ? '$audit start' : '/audit start'))
    assert.doesNotMatch(prompt, /Inspect changes|Session workspace|PERMISSION MODE/)
    assert.match(prompt, /test file.txt/)
    assert.match(prompt, /do the audit/)
    assert.doesNotMatch(prompt, /call the DSH tool|skill_content|system-reminder/)
  })
}
