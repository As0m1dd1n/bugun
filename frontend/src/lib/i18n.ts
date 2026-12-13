// i18n в стиле gettext: ключ — русская строка, узбекский перевод лежит в locales/uz.ts.
// Отсутствующий перевод показывается по-русски; scripts/check_i18n.py не даёт такому пройти.
import uz from '../locales/uz'

export type Lang = 'ru' | 'uz'
const KEY = 'bugun.lang'

const stored = () => localStorage.getItem(KEY)
let current: Lang = stored() === 'uz' ? 'uz' : 'ru'
document.documentElement.lang = current

export const getLang = () => current
export function setLang(l: Lang) {
  current = l
  localStorage.setItem(KEY, l)
  document.documentElement.lang = l
}

/** Пока человек не выбрал язык сам, берём язык его Telegram. */
export function adoptLang(code: string | undefined) {
  if (stored() || !code?.startsWith('uz')) return
  current = 'uz'
  document.documentElement.lang = current
}

export function tr(key: string, vars?: Record<string, string | number>): string {
  let s = current === 'uz' ? (uz[key] ?? key) : key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}
