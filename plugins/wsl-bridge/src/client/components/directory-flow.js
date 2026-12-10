import { React, ReactDOM, h } from '../../../../../shared/client/react.js'
import { useRemoteProviders } from '../../../../../shared/client/remote-registry.js'
import { api, refreshState, setSharedState, useSharedState } from '../api.js'
import { colorForDistro } from '../features/icon-styler.js'
import CSS from '../styles/wsl-bridge.css'
import { FolderSvg, WslIcon } from './icons.js'

/**
 * Self-contained WSL directory browser tab (body + footer) usable as a foreign
 * provider tab when another remote bridge (e.g. `remote-ssh`) owns `directoryFlow`.
 */
export function WslDirectoryTab({ open, busy, onCancel, openWslWorkspace, t }) {
  const store = useSharedState()
  const data = store.data
  const settings = data?.settings ?? {}
  const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden)

  const [loadingDistros, setLoadingDistros] = React.useState(false)
  const [distro, setDistro] = React.useState(null)
  const [pathInput, setPathInput] = React.useState('~')
  const [curPath, setCurPath] = React.useState('~')
  const [parentPath, setParentPath] = React.useState(null)
  const [homePath, setHomePath] = React.useState('~')
  const [entries, setEntries] = React.useState([])
  const [showHidden, setShowHidden] = React.useState(false)
  const [loadingDir, setLoadingDir] = React.useState(false)
  const [dirError, setDirError] = React.useState(null)
  const [creatingFolder, setCreatingFolder] = React.useState(false)
  const [newFolderName, setNewFolderName] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)
  const [probing, setProbing] = React.useState(false)
  const [deploying, setDeploying] = React.useState(false)

  const loadDirectory = React.useCallback(async (targetDistro, targetPath, hidden) => {
    if (!targetDistro) return
    setLoadingDir(true)
    setDirError(null)
    try {
      const res = await api('POST', {
        action: 'list-dir',
        distro: targetDistro,
        path: targetPath || '~',
        showHidden: hidden,
      })
      if (res.ok === false) {
        setDirError(res.error || 'Directory not accessible')
        setEntries([])
      } else {
        setCurPath(res.path)
        setPathInput(res.path)
        setParentPath(res.parent ?? null)
        setHomePath(res.home ?? '~')
        setEntries(Array.isArray(res.entries) ? res.entries : [])
      }
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error))
      setEntries([])
    } finally {
      setLoadingDir(false)
    }
  }, [])

  const probeDistro = React.useCallback(async (name) => {
    if (!name) return null
    setProbing(true)
    try {
      const body = await api('POST', { action: 'inspect', distro: name })
      if (body.state) setSharedState({ data: body.state })
      return body.probe ?? null
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error))
      return null
    } finally {
      setProbing(false)
    }
  }, [])

  React.useEffect(() => {
    if (!open) return undefined
    let alive = true
    setSubmitting(false)
    setCreatingFolder(false)
    setNewFolderName('')
    setDirError(null)
    setLoadingDistros(true)
    void (async () => {
      const fresh = await refreshState()
      if (!alive) return
      setLoadingDistros(false)
      const freshSettings = fresh?.settings ?? settings
      const list = (fresh?.distros ?? []).filter((d) => !d.hidden)
      const chosen = freshSettings.lastDistro && list.some((d) => d.name === freshSettings.lastDistro)
        ? freshSettings.lastDistro
        : (list.find((d) => d.isDefault)?.name ?? list[0]?.name ?? null)
      setDistro(chosen)
      if (chosen !== null) {
        const listed = list.find((d) => d.name === chosen)
        const probed = listed?.probe ?? await probeDistro(chosen)
        if (!alive) return
        if (probed?.dshReady === true) {
          const startPath = freshSettings.lastPathByDistro?.[chosen] || '~'
          await loadDirectory(chosen, startPath, false)
        }
      }
    })()
    return () => { alive = false }
  }, [open])

  const selectedInfo = visibleDistros.find((d) => d.name === distro) ?? null
  const selectedProbe = selectedInfo?.probe ?? null
  const distroReady = selectedProbe?.dshReady === true
  const checkingDistro = probing && selectedProbe === null

  const handleSelectDistro = (name) => {
    setDistro(name)
    setCreatingFolder(false)
    setDirError(null)
    const listed = visibleDistros.find((d) => d.name === name)
    const saved = settings.lastPathByDistro?.[name] || '~'
    void (async () => {
      const probed = listed?.probe ?? await probeDistro(name)
      if (probed?.dshReady === true) await loadDirectory(name, saved, showHidden)
    })()
  }

  const handleDeployHost = async () => {
    if (!distro || deploying) return
    setDeploying(true)
    setDirError(null)
    try {
      const body = await api('POST', { action: 'start-host', distro })
      if (body.state) setSharedState({ data: body.state })
      const installed = body.state?.distros?.find((d) => d.name === distro)?.probe
      if (installed?.dshReady !== true) return
      const startPath = settings.lastPathByDistro?.[distro] || '~'
      await loadDirectory(distro, startPath, showHidden)
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error))
    } finally {
      setDeploying(false)
    }
  }

  const handleCreateFolder = async () => {
    const clean = newFolderName.trim()
    if (!clean || !distro) return
    try {
      const created = await api('POST', { action: 'mkdir', distro, parentPath: curPath, name: clean })
      setCreatingFolder(false)
      setNewFolderName('')
      await loadDirectory(distro, created.path, showHidden)
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error))
    }
  }

  const handleAddWsl = async () => {
    if (!distro || submitting || busy) return
    if (!distroReady) {
      setDirError(t('wslNotReadyTitle', { distro }))
      return
    }
    setSubmitting(true)
    setDirError(null)
    try {
      const targetPath = pathInput.trim() || curPath || '~'
      const res = await api('POST', {
        action: 'add-wsl-workspace',
        distro,
        linuxPath: targetPath,
      })
      if (res.state) setSharedState({ data: res.state })
      if (!res.ok) {
        setSubmitting(false)
        setDirError(res.error || 'Failed to add WSL workspace.')
        return
      }
      setSubmitting(false)
      onCancel()
      if (typeof openWslWorkspace === 'function') {
        openWslWorkspace(distro, {
          workspaceId: res.workspace?.workspaceId ?? null,
          path: res.workspace?.path ?? targetPath,
        })
      }
    } catch (error) {
      setSubmitting(false)
      setDirError(error instanceof Error ? error.message : String(error))
    }
  }

  const selectedColor = distro ? colorForDistro(data, distro) : '#10B981'

  const probeMeta = selectedProbe
    ? h('div', { key: 'meta', className: 'wslb-meta-grid', style: { width: '100%', textAlign: 'left' } }, [
      h('div', { key: 'n', className: 'wslb-meta-item' }, [
        h('span', { key: 'k', className: 'wslb-meta-k' }, t('envNode')),
        h('span', { key: 'v', className: 'wslb-meta-v' }, selectedProbe.nodeVersion || t('envMissing')),
      ]),
      h('div', { key: 'd', className: 'wslb-meta-item' }, [
        h('span', { key: 'k', className: 'wslb-meta-k' }, t('envDsh')),
        h('span', { key: 'v', className: 'wslb-meta-v' }, selectedProbe.dshReady ? (selectedProbe.dshVersion || t('envInstalled')) : t('envMissing')),
      ]),
      h('div', { key: 'c', className: 'wslb-meta-item' }, [
        h('span', { key: 'k', className: 'wslb-meta-k' }, t('envCliBridge')),
        h('span', { key: 'v', className: 'wslb-meta-v' }, selectedProbe.hasCliBridge ? t('envInstalled') : t('envMissing')),
      ]),
      h('div', { key: 'cl', className: 'wslb-meta-item' }, [
        h('span', { key: 'k', className: 'wslb-meta-k' }, t('envClis')),
        h('span', { key: 'v', className: 'wslb-meta-v' }, selectedProbe.clis?.length ? selectedProbe.clis.map((c) => c.id).join(', ') : t('envNone')),
      ]),
    ])
    : null

  const wslPane = loadingDistros && visibleDistros.length === 0
    ? [h('div', { className: 'wslb-dir-empty', key: 'loadingdistros' }, t('readingHost'))]
    : visibleDistros.length === 0
      ? [h('div', { className: 'wslb-dir-empty', key: 'nodistro' }, t('distrosEmpty'))]
      : [
        h('div', { className: 'wslb-distro-bar', key: 'dbar' }, visibleDistros.map((item) => {
          const accent = colorForDistro(data, item.name)
          const active = item.name === distro
          const ready = item.probe?.dshReady === true
          const running = item.host?.status === 'running'
          const pill = running ? t('wslHostRunningPill') : ready ? t('wslHostDeployedPill') : t('wslHostMissingPill')
          return h('button', {
            key: item.name,
            type: 'button',
            className: 'wslb-distro-chip',
            'data-active': String(active),
            style: { '--wslb-accent': accent },
            onClick: () => handleSelectDistro(item.name),
          }, [
            h('span', { key: 'c', className: 'wslb-dot', 'data-state': running ? 'running' : (ready ? 'idle' : 'error') }),
            h('span', { key: 'n' }, item.name),
            h('span', {
              key: 'p',
              className: 'wslb-pill',
              'data-tone': running ? 'ok' : (ready ? 'warn' : undefined),
              style: { padding: '0 5px', fontSize: '10px' },
            }, pill),
          ])
        })),

        dirError ? h('div', { key: 'err', className: 'wslb-error' }, dirError) : null,

        checkingDistro
          ? h('div', { className: 'wslb-dir-empty', key: 'checking' }, t('wslChecking'))
          : !distroReady
            ? h('div', { className: 'wslb-win-box', key: 'setup' }, [
              h(WslIcon, { key: 'ic', size: 30 }),
              h('div', { key: 'st', style: { fontSize: '14px', fontWeight: 600 } }, t('wslNotReadyTitle', { distro: distro ?? 'WSL' })),
              h('div', { key: 'sd', className: 'wslb-desc' }, t('wslNotReadyDesc', { distro: distro ?? 'WSL' })),
              probeMeta,
              deploying
                ? h('div', { key: 'dh', className: 'wslb-desc' }, t('wslDeployingHint', { distro: distro ?? 'WSL' }))
                : h('button', {
                  key: 'dep',
                  type: 'button',
                  className: 'wslb-btn',
                  'data-primary': 'true',
                  disabled: !distro || deploying,
                  onClick: () => void handleDeployHost(),
                }, t('wslDeployBtn')),
              h('div', { key: 'hint', className: 'wslb-desc', style: { fontSize: '12px' } }, t('wslNotReadyHint')),
              h('div', { key: 'more', className: 'wslb-desc', style: { fontSize: '12px' } }, t('wslUnavailableHint')),
            ])
            : [
              h('form', {
                key: 'pbar',
                className: 'wslb-path-bar',
                onSubmit: (e) => {
                  e.preventDefault()
                  if (distro) void loadDirectory(distro, pathInput, showHidden)
                },
              }, [
                h('button', {
                  key: 'home', type: 'button', className: 'wslb-btn',
                  onClick: () => distro && void loadDirectory(distro, homePath || '~', showHidden),
                }, '~'),
                h('button', {
                  key: 'root', type: 'button', className: 'wslb-btn',
                  onClick: () => distro && void loadDirectory(distro, '/', showHidden),
                }, '/'),
                h('button', {
                  key: 'up', type: 'button', className: 'wslb-btn',
                  disabled: parentPath === null,
                  onClick: () => distro && parentPath && void loadDirectory(distro, parentPath, showHidden),
                }, t('wslUp')),
                h('input', {
                  key: 'inp',
                  type: 'text',
                  className: 'wslb-input wslb-path-input',
                  value: pathInput,
                  placeholder: t('wslPathPlaceholder'),
                  onChange: (e) => setPathInput(e.target.value),
                }),
                h('button', { key: 'go', type: 'submit', className: 'wslb-btn' }, t('wslGo')),
                h('button', {
                  key: 'mk', type: 'button', className: 'wslb-btn',
                  onClick: () => setCreatingFolder((v) => !v),
                }, `+ ${t('wslNewFolder')}`),
              ]),

              creatingFolder
                ? h('div', { key: 'mkrow', className: 'wslb-path-bar' }, [
                  h('input', {
                    key: 'mki',
                    type: 'text',
                    className: 'wslb-input wslb-path-input',
                    autoFocus: true,
                    value: newFolderName,
                    placeholder: t('wslFolderNamePlaceholder'),
                    onChange: (e) => setNewFolderName(e.target.value),
                    onKeyDown: (e) => {
                      if (e.key === 'Enter') { e.preventDefault(); void handleCreateFolder() }
                    },
                  }),
                  h('button', { key: 'mkok', type: 'button', className: 'wslb-btn', 'data-primary': 'true', onClick: () => void handleCreateFolder() }, t('wslCreate')),
                  h('button', { key: 'mkc', type: 'button', className: 'wslb-btn', onClick: () => setCreatingFolder(false) }, t('wslCancel')),
                ])
                : null,

              h('div', { key: 'list', className: 'wslb-dir-list' }, loadingDir
                ? h('div', { className: 'wslb-dir-empty' }, t('wslLoadingDir'))
                : entries.length === 0
                  ? h('div', { className: 'wslb-dir-empty' }, t('wslEmptyDir'))
                  : entries.map((entry) => h('button', {
                    key: entry.path,
                    type: 'button',
                    className: 'wslb-dir-item',
                    onClick: () => distro && void loadDirectory(distro, entry.path, showHidden),
                  }, [
                    h(FolderSvg, { key: 'ic', color: selectedColor }),
                    h('span', { key: 'nm', style: { flex: '1 1 auto', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, entry.name),
                    entry.isSymlink ? h('span', { key: 'sl', className: 'wslb-pill' }, '→') : null,
                  ]))),

              h('div', { key: 'opts', className: 'wslb-row' }, [
                h('label', { key: 'hid', className: 'wslb-check', style: { fontSize: '12px' } }, [
                  h('input', {
                    key: 'cb', type: 'checkbox', checked: showHidden,
                    onChange: (e) => {
                      const next = e.target.checked
                      setShowHidden(next)
                      if (distro) void loadDirectory(distro, curPath, next)
                    },
                  }),
                  h('span', { key: 'lb' }, t('wslShowHidden')),
                ]),
                h('span', { key: 'native-hint', className: 'wslb-unc' }, t('wslNativeRunHint', { distro: distro ?? 'WSL', path: pathInput || curPath })),
              ]),
            ],
      ]

  return h(React.Fragment, null, [
    h('style', { key: 'css' }, CSS),
    h('div', { className: 'wslb-modal-body', key: 'body-wsl' }, wslPane),
    h('div', { className: 'wslb-modal-foot', key: 'foot-wsl' }, [
      h('button', {
        key: 'cancel', type: 'button', className: 'wslb-btn',
        disabled: busy || submitting,
        onClick: () => onCancel(),
      }, t('wslCancel')),
      h('button', {
        key: 'confirm', type: 'button', className: 'wslb-btn', 'data-primary': 'true',
        disabled: !distro || !distroReady || busy || submitting || loadingDir || deploying,
        onClick: () => void handleAddWsl(),
      }, submitting ? t('wslAdding') : t('wslAddBtn')),
    ]),
  ])
}

export function WslDirectoryFlow({
  open,
  busy,
  onPicked,
  onCancel,
  onError,
  nativePick,
  openWslWorkspace,
  forceWslTab = false,
  t,
}) {
  const store = useSharedState()
  const data = store.data
  const settings = data?.settings ?? {}
  const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden)
  const providers = useRemoteProviders()
  const extraProviders = providers.filter((p) => p.id !== 'wsl' && typeof p.DirectoryTab === 'function')

  const [tab, setTab] = React.useState('wsl')
  const [loadingDistros, setLoadingDistros] = React.useState(false)
  const [distro, setDistro] = React.useState(null)
  const [pathInput, setPathInput] = React.useState('~')
  const [curPath, setCurPath] = React.useState('~')
  const [parentPath, setParentPath] = React.useState(null)
  const [homePath, setHomePath] = React.useState('~')
  const [entries, setEntries] = React.useState([])
  const [showHidden, setShowHidden] = React.useState(false)
  const [loadingDir, setLoadingDir] = React.useState(false)
  const [dirError, setDirError] = React.useState(null)
  const [creatingFolder, setCreatingFolder] = React.useState(false)
  const [newFolderName, setNewFolderName] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)
  const [pickingNative, setPickingNative] = React.useState(false)
  const [probing, setProbing] = React.useState(false)
  const [deploying, setDeploying] = React.useState(false)

  const loadDirectory = React.useCallback(async (targetDistro, targetPath, hidden) => {
    if (!targetDistro) return
    setLoadingDir(true)
    setDirError(null)
    try {
      const res = await api('POST', {
        action: 'list-dir',
        distro: targetDistro,
        path: targetPath || '~',
        showHidden: hidden,
      })
      if (res.ok === false) {
        setDirError(res.error || 'Directory not accessible')
        setEntries([])
      } else {
        setCurPath(res.path)
        setPathInput(res.path)
        setParentPath(res.parent ?? null)
        setHomePath(res.home ?? '~')
        setEntries(Array.isArray(res.entries) ? res.entries : [])
      }
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error))
      setEntries([])
    } finally {
      setLoadingDir(false)
    }
  }, [])

  const probeDistro = React.useCallback(async (name) => {
    if (!name) return null
    setProbing(true)
    try {
      const body = await api('POST', { action: 'inspect', distro: name })
      if (body.state) setSharedState({ data: body.state })
      return body.probe ?? null
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error))
      return null
    } finally {
      setProbing(false)
    }
  }, [])

  React.useEffect(() => {
    if (!open) return undefined
    let alive = true
    setSubmitting(false)
    setPickingNative(false)
    setCreatingFolder(false)
    setNewFolderName('')
    setDirError(null)
    setLoadingDistros(true)
    void (async () => {
      const fresh = await refreshState()
      if (!alive) return
      setLoadingDistros(false)
      const freshSettings = fresh?.settings ?? settings
      const nextTab = forceWslTab
        ? 'wsl'
        : freshSettings.defaultPickerTab === 'windows'
          ? 'windows'
          : freshSettings.defaultPickerTab === 'wsl'
            ? 'wsl'
            : (freshSettings.lastPickerTab === 'windows' ? 'windows' : 'wsl')
      setTab(nextTab)
      const list = (fresh?.distros ?? []).filter((d) => !d.hidden)
      const chosen = freshSettings.lastDistro && list.some((d) => d.name === freshSettings.lastDistro)
        ? freshSettings.lastDistro
        : (list.find((d) => d.isDefault)?.name ?? list[0]?.name ?? null)
      setDistro(chosen)
      if (chosen !== null) {
        const listed = list.find((d) => d.name === chosen)
        const probed = listed?.probe ?? await probeDistro(chosen)
        if (!alive) return
        if (probed?.dshReady === true) {
          const startPath = freshSettings.lastPathByDistro?.[chosen] || '~'
          await loadDirectory(chosen, startPath, false)
        }
      }
    })()
    return () => { alive = false }
  }, [open, forceWslTab])

  React.useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape' && !busy && !submitting && !pickingNative) {
        event.preventDefault()
        onCancel()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, busy, submitting, pickingNative, onCancel])

  if (!open) return null

  const selectedInfo = visibleDistros.find((d) => d.name === distro) ?? null
  const selectedProbe = selectedInfo?.probe ?? null
  const distroReady = selectedProbe?.dshReady === true
  const checkingDistro = probing && selectedProbe === null

  const handlePickWindows = async () => {
    if (pickingNative || busy) return
    setPickingNative(true)
    try {
      void api('POST', { action: 'settings', patch: { lastPickerTab: 'windows' } }).catch(() => {})
      const picked = await nativePick()
      setPickingNative(false)
      if (picked === null || picked === undefined) onCancel()
      else onPicked(picked)
    } catch (error) {
      setPickingNative(false)
      onError(error instanceof Error ? error.message : String(error))
    }
  }

  const handleSelectDistro = (name) => {
    setDistro(name)
    setCreatingFolder(false)
    setDirError(null)
    const listed = visibleDistros.find((d) => d.name === name)
    const saved = settings.lastPathByDistro?.[name] || '~'
    void (async () => {
      const probed = listed?.probe ?? await probeDistro(name)
      if (probed?.dshReady === true) await loadDirectory(name, saved, showHidden)
    })()
  }

  const handleDeployHost = async () => {
    if (!distro || deploying) return
    setDeploying(true)
    setDirError(null)
    try {
      const body = await api('POST', { action: 'start-host', distro })
      if (body.state) setSharedState({ data: body.state })
      const installed = body.state?.distros?.find((d) => d.name === distro)?.probe
      if (installed?.dshReady !== true) return
      const startPath = settings.lastPathByDistro?.[distro] || '~'
      await loadDirectory(distro, startPath, showHidden)
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error))
    } finally {
      setDeploying(false)
    }
  }

  const handleCreateFolder = async () => {
    const clean = newFolderName.trim()
    if (!clean || !distro) return
    try {
      const created = await api('POST', { action: 'mkdir', distro, parentPath: curPath, name: clean })
      setCreatingFolder(false)
      setNewFolderName('')
      await loadDirectory(distro, created.path, showHidden)
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error))
    }
  }

  /**
   * Register the WSL directory natively inside the distro's Linux DSH Host (no
   * Windows 9P UNC registration), close the modal, and focus the unified WSL view.
   */
  const handleAddWsl = async () => {
    if (!distro || submitting || busy) return
    if (!distroReady) {
      setDirError(t('wslNotReadyTitle', { distro }))
      return
    }
    setSubmitting(true)
    setDirError(null)
    try {
      const targetPath = pathInput.trim() || curPath || '~'
      const res = await api('POST', {
        action: 'add-wsl-workspace',
        distro,
        linuxPath: targetPath,
      })
      if (res.state) setSharedState({ data: res.state })
      if (!res.ok) {
        setSubmitting(false)
        setDirError(res.error || 'Failed to add WSL workspace.')
        return
      }
      setSubmitting(false)
      onCancel()
      if (typeof openWslWorkspace === 'function') {
        openWslWorkspace(distro, {
          workspaceId: res.workspace?.workspaceId ?? null,
          path: res.workspace?.path ?? targetPath,
        })
      }
    } catch (error) {
      setSubmitting(false)
      setDirError(error instanceof Error ? error.message : String(error))
    }
  }

  const selectedColor = distro ? colorForDistro(data, distro) : '#10B981'

  const probeMeta = selectedProbe
    ? h('div', { key: 'meta', className: 'wslb-meta-grid', style: { width: '100%', textAlign: 'left' } }, [
      h('div', { key: 'n', className: 'wslb-meta-item' }, [
        h('span', { key: 'k', className: 'wslb-meta-k' }, t('envNode')),
        h('span', { key: 'v', className: 'wslb-meta-v' }, selectedProbe.nodeVersion || t('envMissing')),
      ]),
      h('div', { key: 'd', className: 'wslb-meta-item' }, [
        h('span', { key: 'k', className: 'wslb-meta-k' }, t('envDsh')),
        h('span', { key: 'v', className: 'wslb-meta-v' }, selectedProbe.dshReady ? (selectedProbe.dshVersion || t('envInstalled')) : t('envMissing')),
      ]),
      h('div', { key: 'c', className: 'wslb-meta-item' }, [
        h('span', { key: 'k', className: 'wslb-meta-k' }, t('envCliBridge')),
        h('span', { key: 'v', className: 'wslb-meta-v' }, selectedProbe.hasCliBridge ? t('envInstalled') : t('envMissing')),
      ]),
      h('div', { key: 'cl', className: 'wslb-meta-item' }, [
        h('span', { key: 'k', className: 'wslb-meta-k' }, t('envClis')),
        h('span', { key: 'v', className: 'wslb-meta-v' }, selectedProbe.clis?.length ? selectedProbe.clis.map((c) => c.id).join(', ') : t('envNone')),
      ]),
    ])
    : null

  const wslPane = loadingDistros && visibleDistros.length === 0
    ? [h('div', { className: 'wslb-dir-empty', key: 'loadingdistros' }, t('readingHost'))]
    : visibleDistros.length === 0
      ? [h('div', { className: 'wslb-dir-empty', key: 'nodistro' }, t('distrosEmpty'))]
      : [
        h('div', { className: 'wslb-distro-bar', key: 'dbar' }, visibleDistros.map((item) => {
          const accent = colorForDistro(data, item.name)
          const active = item.name === distro
          const ready = item.probe?.dshReady === true
          const running = item.host?.status === 'running'
          const pill = running ? t('wslHostRunningPill') : ready ? t('wslHostDeployedPill') : t('wslHostMissingPill')
          return h('button', {
            key: item.name,
            type: 'button',
            className: 'wslb-distro-chip',
            'data-active': String(active),
            style: { '--wslb-accent': accent },
            onClick: () => handleSelectDistro(item.name),
          }, [
            h('span', { key: 'c', className: 'wslb-dot', 'data-state': running ? 'running' : (ready ? 'idle' : 'error') }),
            h('span', { key: 'n' }, item.name),
            h('span', {
              key: 'p',
              className: 'wslb-pill',
              'data-tone': running ? 'ok' : (ready ? 'warn' : undefined),
              style: { padding: '0 5px', fontSize: '10px' },
            }, pill),
          ])
        })),

        dirError ? h('div', { key: 'err', className: 'wslb-error' }, dirError) : null,

        checkingDistro
          ? h('div', { className: 'wslb-dir-empty', key: 'checking' }, t('wslChecking'))
          : !distroReady
            ? h('div', { className: 'wslb-win-box', key: 'setup' }, [
              h(WslIcon, { key: 'ic', size: 30 }),
              h('div', { key: 'st', style: { fontSize: '14px', fontWeight: 600 } }, t('wslNotReadyTitle', { distro: distro ?? 'WSL' })),
              h('div', { key: 'sd', className: 'wslb-desc' }, t('wslNotReadyDesc', { distro: distro ?? 'WSL' })),
              probeMeta,
              deploying
                ? h('div', { key: 'dh', className: 'wslb-desc' }, t('wslDeployingHint', { distro: distro ?? 'WSL' }))
                : h('button', {
                  key: 'dep',
                  type: 'button',
                  className: 'wslb-btn',
                  'data-primary': 'true',
                  disabled: !distro || deploying,
                  onClick: () => void handleDeployHost(),
                }, t('wslDeployBtn')),
              h('div', { key: 'hint', className: 'wslb-desc', style: { fontSize: '12px' } }, t('wslNotReadyHint')),
              h('div', { key: 'more', className: 'wslb-desc', style: { fontSize: '12px' } }, t('wslUnavailableHint')),
            ])
            : [
              h('form', {
                key: 'pbar',
                className: 'wslb-path-bar',
                onSubmit: (e) => {
                  e.preventDefault()
                  if (distro) void loadDirectory(distro, pathInput, showHidden)
                },
              }, [
                h('button', {
                  key: 'home', type: 'button', className: 'wslb-btn',
                  onClick: () => distro && void loadDirectory(distro, homePath || '~', showHidden),
                }, '~'),
                h('button', {
                  key: 'root', type: 'button', className: 'wslb-btn',
                  onClick: () => distro && void loadDirectory(distro, '/', showHidden),
                }, '/'),
                h('button', {
                  key: 'up', type: 'button', className: 'wslb-btn',
                  disabled: parentPath === null,
                  onClick: () => distro && parentPath && void loadDirectory(distro, parentPath, showHidden),
                }, t('wslUp')),
                h('input', {
                  key: 'inp',
                  type: 'text',
                  className: 'wslb-input wslb-path-input',
                  value: pathInput,
                  placeholder: t('wslPathPlaceholder'),
                  onChange: (e) => setPathInput(e.target.value),
                }),
                h('button', { key: 'go', type: 'submit', className: 'wslb-btn' }, t('wslGo')),
                h('button', {
                  key: 'mk', type: 'button', className: 'wslb-btn',
                  onClick: () => setCreatingFolder((v) => !v),
                }, `+ ${t('wslNewFolder')}`),
              ]),

              creatingFolder
                ? h('div', { key: 'mkrow', className: 'wslb-path-bar' }, [
                  h('input', {
                    key: 'mki',
                    type: 'text',
                    className: 'wslb-input wslb-path-input',
                    autoFocus: true,
                    value: newFolderName,
                    placeholder: t('wslFolderNamePlaceholder'),
                    onChange: (e) => setNewFolderName(e.target.value),
                    onKeyDown: (e) => {
                      if (e.key === 'Enter') { e.preventDefault(); void handleCreateFolder() }
                    },
                  }),
                  h('button', { key: 'mkok', type: 'button', className: 'wslb-btn', 'data-primary': 'true', onClick: () => void handleCreateFolder() }, t('wslCreate')),
                  h('button', { key: 'mkc', type: 'button', className: 'wslb-btn', onClick: () => setCreatingFolder(false) }, t('wslCancel')),
                ])
                : null,

              h('div', { key: 'list', className: 'wslb-dir-list' }, loadingDir
                ? h('div', { className: 'wslb-dir-empty' }, t('wslLoadingDir'))
                : entries.length === 0
                  ? h('div', { className: 'wslb-dir-empty' }, t('wslEmptyDir'))
                  : entries.map((entry) => h('button', {
                    key: entry.path,
                    type: 'button',
                    className: 'wslb-dir-item',
                    onClick: () => distro && void loadDirectory(distro, entry.path, showHidden),
                  }, [
                    h(FolderSvg, { key: 'ic', color: selectedColor }),
                    h('span', { key: 'nm', style: { flex: '1 1 auto', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, entry.name),
                    entry.isSymlink ? h('span', { key: 'sl', className: 'wslb-pill' }, '→') : null,
                  ]))),

              h('div', { key: 'opts', className: 'wslb-row' }, [
                h('label', { key: 'hid', className: 'wslb-check', style: { fontSize: '12px' } }, [
                  h('input', {
                    key: 'cb', type: 'checkbox', checked: showHidden,
                    onChange: (e) => {
                      const next = e.target.checked
                      setShowHidden(next)
                      if (distro) void loadDirectory(distro, curPath, next)
                    },
                  }),
                  h('span', { key: 'lb' }, t('wslShowHidden')),
                ]),
                h('span', { key: 'native-hint', className: 'wslb-unc' }, t('wslNativeRunHint', { distro: distro ?? 'WSL', path: pathInput || curPath })),
              ]),
            ],
      ]

  const modal = h('div', {
    className: 'wslb-backdrop',
    onClick: (e) => {
      if (e.target === e.currentTarget && !busy && !submitting && !pickingNative) onCancel()
    },
  }, [
    h('style', { key: 'style' }, CSS),
    h('div', { className: 'wslb-modal', key: 'modal', role: 'dialog', 'aria-modal': true }, [
      h('div', { className: 'wslb-modal-head', key: 'head' }, [
        h('h2', { className: 'wslb-modal-title', key: 't' }, t('addTitle')),
        !forceWslTab
          ? h('div', { className: 'wslb-seg', key: 'seg' }, [
            h('button', {
              key: 'win',
              type: 'button',
              className: 'wslb-seg-btn',
              'data-active': String(tab === 'windows'),
              onClick: () => setTab('windows'),
            }, t('modeWindows')),
            h('button', {
              key: 'wsl',
              type: 'button',
              className: 'wslb-seg-btn',
              'data-active': String(tab === 'wsl'),
              onClick: () => setTab('wsl'),
            }, t('modeWsl')),
            ...extraProviders.map((prov) => h('button', {
              key: prov.id,
              type: 'button',
              className: 'wslb-seg-btn',
              'data-active': String(tab === prov.id),
              onClick: () => setTab(prov.id),
            }, prov.getTabLabel?.() ?? prov.id)),
          ])
          : null,
      ]),

      tab === 'windows'
        ? [
          h('div', { className: 'wslb-modal-body', key: 'body-win' }, [
            h('div', { className: 'wslb-win-box', key: 'box' }, [
              h(FolderSvg, { key: 'ic', size: 28 }),
              h('div', { key: 'wt', style: { fontSize: '14px', fontWeight: 600 } }, t('winPromptTitle')),
              h('div', { key: 'wd', className: 'wslb-desc' }, t('winPromptDesc')),
              h('button', {
                key: 'pick',
                type: 'button',
                className: 'wslb-btn',
                'data-primary': 'true',
                disabled: pickingNative || busy,
                onClick: () => void handlePickWindows(),
              }, pickingNative ? t('winPicking') : t('winPickBtn')),
            ]),
          ]),
          h('div', { className: 'wslb-modal-foot', key: 'foot-win' }, [
            h('button', {
              key: 'cancel', type: 'button', className: 'wslb-btn',
              disabled: busy || submitting,
              onClick: () => onCancel(),
            }, t('wslCancel')),
          ]),
        ]
        : tab !== 'wsl' && extraProviders.some((p) => p.id === tab)
          ? h(extraProviders.find((p) => p.id === tab).DirectoryTab, { key: `prov-${tab}`, open, busy, onCancel })
          : [
            h('div', { className: 'wslb-modal-body', key: 'body-wsl' }, wslPane),
            h('div', { className: 'wslb-modal-foot', key: 'foot-wsl' }, [
              h('button', {
                key: 'cancel', type: 'button', className: 'wslb-btn',
                disabled: busy || submitting,
                onClick: () => onCancel(),
              }, t('wslCancel')),
              h('button', {
                key: 'confirm', type: 'button', className: 'wslb-btn', 'data-primary': 'true',
                disabled: !distro || !distroReady || busy || submitting || loadingDir || deploying,
                onClick: () => void handleAddWsl(),
              }, submitting ? t('wslAdding') : t('wslAddBtn')),
            ]),
          ],
    ]),
  ])

  return ReactDOM.createPortal(modal, document.body)
}
