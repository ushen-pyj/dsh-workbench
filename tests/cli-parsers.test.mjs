import assert from 'node:assert/strict'
import test from 'node:test'
import {
  collapseEffortVariantModels,
  formatReasoningEffortName,
  normalizeSkillName,
  parseCodexModelsCache,
  parseCodexRateLimits,
  parseEffortVariantId,
  parseModelList,
  parseQuota,
  parseSkillDocument,
  pickClosestEffortVariant,
} from '../plugins/cli-bridge/src/host/parsers.js'
import { createRuntimeContext } from '../plugins/cli-bridge/src/host/runtime-context.js'
import { createStateController } from '../plugins/cli-bridge/src/host/controller.js'
import { createDetectionService } from '../plugins/cli-bridge/src/host/detection.js'
import { BUILTIN, inferSignInFromDiscover, parseSignInProbe } from '../plugins/cli-bridge/src/host/providers.js'
import { classifyUpdateOutcome, compareSemver, extractSemver } from '../plugins/cli-bridge/src/host/process.js'
import { blocksToText, buildPrompt, hashMessages, trimTranscriptEntries } from '../plugins/cli-bridge/src/host/prompt.js'
import { createSessionContinuityStore } from '../plugins/cli-bridge/src/host/session-continuity.js'

test('parseModelList handles tab-separated output', () => {
  const models = parseModelList('gemini-4-neon-high\tGemini 4 Neon (High)\nclaude-sonnet-4\tClaude Sonnet 4\n')
  assert.deepEqual(models, [
    { id: 'gemini-4-neon-high', name: 'Gemini 4 Neon (High)' },
    { id: 'claude-sonnet-4', name: 'Claude Sonnet 4' },
  ])
})

test('parseModelList ignores Grok unauthenticated/status notices and placeholder default model', () => {
  const unauthOut = [
    'You are not authenticated.',
    '',
    'Default model: default',
    '',
    'Available models:',
    '  * default (default)',
  ].join('\n')
  assert.deepEqual(parseModelList(unauthOut), [])

  const apiKeyOut = [
    'You are using XAI_API_KEY.',
    '',
    'Default model: grok-4.6',
    '',
    'Available models:',
    '  * grok-4.6 (default)',
    '  - grok-4.5',
  ].join('\n')
  assert.deepEqual(parseModelList(apiKeyOut), [
    { id: 'grok-4.6', name: 'grok-4.6' },
    { id: 'grok-4.5', name: 'grok-4.5' },
  ])
})

test('every built-in provider has a sign-in probe and parseSignInProbe / inferSignInFromDiscover detect logged-out CLIs', () => {
  for (const provider of BUILTIN) {
    assert.ok(Array.isArray(provider.probeArgs) && provider.probeArgs.length > 0, `${provider.id} must define probeArgs`)
    assert.ok(typeof provider.loginHint === 'string' && provider.loginHint.trim() !== '', `${provider.id} must define loginHint`)
  }

  // Grok `whoami --format json`
  assert.equal(parseSignInProbe({
    ok: true,
    out: JSON.stringify({ status: 'unauthenticated', isAuthenticated: false, message: 'Not logged in' }),
    err: '',
  }), false)
  assert.equal(parseSignInProbe({
    ok: true,
    out: JSON.stringify({ status: 'authenticated', isAuthenticated: true, email: 'dev@example.com' }),
    err: '',
  }), true)
  // Grok plain-text `whoami`
  assert.equal(parseSignInProbe({ ok: true, out: 'Not logged in\n', err: '' }), false)
  assert.equal(parseSignInProbe({ ok: true, out: 'dev@example.com\n', err: '' }), true)

  // Claude `auth status`
  assert.equal(parseSignInProbe({ ok: true, out: JSON.stringify({ loggedIn: false }), err: '' }), false)
  assert.equal(parseSignInProbe({ ok: true, out: JSON.stringify({ loggedIn: true }), err: '' }), true)

  // Codex `login status`
  assert.equal(parseSignInProbe({ ok: false, out: '', err: 'Not logged in' }), false)
  assert.equal(parseSignInProbe({ ok: true, out: 'Logged in using ChatGPT\n', err: '' }), true)

  // Antigravity `usage`
  assert.equal(parseSignInProbe({ ok: false, out: '', err: 'Error: Please sign in to view account usage.' }), false)
  assert.equal(parseSignInProbe({ ok: true, out: 'Gemini Models\tWeekly Limit Remaining\t80%\n', err: '' }), true)

  // Fallback discovery check even when `grok models` exits with code 0 while unauthenticated
  assert.equal(inferSignInFromDiscover(
    { ok: true, out: 'You are not authenticated.\n\nDefault model: default\n\nAvailable models:\n  * default (default)\n', err: '' },
    [],
  ), false)
  assert.equal(inferSignInFromDiscover(
    { ok: true, out: 'Available models:\n  * default (default)\n', err: '' },
    [{ id: 'default', name: 'default' }],
  ), null)
  assert.equal(inferSignInFromDiscover(
    { ok: true, out: 'Available models:\n  * grok-4.6 (default)\n', err: '' },
    [{ id: 'grok-4.6', name: 'grok-4.6' }],
  ), true)
})

test('refreshProvider marks unauthenticated Grok as signedIn=false/status=found and supports XAI_API_KEY auth', async () => {
  const ctx = { get: () => undefined, on: () => () => {}, emit: () => {}, logger: { warn: () => {}, info: () => {} }, effect: () => {} }
  const rt = createRuntimeContext(ctx, {
    modelCacheFile: null,
    providers: { grok: { command: 'fake-grok' } },
  })
  const grok = rt.providers.find((p) => p.id === 'grok')
  rt.state.connected[grok.route] = true
  const controller = createStateController(rt)
  const detection = createDetectionService(rt, {
    runCapture(_bin, argv) {
      if (argv[0] === '--version') return Promise.resolve({ ok: true, out: 'grok 2.0.15\n', err: '' })
      if (argv[0] === 'whoami') {
        return Promise.resolve({
          ok: true,
          out: JSON.stringify({ status: 'unauthenticated', isAuthenticated: false, message: 'Not logged in' }),
          err: '',
        })
      }
      if (argv[0] === 'models') {
        return Promise.resolve({
          ok: true,
          out: 'You are not authenticated.\n\nDefault model: default\n\nAvailable models:\n  * default (default)\n',
          err: '',
        })
      }
      return Promise.resolve({ ok: false, out: '', err: '' })
    },
  })
  rt.services.detection = detection
  rt.services.controller = controller

  const unauthRes = await detection.refreshProvider(grok)
  assert.equal(unauthRes.signedIn, false)
  assert.deepEqual(unauthRes.discovered, [])
  const unauthSnap = controller.snapshot().find((p) => p.id === 'grok')
  assert.equal(unauthSnap.signedIn, false)
  assert.equal(unauthSnap.status, 'found')
  assert.equal(unauthSnap.probed, true)
  assert.deepEqual(unauthSnap.models, [])

  // When authenticated via XAI_API_KEY env var, `grok whoami` still reports unauthenticated,
  // but `grok models` returns concrete models with `You are using XAI_API_KEY.`.
  const rtApiKey = createRuntimeContext(ctx, {
    modelCacheFile: null,
    providers: { grok: { command: 'fake-grok', env: { XAI_API_KEY: 'xai-test-key' } } },
  })
  const grokApi = rtApiKey.providers.find((p) => p.id === 'grok')
  const ctrlApi = createStateController(rtApiKey)
  const detApi = createDetectionService(rtApiKey, {
    runCapture(_bin, argv) {
      if (argv[0] === '--version') return Promise.resolve({ ok: true, out: 'grok 2.0.15\n', err: '' })
      if (argv[0] === 'whoami') {
        return Promise.resolve({
          ok: true,
          out: JSON.stringify({ status: 'unauthenticated', isAuthenticated: false, message: 'Not logged in' }),
          err: '',
        })
      }
      if (argv[0] === 'models') {
        return Promise.resolve({
          ok: true,
          out: 'You are using XAI_API_KEY.\n\nDefault model: grok-4.6\n\nAvailable models:\n  * grok-4.6 (default)\n  - grok-4.5\n',
          err: '',
        })
      }
      return Promise.resolve({ ok: false, out: '', err: '' })
    },
  })
  rtApiKey.services.detection = detApi
  rtApiKey.services.controller = ctrlApi

  const apiRes = await detApi.refreshProvider(grokApi)
  assert.equal(apiRes.signedIn, true)
  assert.deepEqual(apiRes.discovered.map((m) => m.id), ['grok-4.6', 'grok-4.5'])
  const apiSnap = ctrlApi.snapshot().find((p) => p.id === 'grok')
  assert.equal(apiSnap.signedIn, true)
  assert.equal(apiSnap.status, 'ready')
})

test('Antigravity discovery publishes the model catalog after a cold start', async () => {
  const updates = []
  const rt = createRuntimeContext({
    emit(event, route) {
      updates.push({ event, route, models: rt.modelsOf(provider).map((model) => model.id) })
    },
  }, { modelCacheFile: null })
  const provider = {
    ...rt.providers.find((item) => item.id === 'antigravity'),
    command: process.execPath,
    discoverArgs: ['-e', 'console.log("gemini-4-neon-high\\tGemini 4 Neon (High)\\ngemini-4-neon-low\\tGemini 4 Neon (Low)")'],
    probeArgs: ['-e', 'console.log(JSON.stringify({ loggedIn: true }))'],
    quotaArgs: [],
  }
  rt.state.connected[provider.route] = true
  assert.deepEqual(rt.modelsOf(provider), [])

  await createDetectionService(rt).refreshProvider(provider)

  assert.deepEqual(updates, [{
    event: 'llm/models-updated',
    route: provider.route,
    models: ['gemini-4-neon'],
  }])
})

test('parseQuota and parseCodexRateLimits extract percentage rows', () => {
  const agy = parseQuota('Gemini Models\t5h limit\t85%\t2026-12-09T18:00:00Z\n')
  assert.equal(agy.length, 1)
  assert.equal(agy[0].scope, 'Gemini Models')
  assert.equal(agy[0].percent, 85)

  const grok = parseQuota(JSON.stringify({
    status: 'ok',
    plan: 'Premium',
    period: 'weekly',
    usedPercent: 33.2,
    resetsAt: '2026-12-14T03:28:21Z',
    payAsYouGo: { mode: 'unlimited', usedCents: 0 },
    partialFailure: null,
  }))
  assert.equal(grok.length, 1)
  assert.equal(grok[0].scope, 'Premium')
  assert.equal(grok[0].label, 'Weekly limit')
  assert.ok(Math.abs(grok[0].percent - 66.8) < 1e-9)
  assert.equal(grok[0].resetAt, '2026-12-14T03:28:21Z')

  assert.deepEqual(
    parseQuota(JSON.stringify({ status: 'unauthenticated', message: 'Not logged in' })),
    [],
  )
  assert.deepEqual(
    parseQuota(JSON.stringify({ status: 'ok', plan: 'Pro', period: '5h', remainingPercent: 42, resetsAt: 1800000000 })),
    [{ scope: 'Pro', label: '5-hour limit', percent: 42, resetAt: new Date(1800000000 * 1000).toISOString() }],
  )

  const codex = parseCodexRateLimits({
    rateLimits: {
      primary: { usedPercent: 25, windowDurationMins: 300, resetsAt: 1800000000 },
      secondary: { usedPercent: 10, windowDurationMins: 10080, resetsAt: 1800500000 },
    },
  })
  assert.equal(codex.length, 2)
  assert.equal(codex[0].percent, 75)
  assert.equal(codex[1].percent, 90)
})

test('refreshProvider and refreshProviderQuota fetch Grok JSON quota only when authenticated', async () => {
  const ctx = { get: () => undefined, on: () => () => {}, emit: () => {}, logger: { warn: () => {}, info: () => {} }, effect: () => {} }
  const calls = []
  const rt = createRuntimeContext(ctx, {
    modelCacheFile: null,
    providers: { grok: { command: 'fake-grok' } },
  })
  const grok = rt.providers.find((p) => p.id === 'grok')
  assert.deepEqual(grok.quotaArgs, ['usage', '--json'])

  let usedPct = 33.2
  const controller = createStateController(rt)
  const detection = createDetectionService(rt, {
    runCapture(_bin, argv) {
      calls.push(argv.join(' '))
      if (argv[0] === '--version') return Promise.resolve({ ok: true, out: 'grok 2.0.15\n', err: '' })
      if (argv[0] === 'whoami') {
        return Promise.resolve({ ok: true, out: JSON.stringify({ status: 'authenticated', isAuthenticated: true }), err: '' })
      }
      if (argv[0] === 'models') {
        return Promise.resolve({ ok: true, out: 'Available models:\n  * grok-4.7 (default)\n', err: '' })
      }
      if (argv[0] === 'usage' && argv[1] === '--json') {
        return Promise.resolve({
          ok: true,
          out: JSON.stringify({
            status: 'ok',
            plan: 'Premium',
            period: 'weekly',
            usedPercent: usedPct,
            resetsAt: '2026-12-14T03:28:21Z',
          }),
          err: '',
        })
      }
      return Promise.resolve({ ok: false, out: '', err: '' })
    },
  })
  rt.services.detection = detection
  rt.services.controller = controller

  const res = await detection.refreshProvider(grok)
  assert.equal(res.signedIn, true)
  assert.equal(res.quota.length, 1)
  assert.equal(res.quota[0].label, 'Weekly limit')
  assert.ok(Math.abs(res.quota[0].percent - 66.8) < 1e-9)

  const snap = controller.snapshot().find((p) => p.id === 'grok')
  assert.equal(snap.supportsQuota, true)
  assert.equal(snap.quota.length, 1)
  assert.ok(calls.includes('usage --json'))

  // Force quota refresh updates remaining percentage.
  usedPct = 40
  const refreshed = await detection.refreshProviderQuota(grok.route, null, { force: true })
  assert.equal(refreshed.ok, true)
  assert.equal(refreshed.quota.length, 1)
  assert.equal(refreshed.quota[0].percent, 60)

  // Unauthenticated Grok skips `usage --json`.
  const unauthCalls = []
  const rtUnauth = createRuntimeContext(ctx, {
    modelCacheFile: null,
    providers: { grok: { command: 'fake-grok' } },
  })
  const grokUnauth = rtUnauth.providers.find((p) => p.id === 'grok')
  const detUnauth = createDetectionService(rtUnauth, {
    runCapture(_bin, argv) {
      unauthCalls.push(argv.join(' '))
      if (argv[0] === '--version') return Promise.resolve({ ok: true, out: 'grok 2.0.15\n', err: '' })
      if (argv[0] === 'whoami') return Promise.resolve({ ok: true, out: JSON.stringify({ status: 'unauthenticated', isAuthenticated: false }), err: '' })
      if (argv[0] === 'models') return Promise.resolve({ ok: true, out: 'You are not authenticated.\n', err: '' })
      return Promise.resolve({ ok: false, out: '', err: '' })
    },
  })
  rtUnauth.services.detection = detUnauth
  rtUnauth.services.controller = createStateController(rtUnauth)
  const unauthRes = await detUnauth.refreshProvider(grokUnauth)
  assert.equal(unauthRes.signedIn, false)
  assert.deepEqual(unauthRes.quota, [])
  assert.ok(!unauthCalls.includes('usage --json'), 'unauthenticated Grok must not invoke usage --json')
})

test('parseCodexModelsCache extracts visible models and fast tier', () => {
  const parsed = parseCodexModelsCache({
    models: [
      {
        slug: 'gpt-5.4',
        display_name: 'GPT-5.4',
        visibility: 'list',
        context_window: 272000,
        supported_reasoning_levels: [{ effort: 'low' }, { effort: 'high' }],
        priority_tier: { speed_multiplier: 2, description: '2x speed' },
      },
      { slug: 'hidden-model', visibility: 'hide' },
    ],
  })
  assert.equal(parsed.length, 1)
  assert.equal(parsed[0].id, 'gpt-5.4')
  assert.deepEqual(parsed[0].reasoningEfforts, ['low', 'high'])
})

test('parseSkillDocument parses YAML frontmatter and normalizes skill names', () => {
  assert.equal(normalizeSkillName('My_Cool Skill!!'), 'my-cool-skill')
  const doc = parseSkillDocument('---\nname: test-skill\ndescription: "Does useful things"\n---\n# Body\nHello')
  assert.equal(doc.name, 'test-skill')
  assert.equal(doc.description, 'Does useful things')
  assert.match(doc.content, /Hello/)
})

test('semver comparison and update classification', () => {
  assert.equal(extractSemver('agy v1.2.10-beta.1'), '1.2.10-beta.1')
  assert.equal(compareSemver('1.2.10', '1.2.9'), 1)
  assert.equal(compareSemver('1.2.0', '1.2.0'), 0)
  assert.equal(
    classifyUpdateOutcome({ beforeVersion: '1.0.0', afterVersion: '1.1.0', output: '' }),
    'updated',
  )
  assert.equal(
    classifyUpdateOutcome({ beforeVersion: '1.1.0', afterVersion: '1.1.0', output: 'Already up to date' }),
    'up-to-date',
  )
})

test('prompt builder and session continuity store enforce strict append matching', async () => {
  const msgs = [
    { role: 'user', content: [{ type: 'text', text: 'Hi' }] },
    { role: 'assistant', content: [{ type: 'text', text: 'Hello!' }] },
    { role: 'user', content: [{ type: 'text', text: 'Next step' }] },
  ]
  assert.equal(blocksToText(msgs[0].content), 'Hi')
  const trimmed = trimTranscriptEntries(
    [
      { role: 'user', text: 'first-goal' },
      { role: 'assistant', text: 'middle-'.repeat(40) },
      { role: 'user', text: 'latest-turn' },
    ],
    220,
  )
  assert.match(trimmed, /latest-turn/)
  assert.ok(trimmed.length <= 220)
  assert.equal(hashMessages(msgs), hashMessages(msgs))

  const built = await buildPrompt({ messages: msgs }, { includeSystemPrompt: false, maxPromptChars: 10000 })
  assert.match(built, /Next step/)

  const store = createSessionContinuityStore()
  const provider = { id: 'claude', name: 'Claude Code' }
  const turn1Msgs = [msgs[0]]
  store.recordSuccess({
    dshSessionId: 's1',
    provider,
    model: 'sonnet',
    wslDistro: null,
    cwd: '/repo',
    permissionMode: 'danger-full-access',
    systemHash: 'sys',
    messages: turn1Msgs,
    assistantText: 'Hello!',
    transport: 'cli',
    nativeSessionId: 'native-123',
  })

  const reusePlan = store.planTurn({
    dshSessionId: 's1',
    provider,
    model: 'sonnet',
    wslDistro: null,
    cwd: '/repo',
    permissionMode: 'danger-full-access',
    systemHash: 'sys',
    messages: msgs,
    allowNative: true,
  })
  assert.equal(reusePlan.mode, 'delta')
  assert.equal(reusePlan.resumeEntry.nativeSessionId, 'native-123')
  assert.equal(reusePlan.deltaMessages.length, 1)

  const divergedPlan = store.planTurn({
    dshSessionId: 's1',
    provider,
    model: 'sonnet',
    wslDistro: null,
    cwd: '/different-repo',
    permissionMode: 'danger-full-access',
    systemHash: 'sys',
    messages: msgs,
    allowNative: true,
  })
  assert.equal(divergedPlan.mode, 'full')
})

test('collapseEffortVariantModels groups Antigravity effort variants into two-level models', () => {
  const raw = parseModelList([
    'gemini-4-neon-high\tGemini 4 Neon (High)',
    'gemini-4-neon-xhigh\tGemini 4 Neon (XHigh)',
    'gemini-4-neon-medium\tGemini 4 Neon (Medium)',
    'gemini-4-neon-low\tGemini 4 Neon (Low)',
    'gemini-4-carbon-medium\tGemini 4 Carbon (Medium)',
    'gemini-4-carbon-high\tGemini 4 Carbon (High)',
    'gemini-4-carbon-low\tGemini 4 Carbon (Low)',
    'gemini-pro-orchestrator-neon\tOrchestrator (Neon)',
    'gemini-pro-orchestrator\tOrchestrator (Carbon)',
    'claude-opus-5-5-low\tClaude Opus 5.5 (Low)',
    'claude-opus-5-5-medium\tClaude Opus 5.5 (Medium)',
    'claude-opus-5-5-high\tClaude Opus 5.5 (High)',
    'standalone-max\tStandalone Max',
  ].join('\n'))

  const collapsed = collapseEffortVariantModels(raw)
  assert.deepEqual(
    collapsed.map((m) => m.id),
    [
      'gemini-4-neon',
      'gemini-4-carbon',
      'gemini-pro-orchestrator-neon',
      'gemini-pro-orchestrator',
      'claude-opus-5-5',
      'standalone-max',
    ],
  )

  const neon = collapsed[0]
  assert.equal(neon.name, 'Gemini 4 Neon')
  assert.deepEqual(neon.reasoningEfforts, ['low', 'medium', 'high', 'xhigh'])
  assert.equal(neon.defaultReasoningEffort, 'high')
  assert.deepEqual(neon.effortModelIds, {
    low: 'gemini-4-neon-low',
    medium: 'gemini-4-neon-medium',
    high: 'gemini-4-neon-high',
    xhigh: 'gemini-4-neon-xhigh',
  })

  const carbon = collapsed[1]
  assert.equal(carbon.name, 'Gemini 4 Carbon')
  assert.deepEqual(carbon.reasoningEfforts, ['low', 'medium', 'high'])
  assert.equal(carbon.defaultReasoningEffort, 'medium')

  const orchestrator = collapsed[2]
  assert.equal(orchestrator.name, 'Orchestrator (Neon)')
  assert.equal(orchestrator.reasoningEfforts, undefined)

  const claude = collapsed[4]
  assert.equal(claude.name, 'Claude Opus 5.5')
  assert.deepEqual(claude.reasoningEfforts, ['low', 'medium', 'high'])
  assert.equal(claude.defaultReasoningEffort, 'high')

  const standalone = collapsed[5]
  assert.equal(standalone.id, 'standalone-max')
  assert.equal(standalone.reasoningEfforts, undefined)

  assert.equal(formatReasoningEffortName('xhigh'), 'XHigh')
  assert.deepEqual(parseEffortVariantId('gemini-4-neon-xhigh'), { baseId: 'gemini-4-neon', effort: 'xhigh' })
  assert.equal(parseEffortVariantId('gemini-pro-orchestrator-neon'), null)
  assert.equal(
    pickClosestEffortVariant({ low: 'm-low', medium: 'm-medium', high: 'm-high' }, 'xhigh', 'medium'),
    'm-high',
  )
})

test('runtime-context advertises two-level Antigravity models and resolves concrete CLI variant ids', () => {
  const ctx = {
    get: () => undefined,
    on: () => {},
    emit: () => {},
    logger: { warn: () => {}, info: () => {} },
    effect: () => {},
  }
  const rt = createRuntimeContext(ctx, { modelCacheFile: null })
  const agy = rt.providers.find((p) => p.id === 'antigravity')
  assert.ok(agy)
  assert.equal(agy.collapseEffortVariants, true)

  const discovered = parseModelList([
    'gemini-4-neon-high\tGemini 4 Neon (High)',
    'gemini-4-neon-xhigh\tGemini 4 Neon (XHigh)',
    'gemini-4-neon-medium\tGemini 4 Neon (Medium)',
    'gemini-4-neon-low\tGemini 4 Neon (Low)',
    'gemini-4-carbon-medium\tGemini 4 Carbon (Medium)',
    'gemini-4-carbon-high\tGemini 4 Carbon (High)',
    'gemini-4-carbon-low\tGemini 4 Carbon (Low)',
    'gemini-pro-orchestrator-neon\tOrchestrator (Neon)',
  ].join('\n'))

  rt.probeCache.set('antigravity', { discovered, version: '1.0.0', broken: false, signedIn: true, quota: [] })

  const available = rt.availableModelsOf(agy)
  assert.deepEqual(available.map((m) => m.id), ['gemini-4-neon', 'gemini-4-carbon', 'gemini-pro-orchestrator-neon'])

  const neonInfo = rt.modelInfo(agy, 'gemini-4-neon')
  assert.equal(neonInfo.name, 'Gemini 4 Neon')
  assert.deepEqual(neonInfo.reasoning, {
    efforts: [
      { id: 'low', name: 'Low' },
      { id: 'medium', name: 'Medium' },
      { id: 'high', name: 'High' },
      { id: 'xhigh', name: 'XHigh' },
    ],
    defaultEffort: 'high',
  })

  const carbonInfo = rt.modelInfo(agy, 'gemini-4-carbon')
  assert.equal(carbonInfo.reasoning.defaultEffort, 'medium')
  assert.deepEqual(carbonInfo.reasoning.efforts.map((e) => e.id), ['low', 'medium', 'high'])

  const orchInfo = rt.modelInfo(agy, 'gemini-pro-orchestrator-neon')
  assert.equal(orchInfo.reasoning, undefined)

  // Legacy flat model id remains resolvable without breaking existing sessions.
  const legacyInfo = rt.modelInfo(agy, 'gemini-4-neon-high')
  assert.equal(legacyInfo.id, 'gemini-4-neon-high')
  assert.equal(legacyInfo.name, 'Gemini 4 Neon (High)')
  assert.equal(legacyInfo.reasoning, undefined)

  // Resolve (modelId, reasoningEffort) -> concrete agy variant id.
  assert.equal(rt.resolveCliModelId(agy, 'gemini-4-neon', 'xhigh'), 'gemini-4-neon-xhigh')
  assert.equal(rt.resolveCliModelId(agy, 'gemini-4-neon', 'low'), 'gemini-4-neon-low')
  assert.equal(rt.resolveCliModelId(agy, 'gemini-4-neon', undefined), 'gemini-4-neon-high')
  assert.equal(rt.resolveCliModelId(agy, 'gemini-4-carbon', 'xhigh'), 'gemini-4-carbon-high')
  assert.equal(rt.resolveCliModelId(agy, 'gemini-pro-orchestrator-neon', undefined), 'gemini-pro-orchestrator-neon')
  assert.equal(rt.resolveCliModelId(agy, 'gemini-4-neon-high', undefined), 'gemini-4-neon-high')

  // WSL route follows the same two-level collapsing and resolution.
  rt.wslProbeCache.set('Ubuntu', {
    probedAt: Date.now(),
    home: '/home/user',
    providers: { antigravity: { discovered, signedIn: true, broken: false, binPath: '/usr/bin/agy' } },
  })
  const wslCarbon = rt.wslModelInfo('Ubuntu', agy, 'gemini-4-carbon')
  assert.equal(wslCarbon.name, 'Gemini 4 Carbon')
  assert.equal(wslCarbon.reasoning.defaultEffort, 'medium')
  assert.equal(rt.resolveCliModelId(agy, 'gemini-4-carbon', 'low', 'Ubuntu'), 'gemini-4-carbon-low')

  // Cold-cache fallback still synthesizes `<base>-<effort>` when DSH sends an explicit effort.
  rt.probeCache.clear()
  rt.clearCachedModels('antigravity', null)
  rt.forgetModels(agy.route)
  assert.equal(rt.resolveCliModelId(agy, 'gemini-4-neon', 'medium'), 'gemini-4-neon-medium')
})
