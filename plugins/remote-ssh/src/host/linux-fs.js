import { mkdirSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { runSsh } from './ssh-exec.js'

/** Native Linux filesystem directory listing used directly inside the Remote SSH Guest Host. */
export function listLocalLinuxDir(rawPath, showHidden = false) {
  const home = homedir()
  const raw = typeof rawPath === 'string' ? rawPath.trim() : ''
  let target
  if (raw === '' || raw === '~') target = home
  else if (raw.startsWith('~/')) target = join(home, raw.slice(2))
  else target = raw
  target = resolve(target)

  let st
  try {
    st = statSync(target)
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : `Not accessible: ${target}`, home }
  }
  if (!st.isDirectory()) {
    return { ok: false, error: `Not a directory: ${target}`, home }
  }

  let dirEntries
  try {
    dirEntries = readdirSync(target, { withFileTypes: true })
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error), home }
  }

  const entries = []
  let truncated = false
  for (const dirent of dirEntries) {
    const name = dirent.name
    if (!showHidden && name.startsWith('.')) continue
    const full = join(target, name)
    let isDir = dirent.isDirectory()
    const isSymlink = dirent.isSymbolicLink()
    if (!isDir && isSymlink) {
      try {
        isDir = statSync(full).isDirectory()
      } catch {
        continue
      }
    }
    if (!isDir) continue
    entries.push({
      name,
      path: full,
      isSymlink,
      hidden: name.startsWith('.'),
    })
    if (entries.length >= 500) {
      truncated = true
      break
    }
  }

  entries.sort((a, b) => Number(a.hidden) - Number(b.hidden) || a.name.toLowerCase().localeCompare(b.name.toLowerCase()))
  const parent = target === '/' ? null : dirname(target)
  return {
    ok: true,
    path: target,
    parent,
    home,
    truncated,
    entries,
  }
}

/** Native Linux folder creation used directly inside the Remote SSH Guest Host. */
export function createLocalLinuxDir(parentPath, folderName) {
  const cleanName = String(folderName ?? '').trim()
  if (cleanName === '' || cleanName === '.' || cleanName === '..' || /[/\\\0]/.test(cleanName)) {
    throw new Error('Invalid folder name.')
  }
  const home = homedir()
  const rawBase = typeof parentPath === 'string' ? parentPath.trim() : ''
  const base = rawBase === '' || rawBase === '~'
    ? home
    : (rawBase.startsWith('~/') ? join(home, rawBase.slice(2)) : rawBase)
  const target = resolve(base, cleanName)
  mkdirSync(target, { recursive: true })
  let canonical = target
  try {
    canonical = realpathSync(target)
  } catch {
    /* keep resolved target */
  }
  return { path: canonical }
}

function shellQuote(value) {
  return `'${String(value ?? '').replace(/'/g, `'\\''`)}'`
}

export function createRemoteFs({ assertValidHost, callGuest, isHostRunning, getSshExecOptions }) {
  /** Browse subdirectories on a remote SSH host — prefers running Guest Host HTTP over SSH shell. */
  async function listRemoteDir(hostId, rawPath, showHidden = false) {
    const hostSpec = await assertValidHost(hostId)
    const targetArg = typeof rawPath === 'string' && rawPath.trim() !== '' ? rawPath.trim() : '~'

    if (typeof isHostRunning === 'function' && isHostRunning(hostSpec.id) && typeof callGuest === 'function') {
      const remote = await callGuest(hostSpec.id, {
        action: 'guest-list-dir',
        path: targetArg,
        showHidden: showHidden === true,
      }, 10_000)
      if (remote.ok && remote.body !== null && typeof remote.body === 'object') {
        if (remote.body.ok === true) {
          return {
            ok: true,
            hostId: hostSpec.id,
            path: remote.body.path,
            parent: remote.body.parent ?? null,
            home: remote.body.home ?? '~',
            truncated: remote.body.truncated === true,
            entries: Array.isArray(remote.body.entries) ? remote.body.entries : [],
            viaGuestHost: true,
          }
        }
        return { ok: false, error: remote.body.error || 'Directory not accessible', home: remote.body.home }
      }
    }

    const sshOpts = typeof getSshExecOptions === 'function' ? getSshExecOptions() : {}
    const shScript = `
raw=${shellQuote(targetArg)}
show_hidden=${showHidden ? '1' : '0'}
if command -v python3 >/dev/null 2>&1; then
  python3 - "$raw" "$show_hidden" <<'PYEOF'
import os, json, sys
raw = sys.argv[1]
show_hidden = sys.argv[2] == '1'
home = os.path.expanduser('~')
if raw == '~' or raw == '':
    target = home
elif raw.startswith('~/'):
    target = os.path.join(home, raw[2:])
else:
    target = raw
target = os.path.abspath(target)
if not os.path.isdir(target):
    print(json.dumps({"ok": False, "error": f"Not a directory: {target}", "home": home}))
    sys.exit(0)
entries = []
truncated = False
try:
    with os.scandir(target) as it:
        for entry in it:
            name = entry.name
            if not show_hidden and name.startswith('.'):
                continue
            try:
                is_dir = entry.is_dir(follow_symlinks=True)
                is_link = entry.is_symlink()
            except OSError:
                continue
            if not is_dir:
                continue
            entries.append({
                "name": name,
                "path": os.path.join(target, name),
                "isSymlink": is_link,
                "hidden": name.startswith('.'),
            })
            if len(entries) >= 500:
                truncated = True
                break
except OSError as e:
    print(json.dumps({"ok": False, "error": str(e), "home": home}))
    sys.exit(0)
entries.sort(key=lambda item: (item["hidden"], item["name"].lower()))
parent = os.path.dirname(target) if target != '/' else None
print(json.dumps({
    "ok": True,
    "path": target,
    "parent": parent,
    "home": home,
    "truncated": truncated,
    "entries": entries,
}))
PYEOF
  exit 0
fi
if [ -z "$raw" ] || [ "$raw" = "~" ]; then
  target="$HOME"
elif [ "\${raw#~/}" != "$raw" ]; then
  target="$HOME/\${raw#~/}"
else
  target="$raw"
fi
cd "$target" 2>/dev/null || { echo "ERR:Not a directory: $target"; exit 0; }
target=$(pwd -P)
parent=$(dirname "$target")
[ "$target" = "/" ] && parent=""
printf "PATH=%s\\nPARENT=%s\\nHOME=%s\\n" "$target" "$parent" "$HOME"
for entry in "$target"/* "$target"/.[!.]* "$target"/..?*; do
  [ -e "$entry" ] || continue
  [ -d "$entry" ] || continue
  base=$(basename "$entry")
  case "$base" in
    .*) [ "$show_hidden" = "1" ] || continue ;;
  esac
  link=0
  [ -L "$entry" ] && link=1
  printf "DIR=%s\\t%s\\n" "$link" "$base"
done
`

    const res = await runSsh(hostSpec, 'sh -s', { ...sshOpts, timeoutMs: 15_000, stdinText: shScript })
    if (!res.ok) return { ok: false, error: res.err || 'Failed to list remote directory.' }
    const trimmed = res.out.trim()
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (parsed.ok) {
          return {
            ok: true,
            hostId: hostSpec.id,
            path: parsed.path,
            parent: parsed.parent,
            home: parsed.home,
            truncated: parsed.truncated === true,
            entries: parsed.entries,
            viaGuestHost: false,
          }
        }
        return { ok: false, error: parsed.error || 'Directory not accessible', home: parsed.home }
      } catch {
        /* fall through to line parser */
      }
    }

    const lines = res.out.split('\n')
    if (lines[0]?.startsWith('ERR:')) return { ok: false, error: lines[0].slice(4) }
    let curPath = targetArg
    let parent = null
    let home = '/'
    const entries = []
    for (const line of lines) {
      if (line.startsWith('PATH=')) curPath = line.slice(5)
      else if (line.startsWith('PARENT=')) parent = line.slice(7) || null
      else if (line.startsWith('HOME=')) home = line.slice(5)
      else if (line.startsWith('DIR=')) {
        const tab = line.indexOf('\t')
        if (tab > 4) {
          const isSymlink = line.slice(4, tab) === '1'
          const name = line.slice(tab + 1)
          const full = curPath === '/' ? `/${name}` : `${curPath}/${name}`
          entries.push({ name, path: full, isSymlink, hidden: name.startsWith('.') })
        }
      }
    }
    entries.sort((a, b) => Number(a.hidden) - Number(b.hidden) || a.name.toLowerCase().localeCompare(b.name.toLowerCase()))
    return {
      ok: true,
      hostId: hostSpec.id,
      path: curPath,
      parent,
      home,
      truncated: false,
      entries,
      viaGuestHost: false,
    }
  }

  /** Create a new folder on a remote SSH host — prefers running Guest Host HTTP over SSH shell. */
  async function createRemoteDir(hostId, parentPath, folderName) {
    const hostSpec = await assertValidHost(hostId)
    const cleanName = String(folderName ?? '').trim()
    if (cleanName === '' || cleanName === '.' || cleanName === '..' || /[/\\\0]/.test(cleanName)) {
      throw new Error('Invalid folder name.')
    }
    const base = typeof parentPath === 'string' && parentPath.trim() !== '' ? parentPath.trim() : '~'

    if (typeof isHostRunning === 'function' && isHostRunning(hostSpec.id) && typeof callGuest === 'function') {
      const remote = await callGuest(hostSpec.id, {
        action: 'guest-mkdir',
        parentPath: base,
        name: cleanName,
      }, 10_000)
      if (remote.ok && remote.body?.ok === true && typeof remote.body.path === 'string') {
        return { path: remote.body.path, viaGuestHost: true }
      }
    }

    const sshOpts = typeof getSshExecOptions === 'function' ? getSshExecOptions() : {}
    const sh = `base=${shellQuote(base)}; name=${shellQuote(cleanName)}; [ "$base" = "~" ] && base="$HOME"; target="\${base%/}/$name"; mkdir -p -- "$target" && cd "$target" && pwd -P`
    const res = await runSsh(hostSpec, 'sh -s', { ...sshOpts, timeoutMs: 12_000, stdinText: sh })
    if (!res.ok) throw new Error(res.err || 'Failed to create remote directory.')
    const createdPath = res.out.trim().split('\n').pop() ?? `${base.replace(/\/+$/, '')}/${cleanName}`
    return { path: createdPath, viaGuestHost: false }
  }

  return { listRemoteDir, createRemoteDir }
}
