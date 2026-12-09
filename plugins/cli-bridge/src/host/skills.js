import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  cleanOutput,
  parseWslUncPath,
  readJson,
  toWslUncPath,
  WSL_CLEAN_PATH_SH,
} from '../../../../shared/wsl.js'
import {
  normalizeSkillName,
  parseMcpInventory,
  parsePluginInventory,
  parseSkillDocument,
  parseSkillFrontmatter,
} from './parsers.js'
import { isDir, pathDirs, shSingleQuote, whichSync } from './process.js'
import { quickDetect } from './providers.js'

export function createSkillsService(rt) {
  const {
    ctx,
    cfg,
    providers,
    wslProbeCache,
    services,
    resolveRoute,
  } = rt

  function scanSkillRoots(roots) {
    const found = []
    const seen = new Set()
    for (const root of roots) {
      let entries
      try {
        entries = readdirSync(root.dir, { withFileTypes: true })
      } catch {
        continue
      }
      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue
        const entryDir = join(root.dir, entry.name)
        if (!entry.isDirectory()) {
          if (!entry.isSymbolicLink()) continue
          try {
            if (!statSync(entryDir).isDirectory()) continue
          } catch {
            continue
          }
        }
        let text
        try {
          text = readFileSync(join(entryDir, 'SKILL.md'), 'utf8')
        } catch {
          continue
        }
        const meta = parseSkillFrontmatter(text)
        const key = `${root.builtin ? 'b' : 'c'}:${entry.name}`
        if (seen.has(key)) continue
        seen.add(key)
        found.push({
          id: entry.name,
          name: meta.name || entry.name,
          description: meta.description,
          builtin: root.builtin,
        })
      }
    }
    return found.sort((a, b) => Number(a.builtin) - Number(b.builtin) || a.name.localeCompare(b.name))
  }

  /** Scan Codex's local plugin cache (`~/.codex/plugins/cache/<marketplace>/<plugin>/<version>`). */
  function scanCodexPlugins(rootHome) {
    const cacheDir = join(rootHome, '.codex', 'plugins', 'cache')
    const found = []
    const seen = new Set()
    let markets
    try {
      markets = readdirSync(cacheDir, { withFileTypes: true })
    } catch {
      return []
    }
    for (const market of markets) {
      if (!market.isDirectory() || market.name.startsWith('.')) continue
      const marketDir = join(cacheDir, market.name)
      let plugins
      try {
        plugins = readdirSync(marketDir, { withFileTypes: true })
      } catch {
        continue
      }
      for (const plugin of plugins) {
        if (!plugin.isDirectory() || plugin.name.startsWith('.')) continue
        const pluginDir = join(marketDir, plugin.name)
        let versions = []
        try {
          versions = readdirSync(pluginDir, { withFileTypes: true })
            .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
            .map((d) => d.name)
            .sort()
        } catch {
          versions = []
        }
        const version = versions.length > 0 ? versions[versions.length - 1] : null
        const key = `${market.name}/${plugin.name}`
        if (seen.has(key)) continue
        seen.add(key)
        found.push({
          name: plugin.name,
          version,
          enabled: true,
          source: market.name,
        })
      }
    }
    return found.sort((a, b) => a.name.localeCompare(b.name))
  }

  /** Parse `grok inspect --json` output into `{ plugins, mcp, skills }`. */
  function parseGrokInspect(text) {
    let parsed
    try {
      parsed = JSON.parse(cleanOutput(text ?? '').trim())
    } catch {
      return null
    }
    if (parsed === null || typeof parsed !== 'object') return null
    const rawPlugins = Array.isArray(parsed.plugins) ? parsed.plugins : []
    const plugins = parsePluginInventory(JSON.stringify(rawPlugins))
    const rawMcp = parsed.mcp_servers ?? parsed.mcpServers ?? parsed.mcps ?? parsed.mcp ?? []
    const mcp = Array.isArray(rawMcp)
      ? parseMcpInventory(JSON.stringify(rawMcp))
      : (rawMcp !== null && typeof rawMcp === 'object'
        ? Object.entries(rawMcp).map(([name, val]) => ({
          name,
          enabled: typeof val?.enabled === 'boolean' ? val.enabled : null,
          transport: typeof val?.transport === 'string' ? val.transport : (val?.url ? 'http' : (val?.command ? 'stdio' : null)),
        }))
        : [])
    const rawSkills = Array.isArray(parsed.skills) ? parsed.skills : []
    const skills = []
    for (const item of rawSkills) {
      if (typeof item === 'string' && item.trim() !== '') {
        skills.push({ id: item.trim(), name: item.trim(), description: null, builtin: false })
      } else if (item !== null && typeof item === 'object') {
        const name = item.name ?? item.id ?? item.slug
        if (typeof name !== 'string' || name.trim() === '') continue
        skills.push({
          id: String(item.id ?? name).trim(),
          name: name.trim(),
          description: typeof item.description === 'string' ? item.description : null,
          builtin: item.builtin === true || item.scope === 'builtin' || item.source === 'builtin',
        })
      }
    }
    return { plugins, mcp, skills }
  }

  /** Read one vendor CLI's own plugin / MCP / skill inventory. */
  function scanSkills(rootHome, providerId = 'antigravity') {
    if (providerId === 'codex') {
      return scanSkillRoots([
        { dir: join(rootHome, '.codex', 'skills'), builtin: false },
        { dir: join(rootHome, '.agents', 'skills'), builtin: false },
        { dir: join(rootHome, '.codex', 'skills', '.system'), builtin: true },
      ])
    }
    if (providerId === 'claude') {
      return scanSkillRoots([
        { dir: join(rootHome, '.claude', 'skills'), builtin: false },
        { dir: join(rootHome, '.agents', 'skills'), builtin: false },
      ])
    }
    if (providerId === 'grok') {
      return scanSkillRoots([
        { dir: join(rootHome, '.grok', 'skills'), builtin: false },
        { dir: join(rootHome, '.agents', 'skills'), builtin: false },
      ])
    }
    return scanSkillRoots([
      { dir: join(rootHome, '.gemini', 'config', 'skills'), builtin: false },
      { dir: join(rootHome, '.gemini', 'skills'), builtin: false },
      { dir: join(rootHome, '.gemini', 'antigravity', 'skills'), builtin: false },
      { dir: join(rootHome, '.agents', 'skills'), builtin: false },
      { dir: join(rootHome, '.gemini', 'antigravity-cli', 'builtin', 'skills'), builtin: true },
      { dir: join(rootHome, '.gemini', 'antigravity-cli', 'builtin', 'contrib', 'skills'), builtin: true },
      { dir: join(rootHome, '.gemini', 'antigravity', 'builtin', 'skills'), builtin: true },
      { dir: join(rootHome, '.gemini', 'antigravity', 'builtin', 'contrib', 'skills'), builtin: true },
    ])
  }

  /**
   * Resolve symlinked skill directories inside a WSL distro via POSIX sh.
   * Windows 9P (`\\wsl.localhost\...`) cannot traverse Linux relative symlinks
   * (such as `.agents -> GameLogic/.agents`), so resolving `readlink -f` inside
   * WSL gives both the exact Linux directory for the CLI and a real UNC file
   * path that Windows Node.js and DSH's file preview can read directly.
   */
  const WSL_SKILL_SCAN_SH = `
scan_root() {
  _rank="$1"
  _src="$2"
  _root="$3"
  [ -d "$_root" ] || return 0
  for _entry in "$_root"/*; do
    [ -e "$_entry" ] || continue
    _base="$(basename "$_entry")"
    case "$_base" in .*) continue ;; esac
    _file="$_entry/SKILL.md"
    [ -f "$_file" ] || continue
    _real_file="$(readlink -f "$_file" 2>/dev/null || printf '%s' "$_file")"
    _real_dir="$(dirname "$_real_file")"
    printf '%s\\t%s\\t%s\\t%s\\t%s\\n' "$_rank" "$_src" "$_base" "$_real_file" "$_real_dir"
  done
}

_cwd="$1"
_top=""
if [ -n "$_cwd" ] && [ -d "$_cwd" ]; then
  if command -v git >/dev/null 2>&1; then
    _top="$(git -C "$_cwd" rev-parse --show-toplevel 2>/dev/null || true)"
  fi
  scan_root 115 project-dsh-wsl "$_cwd/.dsh/skills"
  scan_root 215 project-agents-wsl "$_cwd/.agents/skills"
  scan_root 220 project-codex "$_cwd/.codex/skills"
  scan_root 225 project-claude "$_cwd/.claude/skills"
  scan_root 230 project-antigravity "$_cwd/.gemini/skills"
  scan_root 235 project-grok "$_cwd/.grok/skills"
  if [ -n "$_top" ] && [ "$_top" != "$_cwd" ]; then
    scan_root 116 project-dsh-wsl "$_top/.dsh/skills"
    scan_root 216 project-agents-wsl "$_top/.agents/skills"
    scan_root 221 project-codex "$_top/.codex/skills"
    scan_root 226 project-claude "$_top/.claude/skills"
    scan_root 231 project-antigravity "$_top/.gemini/skills"
    scan_root 236 project-grok "$_top/.grok/skills"
  fi
fi

if [ -n "$HOME" ] && [ -d "$HOME" ]; then
  scan_root 415 user-dsh-wsl "$HOME/.dsh/skills"
  scan_root 515 user-agents-wsl "$HOME/.agents/skills"
  scan_root 520 user-codex "$HOME/.codex/skills"
  scan_root 525 user-claude "$HOME/.claude/skills"
  scan_root 530 user-antigravity "$HOME/.gemini/config/skills"
  scan_root 531 user-antigravity "$HOME/.gemini/skills"
  scan_root 532 user-antigravity "$HOME/.gemini/antigravity/skills"
  scan_root 535 user-grok "$HOME/.grok/skills"
fi
`

  const SKILL_PROVIDER_NAME = 'dsh-workbench-cli-bridge'

  /** Walk upward from `cwd` to locate the enclosing git repository root, if any. */
  function findGitRootLocal(cwd) {
    if (typeof cwd !== 'string' || cwd.trim() === '') return null
    let cur = cwd
    for (let depth = 0; depth < 20; depth += 1) {
      try {
        if (existsSync(join(cur, '.git'))) return cur
      } catch {
        break
      }
      const parent = dirname(cur)
      if (parent === cur) break
      cur = parent
    }
    return null
  }

  /** Build one validated DSH SkillCandidate from an on-disk `SKILL.md` file. */
  function buildSkillCandidate({ entryName, hostPath, resourceDir, source, rank, distro = null, linuxFile = null }) {
    let text
    try {
      text = readFileSync(hostPath, 'utf8')
    } catch {
      return null
    }
    const doc = parseSkillDocument(text)
    const name = normalizeSkillName(doc.name || entryName)
    if (name === null) return null
    const description = doc.description && doc.description.trim() !== ''
      ? doc.description.trim()
      : `Skill ${name}`
    return {
      name,
      path: hostPath,
      description,
      ...(doc.whenToUse !== undefined ? { whenToUse: doc.whenToUse } : {}),
      invocation: doc.invocation,
      source,
      provider: SKILL_PROVIDER_NAME,
      resourceBase: { kind: 'directory', path: resourceDir },
      rank,
      locator: { hostPath, resourceDir, distro, linuxFile, entryName, name },
    }
  }

  /** Discover CLI and project skills for a WSL UNC workspace via WSL-side symlink resolution. */
  async function discoverWslSkillCandidates(distro, linuxCwd) {
    const run = await services.wslEnv.runWslCapture(['-d', distro, '--', 'sh', '-s', '--', linuxCwd ?? ''], 8_000, WSL_SKILL_SCAN_SH)
    if (!run.ok || typeof run.out !== 'string') return []
    const byName = new Map()
    for (const rawLine of run.out.split(/\r?\n/)) {
      const line = rawLine.trim()
      if (line === '') continue
      const parts = line.split('\t')
      if (parts.length < 5) continue
      const rank = Number.parseInt(parts[0], 10)
      const source = parts[1]
      const entryName = parts[2]
      const realLinuxFile = parts[3]
      const realLinuxDir = parts[4]
      if (!Number.isFinite(rank) || !realLinuxFile.startsWith('/')) continue
      const hostPath = toWslUncPath(distro, realLinuxFile)
      if (hostPath === null) continue
      const candidate = buildSkillCandidate({
        entryName,
        hostPath,
        resourceDir: realLinuxDir,
        source,
        rank,
        distro,
        linuxFile: realLinuxFile,
      })
      if (candidate === null) continue
      const prev = byName.get(candidate.name)
      if (prev === undefined || candidate.rank < prev.rank) {
        byName.set(candidate.name, candidate)
      }
    }
    return [...byName.values()]
  }

  /** Discover CLI and project skills on the local Host filesystem (Windows or native Linux/macOS). */
  function discoverLocalSkillCandidates(cwd) {
    const roots = []
    if (typeof cwd === 'string' && cwd.trim() !== '') {
      const addProject = (base, offset) => {
        roots.push(
          { dir: join(base, '.codex', 'skills'), source: 'project-codex', rank: 220 + offset },
          { dir: join(base, '.claude', 'skills'), source: 'project-claude', rank: 225 + offset },
          { dir: join(base, '.gemini', 'skills'), source: 'project-antigravity', rank: 230 + offset },
          { dir: join(base, '.grok', 'skills'), source: 'project-grok', rank: 235 + offset },
        )
      }
      addProject(cwd, 0)
      const gitRoot = findGitRootLocal(cwd)
      if (gitRoot !== null && gitRoot.toLowerCase() !== cwd.toLowerCase()) {
        addProject(gitRoot, 1)
      }
    }
    const home = homedir()
    if (typeof home === 'string' && home !== '') {
      roots.push(
        { dir: join(home, '.codex', 'skills'), source: 'user-codex', rank: 520 },
        { dir: join(home, '.claude', 'skills'), source: 'user-claude', rank: 525 },
        { dir: join(home, '.gemini', 'config', 'skills'), source: 'user-antigravity', rank: 530 },
        { dir: join(home, '.gemini', 'skills'), source: 'user-antigravity', rank: 531 },
        { dir: join(home, '.gemini', 'antigravity', 'skills'), source: 'user-antigravity', rank: 532 },
        { dir: join(home, '.grok', 'skills'), source: 'user-grok', rank: 535 },
      )
    }

    const byName = new Map()
    for (const root of roots) {
      let entries
      try {
        entries = readdirSync(root.dir, { withFileTypes: true })
      } catch {
        continue
      }
      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue
        const entryDir = join(root.dir, entry.name)
        if (!entry.isDirectory()) {
          if (!entry.isSymbolicLink()) continue
          try {
            if (!statSync(entryDir).isDirectory()) continue
          } catch {
            continue
          }
        }
        const hostPath = join(entryDir, 'SKILL.md')
        const candidate = buildSkillCandidate({
          entryName: entry.name,
          hostPath,
          resourceDir: entryDir,
          source: root.source,
          rank: root.rank,
        })
        if (candidate === null) continue
        const prev = byName.get(candidate.name)
        if (prev === undefined || candidate.rank < prev.rank) {
          byName.set(candidate.name, candidate)
        }
      }
    }
    return [...byName.values()]
  }

  async function readExtensions(route, distro) {
    const target = resolveRoute(route)
    const provider = target?.provider ?? providers.find((p) => p.route === route || p.id === route)
    if (provider === undefined) return { ok: false, error: `Unknown provider "${String(route)}".` }
    if (provider.extensions !== true) {
      return { ok: false, error: `${provider.name} does not expose an extensions inventory.` }
    }

    let binPath = null
    let rootHome = null
    const execExt = (args, timeout = 12_000) => (
      distro !== null
        ? services.wslEnv.runWslCapture(['-d', distro, '--', binPath, ...args], timeout)
        : services.detection.runCapture(binPath, args, timeout, provider)
    )

    if (distro !== null) {
      let cached = wslProbeCache.get(distro)
      if (cached === undefined) cached = await services.wslEnv.probeWslDistro(distro).catch(() => null)
      binPath = cached?.providers?.[provider.id]?.binPath ?? null
      rootHome = cached?.home ? toWslUncPath(distro, cached.home) : null
    } else {
      binPath = quickDetect(provider).binPath
      rootHome = homedir()
    }

    if (binPath === null) {
      return { ok: true, env: distro, extensions: { plugins: [], mcp: [], skills: [], missing: true } }
    }

    if (provider.id === 'claude') {
      return {
        ok: true,
        env: distro,
        extensions: {
          plugins: [],
          mcp: [],
          skills: rootHome === null ? [] : scanSkills(rootHome, 'claude'),
          missing: false,
        },
      }
    }

    if (provider.id === 'codex') {
      const mcpRun = await execExt(['mcp', 'list', '--json'], 12_000)
      return {
        ok: true,
        env: distro,
        extensions: {
          plugins: rootHome === null ? [] : scanCodexPlugins(rootHome),
          mcp: mcpRun.ok ? parseMcpInventory(mcpRun.out) : [],
          skills: rootHome === null ? [] : scanSkills(rootHome, 'codex'),
          missing: false,
        },
      }
    }

    if (provider.id === 'grok') {
      const inspectRun = await execExt(['--no-auto-update', 'inspect', '--json'], 12_000)
      const inspected = inspectRun.ok ? parseGrokInspect(inspectRun.out) : null
      let plugins = inspected?.plugins ?? []
      let mcp = inspected?.mcp ?? []
      let skills = inspected?.skills ?? []
      if (inspected === null) {
        const [pluginsRun, mcpRun] = await Promise.all([
          execExt(['--no-auto-update', 'plugin', 'list', '--json'], 12_000),
          execExt(['--no-auto-update', 'mcp', 'list', '--json'], 12_000),
        ])
        if (pluginsRun.ok) plugins = parsePluginInventory(pluginsRun.out)
        if (mcpRun.ok) mcp = parseMcpInventory(mcpRun.out)
      }
      if (skills.length === 0 && rootHome !== null) {
        skills = scanSkills(rootHome, 'grok')
      }
      return {
        ok: true,
        env: distro,
        extensions: { plugins, mcp, skills, missing: false },
      }
    }

    const [pluginsRun, mcpRun] = await Promise.all([
      execExt(['plugin', 'list', '--json'], 15_000),
      execExt(['mcp', 'list'], 10_000),
    ])
    return {
      ok: true,
      env: distro,
      extensions: {
        plugins: pluginsRun.ok ? parsePluginInventory(pluginsRun.out) : [],
        mcp: mcpRun.ok ? parseMcpInventory(mcpRun.out) : [],
        skills: rootHome === null ? [] : scanSkills(rootHome, 'antigravity'),
        missing: false,
      },
    }
  }


  let invalidateSkillCatalog = null
  if (cfg.exposeSkills !== false) {
    ctx.effect(() => {
      let detach = null
      const attach = () => {
        if (detach !== null) return
        const skillsService = ctx.get('skills')
        if (skillsService === undefined || typeof skillsService.registerProvider !== 'function') return
        try {
          detach = skillsService.registerProvider((control) => {
            invalidateSkillCatalog = () => {
              try { control.invalidate() } catch { /* disposed */ }
            }
            return {
              name: SKILL_PROVIDER_NAME,
              async list(options) {
                options?.signal?.throwIfAborted?.()
                const cwd = typeof options?.cwd === 'string' && options.cwd.trim() !== '' ? options.cwd.trim() : undefined
                if (process.platform === 'win32' && cwd !== undefined) {
                  const unc = parseWslUncPath(cwd)
                  if (unc !== null) {
                    const candidates = await discoverWslSkillCandidates(unc.distro, unc.linuxPath)
                    options?.signal?.throwIfAborted?.()
                    return candidates
                  }
                }
                return discoverLocalSkillCandidates(cwd)
              },
              async get(candidate, options) {
                options?.signal?.throwIfAborted?.()
                const locator = candidate?.locator
                if (locator === null || typeof locator !== 'object' || typeof locator.hostPath !== 'string') {
                  return undefined
                }
                let text = null
                try {
                  text = readFileSync(locator.hostPath, 'utf8')
                } catch {
                  if (typeof locator.distro === 'string' && typeof locator.linuxFile === 'string') {
                    const cat = await services.wslEnv.runWslCapture(['-d', locator.distro, '--', 'cat', locator.linuxFile], 6_000)
                    if (cat.ok && typeof cat.out === 'string') text = cat.out
                  }
                }
                if (text === null) return undefined
                options?.signal?.throwIfAborted?.()
                const doc = parseSkillDocument(text)
                const name = normalizeSkillName(doc.name || locator.entryName || candidate.name) ?? candidate.name
                const description = doc.description && doc.description.trim() !== ''
                  ? doc.description.trim()
                  : candidate.description
                return {
                  name,
                  path: locator.hostPath,
                  description,
                  ...(doc.whenToUse !== undefined ? { whenToUse: doc.whenToUse } : {}),
                  invocation: doc.invocation,
                  source: candidate.source,
                  provider: SKILL_PROVIDER_NAME,
                  ...(candidate.resourceBase !== undefined ? { resourceBase: candidate.resourceBase } : {}),
                  content: doc.content,
                }
              },
            }
          })
        } catch (error) {
          ctx.logger?.warn?.(`dsh-workbench-cli-bridge: skill provider registration failed: ${error instanceof Error ? error.message : String(error)}`)
        }
      }

      const onService = (name) => {
        if (name === 'skills') attach()
      }

      attach()
      const off = ctx.on('internal/service', onService)
      return () => {
        off()
        invalidateSkillCatalog = null
        if (detach !== null) {
          try { detach() } catch { /* already gone */ }
          detach = null
        }
      }
    }, 'dsh-workbench: skill provider')
  }

  return {
    readExtensions,
    invalidateSkillCatalog: () => invalidateSkillCatalog?.(),
  }
}
