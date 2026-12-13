import { Camera, Coins, FileText, Gift, Sparkles, Video, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { sum } from '../lib/format'
import { tr } from '../lib/i18n'
import type { Package } from '../lib/types'
import { Button, Sheet } from './ui'

const EARN: [LucideIcon, string, string][] = [
  [Gift, 'Регистрация', '+20'],
  [Camera, 'Фото (до 5)', '+1'],
  [FileText, 'Текст отзыва', '+2'],
  [Video, 'Видео (до 2)', '+3'],
  [Sparkles, 'Полный отзыв: 2 фото, текст и видео', '+3'],
]

export function EarnTable() {
  return (
    <>
      <ul className="divide-y divide-line">
        {EARN.map(([Icon, label, points]) => (
          <li key={label} className="flex items-center gap-3 py-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-primary"><Icon size={17} aria-hidden /></span>
            <span className="flex-1 text-sm font-medium">{tr(label)}</span>
            <span className="num text-base font-black text-good">{points}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[12px] text-muted">
        {tr('Поинты начисляются за подтверждённый визит. Проверено частично — половина, не подтверждён — без поинтов.')}
      </p>
    </>
  )
}

/** Кнопка «Купить …» с ценой из конфига сервера. */
export function BuyButton({ onClick, className = '' }: { onClick?: () => void; className?: string }) {
  const navigate = useNavigate()
  const [pack, setPack] = useState<Package | null>(null)
  useEffect(() => {
    api.packages().then((p) => setPack(p[0] ?? null), () => setPack(null))
  }, [])
  if (!pack) return null
  return (
    <Button variant="ghost" className={className} onClick={() => { onClick?.(); navigate('/topup') }}>
      <Coins size={17} className="text-accent" aria-hidden /> {tr('Купить {n} за {price}', { n: pack.points, price: sum(pack.price) })}
    </Button>
  )
}

export function NotEnoughSheet({ open, onClose, need, have, venueId }: { open: boolean; onClose: () => void; need: number; have: number; venueId?: number }) {
  const navigate = useNavigate()
  return (
    <Sheet open={open} onClose={onClose} title={tr('Не хватает поинтов')}>
      <p className="text-sm text-muted">
        {tr('Нужно {need}, у вас {have}. Опубликуйте отзыв и заработайте.', { need, have })}
      </p>
      <div className="my-4 h-3 rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (have / Math.max(1, need)) * 100)}%` }} />
      </div>
      <Button variant="accent" className="w-full" onClick={() => { onClose(); navigate(venueId ? `/add/${venueId}` : '/add') }}>
        {tr('Опубликовать отзыв')}
      </Button>
      <BuyButton onClick={onClose} className="mb-3 mt-2 w-full" />
      <EarnTable />
    </Sheet>
  )
}
