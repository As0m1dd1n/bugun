import { tr } from './i18n'

export type Source = 'camera' | 'gallery' | 'demo'
export type Picked = { id: string; file: File; url: string; kind: 'photo' | 'video'; source: Source }

export const LIMITS = { photos: 5, videos: 2, videoSeconds: 30, videoMb: 50, photoMb: 20, minText: 30 }

/** На компьютере атрибут capture игнорируется и открывается обычный выбор файла — это не камера. */
export const hasRealCamera = () => window.matchMedia('(pointer: coarse)').matches

function videoDuration(url: string): Promise<number> {
  return new Promise((resolve) => {
    const v = document.createElement('video')
    const done = (d: number) => {
      clearTimeout(timer)
      resolve(d)
    }
    const timer = setTimeout(() => done(0), 4000)
    v.preload = 'metadata'
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? v.duration : 0)
    v.onerror = () => done(0)
    v.src = url
  })
}

/** Проверяет лимиты; возвращает то, что можно добавить, и понятные ошибки по остальному. */
export async function accept(files: File[], source: Source, existing: Picked[]) {
  const added: Picked[] = []
  const errors: string[] = []
  for (const file of files) {
    const kind = file.type.startsWith('video/') ? 'video' : file.type.startsWith('image/') ? 'photo' : null
    if (!kind) {
      errors.push(tr('«{name}» — это не фото и не видео', { name: file.name }))
      continue
    }
    const count = [...existing, ...added].filter((p) => p.kind === kind).length
    if (kind === 'photo' && count >= LIMITS.photos) {
      errors.push(tr('Можно добавить не больше {n} фото', { n: LIMITS.photos }))
      continue
    }
    if (kind === 'video' && count >= LIMITS.videos) {
      errors.push(tr('Можно добавить не больше {n} видео', { n: LIMITS.videos }))
      continue
    }
    const mb = file.size / 1024 / 1024
    if (mb > (kind === 'video' ? LIMITS.videoMb : LIMITS.photoMb)) {
      errors.push(tr('Файл слишком большой ({mb} МБ). Максимум — {max} МБ', { mb: Math.round(mb), max: kind === 'video' ? LIMITS.videoMb : LIMITS.photoMb }))
      continue
    }
    const url = URL.createObjectURL(file)
    if (kind === 'video') {
      const seconds = await videoDuration(url)
      if (seconds > LIMITS.videoSeconds + 0.5) {
        URL.revokeObjectURL(url)
        errors.push(tr('Видео длится {s} с. Снимите не длиннее {max} секунд', { s: Math.round(seconds), max: LIMITS.videoSeconds }))
        continue
      }
    }
    added.push({ id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, file, url, kind, source })
  }
  return { added, errors: [...new Set(errors)] }
}

/** Тот же расчёт, что на сервере, — только для подсказки «сколько заработаете». Начисляет всегда бэкенд. */
export function previewPoints(items: Picked[], hasText: boolean) {
  const photos = items.filter((i) => i.kind === 'photo').length
  const videos = items.length - photos
  return photos + (hasText ? 2 : 0) + videos * 3 + (photos >= 2 && videos >= 1 && hasText ? 3 : 0)
}
