import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'

import { createStateController } from '../plugins/cli-bridge/src/host/controller.js'
import { createDetectionService } from '../plugins/cli-bridge/src/host/detection.js'
import { createRuntimeContext } from '../plugins/cli-bridge/src/host/runtime-context.js'
import { readState, writeState } from '../plugins/cli-bridge/src/host/state.js'
import { createWslEnvService } from '../plugins/cli-bridge/src/host/wsl-env.js'

function makeTempStateFile() {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-cli-model-vis-'))
  return {
    dir,
    file: join(dir, 'cli-bridge.json'),
    cleanup() {
      rmSync(dir, { recursive: true, force: true })
    },
  }
}

function createHarness(stateFile, { runWslCapture } = {}) {
  const emitted = []
  const ctx = {
    get: () => undefined,
    on: () => () => {},
    emit: (event, payload) => { emitted.push({ event, payload }) },
    logger: { warn: () => {}, info: () => {} },
    effect: (fn) => fn(),
  }
  const rt = createRuntimeContext(ctx, { stateFile, modelCacheFile: null })
  rt.setCachedWslDistros([{ name: 'Ubuntu', state: 'Running', running: true, version: 2, isDefault: true }])
  for (const provider of rt.providers) {
    rt.wslRouteMap.set(rt.wslRouteFor('Ubuntu', provider.id), { distro: 'Ubuntu', provider })
  }
  rt.services.detection = createDetectionService(rt)
  rt.services.wslEnv = createWslEnvService(rt, { runWslCapture })
  rt.services.controller = createStateController(rt)
  rt.services.stream = { registerWslRoutes: () => {} }
  return { rt, emitted }
}

test('readState / writeState persist and sanitize hiddenModels for local and WSL routes', () => {
  const tmp = makeTempStateFile()
  try {
    const ok = writeState({
      connected: { 'dsh-workbench-antigravity': true },
      wslConnected: { Ubuntu: { codex: true } },
      fastMode: {},
      hiddenModels: {
        'dsh-workbench-antigravity': ['gemini-3-flash', 'default', 'gemini-3-flash', '  '],
        'dsh-workbench-wsl-ubuntu-codex': ['gpt-5-mini'],
        'unknown-route': ['should-be-dropped'],
      },
    }, tmp.file)
    assert.equal(ok, true)

    const loaded = readState(tmp.file)
    assert.deepEqual(loaded.hiddenModels, {
      'dsh-workbench-antigravity': ['gemini-3-flash'],
      'dsh-workbench-wsl-ubuntu-codex': ['gpt-5-mini'],
    })
  } finally {
    tmp.cleanup()
  }
})

test('setModelVisibility hides models from modelsOf/wslModelsOf, preserves availableModelsOf/modelInfo, emits update, and syncs WSL', async () => {
  const tmp = makeTempStateFile()
  const syncedPayloads = []
  try {
    const { rt, emitted } = createHarness(tmp.file, {
      runWslCapture: async (args, _timeout, stdinText) => {
        if (typeof stdinText === 'string' && args.includes('sh')) {
          syncedPayloads.push({ args, stdinText })
        }
        return { ok: true, out: '', err: '' }
      },
    })

    const agy = rt.providers.find((p) => p.id === 'antigravity')
    const codex = rt.providers.find((p) => p.id === 'codex')
    assert.ok(agy && codex)

    rt.state.connected[agy.route] = true
    rt.probeCache.set(agy.id, {
      version: '1.5.27',
      signedIn: true,
      discovered: [
        { id: 'gemini-4-neon-high', name: 'Gemini 4 Neon (High)' },
        { id: 'gemini-4-neon-low', name: 'Gemini 4 Neon (Low)' },
        { id: 'gemini-3-flash', name: 'Gemini 3 Flash' },
      ],
    })

    // Warm advertisedCache first to ensure hiding takes effect immediately (no 10m TTL lag).
    assert.deepEqual(rt.modelsOf(agy).map((m) => m.id), ['gemini-4-neon', 'gemini-3-flash'])

    const hideRes = await rt.services.controller.setModelVisibility(agy.route, 'gemini-3-flash', false)
    assert.equal(hideRes.ok, true)
    assert.equal(hideRes.saved, true)
    assert.deepEqual(hideRes.hiddenModels, ['gemini-3-flash'])

    // Session-advertised models exclude the hidden model immediately.
    assert.deepEqual(rt.modelsOf(agy).map((m) => m.id), ['gemini-4-neon'])
    // Settings availableModels and modelInfo still resolve it.
    assert.deepEqual(rt.availableModelsOf(agy).map((m) => m.id), ['gemini-4-neon', 'gemini-3-flash'])
    assert.equal(rt.modelInfo(agy, 'gemini-3-flash').name, 'Gemini 3 Flash')
    assert.ok(emitted.some((e) => e.event === 'llm/models-updated' && e.payload === agy.route))

    // Persisted to disk.
    const onDisk = readState(tmp.file)
    assert.deepEqual(onDisk.hiddenModels[agy.route], ['gemini-3-flash'])

    // Snapshot exposes hiddenModels for the Settings UI.
    const snapAgy = hideRes.state.providers.find((p) => p.id === 'antigravity')
    assert.deepEqual(snapAgy.hiddenModels, ['gemini-3-flash'])
    assert.deepEqual(snapAgy.models.map((m) => m.id), ['gemini-4-neon'])
    assert.deepEqual(snapAgy.availableModels.map((m) => m.id), ['gemini-4-neon', 'gemini-3-flash'])

    // Re-enabling restores the model immediately.
    const showRes = await rt.services.controller.setModelVisibility(agy.route, 'gemini-3-flash', true)
    assert.equal(showRes.ok, true)
    assert.deepEqual(showRes.hiddenModels, [])
    assert.deepEqual(rt.modelsOf(agy).map((m) => m.id), ['gemini-4-neon', 'gemini-3-flash'])
    assert.equal(readState(tmp.file).hiddenModels[agy.route], undefined)

    // WSL route: hiding filters wslModelsOf and syncs hiddenModels to WSL cli-bridge.json.
    const wslRoute = rt.wslRouteFor('Ubuntu', codex.id)
    rt.state.wslConnected.Ubuntu = { codex: true }
    rt.wslProbeCache.set('Ubuntu', {
      probedAt: Date.now(),
      home: '/home/dev',
      providers: {
        codex: {
          binPath: '/usr/local/bin/codex',
          signedIn: true,
          broken: false,
          discovered: [
            { id: 'gpt-5', name: 'GPT-5' },
            { id: 'gpt-5-mini', name: 'GPT-5 Mini' },
          ],
        },
      },
    })
    assert.deepEqual(rt.wslModelsOf('Ubuntu', codex).map((m) => m.id), ['gpt-5', 'gpt-5-mini'])

    const wslHide = await rt.services.controller.setModelVisibility(wslRoute, 'gpt-5-mini', false, 'Ubuntu')
    assert.equal(wslHide.ok, true)
    assert.deepEqual(rt.wslModelsOf('Ubuntu', codex).map((m) => m.id), ['gpt-5'])
    assert.equal(syncedPayloads.length, 1)
    const syncedJson = JSON.parse(syncedPayloads[0].stdinText)
    assert.deepEqual(syncedJson.hiddenModels, { 'dsh-workbench-codex': ['gpt-5-mini'] })
  } finally {
    tmp.cleanup()
  }
})

test('setModelsVisibility supports per-vendor and global hide-all / show-all across local and WSL routes', async () => {
  const tmp = makeTempStateFile()
  const syncedPayloads = []
  try {
    const { rt, emitted } = createHarness(tmp.file, {
      runWslCapture: async (args, _timeout, stdinText) => {
        if (typeof stdinText === 'string' && args.includes('sh')) {
          syncedPayloads.push({ args, stdinText })
        }
        return { ok: true, out: '', err: '' }
      },
    })

    const agy = rt.providers.find((p) => p.id === 'antigravity')
    const codex = rt.providers.find((p) => p.id === 'codex')
    assert.ok(agy && codex)

    rt.state.connected[agy.route] = true
    rt.probeCache.set(agy.id, {
      version: '1.5.27',
      signedIn: true,
      discovered: [
        { id: 'gemini-4-neon-high', name: 'Gemini 4 Neon (High)' },
        { id: 'gemini-4-neon-low', name: 'Gemini 4 Neon (Low)' },
        { id: 'gemini-3-flash', name: 'Gemini 3 Flash' },
      ],
    })

    const wslRoute = rt.wslRouteFor('Ubuntu', codex.id)
    rt.state.wslConnected.Ubuntu = { codex: true }
    rt.wslProbeCache.set('Ubuntu', {
      probedAt: Date.now(),
      home: '/home/dev',
      providers: {
        codex: {
          binPath: '/usr/local/bin/codex',
          signedIn: true,
          broken: false,
          discovered: [
            { id: 'gpt-5', name: 'GPT-5' },
            { id: 'gpt-5-mini', name: 'GPT-5 Mini' },
          ],
        },
      },
    })

    // Per-vendor hide all (derives available models automatically when modelIds omitted).
    const hideVendor = await rt.services.controller.setModelsVisibility({ route: agy.route, visible: false })
    assert.equal(hideVendor.ok, true)
    assert.deepEqual(hideVendor.routes, [agy.route])
    assert.deepEqual(rt.modelsOf(agy), [])
    assert.deepEqual(rt.availableModelsOf(agy).map((m) => m.id), ['gemini-4-neon', 'gemini-3-flash'])
    assert.deepEqual(rt.wslModelsOf('Ubuntu', codex).map((m) => m.id), ['gpt-5', 'gpt-5-mini'])

    // Per-vendor show all clears even stale hidden ids.
    rt.state.hiddenModels[agy.route].push('stale-removed-model')
    const showVendor = await rt.services.controller.setModelsVisibility({ route: agy.route, visible: true })
    assert.equal(showVendor.ok, true)
    assert.deepEqual(rt.modelsOf(agy).map((m) => m.id), ['gemini-4-neon', 'gemini-3-flash'])
    assert.equal(readState(tmp.file).hiddenModels[agy.route], undefined)

    // Global hide all (no route/targets -> applies to all connected local + WSL routes in one batch).
    emitted.length = 0
    syncedPayloads.length = 0
    const hideAll = await rt.services.controller.setModelsVisibility({ visible: false })
    assert.equal(hideAll.ok, true)
    assert.deepEqual(rt.modelsOf(agy), [])
    assert.deepEqual(rt.wslModelsOf('Ubuntu', codex), [])
    assert.equal(syncedPayloads.length, 1, 'WSL state should sync once per distro in a batch')
    assert.deepEqual(JSON.parse(syncedPayloads[0].stdinText).hiddenModels, {
      'dsh-workbench-codex': ['gpt-5', 'gpt-5-mini'],
    })
    assert.ok(emitted.some((e) => e.event === 'llm/models-updated' && e.payload === agy.route))
    assert.ok(emitted.some((e) => e.event === 'llm/models-updated' && e.payload === wslRoute))

    // Atomic validation: invalid target in batch does not mutate existing state.
    const badBatch = await rt.services.controller.setModelsVisibility({
      visible: true,
      targets: [{ route: agy.route }, { route: 'dsh-workbench-nope' }],
    })
    assert.equal(badBatch.ok, false)
    assert.deepEqual(rt.modelsOf(agy), [])

    // Global show all restores both local and WSL models.
    const showAll = await rt.services.controller.setModelsVisibility({ visible: true })
    assert.equal(showAll.ok, true)
    assert.deepEqual(rt.modelsOf(agy).map((m) => m.id), ['gemini-4-neon', 'gemini-3-flash'])
    assert.deepEqual(rt.wslModelsOf('Ubuntu', codex).map((m) => m.id), ['gpt-5', 'gpt-5-mini'])
    assert.deepEqual(readState(tmp.file).hiddenModels, {})
  } finally {
    tmp.cleanup()
  }
})

function createStatefulReact() {
  let states = []
  let cursor = 0
  const effects = []
  const React = {
    createElement(type, props, ...children) {
      return {
        type,
        props: props ?? {},
        children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false),
      }
    },
    useState(initial) {
      const idx = cursor++
      if (!(idx in states)) {
        states[idx] = typeof initial === 'function' ? initial() : initial
      }
      const setState = (next) => {
        states[idx] = typeof next === 'function' ? next(states[idx]) : next
      }
      return [states[idx], setState]
    },
    useEffect(fn) {
      effects.push(fn)
    },
    useLayoutEffect: () => {},
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
    useRef: (v) => ({ current: v }),
    useSyncExternalStore: (_sub, getSnap) => getSnap(),
    Fragment: 'Fragment',
  }
  const render = (fn) => {
    cursor = 0
    return fn()
  }
  const reset = () => {
    states = []
    cursor = 0
  }
  const flushEffects = () => {
    while (effects.length > 0) {
      const fn = effects.shift()
      fn()
    }
  }
  return { React, render, reset, flushEffects }
}

function collectNodes(node, predicate, out = []) {
  if (node === null || node === undefined || typeof node !== 'object') return out
  if (Array.isArray(node)) {
    for (const item of node) collectNodes(item, predicate, out)
    return out
  }
  if (predicate(node)) out.push(node)
  if (Array.isArray(node.children)) {
    for (const child of node.children) collectNodes(child, predicate, out)
  }
  return out
}

function collectText(node, out = []) {
  if (typeof node === 'string' || typeof node === 'number') {
    out.push(String(node))
    return out
  }
  if (Array.isArray(node)) {
    for (const item of node) collectText(item, out)
    return out
  }
  if (node && typeof node === 'object' && Array.isArray(node.children)) {
    for (const child of node.children) collectText(child, out)
  }
  return out
}

test('BridgeFooter expands each CLI vendor, toggles individual models, and reloads live session model directories', async () => {
  const code = readFileSync(resolve('plugins/cli-bridge/client.js'), 'utf8')
  const { React, render, reset, flushEffects } = createStatefulReact()

  const serverState = {
    env: { platform: 'win32', wslDistro: null },
    providers: [
      {
        id: 'antigravity',
        route: 'dsh-workbench-antigravity',
        name: 'Antigravity',
        connected: true,
        probed: true,
        signedIn: true,
        availableModels: [
          { id: 'gemini-4-neon', name: 'Gemini 4 Neon' },
          { id: 'gemini-3-flash', name: 'Gemini 3 Flash' },
        ],
        models: [
          { id: 'gemini-4-neon', name: 'Gemini 4 Neon' },
          { id: 'gemini-3-flash', name: 'Gemini 3 Flash' },
        ],
        hiddenModels: [],
      },
    ],
    wslDistros: [{ name: 'Ubuntu', running: true, probed: true }],
    wslProviders: {
      Ubuntu: [
        {
          id: 'codex',
          route: 'dsh-workbench-wsl-ubuntu-codex',
          distro: 'Ubuntu',
          name: 'Codex',
          connected: true,
          probed: true,
          signedIn: true,
          availableModels: [{ id: 'gpt-5', name: 'GPT-5' }],
          models: [{ id: 'gpt-5', name: 'GPT-5' }],
          hiddenModels: [],
        },
      ],
    },
  }

  const posted = []
  let failNextPost = false
  const fetchImpl = async (_url, init) => {
    if (init?.method === 'POST') {
      const body = JSON.parse(init.body)
      posted.push(body)
      if (failNextPost) {
        failNextPost = false
        return { ok: false, status: 500, json: async () => ({ ok: false, error: 'disk full' }) }
      }
      if (body.action === 'set-model-visibility') {
        const list = body.distro ? serverState.wslProviders[body.distro] : serverState.providers
        const prov = list.find((p) => p.route === body.route)
        const set = new Set(prov.hiddenModels)
        if (body.visible) set.delete(body.modelId)
        else set.add(body.modelId)
        prov.hiddenModels = [...set]
        prov.models = prov.availableModels.filter((m) => !set.has(m.id))
      } else if (body.action === 'set-models-visibility') {
        const targets = Array.isArray(body.targets)
          ? body.targets
          : [{ route: body.route, distro: body.distro, modelIds: body.modelIds }]
        for (const item of targets) {
          const list = item.distro ? serverState.wslProviders[item.distro] : serverState.providers
          const prov = list.find((p) => p.route === item.route)
          const set = new Set(prov.hiddenModels)
          if (body.visible) {
            if (Array.isArray(item.modelIds)) {
              for (const id of item.modelIds) set.delete(id)
            } else {
              set.clear()
            }
          } else {
            const ids = Array.isArray(item.modelIds) ? item.modelIds : prov.availableModels.map((m) => m.id)
            for (const id of ids) set.add(id)
          }
          prov.hiddenModels = [...set]
          prov.models = prov.availableModels.filter((m) => !set.has(m.id))
        }
      }
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: true, nonce: 'n', state: structuredClone(serverState) }),
    }
  }

  let spec = null
  const sandbox = {
    window: { __ModuleLoader__: { load(next) { spec = next } } },
    globalThis: {},
    document: {
      head: { appendChild: () => {} },
      body: {},
      getElementById: () => null,
      createElement: () => ({ id: '', textContent: '', remove: () => {}, parentNode: null }),
      querySelectorAll: () => [],
    },
    navigator: { platform: 'Win32' },
    fetch: fetchImpl,
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  }
  sandbox.globalThis = sandbox
  vm.runInNewContext(code, sandbox, { filename: 'plugins/cli-bridge/client.js' })

  const slots = []
  const injections = []
  spec.factory((name) => {
    if (name === 'react') return React
    if (name === 'react-dom') return { createPortal: (n) => n }
    throw new Error(`Unexpected module: ${name}`)
  }).apply({
    effect: (fn) => { fn() },
    locale: {
      register: () => () => {},
      bind: () => (k) => k,
      getLocale: () => ({ active: 'zh' }),
      subscribe: () => () => {},
    },
    slots: {
      inject: (_n, fn) => fn(),
      register: (meta, comp) => { slots.push({ meta, comp }); return () => {} },
    },
    inject: (deps, cb) => { injections.push({ deps, cb }) },
    get: () => undefined,
  })

  // Wire a stub live modelDirectory to verify it reloads when hiddenModels changes.
  let dirReloads = 0
  const liveDir = {
    sessionId: 's1',
    store: { getSnapshot: () => ({ status: 'ready', groups: [] }), subscribe: () => () => {} },
    load: async () => { dirReloads += 1 },
  }
  const resolver = {
    directoryFor: () => liveDir,
    live: { directories: { values: [liveDir] } },
  }
  const sessions = { list: { getSnapshot: () => ({ byId: { s1: { cwd: 'D:\\proj' } } }) } }
  const mdInj = injections.find((i) => i.deps.includes('modelDirectories'))
  assert.ok(mdInj)
  mdInj.cb({ get: (k) => (k === 'modelDirectories' ? resolver : sessions), effect: (fn) => { fn() } })
  const initialReloads = dirReloads

  const footerSlot = slots.find((s) => s.meta.name === 'settings.models.footer')
  assert.ok(footerSlot, 'settings.models.footer slot must be registered')

  // Mount BridgeFooter wrapper & inner component, then flush initial GET effect.
  const wrapped = render(() => footerSlot.comp({}))
  reset()
  const Inner = wrapped.type
  render(() => Inner(wrapped.props))
  flushEffects()
  await new Promise((r) => setTimeout(r, 20))

  // Vendors should render collapsed by default (local + WSL).
  const collapsed = render(() => Inner(wrapped.props))
  const groups = collectNodes(collapsed, (n) => n.props?.className === 'clib-footer-group')
  assert.equal(groups.length, 2, 'should render both local and WSL connected vendors')
  assert.equal(groups[0].props['data-expanded'], 'false')
  assert.equal(collectNodes(collapsed, (n) => n.props?.className === 'clib-footer-panel').length, 0)

  // Expand Antigravity vendor.
  const agyTrigger = collectNodes(groups[0], (n) => n.props?.className === 'clib-footer-trigger')[0]
  agyTrigger.props.onClick()
  const expanded = render(() => Inner(wrapped.props))
  const switches = collectNodes(expanded, (n) => n.props?.role === 'switch')
  assert.equal(switches.length, 2, 'expanding Antigravity should list both models with switches')
  assert.equal(switches[0].props['aria-checked'], 'true')
  assert.equal(switches[1].props['aria-checked'], 'true')

  // Turn OFF Gemini 3 Flash.
  switches[1].props.onClick()
  await new Promise((r) => setTimeout(r, 20))

  assert.equal(posted.length, 1)
  assert.deepEqual(posted[0], {
    action: 'set-model-visibility',
    route: 'dsh-workbench-antigravity',
    modelId: 'gemini-3-flash',
    visible: false,
  })
  assert.equal(dirReloads, initialReloads + 1, 'live session modelDirectory should reload after toggling model visibility')

  const afterHide = render(() => Inner(wrapped.props))
  const switchesAfter = collectNodes(afterHide, (n) => n.props?.role === 'switch')
  assert.equal(switchesAfter[0].props['aria-checked'], 'true')
  assert.equal(switchesAfter[1].props['aria-checked'], 'false')
  const countText = collectText(collectNodes(afterHide, (n) => n.props?.className === 'clib-footer-model')[0]).join('')
  assert.ok(countText.includes('1 / 2'), `expected visible/total count "1 / 2", got: ${countText}`)

  // Expand WSL Codex vendor and test error rollback when POST fails.
  const wslGroup = collectNodes(afterHide, (n) => n.props?.className === 'clib-footer-group')[1]
  collectNodes(wslGroup, (n) => n.props?.className === 'clib-footer-trigger')[0].props.onClick()
  const withWslOpen = render(() => Inner(wrapped.props))
  const allSwitches = collectNodes(withWslOpen, (n) => n.props?.role === 'switch')
  assert.equal(allSwitches.length, 3, 'both Antigravity (2) and WSL Codex (1) switches should be visible')

  failNextPost = true
  allSwitches[2].props.onClick()
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(posted[1].distro, 'Ubuntu')
  assert.equal(posted[1].visible, false)

  const afterError = render(() => Inner(wrapped.props))
  const switchesAfterError = collectNodes(afterError, (n) => n.props?.role === 'switch')
  assert.equal(switchesAfterError[2].props['aria-checked'], 'true', 'failed toggle must roll back to checked=true')
  assert.equal(collectNodes(afterError, (n) => n.props?.role === 'alert').length, 1, 'error alert should render on failure')

  // Per-vendor one-click hide all on Antigravity (currently 1/2 visible -> 0/2 visible).
  const agyHideAllBtn = collectNodes(afterError, (n) => n.props?.['data-action'] === 'provider-hide-all')[0]
  assert.ok(agyHideAllBtn, 'vendor hide-all button should render when models are visible')
  agyHideAllBtn.props.onClick()
  await new Promise((r) => setTimeout(r, 20))

  assert.deepEqual(posted[2], {
    action: 'set-models-visibility',
    route: 'dsh-workbench-antigravity',
    visible: false,
    modelIds: ['gemini-4-neon', 'gemini-3-flash'],
  })
  const afterAgyHideAll = render(() => Inner(wrapped.props))
  const agySwitchesHidden = collectNodes(afterAgyHideAll, (n) => n.props?.role === 'switch')
  assert.equal(agySwitchesHidden[0].props['aria-checked'], 'false')
  assert.equal(agySwitchesHidden[1].props['aria-checked'], 'false')
  assert.equal(agySwitchesHidden[2].props['aria-checked'], 'true')
  const agyCountAfterHideAll = collectText(collectNodes(afterAgyHideAll, (n) => n.props?.className === 'clib-footer-model')[0]).join('')
  assert.ok(agyCountAfterHideAll.includes('0 / 2'), `expected "0 / 2", got: ${agyCountAfterHideAll}`)

  // Global one-click hide all across both local + WSL vendors.
  const reloadsBeforeGlobalHide = dirReloads
  const globalHideAllBtn = collectNodes(afterAgyHideAll, (n) => n.props?.['data-action'] === 'all-hide-all')[0]
  assert.ok(globalHideAllBtn, 'global hide-all button should render when multiple vendors have visible models')
  globalHideAllBtn.props.onClick()
  await new Promise((r) => setTimeout(r, 20))

  assert.equal(posted[3].action, 'set-models-visibility')
  assert.equal(posted[3].visible, false)
  assert.equal(posted[3].targets.length, 2)
  assert.equal(dirReloads, reloadsBeforeGlobalHide + 1, 'global hide-all should reload live session directories')

  const afterGlobalHideAll = render(() => Inner(wrapped.props))
  const switchesAllHidden = collectNodes(afterGlobalHideAll, (n) => n.props?.role === 'switch')
  assert.deepEqual(switchesAllHidden.map((s) => s.props['aria-checked']), ['false', 'false', 'false'])
  assert.equal(collectNodes(afterGlobalHideAll, (n) => n.props?.['data-action'] === 'all-hide-all').length, 0)
  const globalShowAllBtn = collectNodes(afterGlobalHideAll, (n) => n.props?.['data-action'] === 'all-show-all')[0]
  assert.ok(globalShowAllBtn, 'global show-all button should render when all models are hidden')

  // Error rollback on global show-all preserves exact prior hidden state.
  failNextPost = true
  globalShowAllBtn.props.onClick()
  await new Promise((r) => setTimeout(r, 20))
  const afterGlobalShowErr = render(() => Inner(wrapped.props))
  assert.deepEqual(
    collectNodes(afterGlobalShowErr, (n) => n.props?.role === 'switch').map((s) => s.props['aria-checked']),
    ['false', 'false', 'false'],
    'failed global show-all must roll back to all hidden',
  )

  // Succeed global show-all restores all models across both vendors.
  collectNodes(afterGlobalShowErr, (n) => n.props?.['data-action'] === 'all-show-all')[0].props.onClick()
  await new Promise((r) => setTimeout(r, 20))
  const afterGlobalShowAll = render(() => Inner(wrapped.props))
  assert.deepEqual(
    collectNodes(afterGlobalShowAll, (n) => n.props?.role === 'switch').map((s) => s.props['aria-checked']),
    ['true', 'true', 'true'],
  )
})
