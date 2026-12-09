/**
 * dsh-workbench · WSL bridge — Client entry.
 */
import { api, bootInfo, PANEL_ID, refreshState, setSharedState } from './api.js'
import { WslDirectoryFlow } from './components/directory-flow.js'
import { WslIcon } from './components/icons.js'
import { WslSettingsPage } from './components/settings-page.js'
import { WslWorkbenchPanel } from './components/workbench-panel.js'
import { extractWslDistroFromPath, installWorkspaceIconStyler, WSL_PATH_RE } from './features/icon-styler.js'
import { makeTranslate, withTranslate } from './i18n/index.js'

export default {
  inject: ['slots', 'locale', 'workspaces', 'uiWorkspace', 'layout', 'contextMenus'],
  apply(context) {
    const isGuest = bootInfo.mode === 'guest'
    const isController = bootInfo.mode === 'controller' || (!isGuest && /win/i.test(navigator?.platform ?? ''))

    // Warm state on boot so icon colors apply immediately.
    void refreshState()

    // 1. Always install dynamic WSL workspace icon styler (works in both Controller & Guest modes).
    context.effect(() => installWorkspaceIconStyler(context), 'dsh-workbench-wsl-bridge: icon styler')

    const openWorkbenchFor = (distro, { autoStart = false, linuxPath = null } = {}) => {
      setSharedState({ selectedDistro: distro })
      try { context.layout?.selectPanel?.(PANEL_ID) } catch { /* ignore */ }
      if (autoStart) {
        void (async () => {
          try {
            const res = await api('POST', { action: 'start-host', distro })
            if (res.state) setSharedState({ data: res.state })
            if (typeof linuxPath === 'string' && linuxPath !== '') {
              await api('POST', { action: 'sync-workspace', distro, linuxPath }).catch(() => {})
            }
          } catch {
            await refreshState()
          }
        })()
      } else if (typeof linuxPath === 'string' && linuxPath !== '') {
        void api('POST', { action: 'sync-workspace', distro, linuxPath }).catch(() => {})
      }
    }

    // 2. Settings section (Controller & Guest).
    const SettingsPage = withTranslate(context, WslSettingsPage, { openWorkbenchFor })
    context.slots.inject('settings.section', () => context.slots.register({
      name: 'settings.section',
      id: PANEL_ID,
      order: 26,
      label: () => makeTranslate(context)('sectionTitle'),
    }, SettingsPage))

    context.slots.inject('settings.section.icon', () => context.slots.register({
      name: 'settings.section.icon',
      id: PANEL_ID,
      order: 26,
      label: () => makeTranslate(context)('sectionTitle'),
    }, WslIcon))

    if (!isController) return

    // 3. Shadow all three directoryFlow single slots with priority: -100 so
    //    "Add workspace" ALWAYS wins over built-in NativeDirectoryFlow (priority: 0).
    const desktopPicker = globalThis.__DSH_DIRECTORY_PICKER__
    const nativePick = desktopPicker !== undefined && typeof desktopPicker.pick === 'function'
      ? () => desktopPicker.pick()
      : () => context.uiWorkspace.pickDirectory()

    const DirectoryFlow = withTranslate(context, WslDirectoryFlow, { nativePick, openWorkbenchFor })
    context.slots.inject('conversation.hero.workspace.directoryFlow', () =>
      context.slots.inject('sidebar.workspaces.directoryFlow', () =>
        context.slots.inject('workspace.picker.directoryFlow', function* () {
          yield context.slots.register({ name: 'conversation.hero.workspace.directoryFlow', priority: -100 }, DirectoryFlow)
          yield context.slots.register({ name: 'sidebar.workspaces.directoryFlow', priority: -100 }, DirectoryFlow)
          yield context.slots.register({ name: 'workspace.picker.directoryFlow', priority: -100 }, DirectoryFlow)
        }),
      ),
    )

    // 4. Global sidebar panel + main view embedding the running WSL Linux DSH Host.
    const Workbench = withTranslate(context, WslWorkbenchPanel, {})
    context.slots.inject('main', () => context.slots.register({
      name: 'main',
      key: PANEL_ID,
    }, Workbench))

    context.slots.inject('sidebar.panellist', () => context.slots.register({
      name: 'sidebar.panellist',
      id: PANEL_ID,
      order: 35,
      label: () => makeTranslate(context)('panelLabel'),
    }, WslIcon))

    // 5. Right-click context menu on WSL workspaces to jump straight into their Linux DSH Host.
    context.effect(() => context.contextMenus.register({
      id: 'dsh-workbench-wsl.open-host',
      target: 'workspace',
      order: 150,
      resolve: ({ path }) => {
        const distro = extractWslDistroFromPath(path)
        if (distro === null) return []
        const match = WSL_PATH_RE.exec(String(path ?? '').trim())
        const rest = match ? String(path ?? '').trim().slice(match[0].length).replace(/\\/g, '/') : ''
        const linuxPath = rest === '' ? '/' : (rest.startsWith('/') ? rest : `/${rest}`)
        const t = makeTranslate(context)
        return [
          {
            id: 'open-wsl-embedded',
            label: `${t('ctxOpenEmbedded')} (${distro})`,
            separatorBefore: true,
            run: () => {
              openWorkbenchFor(distro, { autoStart: true, linuxPath })
            },
          },
          {
            id: 'open-wsl-tab',
            label: t('ctxOpenTab'),
            run: () => {
              void (async () => {
                try {
                  const res = await api('POST', { action: 'start-host', distro })
                  if (res.state) setSharedState({ data: res.state })
                  if (res.host?.url) {
                    await api('POST', { action: 'sync-workspace', distro, linuxPath }).catch(() => {})
                    window.open(res.host.url, '_blank', 'noopener')
                  }
                } catch {
                  openWorkbenchFor(distro, { autoStart: false, linuxPath })
                }
              })()
            },
          },
        ]
      },
    }), 'dsh-workbench-wsl-bridge: workspace context menu')
  },
}
