/**
 * dsh-workbench · WSL bridge — Client entry.
 *
 * - Guest mode (inside WSL Linux DSH Host): installs frameless embed mode +
 *   postMessage control/sync bridge when embedded inside Windows DSH, plus icon styling.
 * - Controller mode (Windows DSH): renders unified WSL workspaces/sessions inside
 *   the native left sidebar and hosts a keep-alive frameless Linux DSH iframe pool
 *   in `shell.overlay` so switching workspaces never reloads.
 */
import { React, h } from '../../../../shared/client/react.js'
import { registerRemoteProvider } from '../../../../shared/client/remote-registry.js'
import {
  api,
  bootInfo,
  distrosWithWorkspaces,
  ensureDistroMounted,
  expectedFrameKey,
  getSharedState,
  isDistroConnecting,
  PANEL_ID,
  refreshState,
  sendFrameCommand,
  setDistroConnecting,
  setSharedState,
  storeListeners,
  workspaceKey,
  workspacesForDistro,
} from './api.js'
import { WslDirectoryFlow, WslDirectoryTab } from './components/directory-flow.js'
import { WslFramePool } from './components/frame-pool.js'
import { WslHeroWorkspacePicker } from './components/hero-workspace-picker.js'
import { WslIcon } from './components/icons.js'
import { WslSettingsPage } from './components/settings-page.js'
import { WslSidebarPortal } from './components/sidebar-workspaces.js'
import { WslWorkbenchPanel } from './components/workbench-panel.js'
import { installGuestEmbedBridge } from './features/guest-embed.js'
import { colorForDistro, extractWslDistroFromPath, installWorkspaceIconStyler, WSL_PATH_RE } from './features/icon-styler.js'
import { makeTranslate, withTranslate } from './i18n/index.js'

export default {
  inject: ['slots', 'locale', 'workspaces', 'uiWorkspace', 'layout', 'contextMenus'],
  apply(context) {
    const isGuest = bootInfo.mode === 'guest'
    const isController = bootInfo.mode === 'controller' || (!isGuest && /win/i.test(navigator?.platform ?? ''))

    // 1. Dynamic WSL workspace icon styler (works in both Controller & Guest modes).
    context.effect(() => installWorkspaceIconStyler(context), 'dsh-workbench-wsl-bridge: icon styler')

    // 2. Guest mode: install frameless embed CSS + postMessage navigation/state sync bridge.
    if (isGuest) {
      context.effect(() => installGuestEmbedBridge(context), 'dsh-workbench-wsl-bridge: guest embed bridge')
    }

    const startInFlightByDistro = new Map()
    const pendingNavByDistro = new Map()
    const autoConnectedDistros = new Set()
    const bootPollTimers = new Map()
    let pluginDisposed = false

    context.effect(() => () => {
      pluginDisposed = true
      for (const id of bootPollTimers.values()) clearInterval(id)
      bootPollTimers.clear()
    }, 'dsh-workbench-wsl-bridge: boot poll cleanup')

    const dispatchNav = (distro, nav) => {
      ensureDistroMounted(distro)
      if (!nav) return
      const { workspaceId, path, sessionId, commandType } = nav
      if (commandType === 'select-session' && sessionId) {
        sendFrameCommand(distro, { type: 'select-session', sessionId, workspaceId, path })
      } else if (commandType === 'new-session' && (workspaceId || path)) {
        sendFrameCommand(distro, { type: 'new-session', workspaceId, path })
      } else if (workspaceId || path) {
        sendFrameCommand(distro, { type: 'select-workspace', workspaceId, path })
      }
    }

    const startDistroHost = (distro, { nav = null, warmFrame = true } = {}) => {
      if (!distro) return
      if (nav !== null) pendingNavByDistro.set(distro, nav)

      const distroInfo = (getSharedState().data?.distros ?? []).find((d) => d.name === distro)
      const phase = distroInfo?.host?.status === 'deploying' || (distroInfo?.probe && !distroInfo.probe.dshReady)
        ? 'deploying'
        : 'starting'
      setDistroConnecting(distro, phase)

      if (startInFlightByDistro.has(distro)) return

      const job = (async () => {
        try {
          const res = await api('POST', { action: 'start-host', distro })
          const latestNav = pendingNavByDistro.get(distro) ?? null
          pendingNavByDistro.delete(distro)

          if (res.ok) {
            const nextState = res.state ?? getSharedState().data
            const nextInfo = (nextState?.distros ?? []).find((d) => d.name === distro)
            const isNowRunning = nextInfo?.host?.status === 'running' && Boolean(nextInfo?.host?.url)
            const shouldMount = isNowRunning && (warmFrame || latestNav !== null)

            setSharedState((prev) => {
              const nextConnecting = { ...prev.connectingByDistro }
              delete nextConnecting[distro]
              const nextErrors = { ...prev.connectErrorByDistro }
              delete nextErrors[distro]
              const nextWarming = { ...prev.warmingFrameByDistro }
              const nextMounted = shouldMount && !prev.mountedDistros.includes(distro)
                ? [...prev.mountedDistros, distro]
                : prev.mountedDistros
              if (shouldMount) {
                const key = expectedFrameKey(prev, nextInfo, distro)
                if (key !== null && prev.readyFrameKeyByDistro?.[distro] !== key) {
                  nextWarming[distro] = true
                }
              } else {
                delete nextWarming[distro]
              }
              return {
                ...(res.state ? { data: res.state } : {}),
                connectingByDistro: nextConnecting,
                connectErrorByDistro: nextErrors,
                warmingFrameByDistro: nextWarming,
                mountedDistros: nextMounted,
              }
            })

            if (latestNav !== null) {
              if (typeof latestNav.path === 'string' && latestNav.path !== '' && latestNav.workspaceId === null) {
                const synced = await api('POST', { action: 'sync-workspace', distro, linuxPath: latestNav.path }).catch(() => null)
                if (synced?.state) setSharedState({ data: synced.state })
              }
              dispatchNav(distro, latestNav)
            }
          } else {
            setSharedState((prev) => {
              const nextConnecting = { ...prev.connectingByDistro }
              delete nextConnecting[distro]
              const nextWarming = { ...prev.warmingFrameByDistro }
              delete nextWarming[distro]
              const nextErrors = { ...prev.connectErrorByDistro }
              if (res.error) nextErrors[distro] = String(res.error)
              return {
                ...(res.state ? { data: res.state } : {}),
                connectingByDistro: nextConnecting,
                warmingFrameByDistro: nextWarming,
                connectErrorByDistro: nextErrors,
              }
            })
          }
        } catch (error) {
          pendingNavByDistro.delete(distro)
          const message = error instanceof Error ? error.message : String(error)
          setSharedState((prev) => {
            const nextConnecting = { ...prev.connectingByDistro }
            delete nextConnecting[distro]
            const nextWarming = { ...prev.warmingFrameByDistro }
            delete nextWarming[distro]
            return {
              connectingByDistro: nextConnecting,
              warmingFrameByDistro: nextWarming,
              connectErrorByDistro: { ...prev.connectErrorByDistro, [distro]: message },
            }
          })
          await refreshState()
        } finally {
          startInFlightByDistro.delete(distro)
        }
      })()
      startInFlightByDistro.set(distro, job)
    }

    const watchDeployingDistro = (distro) => {
      if (bootPollTimers.has(distro) || pluginDisposed) return
      const id = setInterval(() => {
        if (pluginDisposed) {
          clearInterval(id)
          bootPollTimers.delete(distro)
          return
        }
        void refreshState().then((fresh) => {
          if (pluginDisposed) return
          const info = (fresh?.distros ?? []).find((d) => d.name === distro)
          const status = info?.host?.status ?? 'stopped'
          if (status === 'deploying' || status === 'starting') return
          clearInterval(id)
          bootPollTimers.delete(distro)
          if (status === 'running' && info?.host?.url) {
            setSharedState((prev) => {
              const nextConnecting = { ...prev.connectingByDistro }
              delete nextConnecting[distro]
              const nextWarming = { ...prev.warmingFrameByDistro }
              const key = expectedFrameKey(prev, info, distro)
              if (key !== null && prev.readyFrameKeyByDistro?.[distro] !== key) {
                nextWarming[distro] = true
              }
              return {
                connectingByDistro: nextConnecting,
                warmingFrameByDistro: nextWarming,
                mountedDistros: prev.mountedDistros.includes(distro)
                  ? prev.mountedDistros
                  : [...prev.mountedDistros, distro],
              }
            })
          } else {
            setDistroConnecting(distro, null)
          }
        })
      }, 1200)
      bootPollTimers.set(distro, id)
    }

    // Warm state on boot so sidebar WSL workspaces & icon colors apply immediately,
    // and auto-connect any distro that already has saved WSL workspaces without switching panels.
    void refreshState({
      onBeforeCommit: isController
        ? (data, prev) => {
          const targets = distrosWithWorkspaces(data).filter((distro) => !autoConnectedDistros.has(distro))
          if (targets.length === 0) return {}
          const nextConnecting = { ...prev.connectingByDistro }
          const nextWarming = { ...prev.warmingFrameByDistro }
          const nextMounted = [...prev.mountedDistros]
          for (const distro of targets) {
            const info = (data?.distros ?? []).find((d) => d.name === distro)
            const rawStatus = info?.host?.status ?? 'stopped'
            if (rawStatus === 'running' && info?.host?.url) {
              if (!nextMounted.includes(distro)) nextMounted.push(distro)
              const key = expectedFrameKey(prev, info, distro)
              if (key !== null && prev.readyFrameKeyByDistro?.[distro] !== key) {
                nextWarming[distro] = true
              }
            } else if (rawStatus === 'stopped' || rawStatus === 'starting' || rawStatus === 'deploying') {
              nextConnecting[distro] = (rawStatus === 'deploying' || (info?.probe && !info.probe.dshReady))
                ? 'deploying'
                : 'starting'
            }
          }
          return {
            connectingByDistro: nextConnecting,
            warmingFrameByDistro: nextWarming,
            mountedDistros: nextMounted,
          }
        }
        : null,
    }).then((data) => {
      if (!isController || pluginDisposed || !data) return
      const targets = distrosWithWorkspaces(data).filter((distro) => !autoConnectedDistros.has(distro))
      for (const distro of targets) {
        autoConnectedDistros.add(distro)
        const info = (data.distros ?? []).find((d) => d.name === distro)
        const rawStatus = info?.host?.status ?? 'stopped'
        if (rawStatus === 'stopped' || rawStatus === 'starting') {
          startDistroHost(distro, { nav: null, warmFrame: true })
        } else if (rawStatus === 'deploying') {
          watchDeployingDistro(distro)
        }
      }
    })

    const activateDistroTarget = (distro, {
      workspaceId = null,
      path = null,
      sessionId = null,
      commandType = 'select-workspace',
      autoStart = true,
    } = {}) => {
      if (!distro) return
      const target = { distro, workspaceId, path, sessionId }
      const nav = { workspaceId, path, sessionId, commandType }
      setSharedState({
        selectedDistro: distro,
        activeTarget: target,
      })
      try { context.layout?.closeRightbar?.() } catch { /* ignore */ }
      try { context.layout?.selectPanel?.(PANEL_ID) } catch { /* ignore */ }

      const distroInfo = (getSharedState().data?.distros ?? []).find((d) => d.name === distro)
      const isRunning = distroInfo?.host?.status === 'running' && Boolean(distroInfo?.host?.url)

      if (isRunning) {
        dispatchNav(distro, nav)
        return
      }

      if (!autoStart) return

      startDistroHost(distro, { nav, warmFrame: true })
    }

    const openWslWorkspace = (distro, { workspaceId = null, path = null, autoStart = true } = {}) => {
      activateDistroTarget(distro, { workspaceId, path, sessionId: null, commandType: 'select-workspace', autoStart })
    }

    const openWslSession = (distro, { workspaceId = null, path = null, sessionId = null } = {}) => {
      activateDistroTarget(distro, { workspaceId, path, sessionId, commandType: 'select-session', autoStart: true })
    }

    const newWslSession = (distro, { workspaceId = null, path = null } = {}) => {
      activateDistroTarget(distro, { workspaceId, path, sessionId: null, commandType: 'new-session', autoStart: true })
    }

    const openWorkbenchFor = (distro, { autoStart = false, linuxPath = null } = {}) => {
      activateDistroTarget(distro, { workspaceId: null, path: linuxPath, sessionId: null, commandType: 'select-workspace', autoStart })
    }

    // 3. Settings section (Controller & Guest).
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

    // Register WSL in the shared remote-provider registry so wsl-bridge and remote-ssh coexist cleanly.
    const WslDirectoryTabBound = withTranslate(context, WslDirectoryTab, { openWslWorkspace })
    context.effect(() => registerRemoteProvider({
      id: 'wsl',
      order: 10,
      getTabLabel: () => makeTranslate(context)('modeWsl'),
      getSectionLabel: () => makeTranslate(context)('sbHeading'),
      DirectoryTab: WslDirectoryTabBound,
      subscribe: (listener) => {
        storeListeners.add(listener)
        return () => { storeListeners.delete(listener) }
      },
      getHeroItems: () => {
        const store = getSharedState()
        const data = store.data
        const t = makeTranslate(context)
        const showBadge = data?.settings?.showDistroBadge !== false
        const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden)
        const distroNames = new Set(visibleDistros.map((d) => d.name))
        for (const key of Object.keys(data?.wslWorkspaces ?? {})) distroNames.add(key)
        for (const key of Object.keys(store.guestLiveByDistro ?? {})) distroNames.add(key)

        const out = []
        for (const distro of distroNames) {
          const distroInfo = (data?.distros ?? []).find((d) => d.name === distro)
          if (distroInfo?.hidden) continue
          const distroBusy = isDistroConnecting(store, distroInfo, distro)
          const wsList = workspacesForDistro(store, distro)
          for (const ws of wsList) {
            out.push({
              key: workspaceKey(distro, ws.path),
              badge: distro,
              showBadge,
              color: colorForDistro(data, distro),
              title: ws.title || ws.path,
              path: ws.path,
              busy: distroBusy,
              tooltip: distroBusy ? `${distro}:${ws.path} · ${t('sbConnecting')}` : `${distro}:${ws.path}`,
              onSelect: () => newWslSession(distro, { workspaceId: ws.workspaceId ?? null, path: ws.path }),
            })
          }
        }
        return out
      },
    }), 'dsh-workbench-wsl-bridge: remote provider registry')

    // 4. Shadow the hero workspace picker so new sessions can directly pick BOTH Windows
    //    and WSL workspaces, and shadow directoryFlow slots so "Add workspace" offers both.
    const desktopPicker = globalThis.__DSH_DIRECTORY_PICKER__
    const nativePick = desktopPicker !== undefined && typeof desktopPicker.pick === 'function'
      ? () => desktopPicker.pick()
      : () => context.uiWorkspace.pickDirectory()

    const HeroWorkspacePicker = withTranslate(context, WslHeroWorkspacePicker, {
      context,
      nativePick,
      openWslWorkspace,
      newWslSession,
    })
    context.slots.inject('conversation.hero.workspace', () => context.slots.register({
      name: 'conversation.hero.workspace',
      priority: -100,
    }, HeroWorkspacePicker))

    const DirectoryFlow = withTranslate(context, WslDirectoryFlow, { nativePick, openWslWorkspace })
    context.slots.inject('sidebar.workspaces.directoryFlow', () => context.slots.register({
      name: 'sidebar.workspaces.directoryFlow',
      priority: -100,
    }, DirectoryFlow))
    context.slots.inject('workspace.picker.directoryFlow', () => context.slots.register({
      name: 'workspace.picker.directoryFlow',
      priority: -100,
    }, DirectoryFlow))

    // 5. Global main view stage for frameless WSL workspaces (no extra sidebar.panellist entry).
    const Workbench = withTranslate(context, WslWorkbenchPanel, {})
    context.slots.inject('main', () => context.slots.register({
      name: 'main',
      key: PANEL_ID,
    }, Workbench))

    const removeWslWorkspace = async ({ distro, workspaceId = null, path = null }) => {
      if (!distro) return
      const res = await api('POST', {
        action: 'remove-wsl-workspace',
        distro,
        workspaceId,
        path,
      })
      if (res.state) {
        setSharedState((prev) => {
          const nextLive = { ...prev.guestLiveByDistro }
          if (nextLive[distro]?.workspaces) {
            nextLive[distro] = {
              ...nextLive[distro],
              workspaces: nextLive[distro].workspaces.filter((w) =>
                (workspaceId ? w.workspaceId !== workspaceId : true) && w.path !== path,
              ),
            }
          }
          const isRemovedActive = prev.activeTarget?.distro === distro
            && ((workspaceId !== null && prev.activeTarget?.workspaceId === workspaceId)
              || (path !== null && prev.activeTarget?.path === path))
          return {
            data: res.state,
            guestLiveByDistro: nextLive,
            ...(isRemovedActive ? { activeTarget: null } : {}),
          }
        })
      }
    }

    const openWslHostTab = async (distro, linuxPath = null) => {
      if (!distro) return
      const distroInfo = (getSharedState().data?.distros ?? []).find((d) => d.name === distro)
      const alreadyRunning = distroInfo?.host?.status === 'running' && Boolean(distroInfo?.host?.url)
      if (!alreadyRunning) {
        setDistroConnecting(distro, distroInfo?.probe && !distroInfo.probe.dshReady ? 'deploying' : 'starting')
      }
      try {
        const res = await api('POST', { action: 'start-host', distro })
        if (res.state) setSharedState({ data: res.state })
        const targetUrl = res.host?.authUrl || res.host?.url
        if (targetUrl) {
          if (typeof linuxPath === 'string' && linuxPath !== '') {
            await api('POST', { action: 'sync-workspace', distro, linuxPath }).catch(() => {})
          }
          window.open(targetUrl, '_blank', 'noopener')
        }
      } catch {
        openWorkbenchFor(distro, { autoStart: false, linuxPath })
      } finally {
        if (!alreadyRunning) setDistroConnecting(distro, null)
      }
    }

    // 6. Persistent `shell.overlay` layer: keep-alive WSL iframe pool + unified left-sidebar WSL section.
    const OverlayLayer = withTranslate(context, ({ t }) => h(React.Fragment, null, [
      h(WslFramePool, { key: 'pool', context }),
      h(WslSidebarPortal, {
        key: 'sidebar',
        openWslWorkspace,
        openWslSession,
        newWslSession,
        onWorkspaceContextMenu: (item, point) => {
          context.contextMenus?.open?.({
            kind: 'wsl-workspace',
            value: {
              distro: item.distro,
              workspaceId: item.workspaceId,
              path: item.path,
              title: item.title,
            },
          }, point)
        },
        t,
      }),
    ]))
    context.slots.inject('shell.overlay', () => context.slots.register({
      name: 'shell.overlay',
      id: `${PANEL_ID}-overlay`,
    }, OverlayLayer))

    // 7. Right-click context menu for unified sidebar WSL workspaces (matches native Windows workspace context menu).
    context.effect(() => context.contextMenus.register({
      id: 'dsh-workbench-wsl.wsl-workspace',
      target: 'wsl-workspace',
      order: 100,
      resolve: (target) => {
        const t = makeTranslate(context)
        return [
          {
            id: 'open-wsl-tab',
            label: t('ctxOpenTab'),
            run: () => openWslHostTab(target.distro, target.path),
          },
          {
            id: 'delete-wsl-workspace',
            label: t('ctxDeleteWorkspace'),
            icon: { key: 'workspace.delete' },
            danger: true,
            separatorBefore: true,
            run: () => removeWslWorkspace(target),
          },
        ]
      },
    }), 'dsh-workbench-wsl-bridge: wsl-workspace context menu')

    // 8. Right-click context menu on any legacy `\\wsl.localhost\...` workspace to jump straight into its Linux DSH Host.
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
            run: () => openWslHostTab(distro, linuxPath),
          },
        ]
      },
    }), 'dsh-workbench-wsl-bridge: workspace context menu')
  },
}
