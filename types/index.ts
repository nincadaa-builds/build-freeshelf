export type Platform =
  | 'epic'
  | 'gog'
  | 'steam'
  | 'prime'
  | 'humble'
  | 'itch'
  | 'fanatical'
  // ── Reseller storefronts (legitimate but third-party, shown with disclaimer) ──
  | 'gamesplanet'
  | 'dlgamer'
  | 'gmg'
  | 'gamesload'
  | 'newegg'
  | 'other'

// 'sale' added — sale deals are NOT 'timed-free' (fixes "Always free" label bug)
export type DealType = 'timed-free' | 'permanent-free' | 'free-weekend' | 'sale'

export type Genre =
  | 'action'
  | 'adventure'
  | 'rpg'
  | 'strategy'
  | 'simulation'
  | 'puzzle'
  | 'platformer'
  | 'shooter'
  | 'horror'
  | 'sports'
  | 'racing'
  | 'indie'
  | 'other'

export type SortOption = 'expiry' | 'value' | 'newest' | 'rating'

export interface Deal {
  id: string
  title: string
  platform: Platform
  originalPrice: number
  currentPrice: number         // 0 = free, >0 = on sale
  discountPercent?: number     // e.g. 85 for 85% off
  currency: string
  coverImage: string
  blurImage?: string
  claimUrl: string
  startDate: string
  endDate: string | null
  dealType: DealType
  genres: Genre[]
  description?: string
  metacriticScore?: number
  igdbRating?: number
  developer?: string
  publisher?: string
  fetchedAt: string
}

export interface NormalizedDeal extends Deal {
  hoursLeft: number | null
  isExpiringSoon: boolean        // < 72h (3 days)
  isFresh: boolean               // added < 6h ago
}

export interface WishlistItem {
  id: string
  userId: string
  dealId: string
  dealTitle: string
  platform: Platform
  addedAt: string
}

export interface UserPreferences {
  userId: string
  favoriteGenres: Genre[]
  favoritePlatforms: Platform[]
  notifyEmail: boolean
  theme: 'dark' | 'light' | 'system'
}

export interface FilterState {
  platforms: Platform[]
  genres: Genre[]
  dealTypes: DealType[]
  sort: SortOption
  search: string
}
