import { motion } from 'framer-motion'
import { Camera, Check, Clock, Copy, LoaderCircle, MapPin, ScanSearch, Smartphone, TriangleAlert, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { StatusBadge } from '../components/ReviewCard'
import { Screen, TopBar } from '../components/Shell'
import { Button } from '../components/ui'
import { tr } from '../lib/i18n'
import { haptic } from '../lib/telegram'
import type { PublishResult } from '../lib/types'
import { useApp } from '../state/app'

const ICONS = { place: MapPin, time: Clock, device: Smartphone, unique: Copy, camera: Camera }
const STATES = {
  ok: { icon: Check, cls: 'bg-good text-surface', label: 'пройдено' },
  warn: { icon: TriangleAlert, cls: 'bg-warn-dot text-[#2a1606]', label: 'не подтверждено' },
  fail: { icon: X, cls: 'bg-bad text-surface', label: 'не пройдено' },
}
const STEP = 600

const HEADLINES = {
  verified: ['Визит подтверждён!', 'Ваш отзыв получил бейдж и уже в ленте места.'],
  partial: ['Проверено частично', 'Отзыв опубликован, за него начислена половина поинтов.'],
  unverified: ['Визит не подтверждён', 'Отзыв опубликован без бейджа и без поинтов.'],
} as const

function Burst() {
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2
        const d = 90 + (i % 3) * 34
        return (
          <motion.span
            key={i}
            className="absolute size-2.5 rounded-full"
            style={{ background: ['var(--accent)', 'var(--good)', 'var(--primary-2)'][i % 3] }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.7, opacity: 0, scale: 0.4 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        )
      })}
    </div>
  )
}

export function ResultScreen() {
  const result = useLocation().state as PublishResult | null
  const navigate = useNavigate()
  const { setBalance, refreshMe, loadVenues } = useApp()
  const [step, setStep] = useState(0)
  const pointsRef = useRef<HTMLDivElement>(null)
  const count = result?.checks.length ?? 0
  const done = step > count

  useEffect(() => {
    if (!result || step > count + 1) return
    const timer = setTimeout(() => setStep((s) => s + 1), step === 0 ? 500 : STEP)
    return () => clearTimeout(timer)
  }, [step, result, count])

  useEffect(() => {
    if (!result) return
    if (step === count + 1) haptic(result.review.status === 'verified' ? 'success' : 'error')
    if (step === count + 2) {
      if (result.points.total) setBalance(result.balance, pointsRef.current)
      else void refreshMe()
      void loadVenues()
    }
  }, [step, result, count, setBalance, refreshMe, loadVenues])

  if (!result) return <Navigate to="/" replace />
  const { status } = result.review
  const [title, subtitle] = HEADLINES[status]

  return (
    <Screen className="!pb-10">
      <TopBar title={tr('Проверка визита')} />
      <div className="px-4">
        <div className="relative mt-2 flex min-h-36 flex-col items-center justify-center text-center" aria-live="polite">
          {done ? (
            <>
              {status === 'verified' && <Burst />}
              <motion.div initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', damping: 12, stiffness: 220 }}>
                <StatusBadge status={status} large />
              </motion.div>
              <h2 className="mt-3 text-[26px] font-black">{tr(title)}</h2>
              <p className="text-[14px] text-muted">{tr(subtitle)}</p>
            </>
          ) : (
            <>
              <div className="relative grid size-20 place-items-center rounded-full bg-primary-soft text-primary">
                <motion.span className="absolute inset-0 rounded-full border-2 border-primary" animate={{ scale: [1, 1.5], opacity: [0.7, 0] }} transition={{ duration: 1.1, repeat: Infinity }} />
                <ScanSearch size={34} aria-hidden />
              </div>
              <h2 className="mt-3 text-[22px] font-black">{tr('Проверяем визит…')}</h2>
            </>
          )}
        </div>

        <ul className="card mt-4 divide-y divide-line px-4">
          {result.checks.map((check, i) => {
            const Icon = ICONS[check.key]
            const state = STATES[check.state]
            const shown = step > i + 1 || done
            return (
              <li key={check.key} className="flex items-center gap-3 py-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-2"><Icon size={21} aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[16px] font-extrabold">{tr(check.title)}</p>
                  <motion.p animate={{ opacity: shown ? 1 : 0.25 }} className="text-[13px] text-muted [overflow-wrap:anywhere]">{shown ? check.detail : '…'}</motion.p>
                </div>
                {shown ? (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 11, stiffness: 300 }} className={`grid size-9 shrink-0 place-items-center rounded-full ${state.cls}`} aria-label={tr(state.label)}>
                    <state.icon size={20} strokeWidth={3} aria-hidden />
                  </motion.span>
                ) : (
                  <LoaderCircle size={24} className="shrink-0 animate-spin text-muted" aria-label={tr('проверяется')} />
                )}
              </li>
            )
          })}
        </ul>

        {done && (
          <motion.div initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
            {result.points.total > 0 && (
              <div ref={pointsRef} className="mt-3 rounded-[22px] bg-accent-soft p-4">
                <p className="num text-center text-[40px] font-black leading-none">+{result.points.total}</p>
                <p className="text-center text-[13px] font-semibold text-muted">{plural10(result.points.total)}</p>
                <ul className="mt-2.5 space-y-1 text-[13px]">
                  {result.points.items.map((i, n) => (
                    <motion.li key={i.label} initial={{ x: -12, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3 + n * 0.12 }} className="flex justify-between">
                      <span>{i.label}</span>
                      <b className="num">+{i.points}</b>
                    </motion.li>
                  ))}
                </ul>
                {result.points.half && <p className="mt-2 text-[12px] font-semibold text-warn">{tr('Начислена половина: визит проверен частично')}</p>}
              </div>
            )}

            <div className="mt-3 rounded-[22px] border-2 border-dashed border-primary/40 p-4">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-on-primary"><ScanSearch size={21} aria-hidden /></span>
                <div>
                  <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-bold text-primary">{tr('Скоро')}</span>
                  <p className="mt-1 text-[14px] font-semibold">{tr('AI проверит, настоящее ли фото')}</p>
                  <p className="text-[12px] text-muted">{tr('AI Authenticity — скоро: модель, обученная на проверенных фото Bugun, определит обработанные, сгенерированные и чужие фото')}</p>
                </div>
              </div>
            </div>

            <Button className="mt-4 w-full !min-h-14" onClick={() => navigate(`/venue/${result.review.venue_id}#reviews`, { replace: true })}>
              {tr('Посмотреть в ленте')}
            </Button>
            <Button variant="ghost" className="mt-2 w-full" onClick={() => navigate('/', { replace: true })}>{tr('К поиску')}</Button>
          </motion.div>
        )}
      </div>
    </Screen>
  )
}

const plural10 = (n: number) => {
  const a = n % 100
  if (a > 10 && a < 20) return tr('поинтов')
  return n % 10 === 1 ? tr('поинт') : n % 10 >= 2 && n % 10 <= 4 ? tr('поинта') : tr('поинтов')
}
