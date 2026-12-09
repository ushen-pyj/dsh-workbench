import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'

function runEnvFilterScenario(cwd) {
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

  const entry = injections.find((i) => i.deps.includes('modelDirectories'))
  assert.ok(entry, 'modelDirectories injection should be registered')
  entry.cb({
    get: (k) => (k === 'modelDirectories' ? resolver : sessions),
    effect: (fn) => { fn() },
  })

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
