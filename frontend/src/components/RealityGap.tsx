import { animate, useInView } from 'framer-motion'
import { ChevronsLeftRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { tr } from '../lib/i18n'

export function RealityGap({ ad, visitor, match }: { ad: string; visitor: string; match: number }) {
  const [pos, setPos] = useState(92)
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.6 })
  const intro = useRef<{ stop: () => void } | null>(null)

  // при первом появлении шторка сама проезжает и показывает, что фото два
  useEffect(() => {
    if (!seen) return
    intro.current = animate(92, 50, { duration: 1.1, ease: 'easeInOut', onUpdate: setPos })
    return () => intro.current?.stop()
  }, [seen])

  const tone = match >= 75 ? 'bg-good-soft text-good' : match >= 55 ? 'bg-warn-soft text-warn' : 'bg-bad-soft text-bad'
  return (
    <div className="card overflow-hidden">
      <div ref={ref} className="relative aspect-[4/3] select-none bg-surface-2">
        <img src={visitor} alt={tr('Фото посетителя')} className="absolute inset-0 size-full object-cover" draggable={false} />
        <img src={ad} alt={tr('Рекламное фото')} className="absolute inset-0 size-full object-cover" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} draggable={false} />
        <span className="absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-[12px] font-bold text-white">{tr('Реклама')}</span>
        <span className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-1 text-[12px] font-bold text-white">{tr('Сняли гости')}</span>
        <div className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 bg-white shadow-lg" style={{ left: `${pos}%` }}>
          <span className="absolute left-1/2 top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#16302b] shadow-lg">
            <ChevronsLeftRight size={20} aria-hidden />
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(pos)}
          onChange={(e) => {
            intro.current?.stop()
            setPos(Number(e.target.value))
          }}
          aria-label={tr('Сравнить рекламное фото и фото посетителя')}
          className="gap-range absolute inset-0 size-full cursor-ew-resize"
          style={{ touchAction: 'pan-y' }}
        />
      </div>
      <div className="flex items-center justify-between gap-3 p-4">
        <div>
          <p className="text-[13px] text-muted">{tr('Потяните, чтобы сравнить рекламу и реальность')}</p>
          <p className="mt-1 text-[11px] text-muted">{tr('Совпадение — по фото гостей за 60 дней, демо-данные')}</p>
        </div>
        <span className={`num shrink-0 rounded-full px-3 py-1.5 text-[15px] font-black ${tone}`}>{tr('Совпадение {n}%', { n: match })}</span>
      </div>
    </div>
  )
}
