import assert from 'node:assert/strict'
import test from 'node:test'
import {
  normalizeSkillName,
  parseCodexModelsCache,
  parseCodexRateLimits,
  parseModelList,
  parseQuota,
  parseSkillDocument,
} from '../plugins/cli-bridge/src/host/parsers.js'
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
