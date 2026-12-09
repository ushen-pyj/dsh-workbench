import { parseWslUncPath } from '../../../../shared/wsl.js'

/**
 * Per-workspace WSL execution routing:
 * Windows workspaces stay natively on Windows; WSL workspaces
 * (`\\wsl.localhost\<distro>\...`) route their shell tool calls, interactive
 * terminals, and runtime prompt context into that exact WSL distro.
 */
export function registerWslWorkspaceRouting(ctx, { isWindowsController }) {
  /** Route `ctx.shell.execute` into WSL bash whenever `spec.workdir` is a WSL UNC path. */
  ctx.effect(() => {
    if (!isWindowsController) return undefined
    let patchedShell = null
    let originalExecute = null

    const attachShell = () => {
      const shell = ctx.get('shell')
      if (shell === undefined || typeof shell.execute !== 'function' || typeof shell.executeArgv !== 'function') {
        if (patchedShell !== null && originalExecute !== null) {
          patchedShell.execute = originalExecute
          patchedShell = null
          originalExecute = null
        }
        return
      }
      if (patchedShell === shell) return
      if (patchedShell !== null && originalExecute !== null) {
        patchedShell.execute = originalExecute
      }
      patchedShell = shell
      originalExecute = shell.execute
      shell.execute = async function wslAwareExecute(spec) {
        const unc = parseWslUncPath(spec?.workdir)
        if (unc === null) {
          return originalExecute.call(this, spec)
        }
        const rawCmd = String(spec?.command ?? '').replace(/\r\n/g, '\n')
        const wslSpec = {
          ...spec,
          workdir: process.cwd(),
          env: { ...(spec?.env ?? {}), WSL_UTF8: '1' },
        }
        const argv = [
          'wsl.exe',
          '-d',
          unc.distro,
          '--cd',
          unc.linuxPath,
          '--',
          'bash',
          '-lc',
          rawCmd,
        ]
        const ex = await this.executeArgv(wslSpec, argv)
        const mode = spec?.sandboxPolicy?.mode ?? 'danger-full-access'
        if (typeof ex?.result === 'function') {
          const baseResult = ex.result.bind(ex)
          let decorated
          ex.result = () => {
            decorated ??= baseResult().then((result) => ({
              ...result,
              sandbox: result?.sandbox ?? { mode, denied: false },
            }))
            return decorated
          }
        }
        return ex
      }
    }

    attachShell()
    const off = ctx.on('internal/service', (name) => {
      if (name === 'shell') attachShell()
    })
    return () => {
      off()
      if (patchedShell !== null && originalExecute !== null) {
        try { patchedShell.execute = originalExecute } catch { /* ignore */ }
      }
      patchedShell = null
      originalExecute = null
    }
  }, 'dsh-workbench-wsl-bridge: shell routing')

  /** Route `ctx.subprocess.spawnTerminal` into WSL interactive shell for WSL workspaces. */
  ctx.effect(() => {
    if (!isWindowsController) return undefined
    let patchedSubprocess = null
    let originalSpawnTerminal = null

    const attachSubprocess = () => {
      const subprocess = ctx.get('subprocess')
      if (subprocess === undefined || typeof subprocess.spawnTerminal !== 'function') {
        if (patchedSubprocess !== null && originalSpawnTerminal !== null) {
          patchedSubprocess.spawnTerminal = originalSpawnTerminal
          patchedSubprocess = null
          originalSpawnTerminal = null
        }
        return
      }
      if (patchedSubprocess === subprocess) return
      if (patchedSubprocess !== null && originalSpawnTerminal !== null) {
        patchedSubprocess.spawnTerminal = originalSpawnTerminal
      }
      patchedSubprocess = subprocess
      originalSpawnTerminal = subprocess.spawnTerminal
      subprocess.spawnTerminal = function wslAwareSpawnTerminal(spec) {
        const unc = parseWslUncPath(spec?.cwd)
        if (unc === null) {
          return originalSpawnTerminal.call(this, spec)
        }
        return originalSpawnTerminal.call(this, {
          ...spec,
          argv: ['wsl.exe', '-d', unc.distro, '--cd', unc.linuxPath],
          cwd: process.cwd(),
          env: { ...(spec?.env ?? {}), WSL_UTF8: '1' },
        })
      }
    }

    attachSubprocess()
    const off = ctx.on('internal/service', (name) => {
      if (name === 'subprocess') attachSubprocess()
    })
    return () => {
      off()
      if (patchedSubprocess !== null && originalSpawnTerminal !== null) {
        try { patchedSubprocess.spawnTerminal = originalSpawnTerminal } catch { /* ignore */ }
      }
      patchedSubprocess = null
      originalSpawnTerminal = null
    }
  }, 'dsh-workbench-wsl-bridge: terminal routing')

  /** Inject per-session WSL environment context into `ctx.systemPrompt` only for WSL workspaces. */
  ctx.effect(() => {
    if (!isWindowsController) return undefined
    let disposeContext = null

    const attachSystemPrompt = () => {
      const systemPrompt = ctx.get('systemPrompt')
      if (systemPrompt === undefined || typeof systemPrompt.context !== 'function') {
        if (disposeContext !== null) {
          try { disposeContext() } catch { /* ignore */ }
          disposeContext = null
        }
        return
      }
      if (disposeContext !== null) return
      try {
        disposeContext = systemPrompt.context({
          name: 'dsh-workbench:wsl-workspace',
          order: 105,
          required: true,
          interpolate: false,
          text: (promptCtx) => {
            try {
              const session = promptCtx?.agent?.session
              const wd = ctx.get('workingDirectory')
              const cwd = (session !== undefined && typeof wd?.get === 'function' ? wd.get(session) : null)
                ?? session?.header?.cwd
                ?? null
              const unc = parseWslUncPath(cwd)
              if (unc === null) return ''
              return [
                `WSL Workspace Environment: This session's workspace is inside WSL distribution "${unc.distro}" at Linux path "${unc.linuxPath}" (Windows UNC path: "${cwd}").`,
                `Shell tool commands and interactive terminals for this workspace automatically execute natively inside WSL "${unc.distro}" with Linux bash at "${unc.linuxPath}" (not Windows PowerShell).`,
                `Use Linux bash syntax and Linux paths (e.g. "${unc.linuxPath}") in shell commands.`,
              ].join(' ')
            } catch {
              return ''
            }
          },
        })
      } catch {
        disposeContext = null
      }
    }

    attachSystemPrompt()
    const off = ctx.on('internal/service', (name) => {
      if (name === 'systemPrompt') attachSystemPrompt()
    })
    return () => {
      off()
      if (disposeContext !== null) {
        try { disposeContext() } catch { /* ignore */ }
        disposeContext = null
      }
    }
  }, 'dsh-workbench-wsl-bridge: system prompt context')
}
