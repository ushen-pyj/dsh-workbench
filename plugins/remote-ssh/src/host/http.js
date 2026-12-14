import { createRequestAllowed, jsonResponse, readBody } from '../../../../shared/http.js'
import { registerGuestProxy } from './guest-proxy.js'
import { createLocalLinuxDir, listLocalLinuxDir } from './linux-fs.js'
import { applyGuestSettingsSync } from './settings-sync.js'
import { ROUTE_PATH, workspaceTitleFromPath } from './state.js'

export function registerHttpRoute(ctx, {
  nonce,
  guestToken,
  isGuest,
  isController,
  guestHost,
  guestHostLabel,
  hostManager,
  remoteFs,
}) {
  const requestAllowed = createRequestAllowed({
    ctx,
    headerName: 'x-dsh-workbench-remote-ssh',
    nonce,
    extraCheck: (req) => {
      if (!isGuest || guestToken === null) return false
      const provided = req.headers['x-dsh-workbench-ssh-token']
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
              ? req.headers.get('x-dsh-workbench-ssh-token')
              : req?.headers?.['x-dsh-workbench-ssh-token']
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
              if (isController) {
                await hostManager.listHosts()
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

            // ------------------------------------------------- Guest actions (inside Remote SSH Linux DSH)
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
              jsonResponse(res, 200, { ok: true, hostId: guestHost, workspaces })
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

            if (!isController) {
              jsonResponse(res, 400, { ok: false, error: 'Remote SSH Host management is not available in guest mode.' })
              return
            }

            // ------------------------------------------------- Controller actions
            if (action === 'refresh') {
              const hosts = await hostManager.listHosts()
              if (payload?.deep === true) {
                const hiddenSet = new Set((hostManager.snapshot().settings?.hiddenHosts ?? []).map((h) => h.toLowerCase()))
                const visible = hosts.filter((h) => !(h.source === 'ssh-config' && hiddenSet.has(h.id.toLowerCase())))
                await Promise.all(visible.map((h) => hostManager.inspectHost(h.id).catch(() => null)))
              }
              jsonResponse(res, 200, { ok: true, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'add-host') {
              const host = hostManager.addHost(payload?.host ?? payload)
              jsonResponse(res, 200, { ok: true, nonce, host, state: hostManager.snapshot() })
              return
            }

            if (action === 'update-host') {
              const host = hostManager.updateHost(payload?.hostId, payload?.patch ?? payload)
              jsonResponse(res, 200, { ok: true, nonce, host, state: hostManager.snapshot() })
              return
            }

            if (action === 'remove-host') {
              const result = await hostManager.removeHost(payload?.hostId)
              jsonResponse(res, result.ok ? 200 : 400, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'inspect') {
              const probe = await hostManager.inspectHost(payload?.hostId)
              jsonResponse(res, 200, { ok: true, nonce, probe, state: hostManager.snapshot() })
              return
            }

            if (action === 'list-dir') {
              const result = await remoteFs.listRemoteDir(payload?.hostId, payload?.path, payload?.showHidden === true)
              jsonResponse(res, 200, { ...result, nonce })
              return
            }

            if (action === 'mkdir') {
              const created = await remoteFs.createRemoteDir(payload?.hostId, payload?.parentPath, payload?.name)
              jsonResponse(res, 200, { ok: true, nonce, ...created })
              return
            }

            if (action === 'add-ssh-workspace') {
              const result = await hostManager.addSshWorkspace(payload?.hostId, payload?.linuxPath)
              jsonResponse(res, result.ok ? 200 : 500, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'remove-ssh-workspace') {
              const result = await hostManager.removeSshWorkspace(payload?.hostId, {
                workspaceId: typeof payload?.workspaceId === 'string' ? payload.workspaceId : null,
                path: typeof payload?.path === 'string' ? payload.path : null,
              })
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'sync-ssh-snapshot') {
              hostManager.replaceCachedWorkspaces(payload?.hostId, payload?.workspaces, {
                hasRunningSessions: typeof payload?.hasRunningSessions === 'boolean' ? payload.hasRunningSessions : undefined,
              })
              jsonResponse(res, 200, { ok: true, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'sync-workspaces-from-host') {
              const result = await hostManager.syncWorkspacesFromGuest(payload?.hostId)
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'setup-host') {
              const result = await hostManager.setupHost(payload?.hostId)
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'start-host') {
              const result = await hostManager.startHost(payload?.hostId)
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'stop-host') {
              const result = await hostManager.stopHost(payload?.hostId)
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'restart-host') {
              const result = await hostManager.restartHost(payload?.hostId)
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'sync-dsh-settings') {
              const result = typeof payload?.hostId === 'string' && payload.hostId.trim() !== ''
                ? await hostManager.syncDshSettingsToGuest(payload.hostId.trim())
                : await hostManager.syncDshSettingsToAllRunning()
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() })
              return
            }

            if (action === 'sync-workspace') {
              const result = await hostManager.registerRemoteWorkspace(payload?.hostId, payload?.linuxPath)
              if (result.ok && result.body?.workspace) {
                hostManager.upsertCachedWorkspace(payload?.hostId, result.body.workspace)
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
          name: '__DSH_WORKBENCH_REMOTE_SSH__',
          value: {
            endpoint: ROUTE_PATH,
            nonce,
            mode: isGuest ? 'guest' : (isController ? 'controller' : 'unsupported'),
            guestHost,
            guestHostLabel: guestHostLabel || guestHost,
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
  }, 'dsh-workbench-remote-ssh: http route')

  if (isController) {
    registerGuestProxy(ctx, { hostManager })
  }
}
