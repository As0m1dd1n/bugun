import { Camera, CreditCard, Undo2 } from 'lucide-react'
import { tr } from '../lib/i18n'
import { Button, Sheet } from './ui'

const STEPS = [
  { icon: CreditCard, text: 'Предоплата идёт платёжному партнёру, а не заведению' },
  { icon: Camera, text: 'На месте вы сравниваете увиденное со свежими фото' },
  { icon: Undo2, text: 'Место не совпадает с фото — предоплата возвращается' },
]

/** Тизер без логики: бронирования и платежей в демо нет. */
export function GuaranteeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={tr('Бронь с гарантией «Как на фото»')}>
      <span className="inline-block rounded-full bg-accent-soft px-3 py-1 text-[12px] font-bold">{tr('Скоро · в роадмапе')}</span>
      <ul className="mt-4 space-y-3">
        {STEPS.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-soft text-primary"><Icon size={20} aria-hidden /></span>
            <span className="text-[14px] font-semibold">{tr(text)}</span>
          </li>
        ))}
      </ul>
      <Button variant="soft" className="mt-5 w-full" onClick={onClose}>{tr('Понятно')}</Button>
    </Sheet>
  )
}
