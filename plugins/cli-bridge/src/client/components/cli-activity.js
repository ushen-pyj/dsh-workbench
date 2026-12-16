import { React } from '../../../../../shared/client/react.js'
import { request } from '../api.js'
import { useSessionModelSelection } from './codex-fast.js'
import { commandRows, vendorOf } from '../features/cli-commands.js'
import { nativeTerminalStore } from '../stores/native-terminal.js'

const { useState, useEffect } = React

function Question({ item, submit, busy, t }) {
  const [values, set] = useState(() => item.questions.map(() => []))
  const [custom, write] = useState({})
  const answers = values.map((v, i) => custom[i]?.trim() ? [...v, custom[i]] : v)
  return <div className="clib-questions">
    {item.questions.map((q, i) => <fieldset key={i}>
      <legend>{String(q.header ?? '')} · {q.question}</legend>
      {q.options?.map((o, k) => <label key={k}>
        <input type={q.multiSelect ? 'checkbox' : 'radio'} name={item.id + i}
          checked={values[i].includes(o.label)} onChange={() => {
            if (!q.multiSelect) write({ ...custom, [i]: '' })
            set(values.map((v, j) => i !== j ? v : !q.multiSelect ? [o.label] :
              v.includes(o.label) ? v.filter(x => x !== o.label) : [...v, o.label]))
          }} />
        <b>{o.label}</b> {String(o.description ?? '')}
      </label>)}
      {(!q.options?.length || q.isOther !== false) && <input type={q.isSecret ? 'password' : 'text'}
        autoComplete="off" placeholder={t('cliOther')} value={custom[i] ?? ''} onChange={e => {
          if (!q.multiSelect) set(values.map((v, j) => i === j ? [] : v))
          write({ ...custom, [i]: e.target.value })
        }} />}
    </fieldset>)}
    <button type="button" disabled={busy || answers.some(v => !v.length)} onClick={() => submit(item.id, answers)}>{t('cliReply')}</button>
    <button type="button" disabled={busy} onClick={() => submit(item.id, null)}>{t('cliCancel')}</button>
  </div>
}

function Resource({ block }) {
  if (block?.type === 'diff') return <div>
    <strong>{String(block.path ?? '')}</strong>
    {block.oldText != null && <pre className="clib-before">{String(block.oldText)}</pre>}
    <pre className="clib-after">{String(block.newText ?? '')}</pre>
  </div>
  const value = block?.content ?? block
  const item = value?.resource ?? value
  if (item?.type === 'image' && /^image\/(png|jpeg|gif|webp)$/.test(item.mimeType)) {
    return <img alt={item.mimeType} src={'data:' + item.mimeType + ';base64,' + item.data} />
  }
  return <pre>{String(item?.text ?? item?.uri ?? JSON.stringify(item, null, 2))}</pre>
}

function Output({ row }) {
  if (row.id === 'turn:diff') return <pre>{row.text.split('\n').map((line, i) =>
    <span key={i} className={line.startsWith('+') ? 'clib-after' : line.startsWith('-') ? 'clib-before' : ''}>{line + '\n'}</span>)}</pre>
  if (!row.text.startsWith('{') && !row.text.startsWith('[')) return <pre>{row.text}</pre>
  return row.text.trimEnd().split('\n').map((line, i) => {
    let value
    try { value = JSON.parse(line) } catch { return <pre key={i}>{line}</pre> }
    if (value?.type === 'image') return <Resource key={i} block={value} />
    const content = Array.isArray(value) ? value : value?.content
    if (!Array.isArray(content)) return <pre key={i}>{JSON.stringify(value, null, 2)}</pre>
    const rest = Array.isArray(value) ? {} : { ...value, content: undefined }
    return <div key={i}>
      {JSON.stringify(rest) !== '{}' && <pre>{JSON.stringify(rest, null, 2)}</pre>}
      {content.map((b, j) => <Resource key={j} block={b} />)}
    </div>
  })
}

function Log({ row, cancel, t }) {
  const [open, set] = useState(false)
  let child
  if (cancel && row.id.startsWith('agent:') && ['running', 'requires_action'].includes(row.status)) {
    try { child = JSON.parse(row.text) } catch { /* truncated output */ }
  }
  return <details onToggle={e => set(e.currentTarget.open)}>
    <summary>{row.status} · {row.title}</summary>
    {child?.capabilities?.cancel && <button type="button" onClick={() => cancel(child.sessionId)}>{t('cliStopAgent')}</button>}
    {open && <Output row={row} />}
  </details>
}

function Panel({ sessionId, route, running, vendor, menus, t }) {
  const [data, set] = useState(null)
  const [catalog, setCatalog] = useState(null)
  const [tab, show] = useState('')
  const [input, type] = useState('')
  const [busy, wait] = useState(false)
  const [error, report] = useState('')
  const [legacy, setLegacy] = useState(false)
  const [revision, refresh] = useState(0)
  const details = tab === 'log'
  const send = (action, fields) => request('POST', { sessionId, route, action, ...fields })

  useEffect(() => {
    let stopped = false, timer, cursor
    async function poll() {
      try {
        const { activity } = await send('cli-activity', { ...cursor, details })
        if (stopped) return
        setLegacy(false)
        if (!activity?.unchanged) {
          set(activity)
          cursor = { id: activity?.id, version: activity?.version, running: activity?.running }
        }
      } catch (e) {
        if (stopped) return
        if (/unknown action.*cli-activity/.test(e.message)) {
          setLegacy(true)
          return
        }
        if (!stopped) report(e.message)
      }
      if (!stopped && (running || cursor?.running || details)) timer = setTimeout(poll, running ? 850 : 2400)
    }
    poll()
    return () => { stopped = true; clearTimeout(timer) }
  }, [running, details, revision])
  useEffect(() => {
    if (vendor !== 'grok' || legacy) return
    let stopped = false
    send('cli-catalog').then(r => { if (!stopped) setCatalog(r.catalog) }).catch(() => {})
    return () => { stopped = true }
  }, [vendor, legacy])
  const rows = commandRows(vendor, data, catalog, t).filter(c => !legacy || c.value)
  useEffect(() => {
    const menu = {
      rows,
      view(value) {
        if (typeof value === 'string' && value !== '') {
          try { void navigator.clipboard?.writeText?.(value) } catch { /* ignore */ }
        }
        nativeTerminalStore.setActive(sessionId, true, { updateDefault: false })
      },
    }
    menus.set(sessionId, menu)
    return () => { if (menus.get(sessionId) === menu) menus.delete(sessionId) }
  }, [data, catalog, t, legacy, sessionId])
  const run = async fn => {
    wait(true)
    report('')
    try { await fn(); refresh(v => v + 1) } catch (e) { report(e.message) }
    finally { wait(false) }
  }
  const reply = (requestId, answers) => run(() => send('cli-answer', { id: data.id, requestId, answers }))
  const plan = Array.isArray(data?.plan) ? data.plan : []
  const current = plan.find(x => /in.progress/i.test(x?.status))
  return <div className="clib-activity" onKeyDown={e => e.stopPropagation()}>
    <div className="clib-tabs">
      <button type="button" aria-expanded={details} onClick={() => show(details ? '' : 'log')}>
        {vendor} · {t('cliLog')} {data?.count || ''}</button>
      <span>{String(current?.step ?? current?.content ?? '')}</span>
    </div>
    {error && <div role="alert">{error} <button type="button" onClick={() => report('')}>×</button></div>}
    {data?.questions?.map(item => <Question key={item.id} {...{ item, submit: reply, busy, t }} />)}
    {details && <section>
      {data?.canSteer && <div className="clib-tabs">
        <input value={input} onChange={e => type(e.target.value)} placeholder={t('cliSteerHint')} />
        <button type="button" disabled={busy || !input.trim()} onClick={() => run(async () => {
          await send('cli-steer', { id: data.id, text: input })
          type('')
        })}>{t('cliSteer')}</button>
      </div>}
      {data?.explanation && <p>{String(data.explanation)}</p>}
      {plan.map((p, i) => <div key={i}>{p?.completed || p?.status === 'completed' ? '✓' : p === current ? '◉' : '○'} {String(p?.content ?? p?.step ?? p?.text ?? '')}</div>)}
      {data?.truncated && <p>{t('cliLimit')}</p>}
      {legacy ? <p>{t('cliRestart')}</p> : !data?.rows?.length && !plan.length && <p>{t('cliEmpty')}</p>}
      {data?.rows?.map(row => <Log key={data.id + row.id} row={row} t={t}
        cancel={data.canCancel && !busy ? childId => run(() => send('cli-cancel-child', { id: data.id, childId })) : null} />)}
      {rows.filter(c => !c.value).map(c => <div key={c.name}><code>/{c.name}</code> {c.hint} {c.description}</div>)}
    </section>}
  </div>
}

export function CliActivity(props) {
  const { sessionId, subscribeModelDir, getDirectory, useProjection, useSession } = props
  const route = useSessionModelSelection(sessionId, subscribeModelDir, getDirectory, useProjection)?.provider
  const running = useSession(s => s.running)
  const vendor = vendorOf(route)
  return vendor && sessionId ? <Panel key={sessionId + ':' + route} {...props} {...{ running, route, vendor }} /> : null
}
