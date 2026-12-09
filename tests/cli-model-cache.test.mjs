import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { createStateController } from '../plugins/cli-bridge/src/host/controller.js'
import { createDetectionService } from '../plugins/cli-bridge/src/host/detection.js'
import { createRuntimeContext } from '../plugins/cli-bridge/src/host/runtime-context.js'
import { readModelCache, sanitizeCachedModels, writeModelCache } from '../plugins/cli-bridge/src/host/state.js'

function createDeferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function makeTempCacheFile() {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-cli-model-cache-'))
  return {
    dir,
    file: join(dir, 'cli-bridge-models-cache.json'),
    cleanup() {
      rmSync(dir, { recursive: true, force: true })
    },
  }
}

function createStubCtx(emitted = []) {
  return {
    get: () => undefined,
    on: () => () => {},
    emit: (event, payload) => { emitted.push({ event, payload }) },
    logger: { warn: () => {}, info: () => {} },
    effect: (fn) => fn(),
  }
}

test('readModelCache / writeModelCache sanitize entries and tolerate corrupt files', () => {
  const tmp = makeTempCacheFile()
  try {
    assert.deepEqual(readModelCache(tmp.file), { version: 1, local: {}, wsl: {} })

    writeFileSync(tmp.file, '{not valid json', 'utf8')
    assert.deepEqual(readModelCache(tmp.file), { version: 1, local: {}, wsl: {} })

    const sanitized = sanitizeCachedModels([
      { id: 'default', name: 'Ignored' },
      { id: 'gemini-4-neon-high', name: 'Gemini 4 Neon (High)' },
      { id: 'gemini-4-neon-high', name: 'Duplicate' },
      {
        id: 'gpt-6.2-sol',
        name: 'GPT-6.2-Sol',
        reasoningEfforts: ['low', 'high'],
        contextWindow: 272000,
        fastTier: { id: 'priority', name: 'Fast', description: '2x speed' },
      },
    ])
    assert.equal(sanitized.length, 2)
    assert.equal(sanitized[0].id, 'gemini-4-neon-high')
    assert.deepEqual(sanitized[1].reasoningEfforts, ['low', 'high'])
    assert.equal(sanitized[1].contextWindow, 272000)
    assert.deepEqual(sanitized[1].fastTier, { id: 'priority', name: 'Fast', description: '2x speed' })

    const ok = writeModelCache({
      local: {
        antigravity: { updatedAt: 1234, models: sanitized },
        unknownVendor: { updatedAt: 1234, models: [{ id: 'x', name: 'X' }] },
      },
      wsl: {
        Ubuntu: {
          antigravity: { updatedAt: 5678, models: [{ id: 'gemini-4-neon-medium', name: 'Gemini 4 Neon (Medium)' }] },
        },
      },
    }, tmp.file)
    assert.equal(ok, true)

    const loaded = readModelCache(tmp.file)
    assert.equal(Object.keys(loaded.local).length, 1)
    assert.equal(loaded.local.antigravity.models.length, 2)
    assert.equal(loaded.wsl.Ubuntu.antigravity.models[0].id, 'gemini-4-neon-medium')
  } finally {
    tmp.cleanup()
  }
})

test('startup serves persisted local and WSL models immediately before background probe finishes', () => {
  const tmp = makeTempCacheFile()
  try {
    writeModelCache({
      local: {
        antigravity: {
          updatedAt: Date.now(),
          models: [
            { id: 'gemini-4-neon-low', name: 'Gemini 4 Neon (Low)' },
            { id: 'gemini-4-neon-high', name: 'Gemini 4 Neon (High)' },
          ],
        },
      },
      wsl: {
        Ubuntu: {
          antigravity: {
            updatedAt: Date.now(),
            models: [
              { id: 'gemini-4-neon-medium', name: 'Gemini 4 Neon (Medium)' },
              { id: 'gemini-4-neon-high', name: 'Gemini 4 Neon (High)' },
            ],
          },
        },
      },
    }, tmp.file)

    const rt = createRuntimeContext(createStubCtx(), { modelCacheFile: tmp.file })
    const agy = rt.providers.find((p) => p.id === 'antigravity')
    assert.ok(agy)
    rt.state.connected[agy.route] = true
    rt.state.wslConnected.Ubuntu = { antigravity: true }

    // Before probeCache / wslProbeCache has any entry, cached models are served immediately.
    const localModels = rt.modelsOf(agy)
    assert.equal(localModels.length, 1)
    assert.equal(localModels[0].id, 'gemini-4-neon')
    const info = rt.modelInfo(agy, 'gemini-4-neon')
    assert.deepEqual(info.reasoning?.efforts?.map((e) => e.id), ['low', 'high'])

    const wslModels = rt.wslModelsOf('Ubuntu', agy)
    assert.equal(wslModels.length, 1)
    assert.equal(wslModels[0].id, 'gemini-4-neon')
  } finally {
    tmp.cleanup()
  }
})

test('refreshProvider runs models and usage in parallel and publishes models before usage finishes', async () => {
  const tmp = makeTempCacheFile()
  try {
    const emitted = []
    const rt = createRuntimeContext(createStubCtx(emitted), {
      modelCacheFile: tmp.file,
      providers: { antigravity: { command: 'fake-agy' } },
    })
    const agy = rt.providers.find((p) => p.id === 'antigravity')
    rt.state.connected[agy.route] = true

    const modelsDeferred = createDeferred()
    const usageDeferred = createDeferred()
    const started = []

    const detection = createDetectionService(rt, {
      runCapture(_bin, argv) {
        started.push(argv.join(' '))
        if (argv[0] === '--version') return Promise.resolve({ ok: true, out: '1.5.27\n', err: '' })
        if (argv[0] === 'models') return modelsDeferred.promise
        if (argv[0] === 'usage') return usageDeferred.promise
        return Promise.resolve({ ok: false, out: '', err: '' })
      },
    })
    rt.services.detection = detection
    const controller = createStateController(rt)
    rt.services.controller = controller

    const refreshPromise = detection.refreshProvider(agy)

    // Wait a tick for `--version` to complete and both `models` & `usage` to be spawned concurrently.
    await new Promise((r) => setTimeout(r, 10))
    assert.deepEqual(started, ['--version', 'models', 'usage'])

    // Resolve `models` first while `usage` is still running.
    modelsDeferred.resolve({
      ok: true,
      out: 'gemini-4-neon-low\tGemini 4 Neon (Low)\ngemini-4-neon-high\tGemini 4 Neon (High)\n',
      err: '',
    })
    await new Promise((r) => setTimeout(r, 10))

    // Models are already published, persisted to disk, and emitted while `probed` stays false.
    assert.equal(rt.modelsOf(agy).map((m) => m.id).join(','), 'gemini-4-neon')
    assert.equal(emitted.filter((e) => e.event === 'llm/models-updated' && e.payload === agy.route).length, 1)
    assert.equal(readModelCache(tmp.file).local.antigravity.models.length, 2)
    const interimSnap = controller.snapshot().find((p) => p.id === 'antigravity')
    assert.equal(interimSnap.probed, false)

    // Now finish `usage`.
    usageDeferred.resolve({
      ok: true,
      out: 'Gemini Models\tWeekly Limit Remaining\t80%\t2026-12-12T21:55:43Z\n',
      err: '',
    })
    const result = await refreshPromise
    assert.equal(result.signedIn, true)
    assert.equal(result.quota.length, 1)

    const finalSnap = controller.snapshot().find((p) => p.id === 'antigravity')
    assert.equal(finalSnap.probed, true)
    assert.equal(finalSnap.signedIn, true)
    assert.equal(finalSnap.quota.length, 1)
    // No redundant second emit when models did not change after early publish.
    assert.equal(emitted.filter((e) => e.event === 'llm/models-updated' && e.payload === agy.route).length, 1)
  } finally {
    tmp.cleanup()
  }
})

test('refreshProvider clears disk cache when signed out, but retains cache on transient discovery failure', async () => {
  const tmp = makeTempCacheFile()
  try {
    writeModelCache({
      local: {
        antigravity: {
          updatedAt: Date.now(),
          models: [{ id: 'gemini-4-neon-high', name: 'Gemini 4 Neon (High)' }],
        },
      },
      wsl: {},
    }, tmp.file)

    const emitted = []
    const rt = createRuntimeContext(createStubCtx(emitted), {
      modelCacheFile: tmp.file,
      providers: { antigravity: { command: 'fake-agy' } },
    })
    const agy = rt.providers.find((p) => p.id === 'antigravity')
    rt.state.connected[agy.route] = true

    // Case 1: transient `agy models` failure while `agy usage` succeeds -> keep cached models.
    const transientDetection = createDetectionService(rt, {
      runCapture(_bin, argv) {
        if (argv[0] === '--version') return Promise.resolve({ ok: true, out: '1.5.27\n', err: '' })
        if (argv[0] === 'models') return Promise.resolve({ ok: false, out: '', err: 'timed out' })
        if (argv[0] === 'usage') return Promise.resolve({ ok: true, out: 'Gemini Models\tWeekly Limit Remaining\t80%\t2026-12-12T21:55:43Z\n', err: '' })
        return Promise.resolve({ ok: false, out: '', err: '' })
      },
    })
    await transientDetection.refreshProvider(agy)
    assert.equal(rt.modelsOf(agy).length, 1)
    assert.equal(readModelCache(tmp.file).local.antigravity.models.length, 1)

    // Case 2: `agy usage` reports signed out -> clear disk cache and hide models.
    const signedOutDetection = createDetectionService(rt, {
      runCapture(_bin, argv) {
        if (argv[0] === '--version') return Promise.resolve({ ok: true, out: '1.5.27\n', err: '' })
        if (argv[0] === 'models') return Promise.resolve({ ok: false, out: '', err: 'not logged in' })
        if (argv[0] === 'usage') return Promise.resolve({ ok: false, out: '', err: 'Not signed in' })
        return Promise.resolve({ ok: false, out: '', err: '' })
      },
    })
    await signedOutDetection.refreshProvider(agy)
    assert.equal(rt.modelsOf(agy).length, 0)
    assert.equal(readModelCache(tmp.file).local.antigravity, undefined)
  } finally {
    tmp.cleanup()
  }
})
