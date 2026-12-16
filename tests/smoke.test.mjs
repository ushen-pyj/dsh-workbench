import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'

function createStubHostCtx() {
  const registeredAdapters = []
  const registeredRoutes = []
  const registeredSkillProviders = []
  const cleanups = []
  const listeners = new Map()

  const webServer = {
    getOrigin: () => 'http://127.0.0.1:64319',
    register(spec) {
      registeredRoutes.push(spec)
      return () => {}
    },
    registerUpgrade() {
      return () => {}
    },
  }
  const skills = {
    registerProvider(factory) {
      const provider = factory({ invalidate: () => {} })
      registeredSkillProviders.push(provider)
      return () => {}
    },
  }
  const shell = {
    execute: async () => ({}),
    executeArgv: async () => ({}),
  }
  const subprocess = {
    spawnTerminal: () => ({}),
  }
  const services = { webServer, skills, shell, subprocess }

  const ctx = {
    llm: {
      registerAdapter(routes, adapter) {
        registeredAdapters.push({ routes, adapter })
        const handle = () => {}
        handle.replace = (next) => { registeredAdapters.push({ routes: next, adapter, replaced: true }) }
        return handle
      },
    },
    get: (name) => services[name],
    on(event, fn) {
      const set = listeners.get(event) ?? new Set()
      set.add(fn)
      listeners.set(event, set)
      return () => set.delete(fn)
    },
    emit: () => {},
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') cleanups.push(dispose)
    },
    logger: { warn: () => {}, info: () => {} },
  }

  return {
    ctx,
    shell,
    subprocess,
    registeredAdapters,
    registeredRoutes,
    registeredSkillProviders,
    disposeAll() {
      for (const fn of cleanups.reverse()) fn()
    },
  }
}

function loadClientBundle(relPath, reactOverrides = {}) {
  const code = readFileSync(resolve(relPath), 'utf8')
  let spec = null
  const React = {
    createElement: (...args) => ({ type: args[0], props: args[1] ?? {}, children: args.slice(2) }),
    useState: (v) => [typeof v === 'function' ? v() : v, () => {}],
    useEffect: () => {},
    useLayoutEffect: () => {},
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
    useRef: (v) => ({ current: v }),
    useSyncExternalStore: (_sub, getSnap) => getSnap(),
    Fragment: 'Fragment',
    ...reactOverrides,
  }
  const ReactDOM = { createPortal: (node) => node }
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(next) { spec = next },
      },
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
    fetch: async () => ({ ok: true, status: 200, json: async () => ({ ok: true, state: {} }) }),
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
  assert.ok(spec !== null, `${relPath} did not register via window.__ModuleLoader__.load`)
  const plugin = spec.factory((name) => {
    if (name === 'react') return React
    if (name === 'react-dom') return ReactDOM
    throw new Error(`Unexpected external module: ${name}`)
  })
  return { spec, plugin }
}

test('cli-bridge host bundle exports contract and mounts cleanly', async () => {
  const mod = await import('../plugins/cli-bridge/index.js')
  assert.deepEqual(mod.inject, ['llm'])
  assert.equal(typeof mod.apply, 'function')
  assert.equal(typeof mod.__internals, 'object')
  for (const key of [
    'BUILTIN',
    'buildProviders',
    'hashText',
    'hashMessages',
    'extractAssistantPlainText',
    'extractCliActionLine',
    'blocksToText',
    'trimTranscriptEntries',
    'buildPrompt',
    'buildDeltaPrompt',
    'createAcpSession',
    'createAcpSessionPool',
    'createSessionContinuityStore',
  ]) {
    assert.ok(key in mod.__internals, `missing __internals.${key}`)
  }

  const host = createStubHostCtx()
  mod.apply(host.ctx, { modelCacheFile: null })
  assert.ok(host.registeredAdapters.length >= 1, 'adapter should be registered')
  assert.ok(host.registeredRoutes.some((r) => r.path === '/plugin/dsh-workbench/cli-bridge'))
  assert.equal(host.registeredSkillProviders.length, 1)
  host.disposeAll()
})

test('cli-bridge local spawn env builds without undefined references', async () => {
  const { createRuntimeContext } = await import('../plugins/cli-bridge/src/host/runtime-context.js')
  const ctx = {
    get: () => undefined,
    on: () => {},
    emit: () => {},
    logger: { warn: () => {}, info: () => {} },
    effect: (fn) => fn(),
  }
  const rt = createRuntimeContext(ctx, { modelCacheFile: null })
  assert.ok(rt.providers.length > 0)
  for (const provider of rt.providers) {
    const env = rt.spawnEnv(provider)
    assert.equal(typeof env, 'object', `${provider.id} spawn env`)
    assert.equal(typeof (env.PATH ?? env.Path), 'string', `${provider.id} spawn env PATH`)
  }
})

test('wsl-bridge host bundle exports contract, mounts cleanly, and does not monkey-patch Windows shell', async () => {
  const mod = await import('../plugins/wsl-bridge/index.js')
  assert.deepEqual(mod.inject, [])
  assert.equal(typeof mod.apply, 'function')
  assert.equal(typeof mod.parseWslUncPath, 'function')
  assert.equal(typeof mod.toWslUncPath, 'function')

  const host = createStubHostCtx()
  const origExecute = host.shell.execute
  const origSpawnTerminal = host.subprocess.spawnTerminal
  mod.apply(host.ctx, { modelCacheFile: null })
  assert.ok(host.registeredRoutes.some((r) => r.path === '/plugin/dsh-workbench/wsl-bridge'))
  if (process.platform === 'win32') {
    assert.ok(host.registeredRoutes.some((r) => r.kind === 'prefix' && r.path === '/plugin/dsh-workbench/wsl-bridge/guest'))
  }
  assert.equal(host.shell.execute, origExecute, 'wsl-bridge must not wrap Windows ctx.shell.execute')
  assert.equal(host.subprocess.spawnTerminal, origSpawnTerminal, 'wsl-bridge must not wrap Windows ctx.subprocess.spawnTerminal')
  host.disposeAll()
})

test('cli-bridge client bundle loads and registers slots', () => {
  const { spec, plugin } = loadClientBundle('plugins/cli-bridge/client.js')
  assert.equal(spec.id, '@dsh-workbench/cli-bridge')
  assert.equal(typeof plugin.apply, 'function')

  const registeredSlots = []
  const context = {
    effect: (fn) => { fn() },
    locale: { register: () => () => {}, bind: () => (k) => k, subscribe: () => () => {} },
    slots: {
      inject: (_name, fn) => fn(),
      register: (meta, view) => { registeredSlots.push({ ...meta, view }); return () => {} },
    },
    inject: () => {},
    get: () => undefined,
  }
  plugin.apply(context)
  assert.ok(registeredSlots.some((s) => s.name === 'settings.section' && s.id === 'dsh-workbench-cli-bridge'))
  assert.ok(registeredSlots.some((s) => s.name === 'conversation.input.right' && s.id === 'dsh-workbench-codex-fast'))
  assert.ok(registeredSlots.some((s) => s.name === 'conversation.input.right' && s.id === 'dsh-workbench-cli-quota'))
  assert.ok(registeredSlots.some((s) => s.name === 'conversation.session.header.utilities' && s.id === 'dsh-workbench-cli-terminal-toggle'))
  assert.ok(registeredSlots.some((s) => s.name === 'conversation.hero.frame' && s.id === 'dsh-workbench-cli-terminal-frame'))

  const status = registeredSlots.find((s) => s.name === 'conversation.input.dock' && s.id === 'dsh-workbench-steering-status')
  assert.ok(status)
  const awaitingUser = { source: { kind: 'user' } }
  const statusText = (inbox, running = true) => {
    const translated = status.view({
      useProjection: (key) => { assert.equal(key, 'inbox'); return inbox },
      useSession: (select) => select({ running }),
    })
    const region = translated.type(translated.props)
    assert.equal(region.props.role, 'status')
    return region.children[0]
  }
  assert.equal(statusText({ 'next-step': [awaitingUser] }), 'Follow-up received. DSH will process it in the next step.')
  assert.equal(statusText({ 'next-step': [awaitingUser] }, false), 'Follow-up received. Waiting for the conversation to resume.')
  assert.equal(statusText({ 'next-turn': [awaitingUser], 'next-step': [{ source: { kind: 'developer' } }] }), null)
  assert.equal(statusText({ 'next-step': [] }), null)
})

test('native terminal keeps frame hooks stable as session metadata arrives and follows the header toggle', () => {
  let sessionId = ''
  let terminal = null
  let renderingPane = false
  const { plugin } = loadClientBundle('plugins/cli-bridge/client.js', {
    useState: (v) => [renderingPane && v === null ? terminal : v?.sessionId === '' ? { ...v, sessionId } : v, () => {}],
  })
  const slots = new Map()
  plugin.apply({
    locale: {},
    effect: (fn) => fn(),
    inject: () => {},
    slots: {
      inject: (_name, fn) => fn(),
      register: ({ id }, view) => slots.set(id, view),
    },
  })
  const hooks = []
  const sessions = { byId: { s1: { cwd: 'D:/repo' } } }
  const props = {
    getDirectory: () => ({ store: { getSnapshot: () => ({ current: { provider: 'dsh-workbench-antigravity' } }) } }),
    useSessions(select) { hooks.push('sessions'); return select(sessions) },
    useWorkspaces(select) { hooks.push('workspaces'); return select({ items: [] }) },
  }
  const render = (id, extra) => {
    const el = slots.get(id)({ ...props, ...extra })
    return el.type(el.props)
  }
  const frame = () => render('dsh-workbench-cli-terminal-frame', { children: 'chat' })
  const button = () => render('dsh-workbench-cli-terminal-toggle', { sessionId: 's1' })
  frame()
  const initialHooks = hooks.splice(0)
  // Simulate the layout effect reading the session ID from the conversation DOM.
  sessionId = 's1'
  frame()
  assert.deepEqual(hooks, initialHooks)
  button().props.onClick()
  assert.equal(button().props['aria-pressed'], 'true')
  const [chat, pane] = frame().children[0]
  assert.equal(chat.props.className, 'clib-hero-chat-hidden')
  assert.equal(pane.props.cwd, 'D:/repo')
  assert.equal(pane.props.vendor, 'antigravity')
  button().props.onClick()
  assert.equal(frame().children[0][0].props.className, 'clib-hero-chat-slot')

  // The new-session header can be absent, including while the host is busy.
  for (terminal of [null, { error: 'cliTerminalBusy' }, { error: 'cliTerminalNoSession' }, { status: 'blank' }]) {
    button().props.onClick()
    assert.equal(button().children[0][1].children[0], 'Back to chat')
    const current = frame().children[0][1]
    renderingPane = true
    const section = current.type(current.props)
    renderingPane = false
    const row = section.children.flat()[0]
    const back = row.children.flat().find(el => el?.type === 'button' && el.children[0] === 'Back to chat')
    assert.ok(back)
    back.props.onClick()
    assert.equal(frame().children[0][0].props.className, 'clib-hero-chat-slot')
    assert.equal(button().props['aria-pressed'], 'false')
    sessionId = 'new-session'
    assert.equal(frame().children[0][1], null)
    sessionId = 's1'
  }
})

test('wsl-bridge client bundle loads and registers slots', () => {
  const { spec, plugin } = loadClientBundle('plugins/wsl-bridge/client.js')
  assert.equal(spec.id, '@dsh-workbench/wsl-bridge')
  assert.equal(typeof plugin.apply, 'function')

  const registeredSlots = []
  const registeredMenus = []
  const context = {
    effect: (fn) => { fn() },
    locale: { getLocale: () => ({ active: 'zh' }), subscribe: () => () => {} },
    workspaces: { list: { getSnapshot: () => ({ items: [] }), subscribe: () => () => {} } },
    uiWorkspace: { pickDirectory: async () => null },
    layout: { selectPanel: () => {} },
    contextMenus: { register: (entry) => { registeredMenus.push(entry); return () => {} } },
    slots: {
      inject: (_name, fn) => {
        const res = fn()
        if (res && typeof res[Symbol.iterator] === 'function') {
          for (const _ of res) { /* consume generator */ }
        }
      },
      register: (meta) => { registeredSlots.push(meta); return () => {} },
    },
  }
  plugin.apply(context)
  assert.ok(registeredSlots.some((s) => s.name === 'settings.section' && s.id === 'dsh-workbench-wsl-bridge'))
  assert.ok(!registeredSlots.some((s) => s.name === 'sidebar.panellist'), 'WSL workbench must not add a sidebar panel')
  assert.ok(registeredSlots.some((s) => s.name === 'main' && s.key === 'dsh-workbench-wsl-bridge'))
  assert.ok(registeredSlots.some((s) => s.name === 'shell.overlay' && s.id === 'dsh-workbench-wsl-bridge-overlay'))
  assert.ok(registeredSlots.some((s) => s.name === 'conversation.hero.workspace' && s.priority === -100))
  assert.ok(registeredSlots.some((s) => s.name === 'sidebar.workspaces.directoryFlow' && s.priority === -100))
  assert.ok(registeredSlots.some((s) => s.name === 'workspace.picker.directoryFlow' && s.priority === -100))
  const wslMenu = registeredMenus.find((m) => m.target === 'wsl-workspace')
  assert.ok(wslMenu !== undefined, 'wsl-workspace right-click context menu must be registered')
  const items = wslMenu.resolve({ distro: 'Ubuntu', workspaceId: 'ws-1', path: '/home/dev/app', title: 'app' })
  assert.ok(items.some((it) => it.id === 'delete-wsl-workspace' && it.danger === true && it.icon?.key === 'workspace.delete'))
})

test('remote-ssh host bundle exports contract, mounts cleanly, and does not monkey-patch local shell', async () => {
  const mod = await import('../plugins/remote-ssh/index.js')
  assert.deepEqual(mod.inject, [])
  assert.equal(typeof mod.apply, 'function')
  assert.equal(typeof mod.parseSshConfig, 'function')
  assert.equal(typeof mod.parseSshTargetInput, 'function')
  assert.equal(typeof mod.buildSshArgs, 'function')

  const host = createStubHostCtx()
  const origExecute = host.shell.execute
  const origSpawnTerminal = host.subprocess.spawnTerminal
  mod.apply(host.ctx, { autoConnectOnBoot: false })
  assert.ok(host.registeredRoutes.some((r) => r.path === '/plugin/dsh-workbench/remote-ssh'))
  assert.ok(host.registeredRoutes.some((r) => r.kind === 'prefix' && r.path === '/plugin/dsh-workbench/remote-ssh/guest'))
  assert.equal(host.shell.execute, origExecute, 'remote-ssh must not wrap local ctx.shell.execute')
  assert.equal(host.subprocess.spawnTerminal, origSpawnTerminal, 'remote-ssh must not wrap local ctx.subprocess.spawnTerminal')
  host.disposeAll()
})

test('remote-ssh client bundle loads and registers slots', () => {
  const { spec, plugin } = loadClientBundle('plugins/remote-ssh/client.js')
  assert.equal(spec.id, '@dsh-workbench/remote-ssh')
  assert.equal(typeof plugin.apply, 'function')

  const registeredSlots = []
  const registeredMenus = []
  const context = {
    effect: (fn) => { fn() },
    locale: { getLocale: () => ({ active: 'zh' }), subscribe: () => () => {} },
    workspaces: { list: { getSnapshot: () => ({ items: [] }), subscribe: () => () => {} } },
    uiWorkspace: { pickDirectory: async () => null },
    layout: { selectPanel: () => {} },
    contextMenus: { register: (entry) => { registeredMenus.push(entry); return () => {} } },
    slots: {
      inject: (_name, fn) => {
        const res = fn()
        if (res && typeof res[Symbol.iterator] === 'function') {
          for (const _ of res) { /* consume generator */ }
        }
      },
      register: (meta) => { registeredSlots.push(meta); return () => {} },
    },
  }
  plugin.apply(context)
  assert.ok(registeredSlots.some((s) => s.name === 'settings.section' && s.id === 'dsh-workbench-remote-ssh'))
  assert.ok(!registeredSlots.some((s) => s.name === 'sidebar.panellist'), 'Remote SSH workbench must not add a sidebar panel')
  assert.ok(registeredSlots.some((s) => s.name === 'main' && s.key === 'dsh-workbench-remote-ssh'))
  assert.ok(registeredSlots.some((s) => s.name === 'shell.overlay' && s.id === 'dsh-workbench-remote-ssh-overlay'))
  assert.ok(registeredSlots.some((s) => s.name === 'conversation.hero.workspace' && s.priority === -99))
  assert.ok(registeredSlots.some((s) => s.name === 'sidebar.workspaces.directoryFlow' && s.priority === -99))
  assert.ok(registeredSlots.some((s) => s.name === 'workspace.picker.directoryFlow' && s.priority === -99))
  const sshMenu = registeredMenus.find((m) => m.target === 'ssh-workspace')
  assert.ok(sshMenu !== undefined, 'ssh-workspace right-click context menu must be registered')
  const items = sshMenu.resolve({ hostId: 'gpu-1', workspaceId: 'ws-1', path: '/home/dev/app', title: 'app' })
  assert.ok(items.some((it) => it.id === 'delete-ssh-workspace' && it.danger === true && it.icon?.key === 'workspace.delete'))
})
