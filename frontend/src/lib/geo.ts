import { inTelegram, tg } from './telegram'

export type DeviceGeo = { lat: number; lon: number; accuracy?: number; source: 'telegram' | 'browser' | 'simulated' }

function fromTelegram(): Promise<DeviceGeo | null> {
  return new Promise((resolve) => {
    const lm = tg()?.LocationManager
    if (!inTelegram() || !lm || !tg().isVersionAtLeast?.('8.0')) return resolve(null)
    const timer = setTimeout(() => resolve(null), 8000)
    const ask = () =>
      lm.getLocation((d: { latitude: number; longitude: number; horizontal_accuracy?: number } | null) => {
        clearTimeout(timer)
        resolve(d ? { lat: d.latitude, lon: d.longitude, accuracy: d.horizontal_accuracy, source: 'telegram' } : null)
      })
    if (lm.isInited) ask()
    else lm.init(ask)
  })
}

function fromBrowser(): Promise<DeviceGeo | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null)
    const timer = setTimeout(() => resolve(null), 9000)
    navigator.geolocation.getCurrentPosition(
      (p) => {
        clearTimeout(timer)
        resolve({ lat: p.coords.latitude, lon: p.coords.longitude, accuracy: p.coords.accuracy, source: 'browser' })
      },
      () => {
        clearTimeout(timer)
        resolve(null)
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    )
  })
}

export async function getDeviceGeo(): Promise<DeviceGeo | null> {
  return (await fromTelegram()) ?? (await fromBrowser())
}
