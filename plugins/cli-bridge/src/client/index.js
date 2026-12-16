/**
 * dsh-workbench · CLI bridge — Client entry.
 */
import './features/xterm-env-guard.js'
import XTERM_CSS from '@xterm/xterm/css/xterm.css'
import { CodexFastComposerButton, CodexFastMenuOption } from './components/codex-fast.js'
import { ComposerQuotaButton } from './components/composer-quota.js'
import { BridgeFooter, BridgeIcon, BridgePage } from './components/settings-page.js'
import { SteeringStatus } from './components/steering-status.js'
import { CliActivity } from './components/cli-activity.js'
import { NativeTerminalFrame, NativeTerminalHeaderButton } from './components/native-terminal.js'
import { cliSource } from './features/cli-commands.js'
import { installModelEnvironmentFilter } from './features/model-env-filter.js'
import { createCenterTerminalRuntime } from './features/native-terminal-runtime.js'
import { EN, makeTranslate, withTranslate, ZH } from './i18n/index.js'
import COMPOSER_CSS from './styles/composer.css'

export default {
  inject: ['slots', 'locale'],
  apply(context) {
    try {
      context.effect(
        () => context.locale.register('dsh-workbench-cli-bridge', { zh: ZH, en: EN }),
        'dsh-workbench: dictionary',
      )
    } catch {
      /* the page still renders through the local fallback dictionary */
    }

    const Page = withTranslate(context, BridgePage, {})
    const Footer = withTranslate(context, BridgeFooter, {})
    const Status = withTranslate(context, SteeringStatus)
    const t = makeTranslate(context)

    context.slots.inject('settings.section', () => context.slots.register({
      name: 'settings.section',
      id: 'dsh-workbench-cli-bridge',
      order: 25,
      label: () => makeTranslate(context)('sectionTitle'),
    }, Page))

    context.slots.inject('settings.section.icon', () => context.slots.register({
      name: 'settings.section.icon',
      id: 'dsh-workbench-cli-bridge',
      order: 25,
      label: () => t('iconLabel'),
    }, BridgeIcon))

    context.slots.inject('settings.models.footer', () => context.slots.register({
      name: 'settings.models.footer',
      id: 'dsh-workbench-cli-bridge',
      order: 40,
      label: () => t('modelsTitle'),
    }, Footer))

    context.slots.inject('conversation.input.dock', () => context.slots.register({
      name: 'conversation.input.dock',
      id: 'dsh-workbench-steering-status',
      order: 10,
    }, Status))

    // Inject composer & switch styles once for the plugin's lifetime.
    try {
      context.effect(() => {
        if (typeof document === 'undefined' || !document.head) return undefined
        const styleId = 'dsh-workbench-cli-bridge-composer-css'
        let el = document.getElementById(styleId)
        if (el === null) {
          el = document.createElement('style')
          el.id = styleId
          document.head.appendChild(el)
        }
        el.textContent = XTERM_CSS + '\n' + COMPOSER_CSS
        return () => {
          try { el.remove() } catch { /* ignore */ }
        }
      }, 'dsh-workbench: composer styles')
    } catch {
      /* non-DOM environment */
    }

    // Scope the composer's model menu to the Session's own environment.
    installModelEnvironmentFilter(context)

    // Codex Fast Mode & Quota controls in the composer toolbar and Model & Effort menu.
    try {
      let modelDirectoriesService
      const modelDirListeners = new Set()
      const notifyModelDir = () => {
        for (const listener of modelDirListeners) {
          try { listener() } catch { /* ignore */ }
        }
      }
      const subscribeModelDir = (listener) => {
        modelDirListeners.add(listener)
        return () => { modelDirListeners.delete(listener) }
      }
      try {
        context.inject(['modelDirectories'], (mdScope) => {
          const resolver = mdScope.get('modelDirectories')
          modelDirectoriesService = resolver
          notifyModelDir()
          mdScope.effect(() => () => {
            if (modelDirectoriesService === resolver) {
              modelDirectoriesService = undefined
              notifyModelDir()
            }
          })
        })
      } catch {
        /* modelDirectories is optional; fall back to modelSelection projection */
      }
      const getDirectory = (sessionId) => {
        try {
          return modelDirectoriesService?.directoryFor?.(sessionId) ?? null
        } catch {
          return null
        }
      }
      const FastComposerBtn = withTranslate(context, CodexFastComposerButton, { subscribeModelDir, getDirectory })
      const FastMenuRow = withTranslate(context, CodexFastMenuOption, { subscribeModelDir, getDirectory })
      const QuotaComposerBtn = withTranslate(context, ComposerQuotaButton, { subscribeModelDir, getDirectory })
      const menus = new Map()
      const Activity = withTranslate(context, CliActivity, { subscribeModelDir, getDirectory, menus, ctx: context })
      context.slots.inject('conversation.input.dock', () => context.slots.register({
        name: 'conversation.input.dock',
        id: 'dsh-workbench-cli-activity',
        order: 15,
      }, Activity))
      context.inject?.(['inputTriggers'], scope => {
        scope.effect(() => scope.get('inputTriggers').registerSource(cliSource(menus)), 'cli-bridge: slash commands')
      })

      // Center-area native CLI terminal mode & unified top header toggle button.
      const terminalRuntime = createCenterTerminalRuntime()
      try {
        context.inject(['remote', 'remote.terminal'], (termScope) => {
          const gateway = termScope.get('remote')
          const termRemote = termScope.get('remote.terminal') ?? gateway?.terminal
          terminalRuntime.attachServices(gateway, termRemote)
          termScope.effect(() => () => {
            terminalRuntime.detachServices()
          }, 'dsh-workbench: native terminal runtime')
        })
      } catch {
        /* remote.terminal is optional in compositions without terminal support */
      }

      const HeaderTerminalBtn = withTranslate(context, NativeTerminalHeaderButton, {
        subscribeModelDir,
        getDirectory,
        ctx: context,
        placement: 'utilities',
      })
      const HeroTerminalFrame = withTranslate(context, NativeTerminalFrame, {
        subscribeModelDir,
        getDirectory,
        runtime: terminalRuntime,
        ctx: context,
      })

      context.slots.inject('conversation.session.header.utilities', () => context.slots.register({
        name: 'conversation.session.header.utilities',
        id: 'dsh-workbench-cli-terminal-toggle',
        order: 5,
      }, HeaderTerminalBtn))

      context.slots.inject('conversation.hero.frame', () => context.slots.register({
        name: 'conversation.hero.frame',
        id: 'dsh-workbench-cli-terminal-frame',
        order: 10,
      }, HeroTerminalFrame))

      context.slots.inject('conversation.input.right', () => context.slots.register({
        name: 'conversation.input.right',
        id: 'dsh-workbench-codex-fast',
        order: 20,
      }, FastComposerBtn))

      context.slots.inject('conversation.input.right', () => context.slots.register({
        name: 'conversation.input.right',
        id: 'dsh-workbench-cli-quota',
        order: 30,
      }, QuotaComposerBtn))

      context.slots.inject('conversation.input.model.options', () => context.slots.register({
        name: 'conversation.input.model.options',
        id: 'dsh-workbench-codex-fast',
        order: 10,
      }, FastMenuRow))
    } catch {
      /* composer slots are unavailable in this composition */
    }
  },
}
