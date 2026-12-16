import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createTerminalBindings, terminalSession } from '../plugins/cli-bridge/src/host/terminal-session.js'
import {
  buildCliLaunchCommand,
  createNativeTerminalStore,
  parseRouteTarget,
  parseWslCwd,
} from '../plugins/cli-bridge/src/client/stores/native-terminal.js'
import { createCenterTerminalRuntime } from '../plugins/cli-bridge/src/client/features/native-terminal-runtime.js'

test('a legacy Codex thread must uniquely match the workspace, completion time and entire latest answer', async t => {
  const home = await mkdtemp(join(tmpdir(), 'cli-codex-'))
  t.after(() => rm(home, { recursive: true, force: true }))
  const dir = join(home, 'sessions', '2026', '12', '15')
  await mkdir(dir, { recursive: true })
  const start = new Date(2026, 11, 15, 23, 55).getTime()
  const time = start + 600000
  const address = { sessionId: 'old', route: 'dsh-workbench-codex' }
  const message = { id: 'reply', source: { provider: address.route }, content: [
    { type: 'text', text: 'Checking' }, { type: 'reasoning', text: 'tool' }, { type: 'text', text: 'Done' },
  ] }
  const events = [
    { seq: 1, type: 'user/message', time: start },
    { seq: 2, type: 'user/message', time: time - 30000 },
    { seq: 3, type: 'assistant/message', time, data: { message } },
  ]
  const cwd = 'D:/repo'
  const session = { header: { cwd }, readEvents: async () => events, surface: { nodes: [1, 2, 3] } }
  const provider = { id: 'codex', env: { CODEX_HOME: home } }
  const rt = {
    ctx: { get: () => ({ get: () => session }) }, cfg: {}, nativeSessionsEnabled: true,
    services: { activity: { handle: () => null }, detection: { resolveLocalBinary: () => 'codex' } },
    terminalBindings: createTerminalBindings(null), resolveRoute: () => ({ provider }),
  }
  const id = '01a27e0d-6fb5-7221-81e0-5219c2d4aef9'
  const other = '01a27e0d-6fb5-7221-81e0-5219c2d4aef0'
  const output = text => ({ type: 'response_item', payload: {
    type: 'message', role: 'assistant', content: [{ type: 'output_text', text }],
  } })
  const write = (id, extra = []) => writeFile(join(dir, 'rollout-2026-12-15T23-55-01-' + id + '.jsonl'), [
    { type: 'session_meta', payload: { cwd, originator: 'dsh_cli_bridge', id } },
    output('Previous turn'),
    { type: 'event_msg', payload: { type: 'task_started' } },
    output('Checking'), output('Done'),
    { type: 'event_msg', timestamp: new Date(time - 180).toISOString(), payload: { type: 'task_complete' } },
    ...extra,
  ].map(row => JSON.stringify(row)).join('\n'))
  const resolve = () => terminalSession(rt, address)
  await write(id)
  events[2].time -= 60000
  assert.equal((await resolve()).status, 'missing')
  events[2].time = time
  session.header.cwd = 'D:/elsewhere'
  assert.equal((await resolve()).status, 'missing')
  session.header.cwd = cwd
  message.content[0].text = 'Edited'
  assert.equal((await resolve()).status, 'missing')
  message.content[0].text = 'Checking'
  await write(other)
  assert.equal((await resolve()).status, 'missing')
  await write(other, [{ type: 'event_msg', payload: { type: 'task_started' } }])
  assert.deepEqual(await resolve(), { status: 'resume', nativeId: id, messageId: 'reply', cwd, binPath: 'codex' })
  provider.env.CODEX_HOME = join(home, 'missing')
  assert.equal((await resolve()).nativeId, id)
})

test('Windows desktop Codex launches without the daemon for new and resumed sessions only', () => {
  const binPath = 'C:\\Program Files\\WindowsApps\\OpenAI.Codex_1.2_x64__abc\\app\\resources\\codex.EXE'
  const options = { route: 'dsh-workbench-codex', binPath, shellPath: 'cmd.exe' }
  assert.equal(buildCliLaunchCommand(options).command, '"' + binPath + '" --no-daemon')
  assert.equal(buildCliLaunchCommand({ ...options, shellPath: 'pwsh.exe', nativeId: 'abc' }).command,
    "& '" + binPath + "' --no-daemon resume abc")
  assert.equal(buildCliLaunchCommand({ ...options, binPath: 'C:\\bin\\codex.exe' }).command, '"C:\\bin\\codex.exe"')
})

test('old Antigravity conversation is verified against its native reply, then survives a host restart', async t => {
  const root = await mkdtemp(join(tmpdir(), 'cli-terminal-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const state = join(root, 'state')
  const id = 'afb47fe0-c607-4eaf-8dbf-30e76aea7100'
  const route = 'dsh-workbench-antigravity'
  const address = { route, sessionId: 'old' }
  const dir = join(root, id, '.system_generated', 'logs')
  await mkdir(dir, { recursive: true })
  const time = Date.now()
  const text = 'An answer from the native transcript.'
  const record = { type: 'PLANNER_RESPONSE', source: 'MODEL', content: text, created_at: new Date(time).toISOString() }
  await writeFile(join(dir, 'transcript.jsonl'), JSON.stringify(record) + '\n')
  const message = { source: { provider: route }, content: [
    { type: 'reasoning', text: 'antigravity-cli/brain/' + id + '/.system_generated/steps/3/output.txt' },
    { type: 'text', text },
  ] }
  const event = { type: 'assistant/message', seq: 10, time, data: { message } }
  const session = { header: { cwd: 'D:/repo' }, readEvents: async () => [event] }
  const binPath = "C:\\Program Files\\User's Tools\\agy.exe"
  const rt = {
    ctx: { get: name => name === 'sessionData' ? { open: async (_, opts) => {
      assert.equal(opts.mode, 'read')
      return session
    } } : undefined },
    services: { activity: { handle: async () => null }, detection: { resolveLocalBinary: () => binPath } },
    cfg: {}, nativeSessionsEnabled: true, thoughtRoot: root, terminalBindings: createTerminalBindings(state),
    resolveRoute: () => ({ provider: { id: 'antigravity' } }),
  }
  event.time -= 900000
  assert.equal((await terminalSession(rt, address)).status, 'missing')
  event.time = time
  assert.equal((await terminalSession(rt, address)).nativeId, id)
  rt.terminalBindings = createTerminalBindings(state)
  rt.thoughtRoot = null
  const target = await terminalSession(rt, address)
  assert.equal(target.status, 'resume')
  assert.equal(buildCliLaunchCommand({ ...target, route, shellPath: 'pwsh.exe' }).command,
    "& 'C:\\Program Files\\User''s Tools\\agy.exe' --resume " + id)
  assert.equal(buildCliLaunchCommand({ ...target, route, shellPath: 'cmd.exe' }).command,
    '"' + binPath + '" --resume ' + id)
  assert.equal((await terminalSession(rt, { ...address, sessionId: 'other' })).status, 'missing')
  assert.equal((await terminalSession(rt, { ...address, route: 'dsh-workbench-codex' })).status, 'missing')
  session.header.cwd = 'D:/elsewhere'
  assert.equal((await terminalSession(rt, address)).status, 'missing')
  session.header.cwd = 'D:/repo'
  message.content[1].text = 'Edited answer'
  assert.equal((await terminalSession(rt, address)).status, 'missing')
  session.readEvents = async () => []
  assert.equal((await terminalSession(rt, address)).status, 'blank')
})

test('parseRouteTarget and parseWslCwd handle local and WSL routes', () => {
  assert.deepEqual(parseRouteTarget('dsh-workbench-codex'), { vendor: 'codex', wslSlug: null })
  assert.deepEqual(parseRouteTarget('dsh-workbench-wsl-ubuntu-24-04-claude'), {
    vendor: 'claude',
    wslSlug: 'ubuntu-24-04',
  })
  assert.equal(parseRouteTarget('deepseek-chat'), null)

  assert.deepEqual(parseWslCwd('\\\\wsl.localhost\\Ubuntu\\home\\dev\\proj'), {
    distro: 'Ubuntu',
    linuxPath: '/home/dev/proj',
  })
  assert.deepEqual(parseWslCwd('\\\\wsl$\\Debian'), {
    distro: 'Debian',
    linuxPath: '/',
  })
  assert.equal(parseWslCwd('D:\\workspace\\dsh-workbench'), null)
})

test('buildCliLaunchCommand builds fresh, resumed, and WSL-wrapped commands safely', () => {
  assert.deepEqual(
    buildCliLaunchCommand({ route: 'dsh-workbench-codex', cwd: 'D:\\repo', shellPath: 'C:\\Windows\\pwsh.exe' }),
    { command: 'codex', display: 'codex', resumed: false, wslDistro: null },
  )
  assert.deepEqual(
    buildCliLaunchCommand({
      route: 'dsh-workbench-codex',
      nativeId: 'thread_abc-123',
      cwd: 'D:\\repo',
      shellPath: 'C:\\Windows\\pwsh.exe',
    }),
    { command: 'codex resume thread_abc-123', display: 'codex resume thread_abc-123', resumed: true, wslDistro: null },
  )
  assert.deepEqual(
    buildCliLaunchCommand({
      route: 'dsh-workbench-antigravity',
      nativeId: 'conv-42',
      cwd: 'D:\\repo',
    }),
    { command: 'agy --resume conv-42', display: 'agy --resume conv-42', resumed: true, wslDistro: null },
  )
  // Rejects unsafe nativeId with shell metacharacters.
  assert.equal(
    buildCliLaunchCommand({ route: 'dsh-workbench-claude', nativeId: 'id; rm -rf /' }),
    null,
  )
  // Wraps Windows shell targeting a WSL UNC workspace with wsl.exe --cd.
  assert.deepEqual(
    buildCliLaunchCommand({
      route: 'dsh-workbench-wsl-ubuntu-claude',
      nativeId: 'sess_9',
      cwd: '\\\\wsl.localhost\\Ubuntu\\home\\me\\my app',
      shellPath: 'C:\\Program Files\\PowerShell\\7\\pwsh.exe',
    }),
    {
      command: 'wsl.exe -d Ubuntu --cd "/home/me/my app" -- claude --resume sess_9',
      display: 'claude --resume sess_9 (Ubuntu)',
      resumed: true,
      wslDistro: 'Ubuntu',
    },
  )
  // Inside a POSIX shell (e.g., Linux WSL Guest Host), runs the CLI directly without wsl.exe.
  assert.deepEqual(
    buildCliLaunchCommand({
      route: 'dsh-workbench-wsl-ubuntu-grok',
      cwd: '/home/me/proj',
      shellPath: '/bin/bash',
    }),
    { command: 'grok', display: 'grok', resumed: false, wslDistro: null },
  )
})

test('native terminal store remembers global default and per-session overrides', () => {
  const mem = new Map()
  const store = createNativeTerminalStore({
    read: (k) => (mem.has(k) ? JSON.parse(mem.get(k)) : null),
    write: (k, v) => { mem.set(k, JSON.stringify(v)) },
  })

  assert.equal(store.isActive('s1'), false)
  // Turning on in s1 enables global default AND remembers s1.
  assert.equal(store.toggle('s1'), true)
  assert.equal(store.isActive('s1'), true)
  assert.equal(store.isActive('s2'), true) // New session inherits global default.

  // Turning off in s2 updates global default to false, while s1 keeps its explicit override.
  assert.equal(store.toggle('s2'), false)
  assert.equal(store.isActive('s2'), false)
  assert.equal(store.isActive('s1'), true)
  assert.equal(store.isActive('s3'), false)

  // Persisted reload restores exact preferences and tabs.
  store.setTabs('s1', {
    activeId: 't1',
    tabs: [{ id: 't1', terminalId: 'term-1', kind: 'cli', vendor: 'codex', route: 'dsh-workbench-codex', label: 'Codex' }],
  })
  const reloaded = createNativeTerminalStore({
    read: (k) => (mem.has(k) ? JSON.parse(mem.get(k)) : null),
    write: (k, v) => { mem.set(k, JSON.stringify(v)) },
  })
  assert.equal(reloaded.isActive('s1'), true)
  assert.equal(reloaded.isActive('s2'), false)
  assert.equal(reloaded.getTabs('s1')?.tabs[0]?.terminalId, 'term-1')
})

test('center terminal runtime creates PTY, retains hold, auto-launches CLI once, and closes cleanly', async () => {
  const sent = []
  const closedIds = []
  let createdCount = 0
  let retainDisposed = false
  let attachDisposed = false

  const info = {
    id: 'term-a',
    title: 'pwsh',
    shell: { path: 'C:\\Windows\\pwsh.exe', name: 'pwsh', args: [] },
    cwd: 'D:\\repo',
    cols: 100,
    rows: 30,
    state: 'running',
    exitCode: null,
    origin: 'user',
    control: 'user',
  }

  function makeStream(openFn) {
    const ac = new AbortController()
    let iterator
    return {
      async *[Symbol.asyncIterator]() {
        iterator = openFn(ac.signal)
        for await (const value of iterator) {
          if (ac.signal.aborted) break
          yield {
            generation: 1,
            value,
            signal: ac.signal,
            accept() {},
          }
        }
      },
      async dispose() {
        ac.abort()
        if (iterator?.return) await iterator.return()
      },
    }
  }

  const gateway = {
    $stream({ open, name }) {
      const s = makeStream(open)
      const origDispose = s.dispose.bind(s)
      s.dispose = async () => {
        if (name.includes('hold')) retainDisposed = true
        if (name.includes('output')) attachDisposed = true
        await origDispose()
      }
      return s
    },
  }

  const terminalRemote = {
    async environment() {
      return { ok: true, value: { cwd: 'D:\\repo', maxInputBytes: 65536, maxBufferedBytes: 1048576, maxCols: 500, maxRows: 200, scrollback: 1000 } }
    },
    async list() {
      return { ok: true, value: createdCount > 0 ? [info] : [] }
    },
    async shells() {
      return { ok: true, value: [{ path: 'C:\\Windows\\pwsh.exe', name: 'pwsh', args: [] }] }
    },
    async create(_sid, req) {
      createdCount += 1
      return { ok: true, value: { ...info, id: req.id } }
    },
    async *retain(_sid, _id, signal) {
      yield { type: 'retained' }
      await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }))
    },
    attach(_sid, _id, signal) {
      const frames = [
        { type: 'snapshot', sequence: 1, screen: 'PS D:\\repo> ', info, writable: true },
        { type: 'output', sequence: 2, data: '' },
      ]
      let idx = 0
      return {
        send(cmd) { sent.push(cmd) },
        async *[Symbol.asyncIterator]() {
          while (idx < frames.length && !signal.aborted) {
            yield frames[idx++]
          }
          await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }))
        },
      }
    },
    async close(_sid, id) {
      closedIds.push(id)
      return { ok: true, value: undefined }
    },
  }

  const runtime = createCenterTerminalRuntime()
  runtime.attachServices(gateway, terminalRemote)

  const model = runtime.getOrCreate('s1', 'term-a', {
    resolveAutoCommand: () => ({ command: 'codex', display: 'codex' }),
  })

  // Acknowledge rendered frames like XtermCanvas does.
  const unsub = model.subscribe(() => {
    const r = model.getSnapshot().render
    if (r) model.acknowledge(r.revision)
  })
  const unmount = model.mount()

  // Wait for create -> retain -> attach -> auto-launch write.
  for (let i = 0; i < 40 && sent.length === 0; i++) {
    await new Promise((r) => setTimeout(r, 25))
  }
  assert.equal(createdCount, 1)
  assert.equal(sent.some((c) => c.type === 'write' && c.data === 'codex\r'), true)

  // Detaching view keeps hold alive; closing terminates both PTY and hold.
  unmount()
  unsub()
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(attachDisposed, true)
  assert.equal(retainDisposed, false)

  await runtime.closeTerminal('s1', 'term-a')
  assert.deepEqual(closedIds, ['term-a'])
  assert.equal(retainDisposed, true)
})
