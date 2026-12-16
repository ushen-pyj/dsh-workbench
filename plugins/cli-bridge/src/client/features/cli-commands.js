export function vendorOf(route) {
  return /^dsh-workbench-(?:wsl-.+-)?(codex|claude|grok|antigravity)$/.exec(route)?.[1]
}

export function commandRows(vendor, data, catalog, t) {
  const rows = []
  const native = (name, description, hint) => rows.push({ name: 'cli-' + name, description, hint })
  if (vendor === 'codex') {
    native('review', t('cliReview'), 'base main | commit SHA')
    if (data?.nativeId) native('fork', t('cliFork'))
  }
  if (vendor === 'antigravity') native('model', t('cliModel'), 'MODEL PROMPT')
  for (const c of data?.commands ?? []) {
    if (!rows.some(row => row.name === 'cli-' + c.name)) native(c.name, c.description || vendor, c.hint)
  }
  const local = {
    claude: ['!git status', '/rewind', '/tasks', '/diff', '/remote-control', 'Ctrl+B', 'Ctrl+T', 'Esc Esc'],
    antigravity: ['/swarm', '/swarm board', '/teamwork', '/plan', '/tasks', '/voice', '/rewind', '/model', 'Ctrl+R', 'Alt+S', 'Alt+J', 'Ctrl+K'],
    grok: ['/workflow runs', '&', ...(catalog?.workflows ?? []).map(name => '/' + name)],
    codex: ['/review', '/fork', '/resume', '/diff'],
  }
  for (const token of local[vendor] ?? []) {
    rows.push({ name: 'terminal-' + token.replace(/^\//, '').replaceAll(' ', '-'), description: t('cliTerminal'), value: token })
  }
  return [...new Map(rows.map(c => [c.name, c])).values()]
}

export function cliSource(menus) {
  return {
    trigger: '/', name: 'CLI', order: 25,
    async candidates({ sessionId }, req) {
      const menu = menus.get(sessionId)
      if (!menu || req.position !== 'leading') return []
      const q = req.query.toLowerCase()
      return menu.rows.filter(c => c.name.toLowerCase().includes(q))
    },
    onPick({ session, candidate }) {
      const menu = menus.get(session.sessionId)
      if (!menu?.rows.some(c => c.name === candidate.name && c.value === candidate.value)) return
      if (candidate.value) {
        menu.view(candidate.value)
        return { text: '' }
      }
      return { text: '/' + candidate.name + ' ' }
    },
  }
}

// Only prepare a reviewed, single-line launch in a newly created terminal.
// The user presses Enter and the native CLI owns the subsequent interaction.
export function prepareTerminal(ctx, sessionId, command) {
  if (!/^(?:codex|grok|claude|agy)(?: [A-Za-z0-9_.-]+)*$/.test(command)) throw Error('Invalid CLI launch')
  const sidebar = ctx.get('sidebarRight')
  const terminals = ctx.get('webTerminals')
  if (!sidebar || !terminals) throw Error(command)
  const existing = new Set(sidebar.tabsIn(sessionId).map(tab => tab.id))
  sidebar.openTabIn(sessionId, 'terminal')
  const tab = sidebar.tabsIn(sessionId).find(tab => tab.kind === 'terminal' && !existing.has(tab.id))
  if (!tab) throw Error(command)
  const model = terminals.view(sessionId, tab.id, tab.contentId)
  return new Promise((resolve, reject) => {
    const finish = ok => {
      clearTimeout(timer)
      dispose()
      if (ok) resolve()
      else reject(Error(command))
    }
    const check = () => {
      const state = model.state.getSnapshot()
      if (state.writable) {
        finish(true)
        model.write(command)
      } else if (['closed', 'failed'].includes(state.phase)) finish(false)
    }
    const timer = setTimeout(() => finish(false), 10000)
    const dispose = model.state.subscribe(check)
    check()
  })
}

export function launchers(vendor, id, catalog) {
  const bin = vendor === 'antigravity' ? 'agy' : vendor
  const list = [bin]
  const valid = typeof id === 'string' && /^[a-zA-Z0-9_][a-zA-Z0-9._-]{0,127}$/.test(id)
  if (valid) {
    list.push(bin + (vendor === 'codex' ? ' resume ' : ' --resume ') + id)
    if (vendor === 'codex') list.push('codex fork ' + id)
    if (vendor === 'claude' || vendor === 'grok') list.push(bin + ' --resume ' + id + ' --fork-session')
    if (vendor === 'grok') list.push('grok --resume ' + id + ' --restore-code')
  }
  if (vendor === 'grok') {
    list.push('grok dashboard', 'grok --agent')
    for (const name of catalog?.agents ?? []) list.push('grok --agent ' + name)
  }
  return list
}
