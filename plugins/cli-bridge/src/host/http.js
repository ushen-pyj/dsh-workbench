import { randomBytes } from 'node:crypto'
import { homedir } from 'node:os'
import { toWslUncPath } from '../../../../shared/wsl.js'
import { grokCatalog } from './activity.js'
import { terminalSession } from './terminal-session.js'
import { createRequestAllowed, jsonResponse, readBody } from '../../../../shared/http.js'
import { ROUTE_PATH } from './constants.js'

export function registerHttpRoute(rt) {
  const { ctx, cfg, services, currentFastModeMap } = rt
  const nonce = randomBytes(16).toString('hex')
  const requestAllowed = createRequestAllowed({
    ctx,
    headerName: 'x-dsh-workbench-cli-bridge',
    nonce,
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
              if (process.platform === 'win32' && rt.getCachedWslDistros().length === 0) {
                await services.wslEnv.refreshWslDistros().catch(() => {})
              }
              jsonResponse(res, 200, { ok: true, nonce, state: services.controller.fullStateSnapshot() })
              return
            }
            if (req.method !== 'POST') {
              jsonResponse(res, 405, { ok: false, error: 'method not allowed' })
              return
            }
            const raw = await readBody(req, 64_000)
            let payload
            try {
              payload = raw === '' ? {} : JSON.parse(raw)
            } catch {
              jsonResponse(res, 400, { ok: false, error: 'invalid JSON body' })
              return
            }
            const targetDistro = typeof payload?.distro === 'string' && payload.distro.trim() !== ''
              ? payload.distro.trim()
              : null

            if (payload?.action === 'cli-terminal') {
              const terminal = await terminalSession(rt, payload)
              jsonResponse(res, 200, { ok: true, nonce, terminal })
              return
            }
            if (['cli-activity', 'cli-answer', 'cli-steer', 'cli-cancel-child'].includes(payload?.action)) {
              const activity = await services.activity.handle(payload)
              jsonResponse(res, 200, { ok: true, nonce, activity })
              return
            }
            if (payload?.action === 'cli-catalog') {
              const target = rt.resolveRoute(payload.route)
              if (target?.provider.id !== 'grok' || !ctx.get('sessions')?.get(payload.sessionId)) {
                jsonResponse(res, 400, { ok: false, error: 'Invalid Grok session' })
                return
              }
              const linuxHome = rt.wslProbeCache.get(target.distro)?.home
              const home = target.distro ? linuxHome && toWslUncPath(target.distro, linuxHome) : homedir()
              const catalog = await grokCatalog([rt.sessionCwd(payload), home].filter(Boolean))
              jsonResponse(res, 200, { ok: true, nonce, catalog })
              return
            }
            if (payload?.action === 'refresh') {
              if (targetDistro !== null) {
                await services.wslEnv.refreshWslDistros()
                await services.wslEnv.probeWslDistro(targetDistro)
              } else {
                await services.detection.refreshVersions()
                if (process.platform === 'win32') await services.wslEnv.refreshWslDistros()
              }
              jsonResponse(res, 200, { ok: true, nonce, state: services.controller.fullStateSnapshot() })
              return
            }
            if (payload?.action === 'extensions') {
              const result = await services.skills.readExtensions(payload?.route, targetDistro)
              jsonResponse(res, result.ok ? 200 : 400, { ...result, nonce })
              return
            }
            if (payload?.action === 'connect' || payload?.action === 'disconnect') {
              const result = targetDistro !== null
                ? await services.controller.setWslConnected(targetDistro, payload?.route, payload.action === 'connect')
                : services.controller.setConnected(payload?.route, payload.action === 'connect')
              jsonResponse(res, result.ok ? 200 : 400, { ...result, nonce })
              return
            }
            if (payload?.action === 'set-fast-mode') {
              const result = await services.controller.setFastMode(payload?.route, payload?.enabled, targetDistro)
              jsonResponse(res, result.ok ? 200 : 400, { ...result, nonce })
              return
            }
            if (payload?.action === 'set-model-visibility') {
              const result = await services.controller.setModelVisibility(
                payload?.route,
                payload?.modelId,
                payload?.visible,
                targetDistro,
              )
              jsonResponse(res, result.ok ? 200 : 400, { ...result, nonce })
              return
            }
            if (payload?.action === 'set-models-visibility') {
              const result = await services.controller.setModelsVisibility({
                route: payload?.route ?? null,
                distro: targetDistro,
                modelIds: Array.isArray(payload?.modelIds) ? payload.modelIds : null,
                visible: payload?.visible,
                targets: Array.isArray(payload?.targets) ? payload.targets : null,
              })
              jsonResponse(res, result.ok ? 200 : 400, { ...result, nonce })
              return
            }
            if (payload?.action === 'quota') {
              const result = await services.detection.refreshProviderQuota(payload?.route, targetDistro, { force: payload?.force === true })
              jsonResponse(res, result.ok ? 200 : 400, { ...result, nonce })
              return
            }
            if (payload?.action === 'install') {
              const { httpStatus, ...body } = targetDistro !== null
                ? await services.wslEnv.installWslProvider(targetDistro, payload?.route)
                : await services.detection.installProvider(payload?.route)
              jsonResponse(res, httpStatus, { ...body, nonce })
              return
            }
            if (payload?.action === 'update') {
              const { httpStatus, ...body } = targetDistro !== null
                ? await services.wslEnv.updateWslProvider(targetDistro, payload?.route)
                : await services.detection.updateProvider(payload?.route)
              jsonResponse(res, httpStatus, { ...body, nonce })
              return
            }
            if (payload?.action === 'login') {
              const { httpStatus, ...body } = targetDistro !== null
                ? await services.wslEnv.loginWslProvider(targetDistro, payload?.route)
                : await services.wslEnv.loginProvider(payload?.route)
              jsonResponse(res, httpStatus, { ...body, nonce })
              return
            }
            if (payload?.action === 'check-login') {
              const { httpStatus, ...body } = await services.wslEnv.checkLoginProvider(payload?.route, targetDistro)
              jsonResponse(res, httpStatus, { ...body, nonce })
              return
            }
            jsonResponse(res, 400, { ok: false, error: `unknown action "${String(payload?.action)}"` })
          } catch (error) {
            jsonResponse(res, 500, { ok: false, error: error instanceof Error ? error.message : String(error) })
          }
        },
      })

      const disposeInject = ctx.on('webserver/index-inject', (table) => {
        table.push({
          kind: 'global',
          name: '__DSH_WORKBENCH_CLI_BRIDGE__',
          value: {
            endpoint: ROUTE_PATH,
            nonce,
            envFilter: cfg.envFilter !== false,
            fastMode: currentFastModeMap(),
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
  }, 'dsh-workbench: settings route')
}
