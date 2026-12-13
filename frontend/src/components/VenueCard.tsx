import { motion } from 'framer-motion'
import { Camera, Car, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ago, driveTime, money, plural } from '../lib/format'
import { tr } from '../lib/i18n'
import type { VenueSummary } from '../lib/types'
import { useApp } from '../state/app'
import { ScoreRing } from './ScoreRing'
import { TrafficLight, toneClass, verdict } from './Verdict'

export function FavoriteButton({ id, className = '' }: { id: number; className?: string }) {
  const { favorites, toggleFavorite } = useApp()
  const on = favorites.includes(id)
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.8 }}
      aria-pressed={on}
      aria-label={on ? tr('Убрать из избранного') : tr('В избранное')}
      onClick={() => toggleFavorite(id)}
      className={`grid size-11 place-items-center rounded-full bg-black/40 text-white backdrop-blur ${className}`}
    >
      <Heart size={20} fill={on ? 'var(--accent)' : 'none'} stroke={on ? 'var(--accent)' : 'currentColor'} aria-hidden />
    </motion.button>
  )
}

export function VenueCard({ venue: v, rank }: { venue: VenueSummary; rank?: number }) {
  const vd = verdict(v)
  const ratio = v.price_real / v.price_advertised
  return (
    <motion.article layout initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ delay: (rank ?? 0) * 0.05 }} className="card relative overflow-hidden">
      <Link to={`/venue/${v.id}`} className="block">
        <div className="relative aspect-[16/10] bg-surface-2">
          <img src={v.cover_url} alt={`${v.name}, ${v.area}`} loading="lazy" className="size-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 to-transparent" />
          <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-3 text-white">
            <div className="min-w-0">
              <h3 className="truncate text-[21px] font-black leading-tight">{v.name}</h3>
              <p className="flex items-center gap-1.5 text-[13px] font-medium text-white/90">
                {v.area} · <Car size={13} aria-hidden /> {driveTime(v.drive_min)}
              </p>
            </div>
            {v.fresh_count > 0 && (
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-bold text-[#16302b]">
                <Camera size={13} aria-hidden /> {v.fresh_count} {tr('свежих')}
              </span>
            )}
          </div>
        </div>

        <div className="p-3.5">
          <div className="flex items-center gap-3">
            <ScoreRing score={v.score} size={62} />
            <div className="min-w-0 flex-1">
              <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-display text-[14px] font-extrabold ${toneClass[vd.tone]}`}>
                <vd.icon size={15} aria-hidden /> {vd.title}
              </div>
              <p className="mt-1 text-[12px] text-muted">
                {v.checks_count} {plural(v.checks_count, 'проверка', 'проверки', 'проверок')} · {ago(v.last_check_at)}
              </p>
            </div>
          </div>

          {v.fixed.length > 0 && (
            <p className="mt-2.5 rounded-xl bg-good-soft px-3 py-2 text-[12px] font-bold text-good">{v.fixed[0]}</p>
          )}

          <div className="mt-3 flex items-end justify-between gap-3 border-t border-line pt-3">
            <TrafficLight crowd={v.crowd} />
            <div className="text-right leading-tight">
              <p className="num text-[18px] font-black">~{money(v.price_real)} <span className="text-[12px] font-bold text-muted">{tr('сум')}</span></p>
              <p className={`text-[12px] font-medium ${ratio >= 1.5 ? 'text-bad' : 'text-muted'}`}>
                {tr('реклама: от {n}', { n: money(v.price_advertised) })}
              </p>
            </div>
          </div>
        </div>
      </Link>
      <FavoriteButton id={v.id} className="absolute right-3 top-3" />
      {rank === 0 && (
        <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 text-[12px] font-extrabold text-on-accent">{tr('Лучший выбор')}</span>
      )}
    </motion.article>
  )
}

export const VenueCardSkeleton = () => (
  <div className="card overflow-hidden" aria-hidden>
    <div className="skeleton aspect-[16/10] !rounded-none" />
    <div className="space-y-2 p-3.5">
      <div className="skeleton h-12" />
      <div className="skeleton h-6 w-2/3" />
    </div>
  </div>
)
