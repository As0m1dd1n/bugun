// Тонкая обёртка над Telegram WebApp с fallback для обычного браузера.
/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window { Telegram?: { WebApp?: any } }
}

export const tg = () => window.Telegram?.WebApp
/** Скрипт Telegram создаёт объект и в браузере, поэтому признак запуска в Telegram — непустой initData. */
export const inTelegram = () => Boolean(tg()?.initData)
export const initData = () => tg()?.initData ?? ''

export function haptic(kind: 'success' | 'error' | 'light' = 'light') {
  const h = tg()?.HapticFeedback
  if (!inTelegram() || !h) return
  if (kind === 'light') h.impactOccurred('light')
  else h.notificationOccurred(kind)
}
