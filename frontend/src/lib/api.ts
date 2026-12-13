import { getLang, tr } from './i18n'
import { shrinkPhoto } from './shrink'
import { initData } from './telegram'
import type { Coupon, Me, Package, PayMethod, PointsTx, PublishResult, VenueDetail, VenueSummary, Weather, WeatherMode } from './types'

export class ApiError extends Error {
  status: number
  code?: string
  data: { need?: number; have?: number }
  constructor(status: number, message: string, code?: string, data: { need?: number; have?: number } = {}) {
    super(message)
    this.status = status
    this.code = code
    this.data = data
  }
}

/** Случайный id браузера: в открытом демо по нему у каждого посетителя своя копия данных. */
function demoId() {
  let id = localStorage.getItem('bugun.demo')
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
    localStorage.setItem('bugun.demo', id)
  }
  return id
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, { ...init, headers: { 'X-Telegram-Init-Data': initData(), 'X-Lang': getLang(), 'X-Demo-Id': demoId(), ...init.headers } })
  } catch {
    throw new ApiError(0, tr('Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.'))
  }
  if (res.status === 413) throw new ApiError(413, tr('Файлы слишком большие для онлайн-демо: до 4 МБ за раз. Уберите видео или снимите короче.'))
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    const d = body?.detail
    if (d && typeof d === 'object' && !Array.isArray(d)) throw new ApiError(res.status, d.message, d.code, d)
    throw new ApiError(res.status, typeof d === 'string' ? d : tr('Что-то пошло не так. Попробуйте ещё раз.'))
  }
  return res.json() as Promise<T>
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })

async function publish(form: FormData) {
  const files = await Promise.all((form.getAll('files') as File[]).map(shrinkPhoto))
  form.delete('files')
  files.forEach((f) => form.append('files', f))
  return request<PublishResult>('/reviews', { method: 'POST', body: form })
}

export type DemoShot = { name: string; kind: 'photo' | 'video'; url: string }

export const api = {
  packages: () => request<Package[]>('/packages'),
  buy: (packageId: string, method: PayMethod) => post<{ points: number; balance: number }>('/purchases', { package_id: packageId, method }),
  me: () => request<Me>('/me'),
  points: () => request<PointsTx[]>('/me/points'),
  coupons: () => request<Coupon[]>('/me/coupons'),
  venues: () => request<VenueSummary[]>('/venues'),
  venue: (id: number) => request<VenueDetail>(`/venues/${id}`),
  weather: (id: number, day: string, mode: WeatherMode) => request<Weather>(`/venues/${id}/weather?day=${day}&mode=${mode}`),
  unlock: (id: number) => post<{ balance: number }>(`/venues/${id}/unlock`),
  coupon: (id: number) => post<{ coupon: Coupon; balance: number }>(`/venues/${id}/coupon`),
  publish,
  business: (id: number) => request<VenueDetail>(`/business/${id}`),
  reportFix: async (venueId: number, tag: string, photo: File) => {
    const form = new FormData()
    form.set('tag', tag)
    form.set('photo', await shrinkPhoto(photo))
    return request<{ ok: boolean }>(`/business/${venueId}/fixes`, { method: 'POST', body: form })
  },
  confirmFixes: () => post<{ confirmed: number }>('/dev/confirm-fixes'),
  redeem: (couponId: number) => post<{ ok: boolean }>(`/dev/coupons/${couponId}/use`),
  demoShoot: (id: number) => post<DemoShot[]>(`/dev/demo-shoot/${id}`),
  reset: () => post<{ ok: boolean }>('/dev/reset'),
  grant: () => post<{ balance: number }>('/dev/grant'),
}
