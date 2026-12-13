import { motion } from 'framer-motion'
import { Camera, Car, Coins, Droplets, LockOpen, MessageSquare, PenLine, Route, ShieldCheck, Ticket, Users, Waves, WifiOff } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { NotEnoughSheet } from '../components/Earn'
import { Forecast } from '../components/Forecast'
import { GuaranteeSheet } from '../components/Guarantee'
import { Archive, MediaTile, Viewer, type ViewerItem } from '../components/Gallery'
import { HonestPrice } from '../components/HonestPrice'
import { RealityGap } from '../components/RealityGap'
import { ReviewCard } from '../components/ReviewCard'
import { ScoreRing } from '../components/ScoreRing'
import { Screen, TopBar } from '../components/Shell'
import { FixedLines } from '../components/Tags'
import { TrustBlock } from '../components/TrustBlock'
import { WeatherCard } from '../components/Weather'
import { Button, EmptyState, Section } from '../components/ui'
import { FavoriteButton } from '../components/VenueCard'
import { TrafficLight, toneClass, verdict } from '../components/Verdict'
import { api, ApiError } from '../lib/api'
import { ago, driveTime } from '../lib/format'
import { tr } from '../lib/i18n'
import { haptic } from '../lib/telegram'
import type { StatusItem, VenueDetail, Weather } from '../lib/types'
import { useApp } from '../state/app'

const UNLOCK_COST = 5
const COUPON_COST = 30

function StatusTile({ icon: Icon, label, status }: { icon: typeof Waves; label: string; status: StatusItem }) {
  const tone = status.state === 'none' ? 'bg-surface-2 text-muted' : toneClass[status.state]
  return (
    <div className="card flex items-center gap-2.5 p-3">
      <span className={`grid size-10 shrink-0 place-items-center rounded-full ${tone}`}><Icon size={19} aria-hidden /></span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[11px] font-semibold text-muted">{tr(label)}</span>
        <span className="block text-[13px] font-bold">{status.label}</span>
      </span>
    </div>
  )
}

export function VenueScreen() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { hash } = useLocation()
  const { me, setBalance, toast, filters, lang, weatherMode } = useApp()
  const [venue, setVenue] = useState<VenueDetail | null>(null)
  const [weather, setWeather] = useState<Weather | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [guarantee, setGuarantee] = useState(false)
  const [need, setNeed] = useState<number | null>(null)
  const [viewer, setViewer] = useState<ViewerItem | null>(null)
  const reviewsRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    try {
      setVenue(await api.venue(id))
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [id, lang])

  useEffect(() => {
    void load()
  }, [load])

  // погода грузится отдельно: если что-то пойдёт не так, страница места останется рабочей
  useEffect(() => {
    let alive = true
    api.weather(id, filters.day, weatherMode).then(
      (w) => alive && setWeather(w),
      () => alive && setWeather(null),
    )
    return () => {
      alive = false
    }
  }, [id, filters.day, weatherMode])

  useEffect(() => {
    if (venue && hash === '#reviews') reviewsRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [venue, hash])

  async function unlock(button: Element) {
    if ((me?.balance ?? 0) < UNLOCK_COST) return setNeed(UNLOCK_COST)
    setBusy(true)
    try {
      const { balance } = await api.unlock(id)
      setBalance(balance, button)
      await load()
      haptic('success')
    } catch (e) {
      if (e instanceof ApiError && e.code === 'not_enough_points') setNeed(e.data.need ?? UNLOCK_COST)
      else toast((e as Error).message, 'bad')
    } finally {
      setBusy(false)
    }
  }

  async function coupon() {
    setBusy(true)
    try {
      const res = await api.coupon(id)
      setBalance(res.balance)
      navigate(`/coupon/${res.coupon.venue_id}`)
    } catch (e) {
      if (e instanceof ApiError && e.code === 'not_enough_points') setNeed(e.data.need ?? COUPON_COST)
      else toast((e as Error).message, 'bad')
    } finally {
      setBusy(false)
    }
  }

  if (!venue)
    return (
      <Screen>
        <TopBar back title=" " />
        {error ? (
          <EmptyState icon={WifiOff} title={tr('Не получилось загрузить')} text={error} action={<Button onClick={() => void load()}>{tr('Повторить')}</Button>} />
        ) : (
          <div className="space-y-3 px-4" aria-label={tr('Загрузка')}>
            <div className="skeleton aspect-[16/11]" /><div className="skeleton h-24" /><div className="skeleton h-16" /><div className="skeleton h-40" />
          </div>
        )}
      </Screen>
    )

  const v = venue
  const vd = verdict(v)
  const locked = v.fresh.some((m) => m.locked)
  const dayTitle = { today: 'Прогноз на сегодня', sat: 'Прогноз на субботу', sun: 'Прогноз на воскресенье' }[filters.day]

  return (
    <Screen>
      <TopBar back title={v.name} />
      <div className="px-4">
        <div className="relative aspect-[16/11] overflow-hidden rounded-[24px] bg-surface-2">
          <motion.img initial={{ scale: 1.1 }} animate={{ scale: 1 }} transition={{ duration: 1.2 }} src={v.cover_url} alt={`${v.name}, ${v.area}`} className="size-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3.5 pt-12 text-white">
            <p className="text-[13px] font-semibold">{v.kind}</p>
            <p className="flex items-center gap-1.5 text-[13px] text-white/90">{v.area} · <Car size={13} aria-hidden /> {driveTime(v.drive_min)} {tr('из Ташкента')}</p>
          </div>
          <FavoriteButton id={v.id} className="absolute right-3 top-3" />
          <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white">{tr('демо-данные')}</span>
        </div>

        <motion.div initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }} className={`mt-3 flex items-center gap-3 rounded-[24px] p-4 ${toneClass[vd.tone]}`}>
          <vd.icon size={34} className="shrink-0" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-display text-[21px] font-black leading-tight">{vd.title}</p>
            <p className="mt-0.5 text-[13px] font-medium text-text">{vd.reason}</p>
          </div>
          <div className="rounded-full bg-surface p-1"><ScoreRing score={v.score} size={66} /></div>
        </motion.div>

        <FixedLines lines={v.fixed} />

        <div className="card mt-3 flex items-center justify-between gap-3 px-4 py-3">
          <span className="text-[13px] font-semibold text-muted">{tr('Сейчас')} · {ago(v.last_check_at)}</span>
          <TrafficLight crowd={v.crowd} />
        </div>
        {weather && <WeatherCard data={weather} />}
        <div className="mt-2 grid grid-cols-2 gap-2">
          <StatusTile icon={Waves} label={'Бассейн'} status={v.statuses.pool} />
          <StatusTile icon={Droplets} label={'Вода'} status={v.statuses.water} />
          <StatusTile icon={Route} label={'Дорога'} status={v.statuses.road} />
          <StatusTile icon={Users} label={'Отзывов'} status={{ state: 'none', label: String(v.reviews.length) }} />
        </div>

        <Section title={tr('Свежее сегодня')} hint={tr('Сняли посетители на месте за последние 24 часа')}>
          {v.fresh.length === 0 ? (
            <div className="card">
              <EmptyState icon={Camera} title={tr('Свежих фото пока нет')} text={tr('Будьте первым — это +1 поинт за каждое фото.')} action={<Button variant="accent" onClick={() => navigate(`/add/${v.id}`)}>{tr('Снять')}</Button>} />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                {v.fresh.slice(0, locked ? 3 : 12).map((m, i, shown) => (
                  <MediaTile
                    key={m.id}
                    media={m}
                    className={i === 0 || (i === shown.length - 1 && i % 2 === 1) ? 'col-span-2 aspect-[16/10]' : 'aspect-square'}
                    onOpen={() => setViewer({ url: m.url!, kind: m.kind, caption: `${tr('Подтверждённый визит')} · ${ago(m.taken_at)}` })}
                  />
                ))}
              </div>
              {locked && (
                <Button variant="accent" className="mt-3 w-full !min-h-14 text-[16px]" disabled={busy} onClick={(e) => void unlock(e.currentTarget)}>
                  <LockOpen size={19} aria-hidden /> {tr('Открыть за {n} поинтов', { n: UNLOCK_COST })}
                  <span className="rounded-full bg-on-accent/10 px-2 py-0.5 text-[12px]">{v.fresh.length}</span>
                </Button>
              )}
            </>
          )}
        </Section>

        <Section title={tr('Архив')} hint={tr('Старые снимки: бесплатно, но без проверки')}>
          <Archive items={v.archive} />
        </Section>

        <Section title={tr(dayTitle)} hint={tr('Загруженность по часам')}>
          <Forecast venue={v} weather={weather} day={tr({ today: 'Сегодня', sat: 'Суббота', sun: 'Воскресенье' }[filters.day])} />
        </Section>

        <Section title="Trust Score">
          <TrustBlock venue={v} />
        </Section>

        <Section title="Reality Gap" hint={tr('Как обещали и как есть')}>
          <RealityGap ad={v.ad_url} visitor={v.visitor_url} match={v.gap_match} />
        </Section>

        <Section title={tr('Честный чек')} hint={tr('Сколько на самом деле стоит день для семьи')}>
          <HonestPrice venue={v} />
        </Section>

        <div className="mt-6 overflow-hidden rounded-[24px] bg-primary p-4 text-on-primary">
          <div className="flex items-center gap-3">
            <Ticket size={34} aria-hidden />
            <div className="min-w-0 flex-1">
              <h2 className="text-[19px] font-black">{tr('Скидка 10% на месте')}</h2>
              <p className="flex items-center gap-1 text-[13px] opacity-90"><Coins size={14} aria-hidden /> {tr('QR-купон за {n} поинтов', { n: COUPON_COST })}</p>
            </div>
          </div>
          <Button variant="accent" className="mt-3 w-full" disabled={busy} onClick={() => void coupon()}>{tr('Получить скидку 10%')}</Button>
        </div>

        <button type="button" onClick={() => setGuarantee(true)} className="card mt-2 flex min-h-16 w-full items-center gap-3 p-3.5 text-left">
          <ShieldCheck size={26} className="shrink-0 text-primary" aria-hidden />
          <span className="min-w-0 flex-1 font-display text-[16px] font-extrabold leading-tight">{tr('Забронировать с гарантией')}</span>
          <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-bold text-primary">{tr('Скоро')}</span>
        </button>

        <div ref={reviewsRef} className="scroll-mt-16">
          <Section title={tr('Отзывы')} hint={tr('Сначала новые')}>
            {v.reviews.length === 0 ? (
              <div className="card"><EmptyState icon={MessageSquare} title={tr('Отзывов пока нет')} /></div>
            ) : (
              <div className="space-y-3">{v.reviews.map((r) => <ReviewCard key={r.id} review={r} />)}</div>
            )}
          </Section>
        </div>

        <Button className="mt-4 w-full !min-h-14" onClick={() => navigate(`/add/${v.id}`)}>
          <PenLine size={18} aria-hidden /> {tr('Я здесь — оставить отзыв')}
        </Button>
      </div>
      <GuaranteeSheet open={guarantee} onClose={() => setGuarantee(false)} />
      <NotEnoughSheet open={need !== null} onClose={() => setNeed(null)} need={need ?? 0} have={me?.balance ?? 0} venueId={v.id} />
      <Viewer item={viewer} onClose={() => setViewer(null)} />
    </Screen>
  )
}
