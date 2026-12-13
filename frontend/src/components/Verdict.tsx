import { CircleCheck, Clock, OctagonX, TriangleAlert, Users } from 'lucide-react'
import { tr } from '../lib/i18n'
import type { Crowd, Tone, VenueSummary } from '../lib/types'

export const toneClass: Record<Tone, string> = {
  good: 'bg-good-soft text-good',
  warn: 'bg-warn-soft text-warn',
  bad: 'bg-bad-soft text-bad',
}

export function verdict(v: VenueSummary) {
  const ratio = v.price_real / v.price_advertised
  if (v.score < 55)
    return {
      tone: 'bad' as Tone,
      icon: OctagonX,
      title: tr('Лучше не сегодня'),
      reason: ratio >= 1.5 ? tr('Дороже рекламы в {n} раза, и фото не совпадают', { n: ratio.toFixed(1).replace('.', ',') }) : tr('Реальность сильно отличается от рекламы'),
    }
  if (v.score >= 75 && v.arrive_before && v.crowd !== 'low')
    return { tone: (v.crowd === 'high' ? 'warn' : 'good') as Tone, icon: Clock, title: tr('Ехать — но до {t}', { t: v.arrive_before }), reason: tr('Позже станет людно') }
  if (v.score >= 75)
    return { tone: 'good' as Tone, icon: CircleCheck, title: tr('Сегодня стоит ехать'), reason: ratio < 1.1 ? tr('Цена как в рекламе, гости подтверждают') : tr('Гости подтверждают, что всё в порядке') }
  return { tone: 'warn' as Tone, icon: TriangleAlert, title: tr('Можно, но есть нюансы'), reason: ratio >= 1.3 ? tr('Заложите в бюджет больше, чем в рекламе') : tr('Посмотрите свежие отзывы перед поездкой') }
}

export const crowdInfo: Record<Crowd, { tone: Tone; label: string }> = {
  low: { tone: 'good', label: 'Свободно' },
  medium: { tone: 'warn', label: 'Людно' },
  high: { tone: 'bad', label: 'Очень людно' },
}

/** Светофор: позиция лампы дублирует цвет, рядом всегда подпись. */
export function TrafficLight({ crowd, withLabel = true }: { crowd: Crowd; withLabel?: boolean }) {
  const order: Crowd[] = ['low', 'medium', 'high']
  const color = { low: 'bg-good', medium: 'bg-warn-dot', high: 'bg-bad' }
  return (
    <span className="inline-flex items-center gap-2" aria-label={tr('Загруженность: {x}', { x: tr(crowdInfo[crowd].label) })}>
      <span className="inline-flex gap-1 rounded-full bg-surface-2 p-1" aria-hidden>
        {order.map((c) => (
          <span key={c} className={`size-2.5 rounded-full ${c === crowd ? color[c] : 'bg-line'}`} />
        ))}
      </span>
      {withLabel && (
        <span className="inline-flex items-center gap-1 text-[13px] font-semibold">
          <Users size={14} className="text-muted" aria-hidden />
          {tr(crowdInfo[crowd].label)}
        </span>
      )}
    </span>
  )
}
