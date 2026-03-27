import type { Deal } from '@/types'

/**
 * itch.io public browse API — no key required.
 *
 * itch.io's actual public browse endpoints:
 *   https://itch.io/games.json?type=game&min_price=0&max_price=0   → free games
 *   https://itch.io/games/on-sale.json                              → games on sale
 *
 * Note: itch.io rate-limits aggressively. Keep requests minimal.
 */

const ITCH_BASE = 'https://itch.io'

interface ItchGame {
  id: number
  title: string
  url: string
  cover_url: string | null
  short_text?: string
  classification?: string    // 'game' | 'tool' | 'assets' | 'comic' | 'book'
  min_price: number          // in cents, 0 = free
  p_windows?: boolean
  p_linux?: boolean
  p_osx?: boolean
  p_android?: boolean
  sale?: {
    rate: number             // discount percent (integer)
    end_date?: string
  }
}

interface ItchResponse {
  games?: ItchGame[]
  num_items?: number
}

async function fetchItch(path: string, label: string): Promise<ItchGame[]> {
  try {
    const res = await fetch(`${ITCH_BASE}${path}`, {
      cache: 'no-store',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'FreeShelf/1.0 (game deals aggregator)',
      },
      signal: AbortSignal.timeout(8_000),
    })

    if (!res.ok) {
      console.warn(`[itch.io/${label}] HTTP ${res.status}`)
      return []
    }

    // Check content type — itch.io sometimes returns HTML on bad paths
    const ct = res.headers.get('content-type') ?? ''
    if (!ct.includes('json')) {
      console.warn(`[itch.io/${label}] Non-JSON response (${ct})`)
      return []
    }

    const data: ItchResponse = await res.json()
    return data?.games ?? []
  } catch (err) {
    console.warn(`[itch.io/${label}] Error:`, err)
    return []
  }
}

function toItchDeal(game: ItchGame, isFree: boolean): Deal {
  const origCents    = game.sale
    ? Math.round(game.min_price / (1 - (game.sale.rate ?? 0) / 100))
    : game.min_price
  const currentCents = isFree ? 0 : game.min_price

  return {
    id:             `itch-${game.id}`,
    title:          game.title,
    platform:       'itch',
    originalPrice:  origCents / 100,
    currentPrice:   currentCents / 100,
    discountPercent: isFree ? 100 : (game.sale?.rate ?? 0),
    currency:       'USD',
    coverImage:     game.cover_url ?? '',
    claimUrl:       game.url,
    startDate:      new Date().toISOString(),
    endDate:        game.sale?.end_date ?? null,
    dealType:       game.sale?.end_date ? 'timed-free' : 'permanent-free',
    genres:         ['indie'],
    description:    game.short_text,
    fetchedAt:      new Date().toISOString(),
  }
}

export async function fetchItchFreeDeals(): Promise<Deal[]> {
  // Try multiple endpoints in order of reliability
  const endpoints = [
    { path: '/games.json?type=game&min_price=0&max_price=0&sort=popular', label: 'free-popular' },
    { path: '/games/on-sale.json?type=game', label: 'on-sale' },
    { path: '/games/new-and-popular.json?type=game&min_price=0', label: 'new-popular-free' },
  ]

  for (const ep of endpoints) {
    const games = await fetchItch(ep.path, ep.label)
    if (games.length === 0) continue

    const free = games
      .filter(g => (g.classification ?? 'game') === 'game' && g.min_price === 0)
      .slice(0, 24)

    if (free.length > 0) {
      console.log(`[itch.io/free] ${free.length} free games via ${ep.label}`)
      return free.map(g => toItchDeal(g, true))
    }
  }

  console.log('[itch.io/free] 0 games from all endpoints')
  return []
}
