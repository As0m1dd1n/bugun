import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, ShieldX } from 'lucide-react'
import { useState } from 'react'
import { ago, plural } from '../lib/format'
import { tr } from '../lib/i18n'
import type { VenueDetail } from '../lib/types'
import { ScoreRing } from './ScoreRing'

const ROWS = [
  { key: 'gap', label: 'Reality Gap', weight: 40, hint: 'насколько фото гостей совпадают с рекламой' },
  { key: 'visits', label: 'Подтверждённые визиты', weight: 30, hint: 'сколько отзывов прошли проверку места и времени' },
  { key: 'price', label: 'Честный чек', weight: 20, hint: 'насколько реальные траты близки к заявленной цене' },
  { key: 'freshness', label: 'Свежесть', weight: 10, hint: 'затухает вдвое каждые 30 дней' },
] as const

export function TrustBlock({ venue: v }: { venue: VenueDetail }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="card p-4">
      <div className="flex items-center gap-4">
        <ScoreRing score={v.score} size={104} label />
        <p className="num flex-1 text-[15px] font-bold leading-relaxed">
          <span className="text-[26px] font-black">{v.score}</span> Trust Score
          <span className="block text-muted">{v.checks_count} {plural(v.checks_count, 'проверка', 'проверки', 'проверок')}</span>
          <span className="block text-muted">{ago(v.last_check_at)}</span>
        </p>
      </div>
      <p className="mt-2 text-[11px] text-muted">{tr('Демо-данные о визитах и проверках за 60 дней')}</p>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-3 flex min-h-11 w-full items-center justify-between rounded-2xl bg-surface-2 px-4 text-sm font-bold">
        {tr('Как рассчитан?')}
        <motion.span animate={{ rotate: open ? 180 : 0 }}><ChevronDown size={18} aria-hidden /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            {ROWS.map((row) => (
              <li key={row.key} className="pt-3">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-semibold">{tr(row.label)} <span className="text-muted">· {row.weight}%</span></span>
                  <span className="num font-black">{v.score_parts[row.key]}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-surface-2">
                  <motion.div className="h-full rounded-full bg-primary" initial={{ width: 0 }} animate={{ width: `${v.score_parts[row.key]}%` }} transition={{ duration: 0.6 }} />
                </div>
                <p className="mt-1 text-[12px] text-muted">{tr(row.hint)}</p>
              </li>
            ))}
            <li className="mt-3 flex items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2.5 text-[13px] font-semibold">
              <ShieldX size={17} className="shrink-0 text-muted" aria-hidden />
              {tr('Отклонено подозрительных отзывов: {n}', { n: v.rejected_count })}
            </li>
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
