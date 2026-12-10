import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'

function createStatefulReact() {
  let states = []
  let cursor = 0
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
    useEffect: () => {},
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
  return { React, render, reset }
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

function loadSettingsSection(relPath, fetchImpl) {
  const code = readFileSync(resolve(relPath), 'utf8')
  let spec = null
  const { React, render, reset } = createStatefulReact()
  const sandbox = {
    window: {
      __ModuleLoader__: { load(next) { spec = next } },
      getSelection: () => ({ toString: () => '' }),
    },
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
    MutationObserver: class { observe() {} disconnect() {} },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  }
  sandbox.globalThis = sandbox
  vm.runInNewContext(code, sandbox, { filename: relPath })
  assert.ok(spec !== null, `${relPath} did not register module`)

  const slots = []
  const context = {
    effect: (fn) => { fn() },
    locale: {
      register: () => () => {},
      bind: () => (k) => k,
      getLocale: () => ({ active: 'zh' }),
      subscribe: () => () => {},
    },
    workspaces: { list: { getSnapshot: () => ({ items: [] }), subscribe: () => () => {} } },
    uiWorkspace: { pickDirectory: async () => null },
    layout: { selectPanel: () => {} },
    contextMenus: { register: () => () => {} },
    slots: {
      inject: (_name, fn) => {
        const res = fn()
        if (res && typeof res[Symbol.iterator] === 'function') {
          for (const _ of res) { /* consume */ }
        }
      },
      register: (meta, comp) => {
        slots.push({ meta, comp })
        return () => {}
      },
    },
    inject: () => {},
    get: () => undefined,
  }
  spec.factory((name) => {
    if (name === 'react') return React
    if (name === 'react-dom') return { createPortal: (n) => n }
    throw new Error(`Unexpected module: ${name}`)
  }).apply(context)

  const section = slots.find((s) => s.meta.name === 'settings.section')
  assert.ok(section, `settings.section not registered for ${relPath}`)
  return { Page: section.comp, slots, React, render, reset, code }
}

test('cli-bridge ProviderCard hides binPath, collapses details by default, and expands on click', () => {
  const { Page, React, render, reset, code } = loadSettingsSection('plugins/cli-bridge/client.js', async () => ({
    ok: true,
    status: 200,
    json: async () => ({ ok: true, state: {} }),
  }))

  assert.ok(!code.includes('className: "clib-detail", key: "bin"'), 'binPath detail row must not exist in bundle')

  const wrapperEl = render(() => Page({}))
  reset()

  let savedSetView = null
  const origUseState = React.useState
  React.useState = (init) => {
    const res = origUseState(init)
    if (savedSetView === null && init && typeof init === 'object' && 'providers' in init) {
      savedSetView = res[1]
    }
    return res
  }

  const provider = {
    id: 'codex',
    route: 'dsh-workbench-codex',
    name: 'Codex',
    vendor: 'OpenAI Codex CLI',
    version: 'codex-cli 0.174.0-alpha.17',
    binPath: 'C:\\Program Files\\WindowsApps\\OpenAI.Codex\\codex.EXE',
    status: 'ready',
    probed: true,
    signedIn: true,
    connected: true,
    images: true,
    supportsFastMode: true,
    streamJson: true,
    permissionAware: true,
    extensions: true,
    models: [{ id: 'gpt-5', name: 'GPT-5' }],
    quota: [{ scope: 'codex', label: '5-hour limit', percent: 90, resetAt: null }],
  }

  render(() => wrapperEl.type(wrapperEl.props))
  assert.ok(savedSetView !== null, 'BridgePage view state setter should be captured')
  savedSetView({
    phase: 'ready',
    env: { platform: 'win32', wslDistro: null },
    providers: [provider],
    wslDistros: [],
    wslProviders: {},
    error: null,
    errorKind: 'load',
    forbidden: false,
  })
  const pageTree = render(() => wrapperEl.type(wrapperEl.props))
  const cardEl = collectNodes(pageTree, (n) => typeof n.type === 'function' && n.props?.provider?.id === 'codex')[0]
  assert.ok(cardEl, 'ProviderCard element should be rendered')

  // Render ProviderCard in a fresh hook context
  React.useState = origUseState
  reset()
  const ProviderCard = cardEl.type
  const collapsedTree = render(() => ProviderCard(cardEl.props))
  const collapsedText = collectText(collapsedTree).join(' ')
  assert.ok(collapsedText.includes('Codex'), 'should show provider name')
  assert.ok(collapsedText.includes('OpenAI Codex CLI'), 'should show vendor')
  assert.ok(collapsedText.includes('codex-cli 0.174.0-alpha.17'), 'should show version')
  assert.ok(!collapsedText.includes('codex.EXE'), 'must not display binPath')
  assert.ok(!collapsedText.includes('WindowsApps'), 'must not display binPath')
  assert.equal(collapsedTree.props['data-expanded'], 'false', 'card must be collapsed by default')
  assert.equal(collectNodes(collapsedTree, (n) => n.props?.className === 'clib-card-body').length, 0, 'details must be hidden by default')

  // Clicking an inner button must not expand the card
  const headNode = collectNodes(collapsedTree, (n) => n.props?.className === 'clib-card-head')[0]
  assert.ok(headNode, 'card header should exist')
  headNode.props.onClick({ target: { closest: (sel) => (sel.includes('button') ? {} : null) } })
  const stillCollapsed = render(() => ProviderCard(cardEl.props))
  assert.equal(collectNodes(stillCollapsed, (n) => n.props?.className === 'clib-card-body').length, 0, 'clicking inner button must not expand')

  // Clicking the header itself expands details
  headNode.props.onClick({ target: { closest: () => null } })
  const expandedTree = render(() => ProviderCard(cardEl.props))
  assert.equal(expandedTree.props['data-expanded'], 'true', 'card should be expanded after click')
  const bodyNodes = collectNodes(expandedTree, (n) => n.props?.className === 'clib-card-body')
  assert.equal(bodyNodes.length, 1, 'details body should render after click')
  assert.equal(collectNodes(bodyNodes[0], (n) => typeof n.type === 'function' && n.props?.defaultOpen === true).length, 1, 'ModelPicker should open when card expands')

  // Every installed but not-logged-in provider (connected or not) must show the signedOut pill and login button.
  for (const sample of [
    { id: 'claude', name: 'Claude Code', loginHint: 'claude auth login', connected: false, signedIn: false, status: 'found' },
    { id: 'codex', name: 'Codex', loginHint: 'codex login', connected: false, signedIn: false, status: 'found' },
    { id: 'antigravity', name: 'Antigravity', loginHint: 'agy', connected: true, signedIn: false, status: 'found' },
    { id: 'grok', name: 'Grok Build', loginHint: 'grok login', connected: true, signedIn: false, status: 'found' },
    { id: 'grok', name: 'Grok Build', loginHint: 'grok login', connected: false, signedIn: null, status: 'found' },
  ]) {
    reset()
    const tree = render(() => ProviderCard({
      ...cardEl.props,
      connected: sample.connected,
      provider: {
        ...provider,
        id: sample.id,
        route: `dsh-workbench-${sample.id}`,
        name: sample.name,
        loginHint: sample.loginHint,
        connected: sample.connected,
        signedIn: sample.signedIn,
        status: sample.status,
        probed: true,
      },
    }))
    const loginBtns = collectNodes(tree, (n) => n.type === 'button' && n.props?.key === 'login')
    const signedOutPills = collectNodes(tree, (n) => n.props?.className === 'clib-pill' && n.props?.['data-tone'] === 'warn')
    assert.equal(loginBtns.length, 1, `${sample.id} (connected=${sample.connected}, signedIn=${sample.signedIn}) must render login button`)
    assert.equal(signedOutPills.length, 1, `${sample.id} (connected=${sample.connected}, signedIn=${sample.signedIn}) must render signedOut pill`)
  }
})

test('cli-bridge ComposerQuotaButton renders quota chip for selected Grok model', async () => {
  const grokState = {
    env: { platform: 'win32', wslDistro: null },
    providers: [
      {
        id: 'grok',
        route: 'dsh-workbench-grok',
        name: 'Grok Build',
        supportsQuota: true,
        probed: true,
        signedIn: true,
        status: 'ready',
        quota: [
          {
            scope: 'Premium',
            label: 'Weekly limit',
            percent: 66.8,
            resetAt: '2026-12-14T03:28:21Z',
          },
        ],
        quotaUpdatedAt: Date.now(),
      },
    ],
    wslDistros: [],
    wslProviders: {},
  }
  const { slots, render, reset } = loadSettingsSection('plugins/cli-bridge/client.js', async () => ({
    ok: true,
    status: 200,
    json: async () => ({ ok: true, nonce: 'test-nonce', state: grokState }),
  }))

  const quotaSlot = slots.find((s) => s.meta.name === 'conversation.input.right' && s.meta.id === 'dsh-workbench-cli-quota')
  assert.ok(quotaSlot, 'dsh-workbench-cli-quota slot must be registered')

  // First render triggers ensureBridgeStateLoaded via useEffect in real React; call effect manually by
  // rendering Settings/Quota or capturing useEffect. Here we load the bundle with an immediate-effect React.
  const wrapped = render(() => quotaSlot.comp({
    sessionId: 'sess-1',
    useProjection: () => ({ next: { provider: 'dsh-workbench-grok', model: 'grok-4.7' } }),
  }))
  assert.ok(wrapped, 'ComposerQuotaButton wrapper should render')

  // Trigger GET sync by exercising the quota store through a tiny bundle fetch test:
  const code = readFileSync(resolve('plugins/cli-bridge/client.js'), 'utf8')
  const effects = []
  let spec = null
  const { React: EffReact, render: effRender, reset: effReset } = createStatefulReact()
  EffReact.useEffect = (fn) => { effects.push(fn) }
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
    fetch: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, nonce: 'n', state: grokState }),
    }),
    MutationObserver: class { observe() {} disconnect() {} },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  }
  sandbox.globalThis = sandbox
  vm.runInNewContext(code, sandbox, { filename: 'plugins/cli-bridge/client.js' })
  const effSlots = []
  spec.factory((name) => {
    if (name === 'react') return EffReact
    if (name === 'react-dom') return { createPortal: (n) => n }
    throw new Error(`Unexpected module: ${name}`)
  }).apply({
    effect: (fn) => { fn() },
    locale: { register: () => () => {}, bind: () => (k) => k, getLocale: () => ({ active: 'zh' }), subscribe: () => () => {} },
    slots: {
      inject: (_n, fn) => fn(),
      register: (meta, comp) => { effSlots.push({ meta, comp }); return () => {} },
    },
    inject: () => {},
    get: () => undefined,
  })
  const btnSlot = effSlots.find((s) => s.meta.id === 'dsh-workbench-cli-quota')
  const outer = effRender(() => btnSlot.comp({
    sessionId: 'sess-1',
    useProjection: () => ({ next: { provider: 'dsh-workbench-grok', model: 'grok-4.7' } }),
  }))
  effReset()
  effRender(() => outer.type(outer.props))
  for (const fn of effects) fn()
  await new Promise((r) => setTimeout(r, 20))

  effReset()
  const rendered = effRender(() => outer.type(outer.props))
  const chips = collectNodes(rendered, (n) => n.props?.className === 'clib-quota-chip')
  assert.equal(chips.length, 1, 'selected Grok model should render one weekly quota chip')
  const chipText = collectText(chips[0]).join(' ')
  assert.ok(chipText.includes('67%'), `expected 67% remaining quota in chip, got: ${chipText}`)
})

test('wsl-bridge WslSettingsPage collapses distro env details by default and expands on click', async () => {
  const mockState = {
    mode: 'controller',
    settings: { iconColorMode: 'per-distro', showDistroBadge: true, defaultPickerTab: 'remember' },
    distros: [
      {
        name: 'Ubuntu',
        isDefault: true,
        version: 2,
        running: true,
        hidden: false,
        host: { status: 'stopped', url: null, logs: [] },
        probe: {
          nodeVersion: 'v22.14.0',
          dshReady: true,
          dshVersion: '0.1.0',
          hasCliBridge: true,
          clis: [{ id: 'codex' }],
        },
      },
    ],
  }

  let resolveFetch = null
  const fetchPromise = new Promise((r) => { resolveFetch = r })
  const { Page, render, reset } = loadSettingsSection('plugins/wsl-bridge/client.js', async () => {
    resolveFetch()
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: true, state: mockState }),
    }
  })
  await fetchPromise
  await new Promise((r) => setTimeout(r, 10))

  const wrapped = render(() => Page({}))
  reset()
  const Inner = wrapped.type
  const collapsedTree = render(() => Inner(wrapped.props))

  const cards = collectNodes(collapsedTree, (n) => n.props?.className === 'wslb-card' && n.props?.['data-expanded'] !== undefined)
  assert.equal(cards.length, 1, 'should render one distro card')
  assert.equal(cards[0].props['data-expanded'], 'false', 'distro card must be collapsed by default')
  assert.equal(collectNodes(cards[0], (n) => n.props?.className === 'wslb-meta-grid').length, 0, 'meta grid must be hidden by default')

  const head = collectNodes(cards[0], (n) => n.props?.className === 'wslb-card-head')[0]
  assert.ok(head, 'distro card header should exist')

  // Clicking inner button does not expand
  head.props.onClick({ target: { closest: (sel) => (sel.includes('button') ? {} : null) } })
  const afterBtnClick = render(() => Inner(wrapped.props))
  assert.equal(collectNodes(afterBtnClick, (n) => n.props?.className === 'wslb-meta-grid').length, 0)

  // Clicking header expands meta grid
  head.props.onClick({ target: { closest: () => null } })
  const expandedTree = render(() => Inner(wrapped.props))
  const metaGrids = collectNodes(expandedTree, (n) => n.props?.className === 'wslb-meta-grid')
  assert.equal(metaGrids.length, 1, 'meta grid should be visible after click')
  const metaText = collectText(metaGrids[0]).join(' ')
  assert.ok(metaText.includes('v22.14.0'), 'expanded WSL details should show Linux Node version')
  assert.ok(metaText.includes('codex'), 'expanded WSL details should show WSL CLIs')
})

test('remote-ssh SshSettingsPage collapses host env details by default and expands on click', async () => {
  const mockState = {
    mode: 'controller',
    settings: { iconColorMode: 'per-host', showHostBadge: true, defaultPickerTab: 'remember' },
    hosts: [
      {
        id: 'gpu-box',
        label: 'gpu-box',
        host: '10.0.0.10',
        port: 2222,
        user: 'dev',
        source: 'manual',
        hidden: false,
        hostState: { status: 'stopped', url: null, logs: [] },
        probe: {
          ok: true,
          nodeVersion: 'v24.23.0',
          dshReady: true,
          dshVersion: '0.2.2-rc.5',
          hasCliBridge: true,
          clis: [{ id: 'claude' }],
        },
      },
    ],
  }

  let resolveFetch = null
  const fetchPromise = new Promise((r) => { resolveFetch = r })
  const { Page, render, reset } = loadSettingsSection('plugins/remote-ssh/client.js', async () => {
    resolveFetch()
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: true, state: mockState }),
    }
  })
  await fetchPromise
  await new Promise((r) => setTimeout(r, 10))

  const wrapped = render(() => Page({}))
  reset()
  const Inner = wrapped.type
  const collapsedTree = render(() => Inner(wrapped.props))

  const cards = collectNodes(collapsedTree, (n) => n.props?.className === 'sshb-card' && n.props?.['data-expanded'] !== undefined)
  assert.equal(cards.length, 1, 'should render one SSH host card')
  assert.equal(cards[0].props['data-expanded'], 'false', 'SSH host card must be collapsed by default')
  assert.equal(collectNodes(cards[0], (n) => n.props?.className === 'sshb-meta-grid').length, 0, 'meta grid must be hidden by default')

  const head = collectNodes(cards[0], (n) => n.props?.className === 'sshb-card-head')[0]
  assert.ok(head, 'SSH host card header should exist')

  head.props.onClick({ target: { closest: (sel) => (sel.includes('button') ? {} : null) } })
  const afterBtnClick = render(() => Inner(wrapped.props))
  assert.equal(collectNodes(afterBtnClick, (n) => n.props?.className === 'sshb-meta-grid').length, 0)

  head.props.onClick({ target: { closest: () => null } })
  const expandedTree = render(() => Inner(wrapped.props))
  const metaGrids = collectNodes(expandedTree, (n) => n.props?.className === 'sshb-meta-grid')
  assert.equal(metaGrids.length, 1, 'meta grid should be visible after click')
  const metaText = collectText(metaGrids[0]).join(' ')
  assert.ok(metaText.includes('v24.23.0'), 'expanded SSH details should show Linux Node version')
  assert.ok(metaText.includes('claude'), 'expanded SSH details should show remote CLIs')
})
