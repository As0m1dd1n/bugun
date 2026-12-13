import { tr } from '../lib/i18n'
import type { CouponStatus } from '../lib/types'

const STATUS = {
  active: { label: 'Действует', cls: 'bg-good-soft text-good' },
  used: { label: 'Использован', cls: 'bg-surface-2 text-muted' },
  expired: { label: 'Истёк', cls: 'bg-bad-soft text-bad' },
}

export function CouponBadge({ status }: { status: CouponStatus }) {
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS[status].cls}`}>{tr(STATUS[status].label)}</span>
}
