import { BadgeCheck, Building2, Coins, MapPin, RotateCcw, User } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import type { Lang } from '../lib/i18n'
import { useApp, type ThemeMode } from '../state/app'
import { Button, Chip, Sheet } from './ui'
import { tr } from '../lib/i18n'

export function DevMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { setBalance, role, setRole, simulateVenueId, setSimulate, theme, setTheme, lang, setLang, venues, loadVenues, toast, weatherMode, setWeatherMode, bumpData } = useApp()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open && !venues) void loadVenues()
  }, [open, venues, loadVenues])

  async function reset() {
    setBusy(true)
    try {
      await api.reset()
      localStorage.removeItem('bugun.favorites')
      localStorage.removeItem('bugun.simulate')
      localStorage.removeItem('bugun.role')
      window.location.assign('/')
    } catch (e) {
      toast((e as Error).message, 'bad')
      setBusy(false)
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={tr('Dev-меню')}>
      <p className="mb-2 text-sm font-semibold text-muted">{tr('Роль')}</p>
      <div className="grid grid-cols-2 gap-2">
        <Chip active={role === 'traveler'} onClick={() => { setRole('traveler'); onClose(); navigate('/') }}>
          <User size={16} aria-hidden /> {tr('Путешественник')}
        </Chip>
        <Chip active={role === 'business'} onClick={() => { setRole('business'); onClose(); navigate('/business') }}>
          <Building2 size={16} aria-hidden /> {tr('Заведение')}
        </Chip>
      </div>

      <label className="mt-5 block text-sm font-semibold text-muted" htmlFor="sim">
        <MapPin size={14} className="mr-1 inline" aria-hidden />
        {tr('Симулировать, что я на месте')}
      </label>
      <select
        id="sim"
        value={simulateVenueId ?? ''}
        onChange={(e) => setSimulate(e.target.value ? Number(e.target.value) : null)}
        className="mt-2 h-12 w-full rounded-2xl border border-line bg-surface px-3 text-base"
      >
        <option value="">{tr('Нет — настоящая геолокация')}</option>
        {venues?.map((v) => (
          <option key={v.id} value={v.id}>{v.name} · {v.area}</option>
        ))}
      </select>

      <p className="mb-2 mt-5 text-sm font-semibold text-muted">{tr('Погода')}</p>
      <div className="flex gap-2">
        <Chip active={weatherMode === 'demo'} onClick={() => setWeatherMode('demo')}>{tr('Демо: лето')}</Chip>
        <Chip active={weatherMode === 'live'} onClick={() => setWeatherMode('live')}>{tr('Настоящая')}</Chip>
      </div>

      <p className="mb-2 mt-5 text-sm font-semibold text-muted">{tr('Тема')}</p>
      <div className="flex gap-2">
        {(['auto', 'light', 'dark'] as ThemeMode[]).map((m) => (
          <Chip key={m} active={theme === m} onClick={() => setTheme(m)}>
            {m === 'auto' ? tr('Авто') : m === 'light' ? tr('Светлая') : tr('Тёмная')}
          </Chip>
        ))}
      </div>

      <p className="mb-2 mt-5 text-sm font-semibold text-muted">{tr('Язык')}</p>
      <div className="flex gap-2">
        {(['ru', 'uz'] as Lang[]).map((l) => (
          <Chip key={l} active={lang === l} onClick={() => setLang(l)}>{l === 'ru' ? tr('Русский') : 'O‘zbekcha'}</Chip>
        ))}
      </div>

      <Button
        className="mt-6 w-full"
        onClick={() => {
          onClose()
          api.confirmFixes().then(
            (r) => {
              bumpData()
              toast(r.confirmed ? tr('3 гостя подтвердили исправление') : tr('Сначала нажмите «Исправлено» в кабинете'), r.confirmed ? 'good' : 'bad')
            },
            (e: Error) => toast(e.message, 'bad'),
          )
        }}
      >
        <BadgeCheck size={17} aria-hidden /> {tr('Симулировать 3 подтверждения')}
      </Button>
      <Button
        variant="soft"
        className="mt-2 w-full"
        onClick={() => {
          onClose()
          api.grant().then((r) => setBalance(r.balance), (e: Error) => toast(e.message, 'bad'))
        }}
      >
        <Coins size={17} aria-hidden /> {tr('Dev: +30 поинтов')}
      </Button>
      <Button variant="ghost" className="mt-2 w-full" onClick={reset} disabled={busy}>
        <RotateCcw size={17} aria-hidden /> {tr('Сбросить демо')}
      </Button>
    </Sheet>
  )
}
