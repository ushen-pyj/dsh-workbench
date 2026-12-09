import { React, h } from './react.js'

/**
 * Build i18n helpers (`dictFor`, `makeTranslate`, `withTranslate`) for a DSH
 * client plugin. When `namespace` is provided, DSH's locale registry is
 * consulted first with fallback to the bundled `en`/`zh` dictionaries.
 */
export function createI18n({ en, zh, namespace = null }) {
  function dictFor(context) {
    try {
      const locale = context?.locale?.getLocale?.()
      const id = String(locale?.active ?? locale?.id ?? 'en')
      return id.toLowerCase().startsWith('zh') ? zh : en
    } catch {
      return en
    }
  }

  function makeTranslate(context) {
    const fallback = dictFor(context)
    let bound
    if (namespace !== null) {
      try {
        bound = context?.locale?.bind?.(namespace)
      } catch {
        bound = undefined
      }
    }
    return (key, values) => {
      let text
      if (typeof bound === 'function') {
        try {
          const translated = bound(key)
          text = typeof translated === 'string' && translated !== '' && translated !== key ? translated : undefined
        } catch {
          text = undefined
        }
      }
      if (text === undefined) text = fallback[key] ?? en[key] ?? key
      if (values !== undefined) {
        for (const [name, value] of Object.entries(values)) {
          text = text.split(`{${name}}`).join(String(value))
        }
      }
      return text
    }
  }

  /** Wrap a React component so locale changes re-render it and `t` is injected. */
  function withTranslate(context, Component, props = {}) {
    return function Translated(props_) {
      const merged = { ...props, ...props_ }
      const [tick, setTick] = React.useState(0)
      React.useEffect(() => {
        let dispose
        try {
          dispose = context?.locale?.subscribe?.(() => setTick((value) => value + 1))
        } catch {
          dispose = undefined
        }
        return () => {
          if (typeof dispose === 'function') dispose()
        }
      }, [])
      const t = React.useMemo(() => makeTranslate(context), [context, tick])
      return h(Component, { ...merged, t })
    }
  }

  return { dictFor, makeTranslate, withTranslate }
}
