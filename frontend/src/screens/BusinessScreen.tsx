import { BadgeCheck, MessageSquare, ShieldX, TrendingUp, User, WifiOff } from 'lucide-react'
import { motion } from 'framer-motion'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ReviewCard } from '../components/ReviewCard'
import { ScoreRing } from '../components/ScoreRing'
import { Screen, TopBar } from '../components/Shell'
import { TagBoard } from '../components/Tags'
import { Button, EmptyState, Section } from '../components/ui'
import { api } from '../lib/api'
import { tr } from '../lib/i18n'
import type { VenueDetail } from '../lib/types'
import { useApp } from '../state/app'

export function BusinessScreen() {
  const { venues, loadVenues, simulateVenueId, setRole, lang, dataVersion } = useApp()
  const navigate = useNavigate()
  const [picked, setPicked] = useState<number | null>(null)
  const [venue, setVenue] = useState<VenueDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const id = picked ?? simulateVenueId ?? venues?.[0]?.id ?? null

  useEffect(() => {
    void loadVenues()
  }, [loadVenues])

  const load = useCallback(async () => {
    if (!id) return
    try {
      setVenue(await api.business(id))
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [id, lang, dataVersion])

  useEffect(() => {
    void load()
    const timer = setInterval(() => void load(), 8000) // новые отзывы появляются сами
    return () => clearInterval(timer)
  }, [load])

  const traveler = () => {
    setRole('traveler')
    navigate('/')
  }

  const history = venue ? venue.score_history.map((p, i) => (i === venue.score_history.length - 1 ? { ...p, score: venue.score } : p)) : []
  const grew = history.length > 1 && venue?.fixed.length ? history[history.length - 1].score - history[history.length - 2].score : 0
  const verified = venue?.reviews.filter((r) => r.status === 'verified').length ?? 0
  const today = venue?.reviews.filter((r) => Date.now() - new Date(r.created_at).getTime() < 24 * 3600_000).length ?? 0

  return (
    <Screen className="!pb-8">
      <TopBar title={tr('Кабинет')} />
      <div className="px-4">
        <label className="sr-only" htmlFor="biz">{tr('Заведение')}</label>
        <select id="biz" value={id ?? ''} onChange={(e) => { setPicked(Number(e.target.value)); setVenue(null) }} className="mt-1 h-12 w-full rounded-2xl border border-line bg-surface px-3 text-base font-bold">
          {venues?.map((v) => <option key={v.id} value={v.id}>{v.name} · {v.area}</option>)}
        </select>

        {error && !venue ? (
          <EmptyState icon={WifiOff} title={tr('Не получилось загрузить')} text={error} action={<Button onClick={() => void load()}>{tr('Повторить')}</Button>} />
        ) : !venue ? (
          <div className="mt-3 space-y-3"><div className="skeleton h-32" /><div className="skeleton h-48" /></div>
        ) : (
          <>
            <div className="card mt-3 flex items-center gap-4 p-4">
              <ScoreRing score={venue.score} size={96} label />
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-[13px] font-bold text-on-primary">
                  <BadgeCheck size={15} aria-hidden /> Verified
                </span>
                <h2 className="mt-1.5 text-[20px] font-black leading-tight">{venue.name}</h2>
                <p className="text-[13px] text-muted">{venue.kind}</p>
              </div>
            </div>

            <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
              {[
                [tr('за 24 часа'), today],
                [tr('подтверждены'), verified],
                [tr('фото = реклама'), `${venue.gap_match}%`],
              ].map(([label, value]) => (
                <div key={label} className="card px-2 py-3">
                  <dd className="num text-[24px] font-black">{value}</dd>
                  <dt className="text-[11px] font-semibold text-muted">{label}</dt>
                </div>
              ))}
            </dl>

            <p className="mt-2 flex items-center gap-2 rounded-2xl bg-surface-2 px-3.5 py-2.5 text-[13px] font-semibold">
              <ShieldX size={17} className="shrink-0 text-muted" aria-hidden />
              {tr('Отклонено подозрительных отзывов: {n}', { n: venue.rejected_count })}
            </p>

            <Section title="Trust Score" hint={tr('За полгода, демо-данные')}>
              <div className="card p-3">
                {grew > 0 && (
                  <motion.p initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', damping: 12 }} className="num mb-2 flex items-center justify-center gap-2 rounded-2xl bg-good-soft py-2 text-[22px] font-black text-good">
                    <TrendingUp size={22} aria-hidden /> {history[history.length - 2].score} → {history[history.length - 1].score}
                  </motion.p>
                )}
                <div className="h-40" role="img" aria-label={tr('Trust Score по месяцам: {list}', { list: history.map((p) => `${p.label} ${p.score}`).join(', ') })}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={history} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                      <YAxis hide domain={[0, 100]} />
                      <XAxis interval={0} padding={{ left: 6, right: 6 }} dataKey="label" axisLine={{ stroke: 'var(--line)' }} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
                      <Tooltip content={({ active, payload }) => active && payload?.[0] ? (
                        <div className="rounded-xl bg-text px-3 py-2 text-[12px] font-semibold text-bg">{(payload[0].payload as { label: string }).label}: {String(payload[0].value)}</div>
                      ) : null} />
                      <Area isAnimationActive={false} type="monotone" dataKey="score" stroke="var(--chart-real)" strokeWidth={2} fill="var(--chart-real)" fillOpacity={0.12} dot={{ r: 4, fill: 'var(--chart-real)', stroke: 'var(--surface)', strokeWidth: 2 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Section>

            <Section title={tr('Что гости отмечают')}>
              <TagBoard venueId={venue.id} tags={venue.tags} onChange={() => void load()} />
            </Section>

            <Section title={tr('Последние отзывы')}>
              {venue.reviews.length === 0 ? (
                <EmptyState icon={MessageSquare} title={tr('Отзывов пока нет')} />
              ) : (
                <div className="space-y-3">{venue.reviews.slice(0, 6).map((r) => <ReviewCard key={r.id} review={r} />)}</div>
              )}
            </Section>
          </>
        )}
        <Button variant="ghost" className="mt-5 w-full" onClick={traveler}>
          <User size={17} aria-hidden /> {tr('Режим путешественника')}
        </Button>
      </div>
    </Screen>
  )
}
