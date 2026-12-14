/**
 * dsh-workbench · WSL bridge — Host entry.
 *
 * Windows acts strictly as the controller & unified UI shell; WSL workspaces run
 * natively inside each distro's Linux DSH Host (zero Windows 9P file IO or
 * per-command wsl.exe shell wrapping).
 */
import { randomBytes } from 'node:crypto'
import { detectCurrentWslDistro, parseWslUncPath, toWslUncPath } from '../../../../shared/wsl.js'
import { createHostManager } from './host-manager.js'
import { registerHttpRoute } from './http.js'
import { createLinuxFs } from './linux-fs.js'
import { isExcludedSettingsNamespace } from './settings-sync.js'
import { readState } from './state.js'

export { parseWslUncPath, toWslUncPath }

export const inject = []

export function apply(ctx, config) {
  const cfg = config !== null && typeof config === 'object' ? config : {}
  const guestDistro = detectCurrentWslDistro()
  const isWindowsController = process.platform === 'win32'
  const isGuest = guestDistro !== null
  const state = readState(cfg)
  const nonce = randomBytes(16).toString('hex')
  const guestToken = typeof process.env.DSH_WORKBENCH_WSL_TOKEN === 'string' && process.env.DSH_WORKBENCH_WSL_TOKEN !== ''
    ? process.env.DSH_WORKBENCH_WSL_TOKEN
    : null

  const hostManager = createHostManager({ ctx, cfg, state, isWindowsController, isGuest, guestDistro })
  const linuxFs = createLinuxFs({
    assertValidDistro: hostManager.assertValidDistro,
    callGuest: hostManager.callGuest,
    isHostRunning: hostManager.isHostRunning,
  })

  registerHttpRoute(ctx, {
    nonce,
    guestToken,
    isGuest,
    isWindowsController,
    guestDistro,
    hostManager,
    linuxFs,
  })

  // Warm distro discovery on Windows, auto-connect distros with existing WSL workspaces,
  // mirror live Windows DSH settings to running WSL Hosts, periodically auto-sleep idle Hosts,
  // and stop managed Hosts on unload.
  ctx.effect(() => {
    let disposed = false
    let idleTimer = null
    let settingsSyncTimer = null
    let offSettings = null
    if (isWindowsController) {
      void (async () => {
        const distros = await hostManager.listDistros()
        if (disposed) return
        const hiddenSet = new Set(state.hiddenDistros.map((item) => item.toLowerCase()))
        const autoConnect = cfg.autoConnectOnBoot !== false
        for (const item of distros) {
          if (hiddenSet.has(item.name.toLowerCase())) continue
          const savedWorkspaces = state.wslWorkspaces?.[item.name]
          const hasWorkspaces = Array.isArray(savedWorkspaces) && savedWorkspaces.length > 0
          if (autoConnect && hasWorkspaces) {
            void hostManager.startHost(item.name).catch(() => {})
          } else if (item.running) {
            void hostManager.inspectDistro(item.name).then((probe) => {
              if (disposed) return null
              if (probe?.dshReady && hostManager.shouldAutoSyncDsh(probe) && !hostManager.isHostRunning(item.name)) {
                return hostManager.setupDistro(item.name, { preserveStatusOnError: true, reason: 'version-sync' })
              }
              return null
            }).catch(() => {})
          }
        }
      })().catch(() => {})
      idleTimer = setInterval(() => {
        void hostManager.checkIdleHosts().catch(() => {})
      }, 60_000)
      if (typeof idleTimer.unref === 'function') idleTimer.unref()
      if (typeof ctx.on === 'function') {
        offSettings = ctx.on('settings/document-updated', (ns) => {
          if (state.syncDshSettings === false || isExcludedSettingsNamespace(ns)) return
          if (settingsSyncTimer !== null) clearTimeout(settingsSyncTimer)
          settingsSyncTimer = setTimeout(() => {
            settingsSyncTimer = null
            void hostManager.syncDshSettingsToAllRunning().catch(() => {})
          }, 250)
          if (typeof settingsSyncTimer.unref === 'function') settingsSyncTimer.unref()
        })
      }
    }
    return () => {
      disposed = true
      if (idleTimer !== null) clearInterval(idleTimer)
      if (settingsSyncTimer !== null) clearTimeout(settingsSyncTimer)
      if (typeof offSettings === 'function') offSettings()
      for (const distro of [...hostManager.hostsByDistro.keys()]) {
        void hostManager.stopHost(distro).catch(() => {})
      }
    }
  }, 'dsh-workbench-wsl-bridge: lifecycle')
}
