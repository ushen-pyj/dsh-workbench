/**
 * Ensure `navigator.userAgent`, `navigator.platform`, and `navigator.language`
 * exist as strings before `@xterm/xterm` evaluates its module-level browser
 * detection. Complete no-op in real browsers; prevents crashes in minimal test
 * sandboxes.
 */
if (typeof globalThis !== 'undefined') {
  if (typeof globalThis.navigator === 'undefined') {
    try {
      globalThis.navigator = { userAgent: '', platform: '', language: 'en' }
    } catch { /* ignore */ }
  } else {
    if (typeof globalThis.navigator.userAgent !== 'string') {
      try { globalThis.navigator.userAgent = '' } catch { /* ignore */ }
    }
    if (typeof globalThis.navigator.platform !== 'string') {
      try { globalThis.navigator.platform = '' } catch { /* ignore */ }
    }
    if (typeof globalThis.navigator.language !== 'string') {
      try { globalThis.navigator.language = 'en' } catch { /* ignore */ }
    }
  }
  if (typeof globalThis.queueMicrotask !== 'function') {
    try {
      globalThis.queueMicrotask = (fn) => { Promise.resolve().then(fn) }
    } catch { /* ignore */ }
  }
}
