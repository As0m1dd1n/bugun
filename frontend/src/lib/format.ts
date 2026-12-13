import { getLang, tr } from './i18n'

export const sum = (n: number) => new Intl.NumberFormat('ru-RU').format(Math.round(n))

/** 870000 → «870 000», 1 150 000 → «1,15 млн» */
export function money(n: number) {
  if (n >= 1_000_000) return `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(n / 1_000_000)} ${tr('млн')}`
  return sum(n)
}

/** В узбекском после числа форма слова не меняется, поэтому достаточно перевода одной. */
export function plural(n: number, one: string, few: string, many: string) {
  if (getLang() === 'uz') return tr(many)
  const a = Math.abs(n) % 100
  const b = a % 10
  if (a > 10 && a < 20) return many
  if (b === 1) return one
  if (b >= 2 && b <= 4) return few
  return many
}

export function ago(iso: string) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (min < 2) return tr('только что')
  if (min < 60) return tr('{n} мин назад', { n: min })
  const h = Math.round(min / 60)
  if (h < 24) return tr('{n} {w} назад', { n: h, w: plural(h, 'час', 'часа', 'часов') })
  const d = Math.round(h / 24)
  return tr('{n} {w} назад', { n: d, w: plural(d, 'день', 'дня', 'дней') })
}

// Узбекские названия месяцев заданы вручную: локаль uz есть не во всех браузерах
const UZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']

export function monthYear(iso: string) {
  const d = new Date(iso)
  if (getLang() === 'uz') return `${UZ_MONTHS[d.getMonth()]} ${d.getFullYear()}`
  return new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(d).replace(' \u0433.', '')
}

export function dateTime(iso: string) {
  const d = new Date(iso)
  if (getLang() === 'uz') {
    const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
    return `${d.getDate()}-${UZ_MONTHS[d.getMonth()]}, ${time}`
  }
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d)
}

export function dayMonth(iso: string) {
  const d = new Date(iso)
  if (getLang() === 'uz') return `${d.getDate()}-${UZ_MONTHS[d.getMonth()]}`
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(d)
}

export const driveTime = (min: number) => {
  if (min < 60) return `${min} ${tr('мин')}`
  return `${Math.floor(min / 60)} ${tr('ч')}${min % 60 ? ` ${min % 60} ${tr('мин')}` : ''}`
}
