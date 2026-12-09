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
import { createDetectionService } from '../plugins/cli-bridge/src/host/detection.js'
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
