import { NextRequest, NextResponse } from 'next/server'
import { getCachedDeals, getFlashDeals, getLastFetched } from '@/lib/kv'
import { MOCK_DEALS } from '@/lib/mockDeals'
import { filterDeals, sortDeals } from '@/lib/utils'
import type { NormalizedDeal } from '@/types'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl

  const platform = searchParams.get('platform')?.split(',').filter(Boolean) ?? []
  const genre    = searchParams.get('genre')?.split(',').filter(Boolean)    ?? []
  const type     = searchParams.get('type')?.split(',').filter(Boolean)     ?? []
  const sort     = searchParams.get('sort')     ?? 'expiry'
  const search   = searchParams.get('q')        ?? ''
  const flash    = searchParams.get('flash')    === 'true'

  // Fetch from KV, fall back to mock in dev
  let deals: NormalizedDeal[]

  try {
    const cached = flash ? await getFlashDeals() : await getCachedDeals()
    deals = cached ?? MOCK_DEALS
  } catch {
    deals = MOCK_DEALS
  }

  // Remove expired
  const now = new Date()
  deals = deals.filter(d => !d.endDate || new Date(d.endDate) > now)

  // Apply filters
  const filtered = filterDeals(deals, { platforms: platform, genres: genre, dealTypes: type, search })
  const sorted   = sortDeals(filtered, sort)

  let lastFetched: string | null = null
  try { lastFetched = await getLastFetched() } catch { /* ok */ }

  return NextResponse.json(
    {
      deals: sorted,
      meta: { total: sorted.length, lastFetched, flash },
    },
    {
      headers: {
        // Cache 60s at edge, serve stale for up to 2 min while revalidating
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
      },
    }
  )
}
