import { motion } from 'framer-motion'
import { Ticket } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CouponBadge } from '../components/CouponBadge'
import { Screen, TopBar } from '../components/Shell'
import { Button, EmptyState } from '../components/ui'
import { api } from '../lib/api'
import { dayMonth } from '../lib/format'
import { tr } from '../lib/i18n'
import type { Coupon } from '../lib/types'
import { useApp } from '../state/app'

export function CouponScreen() {
  const venueId = Number(useParams().id)
  const navigate = useNavigate()
  const { lang, me, toast } = useApp()
  const [coupon, setCoupon] = useState<Coupon | null | undefined>(undefined)

  const load = useCallback(() => {
    api.coupons().then(
      (all) => setCoupon(all.find((c) => c.venue_id === venueId) ?? null), // сначала новые
      () => setCoupon(null),
    )
  }, [venueId, lang])
  useEffect(load, [load])

  const redeem = (id: number) => api.redeem(id).then(load, (e: Error) => toast(e.message, 'bad'))

  return (
    <Screen>
      <TopBar back title={tr('Купон')} />
      <div className="px-4 pt-2">
        {coupon === undefined ? (
          <div className="skeleton h-96" />
        ) : coupon === null ? (
          <EmptyState icon={Ticket} title={tr('Купон не найден')} text={tr('Получите его на странице места.')} action={<Button onClick={() => navigate(`/venue/${venueId}`)}>{tr('К месту')}</Button>} />
        ) : (
          <>
            <motion.div initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ type: 'spring', damping: 18 }} className="overflow-hidden rounded-[28px] bg-primary text-on-primary shadow-card">
              <div className="p-5 text-center">
                <p className="num text-[56px] font-black leading-none">−{coupon.percent}%</p>
                <p className="mt-1 font-display text-[19px] font-extrabold">{coupon.venue_name}</p>
                <p className="text-[13px] opacity-85">{tr('покажите на ресепшене')}</p>
              </div>
              <div className="border-t-2 border-dashed border-on-primary/40 bg-white p-6 text-center text-[#16302b]">
                <QRCodeSVG value={`BUGUN:${coupon.id}:${coupon.code}`} size={208} fgColor="#16302b" className={`mx-auto ${coupon.status === 'active' ? '' : 'opacity-20'}`} title={tr('QR-код купона {code}', { code: coupon.code })} />
                <p className="num mt-3 text-[22px] font-black tracking-widest">{coupon.code}</p>
                <p className="num text-[13px] text-[#566a64]">{tr('№ {id} · действует до {date}', { id: coupon.id, date: dayMonth(coupon.expires_at) })}</p>
              </div>
            </motion.div>
            <div className="mt-3 flex items-center justify-center gap-2 text-[13px] text-muted">
              <CouponBadge status={coupon.status} /> {tr('Демо-купон')}
            </div>
            {me?.dev_mode && coupon.status === 'active' && (
              <Button variant="ghost" className="mt-4 w-full !border-dashed" onClick={() => void redeem(coupon.id)}>{tr('Dev: погасить на ресепшене')}</Button>
            )}
          </>
        )}
      </div>
    </Screen>
  )
}
