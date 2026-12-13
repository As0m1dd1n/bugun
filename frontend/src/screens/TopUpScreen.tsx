import { AnimatePresence, motion } from 'framer-motion'
import { Check, Coins, LoaderCircle, ShieldCheck, WifiOff } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Screen, TopBar } from '../components/Shell'
import { Button, EmptyState } from '../components/ui'
import { api } from '../lib/api'
import { sum } from '../lib/format'
import { tr } from '../lib/i18n'
import { haptic } from '../lib/telegram'
import type { Package, PayMethod } from '../lib/types'
import { useApp } from '../state/app'

const METHODS: { key: PayMethod; label: string }[] = [
  { key: 'payme', label: 'Payme' },
  { key: 'click', label: 'Click' },
  { key: 'card', label: 'Карта' },
]

export function TopUpScreen() {
  const { setBalance, toast } = useApp()
  const navigate = useNavigate()
  const [packages, setPackages] = useState<Package[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [picked, setPicked] = useState(0)
  const [method, setMethod] = useState<PayMethod>('payme')
  const [stage, setStage] = useState<'choose' | 'processing' | 'paid'>('choose')
  const pack = packages?.[picked]

  const load = useCallback(() => {
    api.packages().then(
      (p) => { setPackages(p); setError(null) },
      (e: Error) => setError(e.message),
    )
  }, [])
  useEffect(load, [load])

  async function pay(button: Element) {
    if (!pack) return
    setStage('processing')
    try {
      const [res] = await Promise.all([api.buy(pack.id, method), new Promise((r) => setTimeout(r, 1500))])
      setStage('paid')
      haptic('success')
      setBalance(res.balance, button)
    } catch (e) {
      setStage('choose')
      toast((e as Error).message, 'bad')
    }
  }

  return (
    <Screen className="!pb-8">
      <TopBar back title={tr('Пополнить поинты')} />
      <div className="px-4 pt-1">
        {error && !packages ? (
          <EmptyState icon={WifiOff} title={tr('Не получилось загрузить')} text={error} action={<Button onClick={load}>{tr('Повторить')}</Button>} />
        ) : !pack ? (
          <div className="skeleton h-40" />
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            {stage === 'paid' ? (
              <motion.div key="paid" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-2 py-12 text-center" aria-live="polite">
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 11, stiffness: 260 }} className="grid size-24 place-items-center rounded-full bg-good text-surface">
                  <Check size={48} strokeWidth={3} aria-hidden />
                </motion.span>
                <h2 className="mt-3 text-[28px] font-black">{tr('Оплачено')}</h2>
                <p className="num text-[18px] font-bold text-muted">{tr('+{n} поинтов на балансе', { n: pack.points })}</p>
                <Button className="mt-6 w-full !min-h-14" onClick={() => navigate(-1)}>{tr('Вернуться')}</Button>
              </motion.div>
            ) : (
              <motion.div key="choose" exit={{ opacity: 0 }}>
                <div role="radiogroup" aria-label={tr('Пакет поинтов')} className="space-y-2">
                  {packages!.map((p, i) => (
                    <button type="button" role="radio" aria-checked={i === picked} key={p.id} onClick={() => setPicked(i)} className={`flex w-full items-center gap-3.5 rounded-[24px] border-2 bg-surface p-4 text-left shadow-card ${i === picked ? 'border-accent' : 'border-transparent'}`}>
                      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-accent-soft"><Coins size={28} className="text-accent" aria-hidden /></span>
                      <span className="min-w-0 flex-1">
                        <span className="num block text-[28px] font-black leading-tight">{p.points} <span className="text-[15px]">{tr('поинтов')}</span></span>
                        <span className="text-[12px] text-muted">{tr('хватит на скидку 10% и ещё {n} мест', { n: Math.floor((p.points - 30) / 5) })}</span>
                      </span>
                      <span className="num text-right text-[17px] font-black">{sum(p.price)}<span className="block text-[11px] font-bold text-muted">{tr('сум')}</span></span>
                    </button>
                  ))}
                </div>

                <h2 className="mt-6 px-1 text-[17px] font-extrabold">{tr('Способ оплаты')}</h2>
                <div role="radiogroup" aria-label={tr('Способ оплаты')} className="mt-2 grid grid-cols-3 gap-2">
                  {METHODS.map((m) => (
                    <button type="button" role="radio" aria-checked={method === m.key} key={m.key} onClick={() => setMethod(m.key)} className={`min-h-14 rounded-2xl border-2 font-display text-[16px] font-extrabold ${method === m.key ? 'border-primary bg-primary-soft text-primary' : 'border-line bg-surface'}`}>
                      {tr(m.label)}
                    </button>
                  ))}
                </div>

                <Button variant="accent" className="mt-5 w-full !min-h-14 text-[17px]" disabled={stage === 'processing'} onClick={(e) => void pay(e.currentTarget)}>
                  {stage === 'processing' ? (
                    <><LoaderCircle size={20} className="animate-spin" aria-hidden /> {tr('Обрабатываем платёж…')}</>
                  ) : (
                    tr('Оплатить {sum} сум', { sum: sum(pack.price) })
                  )}
                </Button>
                <p className="mt-2 text-center text-[12px] text-muted">{tr('Демо: деньги не списываются')}</p>
                <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[12px] font-semibold text-muted">
                  <ShieldCheck size={14} className="shrink-0" aria-hidden /> {tr('Поинты открывают контент и скидки. Рейтинг купить нельзя')}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </Screen>
  )
}
