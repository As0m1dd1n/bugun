import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { api } from '../lib/api'
import { setLang as storeLang, getLang, type Lang } from '../lib/i18n'
import { inTelegram, tg } from '../lib/telegram'
import type { Me, VenueSummary, WeatherMode } from '../lib/types'

export type Role = 'traveler' | 'business'
export type ThemeMode = 'auto' | 'light' | 'dark'
export type Filters = { day: 'today' | 'sat' | 'sun'; kids: number; pool: boolean; maxDrive: number; budget: number }
export type Flight = { id: number; delta: number; from: { x: number; y: number } | null; next: number }

export const DEFAULT_FILTERS: Filters = { day: 'sat', kids: 2, pool: false, maxDrive: 0, budget: 0 }

type Toast = { id: number; text: string; tone: 'good' | 'bad' }

type AppState = {
  me: Me | null
  meError: string | null
  refreshMe: () => Promise<void>
  /** Меняет баланс с анимацией: прибавка «летит» в шапку от элемента from. */
  setBalance: (next: number, from?: Element | null) => void
  flight: Flight | null
  endFlight: () => void
  pillRef: RefObject<HTMLAnchorElement | null>
  phoneRef: RefObject<HTMLDivElement | null>
  venues: VenueSummary[] | null
  venuesError: string | null
  loadVenues: () => Promise<void>
  filters: Filters
  setFilters: (f: Filters) => void
  role: Role
  setRole: (r: Role) => void
  simulateVenueId: number | null
  setSimulate: (id: number | null) => void
  weatherMode: WeatherMode
  setWeatherMode: (m: WeatherMode) => void
  /** Растёт, когда данные изменились вне экрана (например, из dev-меню). */
  dataVersion: number
  bumpData: () => void
  theme: ThemeMode
  setTheme: (t: ThemeMode) => void
  lang: Lang
  setLang: (l: Lang) => void
  favorites: number[]
  toggleFavorite: (id: number) => void
  toast: (text: string, tone?: 'good' | 'bad') => void
  toasts: Toast[]
}

const Ctx = createContext<AppState | null>(null)
export const useApp = () => useContext(Ctx)!

function stored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function useStored<T>(key: string, fallback: T) {
  const [value, set] = useState<T>(() => stored(key, fallback))
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value])
  return [value, set] as const
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null)
  const [meError, setMeError] = useState<string | null>(null)
  const [flight, setFlight] = useState<Flight | null>(null)
  const [venues, setVenues] = useState<VenueSummary[] | null>(null)
  const [venuesError, setVenuesError] = useState<string | null>(null)
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [role, setRole] = useStored<Role>('bugun.role', 'traveler')
  const [simulateVenueId, setSimulate] = useStored<number | null>('bugun.simulate', null)
  const [theme, setTheme] = useStored<ThemeMode>('bugun.theme', 'auto')
  const [weatherMode, setWeatherMode] = useStored<WeatherMode>('bugun.weather', 'demo')
  const [dataVersion, setDataVersion] = useState(0)
  const bumpData = useCallback(() => setDataVersion((n) => n + 1), [])
  const [favorites, setFavorites] = useStored<number[]>('bugun.favorites', [])
  const [toasts, setToasts] = useState<Toast[]>([])
  const pillRef = useRef<HTMLAnchorElement>(null)
  const phoneRef = useRef<HTMLDivElement>(null)
  const seq = useRef(0)

  const [lang, setLangState] = useState<Lang>(getLang())
  const refreshMe = useCallback(async () => {
    try {
      setMe(await api.me())
      setMeError(null)
    } catch (e) {
      setMeError((e as Error).message)
    }
  }, [lang])

  // названия и подписи приходят с сервера уже на нужном языке
  const loadVenues = useCallback(async () => {
    try {
      setVenues(await api.venues())
      setVenuesError(null)
    } catch (e) {
      setVenuesError((e as Error).message)
    }
  }, [lang])

  const meRef = useRef<Me | null>(null)
  meRef.current = me

  const setBalance = useCallback((next: number, from?: Element | null) => {
    const current = meRef.current
    if (!current || current.balance === next) return
    const delta = next - current.balance
    const phone = phoneRef.current?.getBoundingClientRect()
    const r = from?.getBoundingClientRect()
    const point = r && phone ? { x: r.left - phone.left + r.width / 2, y: r.top - phone.top + r.height / 2 } : null
    setFlight({ id: ++seq.current, delta, from: point, next })
    // прибавка долетает до шапки и только потом меняет число; трата списывается сразу
    if (delta < 0) setMe({ ...current, balance: next })
  }, [])

  const endFlight = useCallback(() => {
    setFlight((f) => {
      if (f) setMe((m) => (m ? { ...m, balance: f.next } : m))
      return null
    })
  }, [])

  const toast = useCallback((text: string, tone: 'good' | 'bad' = 'good') => {
    const id = ++seq.current
    setToasts((t) => [...t, { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000)
  }, [])

  const toggleFavorite = useCallback(
    (id: number) => setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id])),
    [setFavorites],
  )

  const setLang = useCallback((l: Lang) => {
    storeLang(l)
    setLangState(l)
  }, [])

  useEffect(() => {
    void refreshMe()
  }, [refreshMe])

  // Тема: ручной выбор → Telegram → системная
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const app = inTelegram() ? tg() : null
      const dark = theme === 'dark' || (theme === 'auto' && (app ? app.colorScheme === 'dark' : media.matches))
      const root = document.documentElement
      root.dataset.theme = dark ? 'dark' : 'light'
      const p = theme === 'auto' ? app?.themeParams : null
      const map: [string, string | undefined][] = [
        ['--bg', p?.secondary_bg_color],
        ['--surface', p?.bg_color],
        ['--text', p?.text_color],
        ['--muted', p?.hint_color],
      ]
      for (const [k, v] of map) v ? root.style.setProperty(k, v) : root.style.removeProperty(k)
    }
    const boot = () => {
      if (inTelegram()) {
        tg().ready()
        tg().expand()
        tg().onEvent('themeChanged', apply)
      }
      apply()
    }
    boot()
    media.addEventListener('change', apply)
    return () => {
      media.removeEventListener('change', apply)
      tg()?.offEvent?.('themeChanged', apply)
    }
  }, [theme])

  return (
    <Ctx.Provider
      value={{
        me, meError, refreshMe, setBalance, flight, endFlight, pillRef, phoneRef,
        venues, venuesError, loadVenues, filters, setFilters, role, setRole,
        simulateVenueId, setSimulate, weatherMode, setWeatherMode, dataVersion, bumpData, theme, setTheme, lang, setLang,
        favorites, toggleFavorite, toast, toasts,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}
