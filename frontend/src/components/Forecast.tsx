import { Clock } from 'lucide-react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { tr } from '../lib/i18n'
import type { VenueDetail, Weather } from '../lib/types'
import { degrees, sky } from './Weather'

const level = (load: number) =>
  load >= 75 ? { color: 'var(--bad)', label: 'Очень людно' } : load >= 45 ? { color: 'var(--warn-dot)', label: 'Людно' } : { color: 'var(--good)', label: 'Свободно' }

export function Forecast({ venue: v, weather, day }: { venue: VenueDetail; weather: Weather | null; day: string }) {
  const busy = v.forecast.find((f) => f.load >= 75)
  const advice = v.arrive_before ? tr('приезжайте до {t}', { t: v.arrive_before }) : tr('можно приехать в любое время')
  const data = v.forecast.map((f) => ({ ...f, fill: level(f.load).color }))
  const peak = v.forecast.reduce((a, b) => (b.load > a.load ? b : a))
  return (
    <div className="card p-4">
      <div className="mb-3 flex items-start gap-2.5 rounded-2xl bg-primary-soft px-3.5 py-2.5 text-primary">
        <Clock size={20} className="mt-0.5 shrink-0" aria-hidden />
        <p className="font-display text-[15px] font-extrabold leading-snug">
          {day}
          {weather && `: ${degrees(weather.day.temp)}, ${sky(weather.day.code).label}`}
          {busy && v.arrive_before ? (
            <>
              , {tr('к {h}:00 будет', { h: busy.hour })}{' '}
              <span className="mx-0.5 inline-block size-2.5 rounded-full bg-bad" aria-hidden />{' '}
              {tr('очень людно')} — {advice}
            </>
          ) : (
            <> — {advice}</>
          )}
        </p>
      </div>
      <div className="h-36" role="img" aria-label={tr('Прогноз загруженности по часам, пик около {h}:00 — {n}%', { h: peak.hour, n: peak.load })}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} barCategoryGap={2}>
            <XAxis dataKey="hour" tickFormatter={(h) => `${h}`} interval={1} axisLine={{ stroke: 'var(--line)' }} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
            <Tooltip
              cursor={{ fill: 'var(--surface-2)' }}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as { hour: number; load: number } | undefined
                return active && p ? (
                  <div className="rounded-xl bg-text px-3 py-2 text-[12px] font-semibold text-bg">
                    {p.hour}:00 · {tr(level(p.load).label)} ({p.load}%)
                  </div>
                ) : null
              }}
            />
            <Bar dataKey="load" radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex justify-between text-[12px] font-semibold text-muted">
        {[10, 60, 90].map((n) => (
          <span key={n} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: level(n).color }} aria-hidden /> {tr(level(n).label)}
          </span>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-muted">{tr('По визитам гостей за прошлые выходные, демо-данные')}</p>
    </div>
  )
}
