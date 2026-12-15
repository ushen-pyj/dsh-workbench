import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createDetectionService } from '../plugins/cli-bridge/src/host/detection.js'
import { setDiscoveredPathDirs } from '../plugins/cli-bridge/src/host/process.js'
import { createRuntimeContext } from '../plugins/cli-bridge/src/host/runtime-context.js'
import { createStreamService } from '../plugins/cli-bridge/src/host/stream.js'

function createStubCtx(emitted = []) {
  return {
    llm: { registerAdapter: () => { const handler = () => {}; handler.replace = () => {}; return handler } },
    get: () => undefined,
    on: () => () => {},
    emit: (name, route) => { emitted.push([name, route]) },
    logger: { warn: () => {}, info: () => {} },
    effect: (fn) => fn(),
  }
}

test('resolveLocalBinary re-reads the registry PATH when an MSIX-installed CLI moved', async (t) => {
  if (process.platform !== 'win32') {
    t.skip('MSIX Codex path discovery is Windows-only')
    return
  }
  const dir = mkdtempSync(join(tmpdir(), 'cli-path-refresh-'))
  const name = `dsh-path-probe-${process.pid}`
  writeFileSync(join(dir, `${name}.exe`), '', 'utf8')
  try {
    const emitted = []
    const rt = createRuntimeContext(createStubCtx(emitted), {
      stateFile: null,
      modelCacheFile: null,
      providers: { codex: { bin: [name] } },
    })
    let captures = 0
    const detection = createDetectionService(rt, {
      runCapture: async () => {
        captures += 1
        return { ok: true, out: dir, err: '' }
      },
    })
    const codex = rt.providers.find((provider) => provider.id === 'codex')
    // A probe that ran while the old package directory was missing marks the provider missing.
    rt.probeCache.set('codex', {
      discovered: [],
      version: '1.0.0',
      broken: false,
      missing: true,
      signedIn: true,
      quota: [],
      quotaUpdatedAt: null,
      configFastMode: null,
    })

    // Two turns that miss should share one registry read, not race each other.
    const [first, second] = await Promise.all([
      detection.resolveLocalBinary(codex),
      detection.resolveLocalBinary(codex),
    ])
    assert.equal(captures, 1)
    assert.equal(first?.toLowerCase(), join(dir, `${name}.exe`).toLowerCase())
    assert.equal(second?.toLowerCase(), join(dir, `${name}.exe`).toLowerCase())
    assert.equal(rt.probeCache.get('codex')?.missing, false)
    assert.ok(emitted.some(([event, route]) => event === 'llm/models-updated' && route === codex.route))
  } finally {
    setDiscoveredPathDirs([])
    rmSync(dir, { recursive: true, force: true })
  }
})

test('stream asks the detection service to resolve a local CLI before reporting CLI_NOT_FOUND', async () => {
  const rt = createRuntimeContext(createStubCtx(), {
    stateFile: null,
    modelCacheFile: null,
    providers: { antigravity: { bin: ['dsh-missing-cli-for-stream-test'] } },
  })
  let lookups = 0
  rt.services.detection = {
    resolveLocalBinary: async () => {
      lookups += 1
      return null
    },
  }
  const provider = rt.providers.find((item) => item.id === 'antigravity')
  const streamSvc = createStreamService(rt)
  const chunks = []
  for await (const chunk of streamSvc.stream(provider, {
    model: 'gemini-4-neon',
    messages: [{ role: 'user', content: 'ping' }],
  })) {
    chunks.push(chunk)
  }
  assert.equal(lookups, 1)
  const finish = chunks.find((chunk) => chunk.type === 'finish')
  assert.equal(finish?.reason?.kind, 'error')
  assert.equal(finish?.reason?.failure?.code, 'CLI_NOT_FOUND')
})
