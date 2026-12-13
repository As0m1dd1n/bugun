import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, Car, Minus, Plus, SearchX, Users, Wallet, Waves, WifiOff } from 'lucide-react'
import { useEffect } from 'react'
import { Screen, TopBar } from '../components/Shell'
import { Button, Chip, EmptyState } from '../components/ui'
import { VenueCard, VenueCardSkeleton } from '../components/VenueCard'
import { plural } from '../lib/format'
import { tr } from '../lib/i18n'
import type { VenueSummary } from '../lib/types'
import { DEFAULT_FILTERS, useApp, type Filters } from '../state/app'

const DAYS: { key: Filters['day']; label: string }[] = [
  { key: 'today', label: 'Сегодня' },
  { key: 'sat', label: 'Суббота' },
  { key: 'sun', label: 'Воскресенье' },
]

/** Реальный чек посчитан на семью 2+2; каждый ребёнок сверх или меньше — ±1/6 суммы. */
export const familyPrice = (v: VenueSummary, kids: number) => v.price_real * ((2 + kids * 0.5) / 3)

export function matches(v: VenueSummary, f: Filters) {
  if (f.kids > 0 && !v.features.kids) return false
  if (f.pool && !v.features.pool) return false
  if (f.maxDrive && v.drive_min > f.maxDrive) return false
  if (f.budget && familyPrice(v, f.kids) > f.budget) return false
  return true
}

export function SearchScreen() {
  const { venues, venuesError, loadVenues, filters: f, setFilters } = useApp()
  useEffect(() => {
    void loadVenues()
  }, [loadVenues])

  const set = (patch: Partial<Filters>) => setFilters({ ...f, ...patch })
  const found = venues?.filter((v) => matches(v, f))
  const dirty = JSON.stringify(f) !== JSON.stringify(DEFAULT_FILTERS)

  return (
    <Screen>
      <TopBar />
      <div className="px-4">
        <h1 className="mt-2 text-[28px] font-black leading-tight">{tr('Куда едем?')}</h1>
        <p className="text-[14px] text-muted">{tr('Что там на самом деле — свежо, проверено, с честной ценой')}</p>

        <div className="card mt-4 p-3">
          <div role="radiogroup" aria-label={tr('День поездки')} className="grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1">
            {DAYS.map((d) => (
              <button
                type="button"
                role="radio"
                aria-checked={f.day === d.key}
                key={d.key}
                onClick={() => set({ day: d.key })}
                className="relative min-h-10 rounded-xl text-[13px] font-bold"
              >
                {f.day === d.key && <motion.span layoutId="day" className="absolute inset-0 rounded-xl bg-surface shadow-card" />}
                <span className="relative inline-flex items-center gap-1.5">
                  {f.day === d.key && <CalendarDays size={14} className="text-primary" aria-hidden />}
                  {tr(d.label)}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-2.5 flex flex-wrap gap-2">
            <div className="inline-flex min-h-10 items-center gap-1 rounded-full border border-line bg-surface px-1">
              <button type="button" aria-label={tr('Меньше детей')} onClick={() => set({ kids: Math.max(0, f.kids - 1) })} className="grid size-8 place-items-center rounded-full bg-surface-2">
                <Minus size={15} aria-hidden />
              </button>
              <span className="inline-flex items-center gap-1 px-1 text-sm font-semibold" aria-live="polite">
                <Users size={15} aria-hidden /> {f.kids} {plural(f.kids, 'ребёнок', 'ребёнка', 'детей')}
              </span>
              <button type="button" aria-label={tr('Больше детей')} onClick={() => set({ kids: Math.min(5, f.kids + 1) })} className="grid size-8 place-items-center rounded-full bg-surface-2">
                <Plus size={15} aria-hidden />
              </button>
            </div>
            <Chip active={f.pool} onClick={() => set({ pool: !f.pool })}><Waves size={15} aria-hidden /> {tr('Бассейн')}</Chip>
            <Chip active={f.maxDrive === 120} onClick={() => set({ maxDrive: f.maxDrive ? 0 : 120 })}><Car size={15} aria-hidden /> {tr('До 2 ч')}</Chip>
            <Chip active={f.budget === 2_000_000} onClick={() => set({ budget: f.budget ? 0 : 2_000_000 })}><Wallet size={15} aria-hidden /> {tr('До 2 млн')}</Chip>
          </div>
        </div>

        <div className="mb-3 mt-5 flex items-center justify-between gap-3 px-1">
          <p className="text-[14px] font-bold" aria-live="polite">
            {found ? `${found.length} ${plural(found.length, 'место', 'места', 'мест')}` : tr('Ищем…')}
            <span className="font-medium text-muted"> · {tr('по Trust Score')}</span>
          </p>
          {dirty && (
            <button type="button" onClick={() => setFilters(DEFAULT_FILTERS)} className="min-h-8 text-[13px] font-bold text-primary">
              {tr('Сбросить')}
            </button>
          )}
        </div>

        {venuesError && !venues ? (
          <EmptyState icon={WifiOff} title={tr('Не получилось загрузить')} text={venuesError} action={<Button onClick={() => void loadVenues()}>{tr('Повторить')}</Button>} />
        ) : !found ? (
          <div className="space-y-4"><VenueCardSkeleton /><VenueCardSkeleton /></div>
        ) : found.length === 0 ? (
          <EmptyState icon={SearchX} title={tr('Под такие условия мест нет')} text={tr('Уберите один из фильтров — например, бюджет или время в пути.')} action={<Button variant="soft" onClick={() => setFilters(DEFAULT_FILTERS)}>{tr('Сбросить фильтры')}</Button>} />
        ) : (
          <div className="space-y-4">
            <AnimatePresence mode="popLayout">
              {found.map((v, i) => <VenueCard key={v.id} venue={v} rank={i} />)}
            </AnimatePresence>
          </div>
        )}
        <p className="py-5 text-center text-[12px] text-muted">{tr('Демо-данные: заведения вымышленные, локации настоящие')}</p>
      </div>
    </Screen>
  )
}
