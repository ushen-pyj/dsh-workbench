/**
 * dsh-workbench · WSL bridge — Host entry.
 */
import { randomBytes } from 'node:crypto'
import { detectCurrentWslDistro, parseWslUncPath, toWslUncPath } from '../../../../shared/wsl.js'
import { createHostManager } from './host-manager.js'
import { registerHttpRoute } from './http.js'
import { createLinuxFs } from './linux-fs.js'
import { registerWslWorkspaceRouting } from './routing.js'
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

  const hostManager = createHostManager({ cfg, state, isWindowsController, isGuest, guestDistro })
  const linuxFs = createLinuxFs({
    assertValidDistro: hostManager.assertValidDistro,
    listDistros: hostManager.listDistros,
  })

  registerHttpRoute(ctx, {
    nonce,
    guestToken,
    isGuest,
    isWindowsController,
    guestDistro,
    state,
    hostManager,
    linuxFs,
  })

  registerWslWorkspaceRouting(ctx, { isWindowsController })

  // Warm distro discovery on Windows & stop any managed WSL Hosts on plugin unload.
  ctx.effect(() => {
    if (isWindowsController) {
      void (async () => {
        const distros = await hostManager.listDistros()
        const hiddenSet = new Set(state.hiddenDistros.map((item) => item.toLowerCase()))
        for (const item of distros) {
          if (item.running && !hiddenSet.has(item.name.toLowerCase())) {
            void hostManager.inspectDistro(item.name).catch(() => {})
          }
        }
      })().catch(() => {})
    }
    return () => {
      for (const distro of [...hostManager.hostsByDistro.keys()]) {
        void hostManager.stopHost(distro).catch(() => {})
      }
    }
  }, 'dsh-workbench-wsl-bridge: lifecycle')
}
