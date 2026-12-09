import { toWslUncPath } from '../../../../shared/wsl.js'
import { runWsl } from './wsl-exec.js'

export function createLinuxFs({ assertValidDistro, listDistros }) {
  /** Wake a stopped WSL distro before accessing its 9P UNC path. */
  async function wakeDistro(distro) {
    await assertValidDistro(distro)
    const res = await runWsl(['-d', distro, '--', 'true'], { timeoutMs: 20_000 })
    if (!res.ok) throw new Error(res.err || `Failed to start WSL distro "${distro}".`)
    await listDistros()
    return true
  }

  /** Browse subdirectories inside a WSL distro safely via positional argv. */
  async function listLinuxDir(distro, rawPath, showHidden = false) {
    await assertValidDistro(distro)
    const targetArg = typeof rawPath === 'string' && rawPath.trim() !== '' ? rawPath.trim() : '~'
    const pyScript = `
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
`
    const shFallback = `
raw="$1"
show_hidden="$2"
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
    let res = await runWsl(['-d', distro, '--', 'python3', '-', targetArg, showHidden ? '1' : '0'], { timeoutMs: 12_000, stdinText: pyScript })
    if (res.ok && res.out.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(res.out.trim())
        if (parsed.ok) {
          return {
            ok: true,
            distro,
            path: parsed.path,
            parent: parsed.parent,
            home: parsed.home,
            truncated: parsed.truncated === true,
            entries: parsed.entries,
            uncPath: toWslUncPath(distro, parsed.path),
          }
        }
        return { ok: false, error: parsed.error || 'Directory not accessible', home: parsed.home }
      } catch {
        /* fall through to POSIX sh */
      }
    }

    res = await runWsl(['-d', distro, '--', 'sh', '-s', '--', targetArg, showHidden ? '1' : '0'], { timeoutMs: 12_000, stdinText: shFallback })
    if (!res.ok) return { ok: false, error: res.err || 'Failed to list directory.' }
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
      distro,
      path: curPath,
      parent,
      home,
      truncated: false,
      entries,
      uncPath: toWslUncPath(distro, curPath),
    }
  }

  /** Create a new folder inside a WSL distro. */
  async function createLinuxDir(distro, parentPath, folderName) {
    await assertValidDistro(distro)
    const cleanName = String(folderName ?? '').trim()
    if (cleanName === '' || cleanName === '.' || cleanName === '..' || /[/\\\0]/.test(cleanName)) {
      throw new Error('Invalid folder name.')
    }
    const base = typeof parentPath === 'string' && parentPath.trim() !== '' ? parentPath.trim() : '~'
    const sh = 'base="$1"; name="$2"; [ "$base" = "~" ] && base="$HOME"; target="${base%/}/$name"; mkdir -p -- "$target" && cd "$target" && pwd -P'
    const res = await runWsl(['-d', distro, '--', 'sh', '-s', '--', base, cleanName], { timeoutMs: 10_000, stdinText: sh })
    if (!res.ok) throw new Error(res.err || 'Failed to create directory.')
    const createdPath = res.out.trim().split('\n').pop() ?? `${base.replace(/\/+$/, '')}/${cleanName}`
    return { path: createdPath, uncPath: toWslUncPath(distro, createdPath) }
  }

  return { wakeDistro, listLinuxDir, createLinuxDir }
}
