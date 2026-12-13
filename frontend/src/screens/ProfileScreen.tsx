import { motion } from 'framer-motion'
import { Coins, CreditCard, Gift, HeartHandshake, History, LockOpen, PenLine, QrCode, Ticket, WifiOff } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CouponBadge } from '../components/CouponBadge'
import { BuyButton, EarnTable } from '../components/Earn'
import { CountUp } from '../components/PointsPill'
import { Screen, TopBar } from '../components/Shell'
import { Button, EmptyState } from '../components/ui'
import { api } from '../lib/api'
import { dateTime, dayMonth, plural } from '../lib/format'
import { tr } from '../lib/i18n'
import type { Coupon, PointsTx } from '../lib/types'
import { useApp } from '../state/app'

const TX_ICON: Record<string, typeof Coins> = { welcome: Gift, review: PenLine, unlock: LockOpen, coupon: Ticket, purchase: CreditCard }

export function ProfileScreen() {
  const { me, meError, refreshMe, lang } = useApp()
  const navigate = useNavigate()
  const [tab, setTab] = useState<'history' | 'earn'>('history')
  const [history, setHistory] = useState<PointsTx[] | null>(null)
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [h, c] = await Promise.all([api.points(), api.coupons()])
      setHistory(h)
      setCoupons(c)
      setError(null)
      await refreshMe()
    } catch (e) {
      setError((e as Error).message)
    }
  }, [refreshMe, lang])

  useEffect(() => {
    void load()
  }, [load])

  const balance = me?.balance ?? 0
  const left = Math.max(0, 30 - balance)

  return (
    <Screen>
      <TopBar title={tr('Мои поинты')} />
      <div className="px-4">
        <div className="relative mt-1 overflow-hidden rounded-[26px] bg-primary p-5 text-on-primary">
          <Coins className="absolute -right-6 -top-6 size-40 opacity-10" aria-hidden />
          <p className="text-[14px] font-semibold opacity-90">{me?.name ?? meError ?? '…'}</p>
          <p className="num mt-1 text-[56px] font-black leading-none">
            {me ? <CountUp value={balance} /> : '—'}
            <span className="ml-2 text-[18px] font-bold opacity-80">{plural(balance, 'поинт', 'поинта', 'поинтов')}</span>
          </p>
          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-on-primary/20">
            <motion.div className="h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (balance / 30) * 100)}%` }} transition={{ duration: 0.8 }} />
          </div>
          <p className="mt-1.5 text-[13px] font-medium opacity-90">
            {left ? tr('Ещё {n} до скидки 10%', { n: left }) : tr('Хватает на скидку 10% — выберите место')}
          </p>
        </div>

        <BuyButton className="mt-3 w-full" />

        {me && (
          <div className="card mt-3 flex items-center gap-3 p-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-good-soft text-good"><HeartHandshake size={22} aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[15px] font-extrabold leading-tight">
                {me.helped_families
                  ? tr('Ваши отзывы помогли {n} {w}', { n: me.helped_families, w: plural(me.helped_families, 'семье', 'семьям', 'семьям') })
                  : tr('Ваши отзывы помогут другим семьям')}
              </span>
              <span className="block text-[11px] text-muted">{me.helped_families ? tr('Демо-оценка по просмотрам отзывов') : tr('Опубликуйте первый отзыв о поездке')}</span>
            </span>
          </div>
        )}

        {coupons.length > 0 && <h2 className="mt-5 px-1 text-[17px] font-extrabold">{tr('Мои купоны')}</h2>}
        {coupons.length > 0 && (
          <ul className="mt-2 space-y-2">
            {coupons.map((c) => (
              <li key={c.id}>
                <Link to={`/coupon/${c.venue_id}`} className="card flex items-center gap-3 p-3">
                  <span className="grid size-11 place-items-center rounded-2xl bg-accent-soft"><QrCode size={22} aria-hidden /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display font-extrabold">−{c.percent}% · {c.venue_name}</span>
                    <span className="num text-[12px] text-muted">{c.code} · {tr('до {date}', { date: dayMonth(c.expires_at) })}</span>
                  </span>
                  <CouponBadge status={c.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div role="tablist" className="mt-5 grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1">
          {([['history', 'История'], ['earn', 'Как заработать']] as const).map(([key, label]) => (
            <button type="button" role="tab" aria-selected={tab === key} key={key} onClick={() => setTab(key)} className="relative min-h-10 rounded-xl text-[13px] font-bold">
              {tab === key && <motion.span layoutId="profile-tab" className="absolute inset-0 rounded-xl bg-surface shadow-card" />}
              <span className="relative">{tr(label)}</span>
            </button>
          ))}
        </div>

        {tab === 'earn' ? (
          <div className="card mt-3 px-4 py-2">
            <EarnTable />
            <p className="mt-3 text-[13px] font-bold">{tr('На что потратить')}</p>
            <p className="pb-2 text-[13px] text-muted">{tr('Открыть свежие фото места: 5 поинтов (навсегда). QR-купон на скидку 10%: 30 поинтов.')}</p>
            <Button variant="accent" className="mb-2 w-full" onClick={() => navigate('/add')}>{tr('Опубликовать отзыв')}</Button>
          </div>
        ) : error && !history ? (
          <EmptyState icon={WifiOff} title={tr('Не получилось загрузить')} text={error} action={<Button onClick={() => void load()}>{tr('Повторить')}</Button>} />
        ) : !history ? (
          <div className="mt-3 space-y-2"><div className="skeleton h-16" /><div className="skeleton h-16" /></div>
        ) : history.length === 0 ? (
          <EmptyState icon={History} title={tr('Операций пока нет')} />
        ) : (
          <ul className="card mt-3 divide-y divide-line px-4">
            {history.map((t) => {
              const Icon = TX_ICON[t.reason] ?? Coins
              return (
                <li key={t.id} className="flex items-center gap-3 py-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2"><Icon size={18} aria-hidden /></span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[14px] font-semibold ${t.reason === 'purchase' ? 'text-primary' : ''}`}>{t.label}</span>
                    <span className="block truncate text-[12px] text-muted">{t.venue_name ? `${t.venue_name} · ` : ''}{dateTime(t.created_at)}</span>
                  </span>
                  <span className={`num text-[18px] font-black ${t.delta > 0 ? 'text-good' : 'text-text'}`}>{t.delta > 0 ? `+${t.delta}` : `−${-t.delta}`}</span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Screen>
  )
}
