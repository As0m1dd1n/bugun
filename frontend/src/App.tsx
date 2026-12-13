import { Route, Routes, useLocation } from 'react-router-dom'
import { Shell } from './components/Shell'
import { AddReviewScreen } from './screens/AddReviewScreen'
import { BusinessScreen } from './screens/BusinessScreen'
import { CouponScreen } from './screens/CouponScreen'
import { FavoritesScreen } from './screens/FavoritesScreen'
import { ProfileScreen } from './screens/ProfileScreen'
import { ResultScreen } from './screens/ResultScreen'
import { SearchScreen } from './screens/SearchScreen'
import { TopUpScreen } from './screens/TopUpScreen'
import { VenueScreen } from './screens/VenueScreen'
import { useApp } from './state/app'

export default function App() {
  const { pathname } = useLocation()
  useApp() // перерисовка всего дерева при смене языка
  return (
    <Shell>
      <Routes key={pathname}>
        <Route path="/" element={<SearchScreen />} />
        <Route path="/venue/:id" element={<VenueScreen />} />
        <Route path="/favorites" element={<FavoritesScreen />} />
        <Route path="/add" element={<AddReviewScreen />} />
        <Route path="/add/:id" element={<AddReviewScreen />} />
        <Route path="/result" element={<ResultScreen />} />
        <Route path="/profile" element={<ProfileScreen />} />
        <Route path="/topup" element={<TopUpScreen />} />
        <Route path="/coupon/:id" element={<CouponScreen />} />
        <Route path="/business" element={<BusinessScreen />} />
        <Route path="*" element={<SearchScreen />} />
      </Routes>
    </Shell>
  )
}
