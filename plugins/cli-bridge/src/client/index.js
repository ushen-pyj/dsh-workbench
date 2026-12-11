/**
 * dsh-workbench · CLI bridge — Client entry.
 */
import { CodexFastComposerButton, CodexFastMenuOption } from './components/codex-fast.js'
import { ComposerQuotaButton } from './components/composer-quota.js'
import { BridgeFooter, BridgeIcon, BridgePage } from './components/settings-page.js'
import { SteeringStatus } from './components/steering-status.js'
import { installModelEnvironmentFilter } from './features/model-env-filter.js'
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
        el.textContent = COMPOSER_CSS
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
