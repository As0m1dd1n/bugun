import { Heart } from 'lucide-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Screen, TopBar } from '../components/Shell'
import { Button, EmptyState } from '../components/ui'
import { VenueCard, VenueCardSkeleton } from '../components/VenueCard'
import { tr } from '../lib/i18n'
import { useApp } from '../state/app'

export function FavoritesScreen() {
  const { venues, loadVenues, favorites } = useApp()
  const navigate = useNavigate()
  useEffect(() => {
    void loadVenues()
  }, [loadVenues])
  const list = venues?.filter((v) => favorites.includes(v.id))

  return (
    <Screen>
      <TopBar title={tr('Избранное')} />
      <div className="space-y-4 px-4 pt-1">
        {!list ? (
          <VenueCardSkeleton />
        ) : list.length === 0 ? (
          <EmptyState icon={Heart} title={tr('Пока пусто')} text={tr('Нажмите на сердечко у места, чтобы сравнить его перед выходными.')} action={<Button onClick={() => navigate('/')}>{tr('Найти место')}</Button>} />
        ) : (
          list.map((v) => <VenueCard key={v.id} venue={v} />)
        )}
      </div>
    </Screen>
  )
}
