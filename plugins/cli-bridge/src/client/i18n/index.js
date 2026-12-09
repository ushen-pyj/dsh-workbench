import { createI18n } from '../../../../../shared/client/i18n.js'
import { EN } from './en.js'
import { ZH } from './zh.js'

export const { dictFor, makeTranslate, withTranslate } = createI18n({
  en: EN,
  zh: ZH,
  namespace: 'dsh-workbench-cli-bridge',
})

export { EN, ZH }
