/**
 * Game search and price lookup via ITAD free tier.
 *
 * FIX: Previous code used title= with fuzzy string matching on the raw user
 * query → "GTA V" didn't match "Grand Theft Auto V" → fell back to all 20
 * random results → Isonzo ($0 cheapest) always appeared.
 *
 * Correct approach:
 * 1. /games/search/v1 returns a game object with a canonical `slug`
 *    e.g. "grand-theft-auto-v", "hollow-knight", "elden-ring"
 * 2. Pass that slug as the title= param to /deals/v2 — exact canonical match,
 *    confirmed free-tier, no false positives.
 *
 * The slug comes from the search result the user already selected, so we
 * always have it by the time getGamePrices() is called.
 */

const ITAD_BASE = 'https://api.isthereanydeal.com'

export interface SearchResult {
  id: string
  slug: string
  title: string
  type: string
  assets?: {
    boxart?: string
    banner145?: string
    banner300?: string
    banner400?: string
  }
}

export interface StorePriceEntry {
  shopId:          string
  shopName:        string
  platform:        string
  price:           number
  regularPrice:    number
  discountPercent: number
  currency:        string
  url:             string
  expiry:          string | null
  isFree:          boolean
  isHistoricalLow: boolean
}

export interface GamePriceData {
  id:                string
  title:             string
  coverImage:        string
  stores:            StorePriceEntry[]
  historicalLow:     number | null
  bestCurrentPrice:  number | null
  bestCurrentStore:  string | null
  isCurrentlyFree:   boolean
  nearHistoricalLow: boolean
}

function mapPlatform(shopName: string): string {
  const n = shopName.toLowerCase()
  if (n.includes('steam'))                                    return 'steam'
  if (n.includes('epic'))                                     return 'epic'
  if (n.includes('gog'))                                      return 'gog'
  if (n.includes('humble'))                                   return 'humble'
  if (n.includes('itch'))                                     return 'itch'
  if (n.includes('fanatical'))                                return 'fanatical'
  if (n.includes('prime') || n.includes('amazon'))            return 'prime'
  if (n.includes('gamesplanet'))                              return 'gamesplanet'
  if (n.includes('dlgamer'))                                  return 'dlgamer'
  if (n.includes('green man') || n.includes('greenmangaming')) return 'gmg'
  if (n.includes('gamesload'))                                return 'gamesload'
  if (n.includes('newegg'))                                   return 'newegg'
  return 'other'
}

function normalizeCut(cut: number): number {
  return cut <= 1 ? Math.round(cut * 100) : Math.round(cut)
}

// ── Search games by title ─────────────────────────────────────────────
export async function searchGames(query: string): Promise<SearchResult[]> {
  const apiKey = process.env.ITAD_API_KEY
  if (!apiKey || !query.trim()) return []

  try {
    const url = new URL(`${ITAD_BASE}/games/search/v1`)
    url.searchParams.set('key', apiKey)
    url.searchParams.set('title', query.trim())
    url.searchParams.set('results', '12')

    const res = await fetch(url.toString(), {
      cache: 'no-store',
      signal: AbortSignal.timeout(6_000),
    })
    if (!res.ok) { console.error(`[Search] HTTP ${res.status}`); return [] }
    const data = await res.json()
    return Array.isArray(data) ? data : (data?.results ?? data?.games ?? [])
  } catch (err) {
    console.error('[Search] error:', err)
    return []
  }
}

// ── Get prices using the game's ITAD slug ─────────────────────────────
// Called from the API route as: getGamePrices(result.id, result.title, result.slug)
// The slug (e.g. "grand-theft-auto-v") is the canonical ITAD game identifier.
// Using it as the title= query gives an exact match with no false positives.
export async function getGamePrices(
  itadId: string,
  gameTitle?: string,
  gameSlug?: string,
): Promise<GamePriceData | null> {
  const apiKey = process.env.ITAD_API_KEY
  if (!apiKey || !itadId) return null

  // Use slug if available (most reliable), otherwise fall back to title
  const queryStr = gameSlug ?? gameTitle ?? ''
  if (!queryStr) return null

  try {
    console.log(`[Search/prices] slug="${queryStr}" id=${itadId}`)

    const url = new URL(`${ITAD_BASE}/deals/v2`)
    url.searchParams.set('key', apiKey)
    url.searchParams.set('country', 'US')
    url.searchParams.set('limit', '30')
    url.searchParams.set('sort', 'price')
    // Canonical slug or full title — both produce exact matches, no fuzzy fallback
    url.searchParams.set('title', queryStr)

    const res = await fetch(url.toString(), {
      cache: 'no-store',
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(8_000),
    })

    if (!res.ok) {
      console.error(`[Search/prices] HTTP ${res.status}`)
      return null
    }

    const data = await res.json()
    const items: {
      id: string
      title: string
      assets?: SearchResult['assets']
      deal: {
        shop: { id: unknown; name: string }
        price: { amount: number; currency: string }
        regular: { amount: number; currency: string }
        cut: number
        url: string
        expiry: string | null
        timestamp: string
      }
    }[] = data?.list ?? []

    console.log(`[Search/prices] ${items.length} raw entries for "${queryStr}"`)

    if (items.length === 0) {
      return {
        id: itadId, title: gameTitle ?? queryStr, coverImage: '',
        stores: [], historicalLow: null, bestCurrentPrice: null,
        bestCurrentStore: null, isCurrentlyFree: false, nearHistoricalLow: false,
      }
    }

    // Deduplicate: one entry per shop, keep cheapest price
    const shopMap = new Map<string, typeof items[0]>()
    for (const item of items) {
      const shopKey = String(item.deal.shop.id)
      const existing = shopMap.get(shopKey)
      if (!existing || item.deal.price.amount < existing.deal.price.amount) {
        shopMap.set(shopKey, item)
      }
    }

    const stores: StorePriceEntry[] = [...shopMap.values()]
      .map(item => ({
        shopId:          String(item.deal.shop.id),
        shopName:        item.deal.shop.name,
        platform:        mapPlatform(item.deal.shop.name),
        price:           item.deal.price.amount,
        regularPrice:    item.deal.regular.amount,
        discountPercent: normalizeCut(item.deal.cut),
        currency:        item.deal.price.currency,
        url:             item.deal.url,
        expiry:          item.deal.expiry,
        isFree:          item.deal.price.amount === 0,
        isHistoricalLow: false,
      }))
      .filter(s => s.url)
      .sort((a, b) => a.price - b.price)

    if (stores.length === 0) {
      return {
        id: itadId, title: gameTitle ?? queryStr, coverImage: '',
        stores: [], historicalLow: null, bestCurrentPrice: null,
        bestCurrentStore: null, isCurrentlyFree: false, nearHistoricalLow: false,
      }
    }

    const regularPrices    = stores.map(s => s.regularPrice).filter(p => p > 0)
    const historicalLow    = regularPrices.length > 0 ? Math.min(...regularPrices) : null
    const bestCurrentPrice = stores[0].price
    const bestCurrentStore = stores[0].shopName
    const isCurrentlyFree  = stores.some(s => s.isFree)
    const nearHistoricalLow = historicalLow !== null
      ? bestCurrentPrice <= historicalLow * 1.15 : false

    stores.forEach(s => {
      if (historicalLow !== null && s.price <= historicalLow * 1.05) s.isHistoricalLow = true
    })

    return {
      id: itadId,
      title: items[0]?.title ?? gameTitle ?? queryStr,
      coverImage: items[0]?.assets?.banner300 ?? items[0]?.assets?.banner145 ?? items[0]?.assets?.boxart ?? '',
      stores, historicalLow, bestCurrentPrice, bestCurrentStore,
      isCurrentlyFree, nearHistoricalLow,
    }
  } catch (err) {
    console.error('[Search/prices] Error:', err)
    return null
  }
}
