import { createRequestAllowed, jsonResponse, readBody } from '../../../../shared/http.js'
import { registerGuestProxy } from './guest-proxy.js'
import { createLocalLinuxDir, listLocalLinuxDir } from './linux-fs.js'
import { applyGuestSettingsSync } from './settings-sync.js'
import { ROUTE_PATH, workspaceTitleFromPath } from './state.js'

export function registerHttpRoute(ctx, {
  nonce,
  guestToken,
  isGuest,
  isWindowsController,
  guestDistro,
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
        auth: isGuest
          ? (req) => {
            const provided = req?.headers instanceof Headers
              ? req.headers.get('x-dsh-workbench-wsl-token')
              : req?.headers?.['x-dsh-workbench-wsl-token']
            return guestToken !== null && typeof provided === 'string' && provided === guestToken
              ? 'anonymous'
              : 'required'
          }
          : 'required',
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
            const raw = await readBody(req, 512_000)
            let payload
            try {
              payload = raw === '' ? {} : JSON.parse(raw)
            } catch {
              jsonResponse(res, 400, { ok: false, error: 'invalid JSON body' })
              return
            }

            const action = payload?.action

            // ------------------------------------------------- Guest actions (inside WSL Linux DSH)
            if (isGuest && action === 'guest-list-dir') {
              const result = listLocalLinuxDir(payload?.path, payload?.showHidden === true)
              jsonResponse(res, 200, result)
              return
            }

            if (isGuest && action === 'guest-mkdir') {
              const created = createLocalLinuxDir(payload?.parentPath, payload?.name)
              jsonResponse(res, 200, { ok: true, ...created })
              return
            }

            if (isGuest && action === 'guest-create-workspace') {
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
              // `workspaceRegistry.create(path, title)` takes a path string, not an options object.
              const title = typeof payload.title === 'string' && payload.title.trim() !== ''
                ? payload.title.trim()
                : undefined
              const created = await registry.create(targetPath, title)
              jsonResponse(res, 200, {
                ok: true,
                workspace: {
                  workspaceId: created?.workspaceId ?? created?.id ?? null,
                  path: created?.path ?? targetPath,
                  title: created?.title ?? workspaceTitleFromPath(created?.path ?? targetPath),
                },
              })
              return
            }

            if (isGuest && action === 'guest-delete-workspace') {
              const workspaceId = typeof payload.workspaceId === 'string' ? payload.workspaceId.trim() : ''
              if (workspaceId === '') {
                jsonResponse(res, 400, { ok: false, error: 'workspaceId is required.' })
                return
              }
              const registry = ctx.get('workspaceRegistry')
              if (registry === undefined || typeof registry.delete !== 'function') {
                jsonResponse(res, 503, { ok: false, error: 'workspaceRegistry unavailable' })
                return
              }
              const deleted = await registry.delete(workspaceId)
              jsonResponse(res, 200, { ok: true, deleted: deleted === true })
              return
            }

            if (isGuest && action === 'guest-list-workspaces') {
              const registry = ctx.get('workspaceRegistry')
              if (registry === undefined || typeof registry.list !== 'function') {
                jsonResponse(res, 503, { ok: false, error: 'workspaceRegistry unavailable' })
                return
              }
              const entities = registry.list() ?? []
              const workspaces = entities.map((entity) => ({
                workspaceId: entity?.workspaceId ?? entity?.id ?? null,
                path: entity?.path ?? '',
                title: entity?.title ?? workspaceTitleFromPath(entity?.path ?? ''),
                sessionIds: Array.isArray(entity?.sessionIds) ? [...entity.sessionIds] : [],
              }))
              jsonResponse(res, 200, { ok: true, distro: guestDistro, workspaces })
              return
            }

            if (isGuest && action === 'guest-auth-url') {
              const webServer = ctx.get('webServer')
              const connection = ctx.get('connection')
              const origin = typeof webServer?.getOrigin === 'function'
                ? webServer.getOrigin()
                : (Number.isInteger(webServer?.port)
                  ? `${webServer.protocol ?? 'http:'}//127.0.0.1:${webServer.port}`
                  : null)
              let authUrl = origin !== null && typeof connection?.authenticatedUrl === 'function'
                ? connection.authenticatedUrl(origin)
                : null
              if (authUrl === null && origin !== null && webServer !== undefined && typeof ctx.emit === 'function') {
                const entries = []
                ctx.emit(webServer, 'webserver/entry-url', origin, entries)
                const matched = entries.find((entry) => typeof entry?.url === 'string' && entry.url.includes('token='))
                authUrl = matched?.url ?? entries.find((entry) => typeof entry?.url === 'string')?.url ?? null
              }
              authUrl ??= origin
              jsonResponse(res, 200, { ok: authUrl !== null, url: origin, authUrl })
              return
            }

            if (isGuest && action === 'guest-sync-settings') {
              const result = await applyGuestSettingsSync(ctx, payload?.sections)
              jsonResponse(res, result.ok ? 200 : 400, result)
              return
            }

            // ------------------------------------------------- Shared settings
            if (action === 'settings') {
              hostManager.updateSettings(payload?.patch)
              jsonResponse(res, 200, { ok: true, nonce, state: hostManager.snapshot() })
              return
            }

            if (!isWindowsController) {
              jsonResponse(res, 400, { ok: false, error: 'WSL Host management is only available on Windows.' })
              return
            }

            // ------------------------------------------------- Windows Controller actions
            if (action === 'refresh') {
              const distros = await hostManager.listDistros()
              if (payload?.deep === true) {
                const hiddenSet = new Set((hostManager.snapshot().settings?.hiddenDistros ?? []).map((h) => h.toLowerCase()))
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

            if (action === 'add-wsl-workspace') {
              const result = await hostManager.addWslWorkspace(payload?.distro, payload?.linuxPath)
              jsonResponse(res, result.ok ? 200 : 500, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'remove-wsl-workspace') {
              const result = await hostManager.removeWslWorkspace(payload?.distro, {
                workspaceId: typeof payload?.workspaceId === 'string' ? payload.workspaceId : null,
                path: typeof payload?.path === 'string' ? payload.path : null,
              })
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'sync-wsl-snapshot') {
              hostManager.replaceCachedWorkspaces(payload?.distro, payload?.workspaces, {
                hasRunningSessions: typeof payload?.hasRunningSessions === 'boolean' ? payload.hasRunningSessions : undefined,
              })
              jsonResponse(res, 200, { ok: true, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'sync-workspaces-from-host') {
              const result = await hostManager.syncWorkspacesFromGuest(payload?.distro)
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'setup-host') {
              const result = await hostManager.setupDistro(payload?.distro)
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'sync-dsh-version') {
              const result = await hostManager.syncDistroDsh(payload?.distro)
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

            if (action === 'sync-dsh-settings') {
              const result = typeof payload?.distro === 'string' && payload.distro.trim() !== ''
                ? await hostManager.syncDshSettingsToGuest(payload.distro.trim())
                : await hostManager.syncDshSettingsToAllRunning()
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'sync-workspace') {
              const result = await hostManager.registerRemoteWorkspace(payload?.distro, payload?.linuxPath)
              if (result.ok && result.body?.workspace) {
                hostManager.upsertCachedWorkspace(payload?.distro, result.body.workspace)
              }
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

  if (isWindowsController) {
    registerGuestProxy(ctx, { hostManager })
  }
}
