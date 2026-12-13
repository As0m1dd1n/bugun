import { BadgeCheck, CircleDashed, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { ago, money } from '../lib/format'
import { tr } from '../lib/i18n'
import type { Review, ReviewStatus } from '../lib/types'
import { MediaTile, Viewer, type ViewerItem } from './Gallery'

export const STATUS = {
  verified: { label: 'Подтверждённый визит', icon: BadgeCheck, cls: 'bg-good-soft text-good' },
  partial: { label: 'Проверено частично', icon: ShieldAlert, cls: 'bg-warn-soft text-warn' },
  unverified: { label: 'Не подтверждён', icon: CircleDashed, cls: 'bg-surface-2 text-muted' },
} satisfies Record<ReviewStatus, unknown>

export function StatusBadge({ status, large }: { status: ReviewStatus; large?: boolean }) {
  const s = STATUS[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-bold ${large ? 'px-4 py-2 font-display text-[16px]' : 'px-2.5 py-1 text-[12px]'} ${s.cls}`}>
      <s.icon size={large ? 20 : 14} aria-hidden />
      {tr(s.label)}
    </span>
  )
}

export function ReviewCard({ review: r, showVenue }: { review: Review; showVenue?: boolean }) {
  const [open, setOpen] = useState<ViewerItem | null>(null)
  return (
    <article className={`card p-4 ${r.own ? '!border-accent' : ''}`}>
      <div className="flex items-center gap-2.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft font-display text-lg font-black text-primary" aria-hidden>
          {r.author[0]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">
            {r.author}
            {r.own && <span className="ml-1.5 text-[12px] font-bold text-accent">{tr('это вы')}</span>}
          </p>
          <p className="text-[12px] text-muted">{showVenue ? `${r.venue_name} · ` : ''}{ago(r.created_at)}</p>
        </div>
      </div>
      <div className="mt-2.5"><StatusBadge status={r.status} /></div>
      <p className="mt-2 text-[14px] leading-relaxed [overflow-wrap:anywhere]">{r.text}</p>
      {r.media.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {r.media.map((m) => (
            <MediaTile
              key={m.id}
              media={m}
              className="aspect-square"
              onOpen={() => setOpen({ url: m.url!, kind: m.kind, caption: `${r.author} · ${ago(m.taken_at)}` })}
            />
          ))}
        </div>
      )}
      {r.total_spent > 0 && (
        <p className="mt-3 rounded-2xl bg-surface-2 px-3 py-2 text-[13px]">
          {tr('Потратили')} <b className="num">{money(r.total_spent)} {tr('сум')}</b>
          {r.expenses?.adults ? ` · ${tr('{n} взр.', { n: r.expenses.adults })}${r.expenses.kids ? ` + ${tr('{n} дет.', { n: r.expenses.kids })}` : ''}` : ''}
        </p>
      )}
      <Viewer item={open} onClose={() => setOpen(null)} />
    </article>
  )
}
