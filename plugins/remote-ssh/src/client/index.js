/**
 * dsh-workbench · Remote SSH — Client entry.
 *
 * - Guest mode (inside remote SSH Linux DSH Host): installs frameless embed mode +
 *   postMessage control/sync bridge when embedded inside local DSH, plus icon styling.
 * - Controller mode (local DSH): renders unified Remote SSH workspaces/sessions inside
 *   the native left sidebar and hosts a keep-alive frameless Linux DSH iframe pool in
 *   `shell.overlay`, plus registers into the shared remote-provider registry so it
 *   coexists seamlessly with `wsl-bridge`.
 */
import { React, h } from '../../../../shared/client/react.js'
import { registerRemoteProvider } from '../../../../shared/client/remote-registry.js'
import {
  api,
  bootInfo,
  ensureHostMounted,
  expectedFrameKey,
  getSharedState,
  hostsWithWorkspaces,
  isHostConnecting,
  PANEL_ID,
  refreshState,
  sendFrameCommand,
  setHostConnecting,
  setSharedState,
  storeListeners,
  workspaceKey,
  workspacesForHost,
} from './api.js'
import { SshDirectoryFlow, SshDirectoryTab } from './components/directory-flow.js'
import { SshFramePool } from './components/frame-pool.js'
import { SshHeroWorkspacePicker } from './components/hero-workspace-picker.js'
import { SshIcon } from './components/icons.js'
import { SshSettingsPage } from './components/settings-page.js'
import { SshSidebarPortal } from './components/sidebar-workspaces.js'
import { SshWorkbenchPanel } from './components/workbench-panel.js'
import { installGuestEmbedBridge } from './features/guest-embed.js'
import { colorForHost, installWorkspaceIconStyler } from './features/icon-styler.js'
import { makeTranslate, withTranslate } from './i18n/index.js'

export default {
  inject: ['slots', 'locale', 'workspaces', 'uiWorkspace', 'layout', 'contextMenus'],
  apply(context) {
    const isGuest = bootInfo.mode === 'guest'
    const isController = bootInfo.mode === 'controller' || (!isGuest && bootInfo.mode !== 'unsupported')

    // 1. Dynamic Remote SSH workspace icon styler (active in Guest mode).
    context.effect(() => installWorkspaceIconStyler(context), 'dsh-workbench-remote-ssh: icon styler')

    // 2. Guest mode: install frameless embed CSS + postMessage navigation/state sync bridge.
    if (isGuest) {
      context.effect(() => installGuestEmbedBridge(context), 'dsh-workbench-remote-ssh: guest embed bridge')
    }

    const startInFlightByHost = new Map()
    const pendingNavByHost = new Map()
    const autoConnectedHosts = new Set()
    const bootPollTimers = new Map()
    let pluginDisposed = false

    context.effect(() => () => {
      pluginDisposed = true
      for (const id of bootPollTimers.values()) clearInterval(id)
      bootPollTimers.clear()
    }, 'dsh-workbench-remote-ssh: boot poll cleanup')

    const dispatchNav = (hostId, nav) => {
      ensureHostMounted(hostId)
      if (!nav) return
      const { workspaceId, path, sessionId, commandType } = nav
      if (commandType === 'select-session' && sessionId) {
        sendFrameCommand(hostId, { type: 'select-session', sessionId, workspaceId, path })
      } else if (commandType === 'new-session' && (workspaceId || path)) {
        sendFrameCommand(hostId, { type: 'new-session', workspaceId, path })
      } else if (workspaceId || path) {
        sendFrameCommand(hostId, { type: 'select-workspace', workspaceId, path })
      }
    }

    const startRemoteHost = (hostId, { nav = null, warmFrame = true } = {}) => {
      if (!hostId) return
      if (nav !== null) pendingNavByHost.set(hostId, nav)

      const hostInfo = (getSharedState().data?.hosts ?? []).find((item) => item.id === hostId)
      const phase = hostInfo?.hostState?.status === 'deploying' || (hostInfo?.probe && !hostInfo.probe.dshReady)
        ? 'deploying'
        : 'starting'
      setHostConnecting(hostId, phase)

      if (startInFlightByHost.has(hostId)) return

      const job = (async () => {
        try {
          const res = await api('POST', { action: 'start-host', hostId })
          const latestNav = pendingNavByHost.get(hostId) ?? null
          pendingNavByHost.delete(hostId)

          if (res.ok) {
            const nextState = res.state ?? getSharedState().data
            const nextInfo = (nextState?.hosts ?? []).find((item) => item.id === hostId)
            const isNowRunning = nextInfo?.hostState?.status === 'running' && Boolean(nextInfo?.hostState?.url)
            const shouldMount = isNowRunning && (warmFrame || latestNav !== null)

            setSharedState((prev) => {
              const nextConnecting = { ...prev.connectingByHost }
              delete nextConnecting[hostId]
              const nextErrors = { ...prev.connectErrorByHost }
              delete nextErrors[hostId]
              const nextWarming = { ...prev.warmingFrameByHost }
              const nextMounted = shouldMount && !prev.mountedHosts.includes(hostId)
                ? [...prev.mountedHosts, hostId]
                : prev.mountedHosts
              if (shouldMount) {
                const key = expectedFrameKey(prev, nextInfo, hostId)
                if (key !== null && prev.readyFrameKeyByHost?.[hostId] !== key) {
                  nextWarming[hostId] = true
                }
              } else {
                delete nextWarming[hostId]
              }
              return {
                ...(res.state ? { data: res.state } : {}),
                connectingByHost: nextConnecting,
                connectErrorByHost: nextErrors,
                warmingFrameByHost: nextWarming,
                mountedHosts: nextMounted,
              }
            })

            if (latestNav !== null) {
              if (typeof latestNav.path === 'string' && latestNav.path !== '' && latestNav.workspaceId === null) {
                const synced = await api('POST', { action: 'sync-workspace', hostId, linuxPath: latestNav.path }).catch(() => null)
                if (synced?.state) setSharedState({ data: synced.state })
              }
              dispatchNav(hostId, latestNav)
            }
          } else {
            setSharedState((prev) => {
              const nextConnecting = { ...prev.connectingByHost }
              delete nextConnecting[hostId]
              const nextWarming = { ...prev.warmingFrameByHost }
              delete nextWarming[hostId]
              const nextErrors = { ...prev.connectErrorByHost }
              if (res.error) nextErrors[hostId] = String(res.error)
              return {
                ...(res.state ? { data: res.state } : {}),
                connectingByHost: nextConnecting,
                warmingFrameByHost: nextWarming,
                connectErrorByHost: nextErrors,
              }
            })
          }
        } catch (error) {
          pendingNavByHost.delete(hostId)
          const message = error instanceof Error ? error.message : String(error)
          setSharedState((prev) => {
            const nextConnecting = { ...prev.connectingByHost }
            delete nextConnecting[hostId]
            const nextWarming = { ...prev.warmingFrameByHost }
            delete nextWarming[hostId]
            return {
              connectingByHost: nextConnecting,
              warmingFrameByHost: nextWarming,
              connectErrorByHost: { ...prev.connectErrorByHost, [hostId]: message },
            }
          })
          await refreshState()
        } finally {
          startInFlightByHost.delete(hostId)
        }
      })()
      startInFlightByHost.set(hostId, job)
    }

    const watchDeployingHost = (hostId) => {
      if (bootPollTimers.has(hostId) || pluginDisposed) return
      const id = setInterval(() => {
        if (pluginDisposed) {
          clearInterval(id)
          bootPollTimers.delete(hostId)
          return
        }
        void refreshState().then((fresh) => {
          if (pluginDisposed) return
          const info = (fresh?.hosts ?? []).find((item) => item.id === hostId)
          const status = info?.hostState?.status ?? 'stopped'
          if (status === 'deploying' || status === 'starting') return
          clearInterval(id)
          bootPollTimers.delete(hostId)
          if (status === 'running' && info?.hostState?.url) {
            setSharedState((prev) => {
              const nextConnecting = { ...prev.connectingByHost }
              delete nextConnecting[hostId]
              const nextWarming = { ...prev.warmingFrameByHost }
              const key = expectedFrameKey(prev, info, hostId)
              if (key !== null && prev.readyFrameKeyByHost?.[hostId] !== key) {
                nextWarming[hostId] = true
              }
              return {
                connectingByHost: nextConnecting,
                warmingFrameByHost: nextWarming,
                mountedHosts: prev.mountedHosts.includes(hostId)
                  ? prev.mountedHosts
                  : [...prev.mountedHosts, hostId],
              }
            })
          } else {
            setHostConnecting(hostId, null)
          }
        })
      }, 1200)
      bootPollTimers.set(hostId, id)
    }

    // Warm state on boot and auto-connect any SSH host that already has saved SSH workspaces.
    void refreshState({
      onBeforeCommit: isController
        ? (data, prev) => {
          const targets = hostsWithWorkspaces(data).filter((hostId) => !autoConnectedHosts.has(hostId))
          if (targets.length === 0) return {}
          const nextConnecting = { ...prev.connectingByHost }
          const nextWarming = { ...prev.warmingFrameByHost }
          const nextMounted = [...prev.mountedHosts]
          for (const hostId of targets) {
            const info = (data?.hosts ?? []).find((item) => item.id === hostId)
            const rawStatus = info?.hostState?.status ?? 'stopped'
            if (rawStatus === 'running' && info?.hostState?.url) {
              if (!nextMounted.includes(hostId)) nextMounted.push(hostId)
              const key = expectedFrameKey(prev, info, hostId)
              if (key !== null && prev.readyFrameKeyByHost?.[hostId] !== key) {
                nextWarming[hostId] = true
              }
            } else if (rawStatus === 'stopped' || rawStatus === 'starting' || rawStatus === 'deploying') {
              nextConnecting[hostId] = (rawStatus === 'deploying' || (info?.probe && !info.probe.dshReady))
                ? 'deploying'
                : 'starting'
            }
          }
          return {
            connectingByHost: nextConnecting,
            warmingFrameByHost: nextWarming,
            mountedHosts: nextMounted,
          }
        }
        : null,
    }).then((data) => {
      if (!isController || pluginDisposed || !data) return
      const targets = hostsWithWorkspaces(data).filter((hostId) => !autoConnectedHosts.has(hostId))
      for (const hostId of targets) {
        autoConnectedHosts.add(hostId)
        const info = (data.hosts ?? []).find((item) => item.id === hostId)
        const rawStatus = info?.hostState?.status ?? 'stopped'
        if (rawStatus === 'stopped' || rawStatus === 'starting') {
          startRemoteHost(hostId, { nav: null, warmFrame: true })
        } else if (rawStatus === 'deploying') {
          watchDeployingHost(hostId)
        }
      }
    })

    const activateHostTarget = (hostId, {
      workspaceId = null,
      path = null,
      sessionId = null,
      commandType = 'select-workspace',
      autoStart = true,
    } = {}) => {
      if (!hostId) return
      const target = { hostId, workspaceId, path, sessionId }
      const nav = { workspaceId, path, sessionId, commandType }
      setSharedState({
        selectedHost: hostId,
        activeTarget: target,
      })
      try { context.layout?.closeRightbar?.() } catch { /* ignore */ }
      try { context.layout?.selectPanel?.(PANEL_ID) } catch { /* ignore */ }

      const hostInfo = (getSharedState().data?.hosts ?? []).find((item) => item.id === hostId)
      const isRunning = hostInfo?.hostState?.status === 'running' && Boolean(hostInfo?.hostState?.url)

      if (isRunning) {
        dispatchNav(hostId, nav)
        return
      }

      if (!autoStart) return

      startRemoteHost(hostId, { nav, warmFrame: true })
    }

    const openSshWorkspace = (hostId, { workspaceId = null, path = null, autoStart = true } = {}) => {
      activateHostTarget(hostId, { workspaceId, path, sessionId: null, commandType: 'select-workspace', autoStart })
    }

    const openSshSession = (hostId, { workspaceId = null, path = null, sessionId = null } = {}) => {
      activateHostTarget(hostId, { workspaceId, path, sessionId, commandType: 'select-session', autoStart: true })
    }

    const newSshSession = (hostId, { workspaceId = null, path = null } = {}) => {
      activateHostTarget(hostId, { workspaceId, path, sessionId: null, commandType: 'new-session', autoStart: true })
    }

    const openWorkbenchFor = (hostId, { autoStart = false, linuxPath = null } = {}) => {
      activateHostTarget(hostId, { workspaceId: null, path: linuxPath, sessionId: null, commandType: 'select-workspace', autoStart })
    }

    // 3. Settings section (Controller & Guest).
    const SettingsPage = withTranslate(context, SshSettingsPage, { openWorkbenchFor })
    context.slots.inject('settings.section', () => context.slots.register({
      name: 'settings.section',
      id: PANEL_ID,
      order: 27,
      label: () => makeTranslate(context)('sectionTitle'),
    }, SettingsPage))

    context.slots.inject('settings.section.icon', () => context.slots.register({
      name: 'settings.section.icon',
      id: PANEL_ID,
      order: 27,
      label: () => makeTranslate(context)('sectionTitle'),
    }, SshIcon))

    if (!isController) return

    // 4. Register as a remote workspace provider so wsl-bridge & remote-ssh seamlessly
    //    share the Add Workspace modal tabs and Hero Workspace Picker when both are installed.
    const SshDirectoryTabBound = withTranslate(context, SshDirectoryTab, { openSshWorkspace })
    context.effect(() => registerRemoteProvider({
      id: 'ssh',
      order: 20,
      getTabLabel: () => makeTranslate(context)('modeSsh'),
      getSectionLabel: () => makeTranslate(context)('sbHeading'),
      DirectoryTab: SshDirectoryTabBound,
      subscribe: (listener) => {
        storeListeners.add(listener)
        return () => { storeListeners.delete(listener) }
      },
      getHeroItems: () => {
        const store = getSharedState()
        const data = store.data
        const t = makeTranslate(context)
        const showBadge = data?.settings?.showHostBadge !== false
        const visibleHosts = (data?.hosts ?? []).filter((item) => !item.hidden)
        const hostIds = new Set(visibleHosts.map((item) => item.id))
        for (const key of Object.keys(data?.sshWorkspaces ?? {})) hostIds.add(key)
        for (const key of Object.keys(store.guestLiveByHost ?? {})) hostIds.add(key)

        const out = []
        for (const hostId of hostIds) {
          const hostInfo = (data?.hosts ?? []).find((item) => item.id === hostId)
          if (hostInfo?.hidden) continue
          const hostLabel = hostInfo?.label || hostId
          const hostBusy = isHostConnecting(store, hostInfo, hostId)
          const wsList = workspacesForHost(store, hostId)
          for (const ws of wsList) {
            out.push({
              key: workspaceKey(hostId, ws.path),
              badge: hostLabel,
              showBadge,
              color: colorForHost(data, hostId),
              title: ws.title || ws.path,
              path: ws.path,
              busy: hostBusy,
              tooltip: hostBusy ? `${hostLabel}:${ws.path} · ${t('sbConnecting')}` : `${hostLabel}:${ws.path}`,
              onSelect: () => newSshSession(hostId, { workspaceId: ws.workspaceId ?? null, path: ws.path }),
            })
          }
        }
        return out
      },
    }), 'dsh-workbench-remote-ssh: remote provider registry')

    // 5. Shadow the hero workspace picker & directoryFlow slots (cooperating with other registered providers).
    // WSL uses -100 and renders both providers when installed. SSH takes over when WSL is absent.
    const workspaceSlotPriority = -99
    const desktopPicker = globalThis.__DSH_DIRECTORY_PICKER__
    const nativePick = desktopPicker !== undefined && typeof desktopPicker.pick === 'function'
      ? () => desktopPicker.pick()
      : () => context.uiWorkspace.pickDirectory()

    const HeroWorkspacePicker = withTranslate(context, SshHeroWorkspacePicker, {
      context,
      nativePick,
      openSshWorkspace,
      newSshSession,
    })
    context.slots.inject('conversation.hero.workspace', () => context.slots.register({
      name: 'conversation.hero.workspace',
      priority: workspaceSlotPriority,
    }, HeroWorkspacePicker))

    const DirectoryFlow = withTranslate(context, SshDirectoryFlow, { nativePick, openSshWorkspace })
    context.slots.inject('sidebar.workspaces.directoryFlow', () => context.slots.register({
      name: 'sidebar.workspaces.directoryFlow',
      priority: workspaceSlotPriority,
    }, DirectoryFlow))
    context.slots.inject('workspace.picker.directoryFlow', () => context.slots.register({
      name: 'workspace.picker.directoryFlow',
      priority: workspaceSlotPriority,
    }, DirectoryFlow))

    // 6. Global main view stage for frameless Remote SSH workspaces.
    const Workbench = withTranslate(context, SshWorkbenchPanel, {})
    context.slots.inject('main', () => context.slots.register({
      name: 'main',
      key: PANEL_ID,
    }, Workbench))

    const removeSshWorkspace = async ({ hostId, workspaceId = null, path = null }) => {
      if (!hostId) return
      const res = await api('POST', {
        action: 'remove-ssh-workspace',
        hostId,
        workspaceId,
        path,
      })
      if (res.state) {
        setSharedState((prev) => {
          const nextLive = { ...prev.guestLiveByHost }
          if (nextLive[hostId]?.workspaces) {
            nextLive[hostId] = {
              ...nextLive[hostId],
              workspaces: nextLive[hostId].workspaces.filter((w) =>
                (workspaceId ? w.workspaceId !== workspaceId : true) && w.path !== path,
              ),
            }
          }
          const isRemovedActive = prev.activeTarget?.hostId === hostId
            && ((workspaceId !== null && prev.activeTarget?.workspaceId === workspaceId)
              || (path !== null && prev.activeTarget?.path === path))
          return {
            data: res.state,
            guestLiveByHost: nextLive,
            ...(isRemovedActive ? { activeTarget: null } : {}),
          }
        })
      }
    }

    const openSshHostTab = async (hostId, linuxPath = null) => {
      if (!hostId) return
      const hostInfo = (getSharedState().data?.hosts ?? []).find((item) => item.id === hostId)
      const alreadyRunning = hostInfo?.hostState?.status === 'running' && Boolean(hostInfo?.hostState?.url)
      if (!alreadyRunning) {
        setHostConnecting(hostId, hostInfo?.probe && !hostInfo.probe.dshReady ? 'deploying' : 'starting')
      }
      try {
        const res = await api('POST', { action: 'start-host', hostId })
        if (res.state) setSharedState({ data: res.state })
        const targetUrl = res.host?.proxyPath || res.host?.authUrl || res.host?.url
        if (targetUrl) {
          if (typeof linuxPath === 'string' && linuxPath !== '') {
            await api('POST', { action: 'sync-workspace', hostId, linuxPath }).catch(() => {})
          }
          window.open(targetUrl, '_blank', 'noopener')
        }
      } catch {
        openWorkbenchFor(hostId, { autoStart: false, linuxPath })
      } finally {
        if (!alreadyRunning) setHostConnecting(hostId, null)
      }
    }

    // 7. Persistent `shell.overlay` layer: keep-alive SSH iframe pool + unified left-sidebar SSH section.
    const OverlayLayer = withTranslate(context, ({ t }) => h(React.Fragment, null, [
      h(SshFramePool, { key: 'pool', context }),
      h(SshSidebarPortal, {
        key: 'sidebar',
        openSshWorkspace,
        openSshSession,
        newSshSession,
        onWorkspaceContextMenu: (item, point) => {
          context.contextMenus?.open?.({
            kind: 'ssh-workspace',
            value: {
              hostId: item.hostId,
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

    // 8. Right-click context menu for unified sidebar Remote SSH workspaces.
    context.effect(() => context.contextMenus.register({
      id: 'dsh-workbench-ssh.ssh-workspace',
      target: 'ssh-workspace',
      order: 100,
      resolve: (target) => {
        const t = makeTranslate(context)
        return [
          {
            id: 'open-ssh-tab',
            label: t('ctxOpenTab'),
            run: () => openSshHostTab(target.hostId, target.path),
          },
          {
            id: 'delete-ssh-workspace',
            label: t('ctxDeleteWorkspace'),
            icon: { key: 'workspace.delete' },
            danger: true,
            separatorBefore: true,
            run: () => removeSshWorkspace(target),
          },
        ]
      },
    }), 'dsh-workbench-remote-ssh: ssh-workspace context menu')
  },
}
