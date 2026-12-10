import { React, ReactDOM, h } from '../../../../../shared/client/react.js'
import { useRemoteProviders } from '../../../../../shared/client/remote-registry.js'
import { api, refreshState, setSharedState, useSharedState } from '../api.js'
import { colorForHost } from '../features/icon-styler.js'
import CSS from '../styles/remote-ssh.css'
import { FolderSvg, SshIcon } from './icons.js'

/**
 * Self-contained Remote SSH directory browser tab (body + footer) usable both
 * inside `SshDirectoryFlow` and as a foreign provider tab when another bridge
 * (e.g. `wsl-bridge`) owns the `directoryFlow` slot.
 */
export function SshDirectoryTab({ open, busy, onCancel, openSshWorkspace, t }) {
  const store = useSharedState()
  const data = store.data
  const settings = data?.settings ?? {}
  const visibleHosts = (data?.hosts ?? []).filter((item) => !item.hidden)

  const [loadingHosts, setLoadingHosts] = React.useState(false)
  const [hostId, setHostId] = React.useState(null)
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
  const [addingHost, setAddingHost] = React.useState(false)
  const [quickTarget, setQuickTarget] = React.useState('')
  const [quickAlias, setQuickAlias] = React.useState('')

  const loadDirectory = React.useCallback(async (targetHostId, targetPath, hidden) => {
    if (!targetHostId) return
    setLoadingDir(true)
    setDirError(null)
    try {
      const res = await api('POST', {
        action: 'list-dir',
        hostId: targetHostId,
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

  const probeHost = React.useCallback(async (targetHostId) => {
    if (!targetHostId) return null
    setProbing(true)
    try {
      const body = await api('POST', { action: 'inspect', hostId: targetHostId })
      if (body.state) setSharedState({ data: body.state })
      if (body.probe?.ok === false && body.probe?.error) {
        setDirError(body.probe.error)
      }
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
    setAddingHost(false)
    setDirError(null)
    setLoadingHosts(true)
    void (async () => {
      const fresh = await refreshState()
      if (!alive) return
      setLoadingHosts(false)
      const freshSettings = fresh?.settings ?? settings
      const list = (fresh?.hosts ?? []).filter((item) => !item.hidden)
      const chosen = freshSettings.lastHost && list.some((item) => item.id === freshSettings.lastHost)
        ? freshSettings.lastHost
        : (list[0]?.id ?? null)
      setHostId(chosen)
      if (chosen !== null) {
        const listed = list.find((item) => item.id === chosen)
        const probed = listed?.probe ?? await probeHost(chosen)
        if (!alive) return
        if (probed?.dshReady === true) {
          const startPath = freshSettings.lastPathByHost?.[chosen] || listed?.defaultPath || '~'
          await loadDirectory(chosen, startPath, false)
        }
      }
    })()
    return () => { alive = false }
  }, [open])

  const selectedInfo = visibleHosts.find((item) => item.id === hostId) ?? null
  const selectedLabel = selectedInfo?.label || hostId || 'SSH'
  const selectedProbe = selectedInfo?.probe ?? null
  const hostReady = selectedProbe?.dshReady === true
  const checkingHost = probing && selectedProbe === null

  const handleSelectHost = (id) => {
    setHostId(id)
    setCreatingFolder(false)
    setAddingHost(false)
    setDirError(null)
    const listed = visibleHosts.find((item) => item.id === id)
    const saved = settings.lastPathByHost?.[id] || listed?.defaultPath || '~'
    void (async () => {
      const probed = listed?.probe ?? await probeHost(id)
      if (probed?.dshReady === true) await loadDirectory(id, saved, showHidden)
    })()
  }

  const handleQuickAddHost = async () => {
    const raw = quickTarget.trim()
    if (!raw) return
    setDirError(null)
    try {
      const body = await api('POST', {
        action: 'add-host',
        host: {
          quickTarget: raw,
          ...(quickAlias.trim() !== '' ? { id: quickAlias.trim(), label: quickAlias.trim() } : {}),
        },
      })
      if (body.state) setSharedState({ data: body.state })
      const createdId = body.host?.id
      setAddingHost(false)
      setQuickTarget('')
      setQuickAlias('')
      if (createdId) {
        setHostId(createdId)
        const probed = await probeHost(createdId)
        if (probed?.dshReady === true) {
          await loadDirectory(createdId, '~', showHidden)
        }
      }
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error))
    }
  }

  const handleDeployHost = async () => {
    if (!hostId || deploying) return
    setDeploying(true)
    setDirError(null)
    try {
      const body = await api('POST', { action: 'start-host', hostId })
      if (body.state) setSharedState({ data: body.state })
      if (body.ok === false && body.error) {
        setDirError(body.error)
        return
      }
      const installed = body.state?.hosts?.find((item) => item.id === hostId)?.probe
      if (installed?.dshReady !== true) return
      const startPath = settings.lastPathByHost?.[hostId] || '~'
      await loadDirectory(hostId, startPath, showHidden)
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error))
    } finally {
      setDeploying(false)
    }
  }

  const handleCreateFolder = async () => {
    const clean = newFolderName.trim()
    if (!clean || !hostId) return
    try {
      const created = await api('POST', { action: 'mkdir', hostId, parentPath: curPath, name: clean })
      setCreatingFolder(false)
      setNewFolderName('')
      await loadDirectory(hostId, created.path, showHidden)
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error))
    }
  }

  const handleAddSsh = async () => {
    if (!hostId || submitting || busy) return
    if (!hostReady) {
      setDirError(t('sshNotReadyTitle', { host: selectedLabel }))
      return
    }
    setSubmitting(true)
    setDirError(null)
    try {
      const targetPath = pathInput.trim() || curPath || '~'
      const res = await api('POST', {
        action: 'add-ssh-workspace',
        hostId,
        linuxPath: targetPath,
      })
      if (res.state) setSharedState({ data: res.state })
      if (!res.ok) {
        setSubmitting(false)
        setDirError(res.error || 'Failed to add Remote SSH workspace.')
        return
      }
      setSubmitting(false)
      onCancel()
      if (typeof openSshWorkspace === 'function') {
        openSshWorkspace(hostId, {
          workspaceId: res.workspace?.workspaceId ?? null,
          path: res.workspace?.path ?? targetPath,
        })
      }
    } catch (error) {
      setSubmitting(false)
      setDirError(error instanceof Error ? error.message : String(error))
    }
  }

  const selectedColor = hostId ? colorForHost(data, hostId) : '#0EA5E9'

  const quickAddForm = addingHost
    ? h('div', { key: 'qadd', className: 'sshb-card', style: { gap: '8px' } }, [
      h('div', { key: 't', className: 'sshb-section-title' }, t('addHostTitle')),
      h('div', { key: 'r1', className: 'sshb-path-bar' }, [
        h('input', {
          key: 'qt',
          type: 'text',
          className: 'sshb-input sshb-path-input',
          autoFocus: true,
          value: quickTarget,
          placeholder: t('quickParsePlaceholder'),
          onChange: (e) => setQuickTarget(e.target.value),
          onKeyDown: (e) => { if (e.key === 'Enter') { e.preventDefault(); void handleQuickAddHost() } },
        }),
        h('input', {
          key: 'qa',
          type: 'text',
          className: 'sshb-input',
          style: { width: '140px' },
          value: quickAlias,
          placeholder: t('fieldAliasPlaceholder'),
          onChange: (e) => setQuickAlias(e.target.value),
        }),
      ]),
      h('div', { key: 'r2', className: 'sshb-row-right' }, [
        h('button', { key: 'ok', type: 'button', className: 'sshb-btn', 'data-primary': 'true', disabled: !quickTarget.trim(), onClick: () => void handleQuickAddHost() }, t('btnSaveHost')),
        h('button', { key: 'c', type: 'button', className: 'sshb-btn', onClick: () => setAddingHost(false) }, t('btnCancel')),
      ]),
    ])
    : null

  const probeMeta = selectedProbe
    ? h('div', { key: 'meta', className: 'sshb-meta-grid', style: { width: '100%', textAlign: 'left' } }, [
      h('div', { key: 'n', className: 'sshb-meta-item' }, [
        h('span', { key: 'k', className: 'sshb-meta-k' }, t('envNode')),
        h('span', { key: 'v', className: 'sshb-meta-v' }, selectedProbe.nodeVersion || t('envMissing')),
      ]),
      h('div', { key: 'd', className: 'sshb-meta-item' }, [
        h('span', { key: 'k', className: 'sshb-meta-k' }, t('envDsh')),
        h('span', { key: 'v', className: 'sshb-meta-v' }, selectedProbe.dshReady ? (selectedProbe.dshVersion || t('envInstalled')) : t('envMissing')),
      ]),
      h('div', { key: 'c', className: 'sshb-meta-item' }, [
        h('span', { key: 'k', className: 'sshb-meta-k' }, t('envCliBridge')),
        h('span', { key: 'v', className: 'sshb-meta-v' }, selectedProbe.hasCliBridge ? t('envInstalled') : t('envMissing')),
      ]),
      h('div', { key: 'cl', className: 'sshb-meta-item' }, [
        h('span', { key: 'k', className: 'sshb-meta-k' }, t('envClis')),
        h('span', { key: 'v', className: 'sshb-meta-v' }, selectedProbe.clis?.length ? selectedProbe.clis.map((c) => c.id).join(', ') : t('envNone')),
      ]),
    ])
    : null

  const bodyContent = loadingHosts && visibleHosts.length === 0
    ? [h('div', { className: 'sshb-dir-empty', key: 'loading' }, t('readingHost'))]
    : visibleHosts.length === 0
      ? [
        dirError ? h('div', { key: 'err', className: 'sshb-error' }, dirError) : null,
        quickAddForm ?? h('div', { className: 'sshb-box', key: 'empty' }, [
          h(SshIcon, { key: 'ic', size: 28 }),
          h('div', { key: 'd', className: 'sshb-desc' }, t('hostsEmpty')),
          h('button', {
            key: 'add', type: 'button', className: 'sshb-btn', 'data-primary': 'true',
            onClick: () => setAddingHost(true),
          }, t('btnAddHost')),
        ]),
      ]
      : [
        h('div', { className: 'sshb-host-bar', key: 'hbar' }, [
          ...visibleHosts.map((item) => {
            const accent = colorForHost(data, item.id)
            const active = item.id === hostId
            const ready = item.probe?.dshReady === true
            const running = item.hostState?.status === 'running'
            const pill = running ? t('sshHostRunningPill') : ready ? t('sshHostDeployedPill') : t('sshHostMissingPill')
            return h('button', {
              key: item.id,
              type: 'button',
              className: 'sshb-host-chip',
              'data-active': String(active),
              style: { '--sshb-accent': accent },
              onClick: () => handleSelectHost(item.id),
            }, [
              h('span', { key: 'c', className: 'sshb-dot', 'data-state': running ? 'running' : (ready ? 'idle' : 'error') }),
              h('span', { key: 'n' }, item.label || item.id),
              h('span', {
                key: 'p',
                className: 'sshb-pill',
                'data-tone': running ? 'ok' : (ready ? 'warn' : undefined),
                style: { padding: '0 5px', fontSize: '10px' },
              }, pill),
            ])
          }),
          h('button', {
            key: 'add-host-btn',
            type: 'button',
            className: 'sshb-btn',
            style: { padding: '4px 9px', fontSize: '12px' },
            onClick: () => setAddingHost((v) => !v),
          }, t('btnAddHost')),
        ]),

        quickAddForm,
        dirError ? h('div', { key: 'err', className: 'sshb-error' }, dirError) : null,

        checkingHost
          ? h('div', { className: 'sshb-dir-empty', key: 'checking' }, t('sshChecking'))
          : !hostReady
            ? h('div', { className: 'sshb-box', key: 'setup' }, [
              h(SshIcon, { key: 'ic', size: 30 }),
              h('div', { key: 'st', style: { fontSize: '14px', fontWeight: 600 } }, t('sshNotReadyTitle', { host: selectedLabel })),
              h('div', { key: 'sd', className: 'sshb-desc' }, t('sshNotReadyDesc', { host: selectedLabel })),
              probeMeta,
              deploying
                ? h('div', { key: 'dh', className: 'sshb-desc' }, t('sshDeployingHint', { host: selectedLabel }))
                : h('div', { key: 'acts', className: 'sshb-row-right' }, [
                  h('button', {
                    key: 'dep',
                    type: 'button',
                    className: 'sshb-btn',
                    'data-primary': 'true',
                    disabled: !hostId || deploying,
                    onClick: () => void handleDeployHost(),
                  }, t('sshDeployBtn')),
                  h('button', {
                    key: 'recheck',
                    type: 'button',
                    className: 'sshb-btn',
                    disabled: !hostId || probing,
                    onClick: () => void probeHost(hostId),
                  }, t('btnInspect')),
                ]),
              h('div', { key: 'hint', className: 'sshb-desc', style: { fontSize: '12px' } }, t('sshNotReadyHint')),
              h('div', { key: 'more', className: 'sshb-desc', style: { fontSize: '12px' } }, t('sshUnavailableHint')),
            ])
            : [
              h('form', {
                key: 'pbar',
                className: 'sshb-path-bar',
                onSubmit: (e) => {
                  e.preventDefault()
                  if (hostId) void loadDirectory(hostId, pathInput, showHidden)
                },
              }, [
                h('button', {
                  key: 'home', type: 'button', className: 'sshb-btn',
                  onClick: () => hostId && void loadDirectory(hostId, homePath || '~', showHidden),
                }, '~'),
                h('button', {
                  key: 'root', type: 'button', className: 'sshb-btn',
                  onClick: () => hostId && void loadDirectory(hostId, '/', showHidden),
                }, '/'),
                h('button', {
                  key: 'up', type: 'button', className: 'sshb-btn',
                  disabled: parentPath === null,
                  onClick: () => hostId && parentPath && void loadDirectory(hostId, parentPath, showHidden),
                }, t('sshUp')),
                h('input', {
                  key: 'inp',
                  type: 'text',
                  className: 'sshb-input sshb-path-input',
                  value: pathInput,
                  placeholder: t('sshPathPlaceholder'),
                  onChange: (e) => setPathInput(e.target.value),
                }),
                h('button', { key: 'go', type: 'submit', className: 'sshb-btn' }, t('sshGo')),
                h('button', {
                  key: 'mk', type: 'button', className: 'sshb-btn',
                  onClick: () => setCreatingFolder((v) => !v),
                }, `+ ${t('sshNewFolder')}`),
              ]),

              creatingFolder
                ? h('div', { key: 'mkrow', className: 'sshb-path-bar' }, [
                  h('input', {
                    key: 'mki',
                    type: 'text',
                    className: 'sshb-input sshb-path-input',
                    autoFocus: true,
                    value: newFolderName,
                    placeholder: t('sshFolderNamePlaceholder'),
                    onChange: (e) => setNewFolderName(e.target.value),
                    onKeyDown: (e) => {
                      if (e.key === 'Enter') { e.preventDefault(); void handleCreateFolder() }
                    },
                  }),
                  h('button', { key: 'mkok', type: 'button', className: 'sshb-btn', 'data-primary': 'true', onClick: () => void handleCreateFolder() }, t('sshCreate')),
                  h('button', { key: 'mkc', type: 'button', className: 'sshb-btn', onClick: () => setCreatingFolder(false) }, t('sshCancel')),
                ])
                : null,

              h('div', { key: 'list', className: 'sshb-dir-list' }, loadingDir
                ? h('div', { className: 'sshb-dir-empty' }, t('sshLoadingDir'))
                : entries.length === 0
                  ? h('div', { className: 'sshb-dir-empty' }, t('sshEmptyDir'))
                  : entries.map((entry) => h('button', {
                    key: entry.path,
                    type: 'button',
                    className: 'sshb-dir-item',
                    onClick: () => hostId && void loadDirectory(hostId, entry.path, showHidden),
                  }, [
                    h(FolderSvg, { key: 'ic', color: selectedColor }),
                    h('span', { key: 'nm', style: { flex: '1 1 auto', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, entry.name),
                    entry.isSymlink ? h('span', { key: 'sl', className: 'sshb-pill' }, '→') : null,
                  ]))),

              h('div', { key: 'opts', className: 'sshb-row' }, [
                h('label', { key: 'hid', className: 'sshb-check', style: { fontSize: '12px' } }, [
                  h('input', {
                    key: 'cb', type: 'checkbox', checked: showHidden,
                    onChange: (e) => {
                      const next = e.target.checked
                      setShowHidden(next)
                      if (hostId) void loadDirectory(hostId, curPath, next)
                    },
                  }),
                  h('span', { key: 'lb' }, t('sshShowHidden')),
                ]),
                h('span', { key: 'native-hint', className: 'sshb-hint-mono' }, t('sshNativeRunHint', { host: selectedLabel, path: pathInput || curPath })),
              ]),
            ],
      ]

  return h(React.Fragment, null, [
    h('style', { key: 'css' }, CSS),
    h('div', { className: 'sshb-modal-body', key: 'body-ssh' }, bodyContent),
    h('div', { className: 'sshb-modal-foot', key: 'foot-ssh' }, [
      h('button', {
        key: 'cancel', type: 'button', className: 'sshb-btn',
        disabled: busy || submitting,
        onClick: () => onCancel(),
      }, t('sshCancel')),
      h('button', {
        key: 'confirm', type: 'button', className: 'sshb-btn', 'data-primary': 'true',
        disabled: !hostId || !hostReady || busy || submitting || loadingDir || deploying,
        onClick: () => void handleAddSsh(),
      }, submitting ? t('sshAdding') : t('sshAddBtn')),
    ]),
  ])
}

export function SshDirectoryFlow({
  open,
  busy,
  onPicked,
  onCancel,
  onError,
  nativePick,
  openSshWorkspace,
  t,
}) {
  const store = useSharedState()
  const settings = store.data?.settings ?? {}
  const providers = useRemoteProviders()
  const extraProviders = providers.filter((p) => p.id !== 'ssh' && typeof p.DirectoryTab === 'function')

  const [tab, setTab] = React.useState('ssh')
  const [pickingNative, setPickingNative] = React.useState(false)

  React.useEffect(() => {
    if (!open) return undefined
    setPickingNative(false)
    const nextTab = settings.defaultPickerTab === 'local'
      ? 'local'
      : settings.defaultPickerTab === 'ssh'
        ? 'ssh'
        : (settings.lastPickerTab === 'local' ? 'local' : 'ssh')
    setTab(nextTab)
    return undefined
  }, [open])

  React.useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape' && !busy && !pickingNative) {
        event.preventDefault()
        onCancel()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, busy, pickingNative, onCancel])

  if (!open) return null

  const handlePickLocal = async () => {
    if (pickingNative || busy) return
    setPickingNative(true)
    try {
      void api('POST', { action: 'settings', patch: { lastPickerTab: 'local' } }).catch(() => {})
      const picked = await nativePick()
      setPickingNative(false)
      if (picked === null || picked === undefined) onCancel()
      else onPicked(picked)
    } catch (error) {
      setPickingNative(false)
      onError(error instanceof Error ? error.message : String(error))
    }
  }

  const activeExtra = extraProviders.find((p) => p.id === tab) ?? null

  const modal = h('div', {
    className: 'sshb-backdrop',
    onClick: (e) => {
      if (e.target === e.currentTarget && !busy && !pickingNative) onCancel()
    },
  }, [
    h('style', { key: 'style' }, CSS),
    h('div', { className: 'sshb-modal', key: 'modal', role: 'dialog', 'aria-modal': true }, [
      h('div', { className: 'sshb-modal-head', key: 'head' }, [
        h('h2', { className: 'sshb-modal-title', key: 't' }, t('addTitle')),
        h('div', { className: 'sshb-seg', key: 'seg' }, [
          h('button', {
            key: 'local',
            type: 'button',
            className: 'sshb-seg-btn',
            'data-active': String(tab === 'local'),
            onClick: () => setTab('local'),
          }, t('modeLocal')),
          ...extraProviders.map((prov) => h('button', {
            key: prov.id,
            type: 'button',
            className: 'sshb-seg-btn',
            'data-active': String(tab === prov.id),
            onClick: () => setTab(prov.id),
          }, prov.getTabLabel?.() ?? prov.id)),
          h('button', {
            key: 'ssh',
            type: 'button',
            className: 'sshb-seg-btn',
            'data-active': String(tab === 'ssh'),
            onClick: () => setTab('ssh'),
          }, t('modeSsh')),
        ]),
      ]),

      tab === 'local'
        ? [
          h('div', { className: 'sshb-modal-body', key: 'body-local' }, [
            h('div', { className: 'sshb-box', key: 'box' }, [
              h(FolderSvg, { key: 'ic', size: 28 }),
              h('div', { key: 'wt', style: { fontSize: '14px', fontWeight: 600 } }, t('localPromptTitle')),
              h('div', { key: 'wd', className: 'sshb-desc' }, t('localPromptDesc')),
              h('button', {
                key: 'pick',
                type: 'button',
                className: 'sshb-btn',
                'data-primary': 'true',
                disabled: pickingNative || busy,
                onClick: () => void handlePickLocal(),
              }, pickingNative ? t('localPicking') : t('localPickBtn')),
            ]),
          ]),
          h('div', { className: 'sshb-modal-foot', key: 'foot-local' }, [
            h('button', {
              key: 'cancel', type: 'button', className: 'sshb-btn',
              disabled: busy,
              onClick: () => onCancel(),
            }, t('sshCancel')),
          ]),
        ]
        : activeExtra !== null
          ? h(activeExtra.DirectoryTab, { key: `prov-${activeExtra.id}`, open, busy, onCancel })
          : h(SshDirectoryTab, { key: 'ssh-tab', open, busy, onCancel, openSshWorkspace, t }),
    ]),
  ])

  return ReactDOM.createPortal(modal, document.body)
}
