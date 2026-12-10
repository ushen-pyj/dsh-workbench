/**
 * dsh-workbench · Remote SSH — Host entry.
 *
 * The local DSH instance acts strictly as the controller & unified UI shell;
 * Remote SSH workspaces run 100% natively inside each remote Linux server's
 * DSH Host, tunneled securely over SSH local port forwarding (`ssh -L`).
 */
import { randomBytes } from 'node:crypto'
import {
  buildSshArgs,
  detectCurrentSshHost,
  detectCurrentSshHostLabel,
  parseSshConfig,
  parseSshTargetInput,
} from '../../../../shared/ssh.js'
import { createHostManager } from './host-manager.js'
import { registerHttpRoute } from './http.js'
import { createRemoteFs } from './linux-fs.js'
import { isExcludedSettingsNamespace } from './settings-sync.js'
import { readState } from './state.js'

export { buildSshArgs, parseSshConfig, parseSshTargetInput }

export const inject = []

export function apply(ctx, config) {
  const cfg = config !== null && typeof config === 'object' ? config : {}
  const guestHost = detectCurrentSshHost()
  const guestHostLabel = detectCurrentSshHostLabel()
  const isGuest = guestHost !== null
  const isWslGuest = typeof process.env.DSH_WORKBENCH_WSL_DISTRO === 'string' && process.env.DSH_WORKBENCH_WSL_DISTRO.trim() !== ''
  const isController = !isGuest && !isWslGuest
  const state = readState(cfg)
  const nonce = randomBytes(16).toString('hex')
  const guestToken = typeof process.env.DSH_WORKBENCH_SSH_TOKEN === 'string' && process.env.DSH_WORKBENCH_SSH_TOKEN !== ''
    ? process.env.DSH_WORKBENCH_SSH_TOKEN
    : null

  const hostManager = createHostManager({
    ctx,
    cfg,
    state,
    isController,
    isGuest,
    guestHost,
    guestHostLabel,
  })
  const remoteFs = createRemoteFs({
    assertValidHost: hostManager.assertValidHost,
    callGuest: hostManager.callGuest,
    isHostRunning: hostManager.isHostRunning,
    getSshExecOptions: hostManager.getSshExecOptions,
  })

  registerHttpRoute(ctx, {
    nonce,
    guestToken,
    isGuest,
    isController,
    guestHost,
    guestHostLabel,
    hostManager,
    remoteFs,
  })

  // Load SSH hosts on boot, auto-connect hosts with saved SSH workspaces,
  // mirror live local DSH settings to running remote SSH Hosts, periodically
  // auto-sleep idle Hosts, and stop managed SSH tunnels on unload.
  ctx.effect(() => {
    let disposed = false
    let idleTimer = null
    let settingsSyncTimer = null
    let offSettings = null
    if (isController) {
      void (async () => {
        const hosts = await hostManager.listHosts()
        if (disposed) return
        const hiddenSet = new Set(state.hiddenHosts.map((item) => item.toLowerCase()))
        const autoConnect = cfg.autoConnectOnBoot !== false
        for (const item of hosts) {
          if (item.source === 'ssh-config' && hiddenSet.has(item.id.toLowerCase())) continue
          const savedWorkspaces = state.sshWorkspaces?.[item.id]
          const hasWorkspaces = Array.isArray(savedWorkspaces) && savedWorkspaces.length > 0
          if (autoConnect && hasWorkspaces) {
            void hostManager.startHost(item.id).catch(() => {})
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
      for (const hostId of [...hostManager.hostsById.keys()]) {
        void hostManager.stopHost(hostId).catch(() => {})
      }
    }
  }, 'dsh-workbench-remote-ssh: lifecycle')
}
