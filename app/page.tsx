import { Suspense } from 'react'
import { getCachedDeals, getFlashDeals, getLastFetched, getSaleDeals, getMidSaleDeals, getResellerDeals } from '@/lib/kv'
import { fetchEpicDeals } from '@/lib/fetchers/epic'
import { fetchGOGDeals } from '@/lib/fetchers/gog'
import { fetchITADDeals, fetchITADSaleDeals, fetchITADMidSaleDeals, fetchITADResellerDeals } from '@/lib/fetchers/itad'
import { fetchSteamDiscountDeals, fetchSteamFreeDeals, fetchSteamMidSaleDeals } from '@/lib/fetchers/steam'
import { fetchItchFreeDeals } from '@/lib/fetchers/itch'
import { fetchWatchlistDeals } from '@/lib/fetchers/watchlist'
import { mergeAndNormalizeDeals } from '@/lib/fetchers/normalize'
import HomeClient from './_components/HomeClient'
import HomeSkeleton from './_components/HomeSkeleton'
import type { NormalizedDeal } from '@/types'
import { differenceInHours } from 'date-fns'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic';
export const revalidate = 60
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://freeshelf.app'

const DEV_CACHE = {
  data: null as { freeDeals: NormalizedDeal[]; saleDeals: NormalizedDeal[]; midSaleDeals: NormalizedDeal[]; resellerDeals: NormalizedDeal[] } | null,
  ts: 0, TTL: 5 * 60 * 1000,
  valid() { return this.data !== null && Date.now() - this.ts < this.TTL },
  set(d: typeof this.data) { this.data = d; this.ts = Date.now() },
}

export async function generateMetadata(): Promise<Metadata> {
  try {
    const cached = await getCachedDeals()
    const count = cached?.length ?? 0
    if (count > 0) return {
      title: `${count} Free Games Right Now — FreeShelf`,
      description: `${count} paid titles are currently free across Epic, GOG, Steam, Prime Gaming and more. Updated hourly.`,
      openGraph: { title: `${count} Free Games Right Now — FreeShelf`, images: [{ url: `${SITE_URL}/api/og?count=${count}`, width: 1200, height: 630 }] },
    }
  } catch { /**/ }
  return {}
}

async function fetchAllLive() {
  if (process.env.NODE_ENV === 'development' && DEV_CACHE.valid()) { console.log('[page] Using dev cache'); return DEV_CACHE.data! }
  const [epic, gog, itadFree, itadSale, itadMid, itadReseller, steamFree, steamSale, steamMid, itch, watchlist] = await Promise.allSettled([
    fetchEpicDeals(), fetchGOGDeals(), fetchITADDeals(false), fetchITADSaleDeals(), fetchITADMidSaleDeals(), fetchITADResellerDeals(),
    fetchSteamFreeDeals(), fetchSteamDiscountDeals(), fetchSteamMidSaleDeals(), fetchItchFreeDeals(), fetchWatchlistDeals(),
  ])
  const v = <T,>(r: PromiseSettledResult<T>, fb: T) => r.status === 'fulfilled' ? r.value : fb
  const wd = v(watchlist, { freeDeals: [], saleDeals: [] })
  const freeDeals = mergeAndNormalizeDeals([v(epic, []), v(gog, []), v(steamFree, []), v(itadFree, []), v(itch, []), wd.freeDeals])
  const saleDeals = mergeAndNormalizeDeals([v(steamSale, []), v(itadSale, []), wd.saleDeals])
  const midSaleDeals = mergeAndNormalizeDeals([v(steamMid, []), v(itadMid, [])])
  const resellerDeals = mergeAndNormalizeDeals([v(itadReseller, [])])
  console.log(`[page] Live: ${freeDeals.length} free, ${saleDeals.length} heavy sale, ${midSaleDeals.length} on sale, ${resellerDeals.length} reseller`)
  const result = { freeDeals, saleDeals, midSaleDeals, resellerDeals }
  if (process.env.NODE_ENV === 'development') DEV_CACHE.set(result)
  return result
}

async function HomeData() {
  let freeDeals: NormalizedDeal[] = [], saleDeals: NormalizedDeal[] = [], midSaleDeals: NormalizedDeal[] = []
  let resellerDeals: NormalizedDeal[] = [], flashDeals: NormalizedDeal[] = [], lastFetched: string | null = null
  try {
    const [cached, flash, fetched, cachedSale, cachedMidSale, cachedReseller] = await Promise.all([
      getCachedDeals(), getFlashDeals(), getLastFetched(), getSaleDeals(), getMidSaleDeals(), getResellerDeals(),
    ])
    if (cached && cached.length > 0) {
      freeDeals = cached; saleDeals = cachedSale ?? []; midSaleDeals = cachedMidSale ?? []
      resellerDeals = cachedReseller ?? []; flashDeals = flash ?? []; lastFetched = fetched
    }
  } catch { /**/ }
  if (freeDeals.length === 0 && saleDeals.length === 0) {
    try {
      const live = await fetchAllLive()
      freeDeals = live.freeDeals; saleDeals = live.saleDeals; midSaleDeals = live.midSaleDeals ?? []
      resellerDeals = live.resellerDeals ?? []
      flashDeals = freeDeals.filter(d => d.hoursLeft !== null && d.hoursLeft <= 24)
      if (freeDeals.length > 0 || saleDeals.length > 0) lastFetched = new Date().toISOString()
    } catch (e) { console.error('[page] fetch failed:', e) }
  }
  const now = new Date()
  const activeFree = freeDeals.filter(d => !d.endDate || new Date(d.endDate) > now)
  const activeSale = saleDeals.filter(d => !d.endDate || new Date(d.endDate) > now).sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0))
  const activeMidSale = midSaleDeals.filter(d => !d.endDate || new Date(d.endDate) > now).sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0))
  const activeReseller = resellerDeals.filter(d => !d.endDate || new Date(d.endDate) > now).sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0))
  const recentlyExpired = freeDeals.filter(d => d.endDate && new Date(d.endDate) <= now && differenceInHours(now, new Date(d.endDate)) <= 24)
  const effectiveFlash = flashDeals.length > 0 ? flashDeals : activeFree.filter(d => d.hoursLeft !== null && d.hoursLeft <= 24)
  return (
    <HomeClient
      initialDeals={activeFree} saleDeals={activeSale} midSaleDeals={activeMidSale}
      resellerDeals={activeReseller} flashDeals={effectiveFlash}
      recentlyExpired={recentlyExpired} lastUpdated={lastFetched ? formatAgo(new Date(lastFetched)) : null}
    />
  )
}

export default function HomePage() {
  return <Suspense fallback={<HomeSkeleton />}><HomeData /></Suspense>
}

function formatAgo(date: Date): string {
  const mins = Math.floor((Date.now() - date.getTime()) / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  return `${Math.floor(mins / 60)}h ago`
}

