import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, Heart, Plus, Search, Settings2, UserRound } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { tr } from '../lib/i18n'
import { useApp } from '../state/app'
import { DevMenu } from './DevMenu'
import { PointsFlight, PointsPill } from './PointsPill'

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="10" fill="var(--primary)" />
        <circle cx="21" cy="11" r="5" fill="var(--accent)" />
        <path d="M4 24c4-4 7-4 11 0s8 3 13-1" stroke="var(--on-primary)" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
      <span className="font-display text-[22px] font-black tracking-tight">bugun</span>
    </span>
  )
}

/** Один тап — другой язык; на кнопке написано, на какой переключит. */
function LangToggle() {
  const { lang, setLang } = useApp()
  const next = lang === 'ru' ? 'uz' : 'ru'
  return (
    <button
      type="button"
      aria-label={next === 'uz' ? 'O‘zbek tiliga o‘tish' : tr('Переключить на русский')}
      onClick={() => setLang(next)}
      className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-[12px] font-extrabold"
    >
      {next.toUpperCase()}
    </button>
  )
}

export function TopBar({ title, back }: { title?: string; back?: boolean }) {
  const navigate = useNavigate()
  const { me } = useApp()
  const [dev, setDev] = useState(false)
  return (
    <header className="sticky top-0 z-30 flex items-center gap-2 bg-bg/90 px-4 pb-2 pt-[max(12px,env(safe-area-inset-top))] backdrop-blur-md">
      {back && (
        <button type="button" aria-label={tr('Назад')} onClick={() => navigate(-1)} className="-ml-1 grid size-10 place-items-center rounded-full bg-surface shadow-card">
          <ChevronLeft size={22} aria-hidden />
        </button>
      )}
      <div className="min-w-0 flex-1">
        {title ? <h1 className="truncate text-xl font-black">{title}</h1> : <Logo />}
      </div>
      {me?.dev_mode && (
        <button type="button" aria-label={tr('Dev-меню')} onClick={() => setDev(true)} className="grid size-10 place-items-center rounded-full border border-dashed border-line text-muted">
          <Settings2 size={18} aria-hidden />
        </button>
      )}
      <LangToggle />
      <PointsPill />
      <DevMenu open={dev} onClose={() => setDev(false)} />
    </header>
  )
}

function Tab({ to, label, icon }: { to: string; label: string; icon: ReactNode }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${isActive ? 'text-primary' : 'text-muted'}`
      }
    >
      {icon}
      {label}
    </NavLink>
  )
}

function BottomNav() {
  return (
    <nav aria-label={tr('Основная навигация')} className="absolute inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-surface/95 px-2 pb-[max(6px,env(safe-area-inset-bottom))] backdrop-blur-md">
      <Tab to="/" label={tr('Поиск')} icon={<Search size={22} aria-hidden />} />
      <Tab to="/favorites" label={tr('Избранное')} icon={<Heart size={22} aria-hidden />} />
      <NavLink to="/add" className="flex flex-col items-center justify-end pb-1.5 text-[11px] font-bold">
        <motion.span whileTap={{ scale: 0.9 }} className="-mt-6 mb-0.5 grid size-14 place-items-center rounded-full bg-accent text-on-accent shadow-lg ring-4 ring-bg">
          <Plus size={28} strokeWidth={2.6} aria-hidden />
        </motion.span>
        {tr('Отзыв')}
      </NavLink>
      <Tab to="/profile" label={tr('Профиль')} icon={<UserRound size={22} aria-hidden />} />
    </nav>
  )
}

function Toasts() {
  const { toasts } = useApp()
  return (
    <div aria-live="polite" className="pointer-events-none absolute inset-x-4 bottom-24 z-[70] flex flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`rounded-2xl px-4 py-3 text-sm font-semibold shadow-lg ${t.tone === 'bad' ? 'bg-bad-soft text-bad' : 'bg-text text-bg'}`}
          >
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const { phoneRef, role } = useApp()
  const { pathname } = useLocation()
  const hideNav = role === 'business' || /^\/(add\/|result|business|topup)/.test(pathname)
  return (
    <div className="stage">
      <aside className="stage-aside">
        <Logo />
        <p className="mt-6 font-display text-[34px] font-black leading-[1.15]">{tr('Какое место отдыха сегодня — а не каким было.')}</p>
        <p className="mt-4 text-muted">{tr('Свежие проверенные фото, загруженность и честная цена дня для семьи. Чарвак · Чимган · Бельдерсай · Амирсой · Ходжикент.')}</p>
      </aside>
      <div ref={phoneRef} className="phone">
        {children}
        {!hideNav && <BottomNav />}
        <Toasts />
        <PointsFlight />
      </div>
    </div>
  )
}

/** Прокручиваемая область экрана. */
export function Screen({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.main
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className={`no-scrollbar absolute inset-0 overflow-y-auto overflow-x-hidden pb-28 ${className}`}
    >
      {children}
    </motion.main>
  )
}
