import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'

function installEnvFilter(resolver, sessions, storage = new Map()) {
  const code = readFileSync(resolve('plugins/cli-bridge/client.js'), 'utf8')
  let spec = null
  const React = { createElement: (...a) => ({ type: a[0] }), Fragment: 'Fragment' }
  const sandbox = {
    window: { __ModuleLoader__: { load(next) { spec = next } } },
    globalThis: {},
    document: {},
    fetch: async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) }),
    console,
    setTimeout,
    clearTimeout,
    queueMicrotask,
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
  }
  sandbox.globalThis = sandbox
  vm.runInNewContext(code, sandbox, { filename: 'plugins/cli-bridge/client.js' })

  const injections = []
  const context = {
    effect: (fn) => { fn() },
    locale: { register: () => () => {}, bind: () => (k) => k, subscribe: () => () => {} },
    slots: { inject: () => {}, register: () => () => {} },
    inject: (deps, cb) => { injections.push({ deps, cb }) },
    get: () => undefined,
  }
  spec.factory((n) => (n === 'react' ? React : { createPortal: (x) => x })).apply(context)

  const entry = injections.find((i) => i.deps.includes('modelDirectories'))
  assert.ok(entry, 'modelDirectories injection should be registered')
  entry.cb({
    get: (k) => ({ modelDirectories: resolver, sessions })[k],
    effect: (fn) => { fn() },
  })
}

function runEnvFilterScenario(cwd, storage) {
  const baseGroups = () => [
    { id: 'deepseek-account', name: 'DeepSeek', models: [{ id: 'deepseek-flash' }] },
    { id: 'dsh-workbench-codex', name: 'Codex (CLI)', models: [{ id: 'gpt-win' }] },
    { id: 'dsh-workbench-wsl-ubuntu-codex', name: 'Codex (WSL: Ubuntu)', models: [{ id: 'gpt-ubuntu' }] },
    { id: 'dsh-workbench-wsl-rdp-codex', name: 'Codex (WSL: rdp)', models: [{ id: 'gpt-rdp' }] },
  ]
  let raw = {
    current: { provider: 'dsh-workbench-antigravity', model: 'default' },
    groups: baseGroups(),
    failures: [],
    status: 'ready',
    pending: null,
    error: null,
  }
  const store = { getSnapshot: () => raw, subscribe: () => () => {} }
  const resolver = { directoryFor: () => ({ store }) }
  const sessions = { list: { getSnapshot: () => ({ byId: { s1: { cwd } } }) } }

  installEnvFilter(resolver, sessions, storage)

  const dir = resolver.directoryFor('s1')
  const first = dir.store.getSnapshot()
  const second = dir.store.getSnapshot()
  assert.equal(first, second, 'snapshot must remain referentially stable between calls')

  raw = { ...raw, groups: baseGroups() }
  const third = dir.store.getSnapshot()
  assert.notEqual(third, first, 'snapshot must recompute when underlying state changes')
  assert.equal(third, dir.store.getSnapshot(), 'recomputed snapshot must stabilize again')
  return Array.from(first.groups.map((g) => g.id))
}

test('model environment filter scopes Windows workspaces to local + DeepSeek groups', () => {
  const groups = runEnvFilterScenario('D:\\workspace\\dsh-workbench')
  assert.deepEqual(groups, ['deepseek-account', 'dsh-workbench-codex'])
})

test('model environment filter scopes WSL workspaces to matching distro + DeepSeek groups', () => {
  const groups = runEnvFilterScenario('\\\\wsl.localhost\\Ubuntu\\home\\ushen\\proj')
  assert.deepEqual(groups, ['deepseek-account', 'dsh-workbench-wsl-ubuntu-codex'])
})

const modelA = { provider: 'dsh-workbench-codex', model: 'a' }
const modelB = { provider: modelA.provider, model: 'b' }
const otherB = { provider: 'other-provider', model: 'b' }

function modelPicker({ storage = new Map(), current = modelB, cwd = 'D:\\work', levels = ['low', 'medium', 'high'] } = {}) {
  const efforts = levels.map(id => ({ id }))
  const groups = [
    { id: modelA.provider, models: [
      { id: modelA.model, reasoning: { efforts, defaultEffort: 'medium' } },
      { id: modelB.model, reasoning: { efforts } },
    ] },
    { id: otherB.provider, models: [{ id: otherB.model, reasoning: { efforts } }] },
  ]
  let raw = { current, groups, status: 'ready', pending: null }
  let accept = true
  const calls = []
  const directory = {
    store: { getSnapshot: () => raw },
    async select(selection) {
      calls.push({ ...selection })
      if (accept) raw = { ...raw, current: selection }
      return { ok: accept }
    },
  }
  const resolver = { directoryFor: () => directory }
  const sessions = { list: { getSnapshot: () => ({ byId: { s: { cwd } } }) } }
  installEnvFilter(resolver, sessions, storage)
  const wrapped = resolver.directoryFor('s')
  return async (selection, ok = true) => {
    accept = ok
    const before = calls.length
    await wrapped.select(selection)
    assert.equal(calls.length, before + 1)
    return calls.at(-1)
  }
}

test('switching B → A → B restores each effort in the composer and /model, including after reload', async () => {
  const storage = new Map()
  const pick = modelPicker({ storage })
  const high = { ...modelB, reasoningEffort: 'high' }
  const low = { ...modelA, reasoningEffort: 'low' }
  await pick(high)
  assert.deepEqual(await pick(modelA), modelA)
  await pick(low)
  assert.deepEqual(await pick(modelB), high)
  assert.deepEqual(await pick({ ...modelA, reasoningEffort: 'medium' }), low)
  const reloaded = modelPicker({ storage, current: low, cwd: 'D:\\other' })
  assert.deepEqual(await reloaded(otherB), otherB)
  assert.deepEqual(await reloaded(modelB), high)
  assert.deepEqual(await reloaded(modelA), low)
})

test('resetting the current model to provider default sticks, and rejected changes do not', async () => {
  const storage = new Map()
  const pick = modelPicker({ storage })
  const high = { ...modelB, reasoningEffort: 'high' }
  await pick(high)
  await pick(modelB, false)
  await pick(modelA)
  assert.deepEqual(await pick(modelB), high)
  assert.deepEqual(await pick(modelB), modelB)
  await pick(modelA)
  const reloaded = modelPicker({ storage, current: modelA })
  assert.deepEqual(await reloaded(modelB), modelB)
})

test('switching away remembers an existing effort, respects overrides and skips unsupported levels', async () => {
  const storage = new Map()
  const high = { ...modelB, reasoningEffort: 'high' }
  const pick = modelPicker({ storage, current: high })
  await pick(modelA)
  assert.deepEqual(await pick(modelB), high)
  await pick(modelA)
  const low = { ...modelB, reasoningEffort: 'low' }
  assert.deepEqual(await pick(low), low)
  await pick(modelA)
  const changed = modelPicker({ storage, current: modelA, levels: ['medium', 'high'] })
  assert.deepEqual(await changed(modelB), modelB)
})

test('model effort memory works with workspace filtering disabled and leaves the catalog unfiltered', async () => {
  const storage = new Map([['dsh-workbench-cli-env-filter', '0']])
  const groups = runEnvFilterScenario('D:\\work', storage)
  assert.equal(groups.length, 4)
  const pick = modelPicker({ storage })
  const high = { ...modelB, reasoningEffort: 'high' }
  await pick(high)
  await pick(modelA)
  assert.deepEqual(await pick(modelB), high)
  const prefs = JSON.parse(storage.get('dsh-workbench-cli-workspace-models-v1'))
  assert.deepEqual(prefs.byWorkspace, {})
  assert.deepEqual(prefs.byEnv, {})
})

test('upgrading preserves the previous workspace and environment efforts on the first switch', async () => {
  const high = { ...modelB, reasoningEffort: 'high' }
  const low = { ...modelA, reasoningEffort: 'low' }
  const storage = new Map([['dsh-workbench-cli-workspace-models-v1', JSON.stringify({
    byWorkspace: { 'd:\\work': high }, byEnv: { windows: low },
  })]])
  const pick = modelPicker({ storage, current: otherB })
  assert.deepEqual(await pick(modelA), low)
  assert.deepEqual(await pick(modelB), high)
})

test('new sessions inherit the last accepted model and effort while the selection projection catches up', async () => {
  const cwd = 'D:\\workspace\\dsh-workbench'
  const storageKey = 'dsh-workbench-cli-workspace-models-v1'
  const defaultSelection = { provider: 'dsh-workbench-codex', model: 'gpt-6.2-sol' }
  const high = { ...defaultSelection, reasoningEffort: 'high' }
  const groups = [{
    id: defaultSelection.provider,
    models: [{ id: defaultSelection.model, reasoning: { efforts: [{ id: 'high' }] } }],
  }]
  const storage = new Map([[storageKey, JSON.stringify({
    byWorkspace: { [cwd]: defaultSelection },
    byEnv: { windows: defaultSelection },
  })]])
  const byId = {}
  const fixtures = new Map()
  const resolver = { directoryFor: (id) => fixtures.get(id).directory }
  const sessions = {
    list: { getSnapshot: () => ({ byId }) },
    binding: (id) => fixtures.get(id)?.binding,
  }
  const flushSelections = () => new Promise((resolve) => setImmediate(resolve))

  function newSession(id, { initial = defaultSelection, refreshesDefault = false } = {}) {
    const calls = []
    const listeners = new Set()
    let projected = { next: null }
    let raw = { current: initial, groups, status: 'ready', pending: null }
    const publish = () => { for (const listener of listeners) listener() }
    const directory = {
      store: {
        getSnapshot: () => raw,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      },
      select: async (selection) => {
        calls.push(selection)
        raw = { ...raw, status: 'selecting', pending: selection }
        publish()
        await Promise.resolve()
        raw = {
          ...raw,
          current: refreshesDefault ? selection : raw.current,
          status: 'ready',
          pending: null,
        }
        publish()
        return { ok: true }
      },
    }
    const binding = { session: {
      getSnapshot: () => byId[id],
      projections: { faceOf: (key) => key === 'modelSelection' ? { getSnapshot: () => projected } : undefined },
    } }
    byId[id] = { cwd, blank: true }
    fixtures.set(id, { directory, binding })
    return {
      calls,
      project: (selection) => {
        projected = { next: selection }
        raw = { ...raw, current: selection }
        publish()
      },
    }
  }

  installEnvFilter(resolver, sessions, storage)

  const first = newSession('first', { refreshesDefault: true })
  const dir = resolver.directoryFor('first')
  const unsubscribe = dir.store.subscribe(() => {})
  await flushSelections()
  await dir.select(high)
  await flushSelections()
  assert.deepEqual(first.calls, [high])
  first.project(high)
  unsubscribe()

  const second = newSession('second')
  resolver.directoryFor('second').store.subscribe(() => {})
  await flushSelections()
  assert.deepEqual(second.calls.map((selection) => ({ ...selection })), [high])

  const reloaded = newSession('reloaded')
  const reloadedResolver = { directoryFor: (id) => fixtures.get(id).directory }
  installEnvFilter(reloadedResolver, sessions, storage)
  reloadedResolver.directoryFor('reloaded').store.subscribe(() => {})
  await flushSelections()
  assert.deepEqual(reloaded.calls.map((selection) => ({ ...selection })), [high])

  const reused = newSession('reused')
  reused.project(defaultSelection)
  const reusedDirectory = reloadedResolver.directoryFor('reused')
  reusedDirectory.store.subscribe(() => {})
  await flushSelections()
  assert.deepEqual(reused.calls, [])

  const manualDefault = newSession('manual-default', { initial: high })
  const manualDefaultDirectory = reloadedResolver.directoryFor('manual-default')
  manualDefault.project(high)
  manualDefaultDirectory.store.subscribe(() => {})
  await manualDefaultDirectory.select(defaultSelection)
  await flushSelections()
  assert.deepEqual(manualDefault.calls, [defaultSelection])

  const afterDefault = newSession('after-default', { initial: high })
  reloadedResolver.directoryFor('after-default').store.subscribe(() => {})
  await flushSelections()
  assert.deepEqual(afterDefault.calls.map((selection) => ({ ...selection })), [defaultSelection])
})
