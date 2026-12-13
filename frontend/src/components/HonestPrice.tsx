import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { money, plural } from '../lib/format'
import { tr } from '../lib/i18n'
import type { VenueDetail } from '../lib/types'

export function HonestPrice({ venue: v }: { venue: VenueDetail }) {
  const max = Math.max(...v.price_breakdown.flatMap((b) => [b.amount, b.advertised]))
  const ratio = v.price_real / v.price_advertised
  const bar = (value: number, color: string) => (
    <div className="flex items-center gap-2">
      <motion.div
        className="h-2.5 rounded-r-[4px]"
        style={{ background: color }}
        initial={{ width: 0 }}
        whileInView={{ width: `${(value / max) * 68}%` }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
      />
      <span className="num text-[12px] font-bold text-muted">{value ? money(value) : '—'}</span>
    </div>
  )
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[12px] font-semibold text-muted">{tr('Реклама: от')}</p>
          <p className="num text-[20px] font-black text-muted line-through decoration-2">{money(v.price_advertised)}</p>
        </div>
        <ArrowRight className="shrink-0 text-muted" aria-hidden />
        <div className="text-right">
          <p className="text-[12px] font-semibold text-muted">{tr('Реально')}</p>
          <p className="num text-[30px] font-black leading-tight">~{money(v.price_real)}</p>
        </div>
      </div>
      <p className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
        <span>{tr('сум за день на семью 2+2')} · {tr('по {n} {w} за 60 дней', { n: v.families_count, w: plural(v.families_count, 'семье', 'семьям', 'семьям') })}</span>
        <span className={`rounded-full px-2.5 py-1 font-bold ${ratio >= 1.5 ? 'bg-bad-soft text-bad' : ratio >= 1.15 ? 'bg-warn-soft text-warn' : 'bg-good-soft text-good'}`}>
          {ratio >= 1.15 ? `×${ratio.toFixed(1).replace('.', ',')} ${tr('к рекламе')}` : tr('как заявлено')}
        </span>
      </p>

      <div className="mt-4 flex gap-4 text-[12px] font-semibold" aria-hidden>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[var(--chart-ad)]" /> {tr('В рекламе')}</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[var(--chart-real)]" /> {tr('Заплатили гости')}</span>
      </div>
      <ul className="mt-2 space-y-3">
        {v.price_breakdown.map((b) => (
          <li key={b.label} aria-label={tr('{label}: в рекламе {ad}, по факту {real} сум', { label: b.label, ad: money(b.advertised), real: money(b.amount) })}>
            <p className="mb-1 text-[13px] font-semibold">{b.label}</p>
            <div className="space-y-0.5" aria-hidden>
              {bar(b.advertised, 'var(--chart-ad)')}
              {bar(b.amount, 'var(--chart-real)')}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
