/**
 * Shared React bindings inside a DSH `window.__ModuleLoader__` client factory.
 * Uses direct `require()` calls (kept external by esbuild) so we match DSH's
 * runtime module loader identically without ESM interop wrapping issues.
 */
// eslint-disable-next-line no-undef
const React = require('react')

let ReactDOM = null
try {
  // eslint-disable-next-line no-undef
  ReactDOM = require('react-dom')
} catch {
  ReactDOM = null
}

const h = React.createElement

export { React, ReactDOM, h }
