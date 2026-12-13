import { motion } from 'framer-motion'
import { BadgeCheck, Camera, Hourglass, ImagePlus, ThumbsUp, TriangleAlert, Wrench } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { api } from '../lib/api'
import { tr } from '../lib/i18n'
import type { Tag } from '../lib/types'
import { useApp } from '../state/app'
import { Button, Sheet } from './ui'

/** «Что гости отмечают»: похвалы — чипы, замечания — с кнопкой «Исправлено». */
export function TagBoard({ venueId, tags, onChange }: { venueId: number; tags: Tag[]; onChange: () => void }) {
  const { me, toast } = useApp()
  const [fixing, setFixing] = useState<Tag | null>(null)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  async function send(photo: File | Promise<File>) {
    if (!fixing) return
    setBusy(true)
    try {
      await api.reportFix(venueId, fixing.key, await photo)
      setFixing(null)
      onChange()
    } catch (e) {
      toast((e as Error).message, 'bad')
    } finally {
      setBusy(false)
    }
  }

  async function demoPhoto() {
    const [shot] = await api.demoShoot(venueId)
    return new File([await (await fetch(shot.url)).blob()], shot.name, { type: 'image/jpeg' })
  }

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) void send(file)
  }

  const good = tags.filter((t) => t.tone === 'good')
  const problems = tags.filter((t) => t.tone !== 'good')

  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {good.map((t) => (
          <li key={t.key} className="inline-flex items-center gap-1.5 rounded-full bg-good-soft px-3 py-2 text-[13px] font-semibold text-good">
            <ThumbsUp size={14} aria-hidden /> {t.label} <b className="num">×{t.count}</b>
          </li>
        ))}
      </ul>

      <ul className="mt-2 space-y-2">
        {problems.map((t) => {
          const done = t.fix?.status === 'confirmed'
          return (
            <motion.li layout key={t.key} className={`card p-3 ${done ? '!border-good' : ''}`}>
              <div className="flex items-center gap-2.5">
                <span className={`grid size-10 shrink-0 place-items-center rounded-full ${done ? 'bg-good-soft text-good' : 'bg-warn-soft text-warn'}`}>
                  {done ? <BadgeCheck size={20} aria-hidden /> : <TriangleAlert size={18} aria-hidden />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-bold">{t.label} <span className="num">×{t.count}</span></span>
                  {done && <span className="block text-[12px] font-semibold text-good">{tr('Исправлено · подтвердили {n}', { n: t.fix!.confirmations })}</span>}
                </span>
                {t.fix ? (
                  <img src={t.fix.photo_url} alt={tr('Фото-подтверждение')} className="size-12 shrink-0 rounded-xl object-cover" />
                ) : (
                  <Button variant="soft" className="!min-h-10 shrink-0 !px-3 !text-[13px]" onClick={() => setFixing(t)}>
                    <Wrench size={15} aria-hidden /> {tr('Исправлено')}
                  </Button>
                )}
              </div>
              {t.fix?.status === 'pending' && (
                <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-warn-soft px-3 py-2 text-[12px] font-semibold text-warn">
                  <Hourglass size={14} className="shrink-0" aria-hidden /> {tr('Исправлено, ждём подтверждения гостей')}
                </p>
              )}
            </motion.li>
          )
        })}
      </ul>
      <p className="mt-2 px-1 text-[11px] text-muted">{tr('Демо-счётчики плюс упоминания в текстах проверенных отзывов')}</p>

      <Sheet open={fixing !== null} onClose={() => setFixing(null)} title={tr('Подтвердите исправление')}>
        <p className="text-sm text-muted">{tr('Приложите фото: «{x}» больше не проблема. Score изменится только после подтверждения гостей.', { x: fixing?.label ?? '' })}</p>
        <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
        <Button className="mt-4 w-full" disabled={busy} onClick={() => input.current?.click()}>
          <Camera size={18} aria-hidden /> {tr('Приложить фото')}
        </Button>
        {me?.dev_mode && (
          <Button variant="ghost" className="mt-2 w-full !border-dashed" disabled={busy} onClick={() => void send(demoPhoto())}>
            <ImagePlus size={17} aria-hidden /> {tr('Демо-фото')}
          </Button>
        )}
      </Sheet>
    </>
  )
}

export function FixedLines({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((text) => (
        <motion.p key={text} initial={{ x: -10, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="mt-2 flex items-start gap-2 rounded-2xl bg-good-soft px-3.5 py-3 text-[13px] font-bold text-good">
          <BadgeCheck size={18} className="shrink-0" aria-hidden /> {text}
        </motion.p>
      ))}
    </>
  )
}
