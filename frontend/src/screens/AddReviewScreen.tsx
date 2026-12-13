import { AnimatePresence, motion } from 'framer-motion'
import { Camera, Check, ChevronDown, Film, ImagePlus, LoaderCircle, MapPin, Minus, Play, Plus, Sparkles, Trash2, TriangleAlert, Video } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Screen, TopBar } from '../components/Shell'
import { Button } from '../components/ui'
import { api } from '../lib/api'
import { accept, hasRealCamera, LIMITS, previewPoints, type Picked, type Source } from '../lib/capture'
import { money, plural, sum } from '../lib/format'
import { getDeviceGeo, type DeviceGeo } from '../lib/geo'
import { tr } from '../lib/i18n'
import { haptic } from '../lib/telegram'
import { useApp } from '../state/app'

const COSTS = [
  ['entry', 'Вход'],
  ['lodging', 'Жильё'],
  ['topchan', 'Топчан / беседка'],
  ['parking', 'Парковка'],
  ['food', 'Еда'],
  ['other', 'Прочее'],
] as const

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-surface-2 px-3 py-2">
      <span className="text-sm font-semibold">{label}</span>
      <div className="flex items-center gap-2">
        <button type="button" aria-label={tr('Меньше: {x}', { x: label })} onClick={() => onChange(Math.max(0, value - 1))} className="grid size-9 place-items-center rounded-full bg-surface"><Minus size={15} aria-hidden /></button>
        <span className="num w-5 text-center font-black">{value}</span>
        <button type="button" aria-label={tr('Больше: {x}', { x: label })} onClick={() => onChange(Math.min(20, value + 1))} className="grid size-9 place-items-center rounded-full bg-surface"><Plus size={15} aria-hidden /></button>
      </div>
    </div>
  )
}

export function AddReviewScreen() {
  const venueId = Number(useParams().id) || null
  const navigate = useNavigate()
  const { me, venues, loadVenues, simulateVenueId, setSimulate, toast } = useApp()
  const venue = venues?.find((v) => v.id === venueId)

  const [items, setItems] = useState<Picked[]>([])
  const [errors, setErrors] = useState<string[]>([])
  const [text, setText] = useState('')
  const [costsOpen, setCostsOpen] = useState(false)
  const [costs, setCosts] = useState<Record<string, string>>({})
  const [adults, setAdults] = useState(2)
  const [kids, setKids] = useState(2)
  const [stage, setStage] = useState<null | 'geo' | 'upload' | 'demo'>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const inputs = { photo: useRef<HTMLInputElement>(null), video: useRef<HTMLInputElement>(null), gallery: useRef<HTMLInputElement>(null) }
  const camera = hasRealCamera()

  useEffect(() => {
    if (!venues) void loadVenues()
  }, [venues, loadVenues])

  async function add(files: File[], source: Source) {
    const res = await accept(files, source, items)
    setItems((prev) => [...prev, ...res.added])
    setErrors(res.errors)
    if (res.added.length) haptic('light')
  }

  const pick = (source: Source) => (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])]
    e.target.value = ''
    void add(files, source)
  }

  function remove(id: string) {
    setItems((prev) => {
      const gone = prev.find((p) => p.id === id)
      if (gone) URL.revokeObjectURL(gone.url)
      return prev.filter((p) => p.id !== id)
    })
    setErrors([])
  }

  async function demoShoot() {
    if (!venueId) return
    setStage('demo')
    try {
      const shots = await api.demoShoot(venueId)
      const files = await Promise.all(
        shots.map(async (s) => new File([await (await fetch(s.url)).blob()], s.name, { type: s.kind === 'video' ? 'video/mp4' : 'image/jpeg' })),
      )
      const res = await accept(files, 'demo', [])
      items.forEach((i) => URL.revokeObjectURL(i.url))
      setItems(res.added)
      setErrors(res.errors)
    } catch (e) {
      toast((e as Error).message, 'bad')
    } finally {
      setStage(null)
    }
  }

  const length = text.trim().length
  const ready = Boolean(venue) && length >= LIMITS.minText
  const total = COSTS.reduce((s, [k]) => s + (Number(costs[k]) || 0), 0)
  const points = previewPoints(items, length >= LIMITS.minText)
  const count = (kind: Picked['kind']) => items.filter((i) => i.kind === kind).length

  async function publish() {
    if (!venue) return
    setSubmitError(null)
    setStage('geo')
    let geo: DeviceGeo | null =
      simulateVenueId != null
        ? (() => {
            const at = venues?.find((v) => v.id === simulateVenueId)
            return at ? { lat: at.lat, lon: at.lon, source: 'simulated' as const } : null
          })()
        : null
    geo ??= await getDeviceGeo()
    setStage('upload')
    const form = new FormData()
    form.set('venue_id', String(venue.id))
    form.set('text', text.trim())
    form.set('sources', JSON.stringify(items.map((i) => i.source)))
    if (total > 0) form.set('expenses', JSON.stringify({ ...costs, adults, kids }))
    if (geo) {
      form.set('geo_lat', String(geo.lat))
      form.set('geo_lon', String(geo.lon))
    }
    for (const item of items) form.append('files', item.file, item.file.name || `${item.kind}.${item.kind === 'video' ? 'mp4' : 'jpg'}`)
    try {
      const result = await api.publish(form)
      items.forEach((i) => URL.revokeObjectURL(i.url))
      navigate('/result', { replace: true, state: result })
    } catch (e) {
      setSubmitError((e as Error).message)
      haptic('error')
      setStage(null)
    }
  }

  if (!venueId || (venues && !venue))
    return (
      <Screen>
        <TopBar back title={tr('Новый отзыв')} />
        <div className="px-4">
          <h2 className="mt-2 text-[24px] font-black">{tr('Где вы отдыхали?')}</h2>
          <ul className="mt-3 space-y-2">
            {!venues && [0, 1, 2].map((i) => <li key={i} className="skeleton h-20" />)}
            {venues?.map((v) => (
              <li key={v.id}>
                <button type="button" onClick={() => navigate(`/add/${v.id}`, { replace: true })} className="card flex w-full items-center gap-3 p-2.5 text-left">
                  <img src={v.cover_url} alt="" className="size-16 rounded-2xl object-cover" />
                  <span>
                    <span className="block font-display text-[16px] font-extrabold">{v.name}</span>
                    <span className="text-[13px] text-muted">{v.area}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Screen>
    )

  return (
    <>
      <Screen className="!pb-44">
        <TopBar back title={tr('Новый отзыв')} />
        <div className="px-4">
          <div className="card mt-1 flex items-center gap-3 p-2.5">
            {venue ? <img src={venue.cover_url} alt="" className="size-14 rounded-2xl object-cover" /> : <div className="skeleton size-14" />}
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-[17px] font-extrabold">{venue?.name}</p>
              <p className="text-[13px] text-muted">{venue?.area}</p>
            </div>
            <button type="button" onClick={() => navigate('/add', { replace: true })} className="min-h-10 px-2 text-[13px] font-bold text-primary">{tr('Сменить')}</button>
          </div>

          <div className="mt-2 flex items-center gap-2 rounded-2xl bg-primary-soft px-3.5 py-2.5 text-[13px] font-semibold text-primary">
            <MapPin size={17} className="shrink-0" aria-hidden />
            <span className="flex-1">
              {simulateVenueId != null && simulateVenueId === venueId
                ? tr('Dev: вы «на месте»')
                : tr('При публикации проверим, что вы на месте')}
            </span>
            {me?.dev_mode && (
              <button
                type="button"
                aria-pressed={simulateVenueId === venueId}
                onClick={() => setSimulate(simulateVenueId === venueId ? null : venueId)}
                className={`min-h-8 rounded-full px-3 text-[12px] font-bold ${simulateVenueId === venueId ? 'bg-primary text-on-primary' : 'bg-surface text-primary'}`}
              >
                {simulateVenueId === venueId ? <Check size={14} aria-label={tr('включено')} /> : tr('Я на месте')}
              </button>
            )}
          </div>

          <h2 className="mt-5 flex items-baseline justify-between text-[19px] font-extrabold">
            {tr('Фото и видео')}
            <span className="num text-[13px] font-bold text-muted">{count('photo')}/{LIMITS.photos} {tr('фото')} · {count('video')}/{LIMITS.videos} {tr('видео')}</span>
          </h2>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button variant="soft" className="!min-h-20 flex-col !gap-1" onClick={() => inputs.photo.current?.click()} disabled={count('photo') >= LIMITS.photos}>
              <Camera size={24} aria-hidden /> {tr('Снять фото')}
            </Button>
            <Button variant="soft" className="!min-h-20 flex-col !gap-1" onClick={() => inputs.video.current?.click()} disabled={count('video') >= LIMITS.videos}>
              <Video size={24} aria-hidden /> {tr('Снять видео')}
            </Button>
          </div>
          <input ref={inputs.photo} type="file" accept="image/*" capture="environment" hidden onChange={pick(camera ? 'camera' : 'gallery')} />
          <input ref={inputs.video} type="file" accept="video/*" capture="environment" hidden onChange={pick(camera ? 'camera' : 'gallery')} />
          <input ref={inputs.gallery} type="file" accept="image/*,video/*" multiple hidden onChange={pick('gallery')} />
          {!camera && <p className="mt-1.5 text-[12px] text-muted">{tr('На компьютере камеры нет: выбранные файлы помечаются «не с камеры».')}</p>}

          {me?.dev_mode && (
            <div className="mt-2 flex gap-2 rounded-2xl border border-dashed border-line p-2">
              <Button variant="ghost" className="flex-1 !min-h-11 !px-2 !text-[13px]" onClick={() => void demoShoot()} disabled={stage !== null}>
                {stage === 'demo' ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : <Film size={16} aria-hidden />} {tr('Демо-съёмка')}
              </Button>
              <Button variant="ghost" className="flex-1 !min-h-11 !px-2 !text-[13px]" onClick={() => inputs.gallery.current?.click()}>
                <ImagePlus size={16} aria-hidden /> {tr('Из галереи')}
              </Button>
            </div>
          )}

          {errors.length > 0 && (
            <div role="alert" className="mt-2 flex gap-2 rounded-2xl bg-bad-soft px-3.5 py-2.5 text-[13px] font-semibold text-bad">
              <TriangleAlert size={17} className="shrink-0" aria-hidden />
              <div>{errors.map((e) => <p key={e}>{e}</p>)}</div>
            </div>
          )}

          {items.length > 0 && (
            <ul className="mt-2 grid grid-cols-3 gap-2">
              <AnimatePresence>
                {items.map((item) => (
                  <motion.li key={item.id} layout initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.7, opacity: 0 }} className="relative aspect-square overflow-hidden rounded-2xl bg-surface-2">
                    {item.kind === 'photo' ? (
                      <img src={item.url} alt={tr('Превью фото')} className="size-full object-cover" />
                    ) : (
                      <>
                        <video src={`${item.url}#t=0.1`} muted playsInline preload="metadata" className="size-full object-cover" />
                        <span className="pointer-events-none absolute inset-0 grid place-items-center text-white"><Play fill="currentColor" aria-label={tr('Видео')} /></span>
                      </>
                    )}
                    <button type="button" aria-label={tr('Удалить файл')} onClick={() => remove(item.id)} className="absolute right-1 top-1 grid size-9 place-items-center rounded-full bg-black/60 text-white">
                      <Trash2 size={15} aria-hidden />
                    </button>
                    {item.source !== 'camera' && (
                      <span className={`absolute bottom-1 left-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${item.source === 'gallery' ? 'bg-warn-soft text-warn' : 'bg-black/60 text-white'}`}>
                        {item.source === 'gallery' ? tr('не с камеры') : tr('демо-камера')}
                      </span>
                    )}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}

          <label htmlFor="text" className="mt-5 block font-display text-[19px] font-extrabold">
            {tr('Как всё прошло?')} <span className="text-bad" aria-hidden>*</span>
          </label>
          <textarea
            id="text"
            required
            rows={4}
            maxLength={4000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={tr('Что понравилось детям, какая вода, сколько людей…')}
            aria-describedby="text-hint"
            className="mt-2 w-full resize-none rounded-[20px] border border-line bg-surface p-3.5 text-base outline-none focus:border-primary"
          />
          <p id="text-hint" className={`mt-1 flex items-center justify-between text-[12px] font-semibold ${length >= LIMITS.minText ? 'text-good' : 'text-muted'}`}>
            <span>{length >= LIMITS.minText ? tr('Отлично') : tr('Ещё {n} {w}', { n: LIMITS.minText - length, w: plural(LIMITS.minText - length, 'символ', 'символа', 'символов') })}</span>
            <span className="num">{length}/{LIMITS.minText}</span>
          </p>

          <div className="card mt-4 overflow-hidden">
            <button type="button" aria-expanded={costsOpen} onClick={() => setCostsOpen(!costsOpen)} className="flex min-h-14 w-full items-center justify-between gap-2 px-4 text-left">
              <span>
                <span className="block font-display text-[16px] font-extrabold">{tr('Сколько потратили?')}</span>
                <span className="text-[12px] text-muted">{total ? `${money(total)} ${tr('сум')}` : tr('Необязательно — поможет другим семьям')}</span>
              </span>
              <motion.span animate={{ rotate: costsOpen ? 180 : 0 }}><ChevronDown size={20} aria-hidden /></motion.span>
            </button>
            <AnimatePresence initial={false}>
              {costsOpen && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                  <div className="space-y-2 px-4 pb-4">
                    <div className="grid grid-cols-2 gap-2">
                      {COSTS.map(([key, label]) => (
                        <label key={key} className="block text-[12px] font-semibold text-muted">
                          {tr(label)}
                          <input
                            inputMode="numeric"
                            value={costs[key] ? sum(Number(costs[key])) : ''}
                            onChange={(e) => setCosts({ ...costs, [key]: e.target.value.replace(/\D/g, '').slice(0, 9) })}
                            placeholder="0"
                            className="num mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3 text-base font-bold text-text"
                          />
                        </label>
                      ))}
                    </div>
                    <Stepper label={tr('Взрослые')} value={adults} onChange={setAdults} />
                    <Stepper label={tr('Дети')} value={kids} onChange={setKids} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </Screen>

      <div className="absolute inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur-md">
        {submitError && <p role="alert" className="mb-2 rounded-xl bg-bad-soft px-3 py-2 text-[13px] font-semibold text-bad">{submitError}</p>}
        <p className="mb-2 flex items-center justify-center gap-1.5 text-[13px] font-semibold text-muted">
          <Sparkles size={15} className="text-accent" aria-hidden />
          {tr('За подтверждённый визит')}: <motion.b key={points} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="num text-[16px] text-text">+{points}</motion.b>
        </p>
        <Button variant="accent" className="w-full !min-h-14 text-[17px]" disabled={!ready || stage !== null} onClick={() => void publish()}>
          {stage === 'geo' || stage === 'upload' ? (
            <>
              <LoaderCircle size={20} className="animate-spin" aria-hidden />
              {stage === 'geo' ? tr('Определяем, где вы…') : tr('Отправляем и проверяем…')}
            </>
          ) : (
            tr('Опубликовать')
          )}
        </Button>
      </div>
    </>
  )
}
