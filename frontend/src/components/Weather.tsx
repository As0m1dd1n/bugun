import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Droplets, Sun, Wind, type LucideIcon } from 'lucide-react'
import { tr } from '../lib/i18n'
import type { Weather } from '../lib/types'

/** Коды погоды WMO, которые отдаёт Open-Meteo. */
export function sky(code: number): { icon: LucideIcon; label: string } {
  if (code === 0) return { icon: Sun, label: tr('ясно') }
  if (code <= 2) return { icon: CloudSun, label: tr('переменная облачность') }
  if (code === 3) return { icon: Cloud, label: tr('пасмурно') }
  if (code <= 48) return { icon: CloudFog, label: tr('туман') }
  if (code <= 67 || (code >= 80 && code <= 82)) return { icon: CloudRain, label: tr('дождь') }
  if (code <= 86) return { icon: CloudSnow, label: tr('снег') }
  return { icon: CloudLightning, label: tr('гроза') }
}

export const degrees = (t: number) => `${t > 0 ? '+' : t < 0 ? '−' : ''}${Math.abs(t)}°`

export function WeatherCard({ data }: { data: Weather }) {
  const now = sky(data.now.code)
  const source = { demo: tr('демо-данные: июльская суббота'), live: tr('Open-Meteo, обновляется раз в 30 минут'), fallback: tr('нет связи с погодой — примерные значения') }
  return (
    <div className="card mt-2 p-3.5">
      <div className="flex items-center gap-3">
        <now.icon size={34} className="shrink-0 text-accent" aria-hidden />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="num text-[26px] font-black">{degrees(data.now.temp)}</p>
          <p className="text-[13px] font-semibold text-muted">{now.label} · {data.now.precip > 0 ? tr('осадки {n} мм', { n: data.now.precip }) : tr('без осадков')}</p>
        </div>
        <ul className="shrink-0 space-y-1 text-[13px] font-semibold">
          <li className="flex items-center gap-1.5"><Wind size={15} className="text-muted" aria-hidden /> {tr('{n} м/с', { n: data.now.wind })}</li>
          {data.water !== null && <li className="flex items-center gap-1.5"><Droplets size={15} className="text-primary" aria-hidden /> {tr('вода {t}', { t: degrees(data.water) })}</li>}
        </ul>
      </div>
      <p className="mt-2 border-t border-line pt-2 text-[11px] text-muted">{source[data.source]}</p>
    </div>
  )
}
