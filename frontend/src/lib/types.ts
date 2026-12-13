export type Crowd = 'low' | 'medium' | 'high'
export type Tone = 'good' | 'warn' | 'bad'
export type StatusItem = { state: Tone | 'none'; label: string }
export type ReviewStatus = 'verified' | 'partial' | 'unverified'

export type VenueSummary = {
  id: number
  slug: string
  name: string
  area: string
  kind: string
  lat: number
  lon: number
  cover_url: string
  drive_min: number
  features: { pool: boolean; kids: boolean; topchan: boolean; lake: boolean }
  price_advertised: number
  price_real: number
  families_count: number
  score: number
  checks_count: number
  last_check_at: string
  gap_match: number
  crowd: Crowd
  arrive_before: string | null
  statuses: { pool: StatusItem; water: StatusItem; road: StatusItem }
  fresh_count: number
  unlocked: boolean
  /** «Заведение исправило: …» — подтверждено гостями */
  fixed: string[]
}

export type Tag = {
  key: string
  label: string
  count: number
  tone: Tone
  fix: { status: 'pending' | 'confirmed'; photo_url: string; confirmations: number } | null
}

export type FreshMedia = {
  id: number
  kind: 'photo' | 'video'
  locked: boolean
  url: string | null
  preview_url: string
  taken_at: string
}

export type ReviewMedia = FreshMedia & { source: 'camera' | 'gallery' | 'demo' }

export type Expenses = {
  entry?: number
  lodging?: number
  topchan?: number
  parking?: number
  food?: number
  other?: number
  adults?: number
  kids?: number
}

export type Review = {
  id: number
  venue_id: number
  venue_name: string
  author: string
  own: boolean
  text: string
  status: ReviewStatus
  created_at: string
  media: ReviewMedia[]
  expenses: Expenses | null
  total_spent: number
}

export type VenueDetail = VenueSummary & {
  score_parts: { gap: number; visits: number; price: number; freshness: number }
  ad_url: string
  visitor_url: string
  price_breakdown: { label: string; amount: number; advertised: number }[]
  forecast: { hour: number; load: number }[]
  tags: Tag[]
  rejected_count: number
  score_history: { label: string; score: number }[]
  archive: { id: number; url: string; taken_at: string }[]
  fresh: FreshMedia[]
  reviews: Review[]
}

export type Me = { id: number; name: string; balance: number; dev_mode: boolean; helped_families: number }

export type PointsTx = { id: number; delta: number; reason: string; label: string; venue_name: string | null; created_at: string }

export type CouponStatus = 'active' | 'used' | 'expired'
export type Coupon = { id: number; code: string; venue_id: number; venue_name: string; percent: number; created_at: string; expires_at: string; status: CouponStatus }

export type Sky = { temp: number; code: number; precip: number }
export type Weather = { source: 'demo' | 'live' | 'fallback'; now: Sky & { wind: number }; day: Sky; water: number | null }
export type WeatherMode = 'demo' | 'live'

export type Package = { id: string; points: number; price: number }
export type PayMethod = 'payme' | 'click' | 'card'

export type Check = { key: 'place' | 'time' | 'device' | 'unique' | 'camera'; state: 'ok' | 'warn' | 'fail'; title: string; detail: string }

export type PublishResult = {
  review: Review
  checks: Check[]
  points: { total: number; items: { label: string; points: number }[]; half: boolean }
  balance: number
  balance_before: number
}
