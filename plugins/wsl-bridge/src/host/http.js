import { createRequestAllowed, jsonResponse, readBody } from '../../../../shared/http.js'
import { toWslUncPath } from '../../../../shared/wsl.js'
import { ROUTE_PATH, writeState } from './state.js'

export function registerHttpRoute(ctx, {
  nonce,
  guestToken,
  isGuest,
  isWindowsController,
  guestDistro,
  state,
  hostManager,
  linuxFs,
}) {
  const requestAllowed = createRequestAllowed({
    ctx,
    headerName: 'x-dsh-workbench-wsl-bridge',
    nonce,
    extraCheck: (req) => {
      if (!isGuest || guestToken === null) return false
      const provided = req.headers['x-dsh-workbench-wsl-token']
      return typeof provided === 'string' && provided === guestToken
    },
  })

  ctx.effect(() => {
    let detach = null

    const attach = () => {
      const webServer = ctx.get('webServer')
      if (webServer === undefined) {
        if (detach !== null) {
          detach()
          detach = null
        }
        return
      }
      if (detach !== null) return

      const disposeRoute = webServer.register({
        kind: 'exact',
        path: ROUTE_PATH,
        handler: async (req, res) => {
          if (!requestAllowed(req)) {
            jsonResponse(res, 403, { ok: false, error: 'forbidden' })
            return
          }
          try {
            if (req.method === 'GET') {
              if (isWindowsController && hostManager.getCachedDistros().length === 0) {
                await hostManager.listDistros()
              }
              jsonResponse(res, 200, { ok: true, nonce, state: hostManager.snapshot() })
              return
            }
            if (req.method !== 'POST') {
              jsonResponse(res, 405, { ok: false, error: 'method not allowed' })
              return
            }
            const raw = await readBody(req, 128_000)
            let payload
            try {
              payload = raw === '' ? {} : JSON.parse(raw)
            } catch {
              jsonResponse(res, 400, { ok: false, error: 'invalid JSON body' })
              return
            }

            const action = payload?.action

            if (action === 'guest-create-workspace' && isGuest) {
              const targetPath = typeof payload.path === 'string' ? payload.path.trim() : ''
              if (targetPath === '' || !targetPath.startsWith('/')) {
                jsonResponse(res, 400, { ok: false, error: 'Invalid Linux workspace path.' })
                return
              }
              const registry = ctx.get('workspaceRegistry')
              if (registry === undefined || typeof registry.create !== 'function') {
                jsonResponse(res, 503, { ok: false, error: 'workspaceRegistry unavailable' })
                return
              }
              const created = await registry.create({ path: targetPath })
              jsonResponse(res, 200, { ok: true, workspace: { workspaceId: created?.id ?? created?.workspaceId, path: created?.path ?? targetPath } })
              return
            }

            if (action === 'settings') {
              hostManager.updateSettings(payload?.patch)
              jsonResponse(res, 200, { ok: true, nonce, state: hostManager.snapshot() })
              return
            }

            if (!isWindowsController) {
              jsonResponse(res, 400, { ok: false, error: 'WSL Host management is only available on Windows.' })
              return
            }

            if (action === 'refresh') {
              const distros = await hostManager.listDistros()
              if (payload?.deep === true) {
                const hiddenSet = new Set(state.hiddenDistros.map((h) => h.toLowerCase()))
                const visible = distros.filter((d) => !hiddenSet.has(d.name.toLowerCase()))
                await Promise.all(visible.map((d) => hostManager.inspectDistro(d.name).catch(() => null)))
              }
              jsonResponse(res, 200, { ok: true, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'inspect') {
              const probe = await hostManager.inspectDistro(payload?.distro)
              jsonResponse(res, 200, { ok: true, nonce, probe, state: hostManager.snapshot() })
              return
            }

            if (action === 'list-dir') {
              const result = await linuxFs.listLinuxDir(payload?.distro, payload?.path, payload?.showHidden === true)
              jsonResponse(res, 200, { ...result, nonce })
              return
            }

            if (action === 'mkdir') {
              const created = await linuxFs.createLinuxDir(payload?.distro, payload?.parentPath, payload?.name)
              jsonResponse(res, 200, { ok: true, nonce, ...created })
              return
            }

            if (action === 'prepare-workspace') {
              const distro = payload?.distro
              const linuxPath = typeof payload?.linuxPath === 'string' && payload.linuxPath.trim() !== ''
                ? payload.linuxPath.trim()
                : '/'
              await linuxFs.wakeDistro(distro)
              const uncPath = toWslUncPath(distro, linuxPath)
              state.lastDistro = distro
              state.lastPickerTab = 'wsl'
              state.lastPathByDistro[distro] = linuxPath
              state.workspaces[uncPath.toLowerCase()] = { distro, linuxPath, uncPath }
              writeState(state)
              let remoteSynced = false
              const host = hostManager.hostsByDistro.get(distro)
              if (host?.status === 'running') {
                const synced = await hostManager.registerRemoteWorkspace(distro, linuxPath)
                remoteSynced = synced.ok === true
              }
              jsonResponse(res, 200, { ok: true, nonce, uncPath, linuxPath, distro, remoteSynced, state: hostManager.snapshot() })
              return
            }

            if (action === 'setup-host') {
              const result = await hostManager.setupDistro(payload?.distro)
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'start-host') {
              const result = await hostManager.startHost(payload?.distro)
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'stop-host') {
              const result = await hostManager.stopHost(payload?.distro)
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'restart-host') {
              const result = await hostManager.restartHost(payload?.distro)
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'sync-workspace') {
              const result = await hostManager.registerRemoteWorkspace(payload?.distro, payload?.linuxPath)
              jsonResponse(res, 200, { ok: result.ok === true, skipped: result.skipped === true, nonce, state: hostManager.snapshot() })
              return
            }

            jsonResponse(res, 400, { ok: false, error: `unknown action "${String(action)}"` })
          } catch (error) {
            jsonResponse(res, 500, { ok: false, error: error instanceof Error ? error.message : String(error) })
          }
        },
      })

      const disposeInject = ctx.on('webserver/index-inject', (table) => {
        table.push({
          kind: 'global',
          name: '__DSH_WORKBENCH_WSL_BRIDGE__',
          value: {
            endpoint: ROUTE_PATH,
            nonce,
            mode: isGuest ? 'guest' : (isWindowsController ? 'controller' : 'unsupported'),
            guestDistro,
          },
        })
      })

      detach = () => {
        try { disposeInject() } catch { /* already gone */ }
        try { disposeRoute() } catch { /* already gone */ }
      }
    }

    const onService = (name) => {
      if (name === 'webServer') attach()
    }

    attach()
    const off = ctx.on('internal/service', onService)
    return () => {
      off()
      if (detach !== null) {
        detach()
        detach = null
      }
    }
  }, 'dsh-workbench-wsl-bridge: http route')
}
