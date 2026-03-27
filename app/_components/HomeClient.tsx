'use client'

import { useState, useMemo } from 'react'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import FilterBar from '@/components/filters/FilterBar'
import DealGrid from '@/components/deals/DealGrid'
import FlashTicker from '@/components/deals/FlashTicker'
import ExpiredSection from '@/components/deals/ExpiredSection'
import SectionTabs, { type SectionTab } from '@/components/deals/SectionTabs'
import NextDropCountdown from '@/components/deals/NextDropCountdown'
import { useWishlist } from '@/hooks/useWishlist'
import { sortDeals, filterDeals } from '@/lib/utils'
import type { FilterState, NormalizedDeal } from '@/types'
import { Tag, Gift, Flame, ShieldAlert } from 'lucide-react'

interface HomeClientProps {
  initialDeals:    NormalizedDeal[]
  saleDeals:       NormalizedDeal[]
  midSaleDeals:    NormalizedDeal[]
  resellerDeals:   NormalizedDeal[]
  flashDeals:      NormalizedDeal[]
  recentlyExpired: NormalizedDeal[]
  lastUpdated:     string | null
}

const DEFAULT_FILTERS: FilterState = {
  platforms: [], genres: [], dealTypes: [], sort: 'expiry', search: '',
}

export default function HomeClient({
  initialDeals    = [],
  saleDeals       = [],
  midSaleDeals    = [],
  resellerDeals   = [],
  flashDeals      = [],
  recentlyExpired = [],
  lastUpdated,
}: HomeClientProps) {
  const [filters,   setFilters]   = useState<FilterState>(DEFAULT_FILTERS)
  const [activeTab, setActiveTab] = useState<SectionTab>('all')
  const { wishlistedIds, toggle: toggleWishlist } = useWishlist()

  const noFreeGames = initialDeals.length === 0

  const filteredFree = useMemo(() => sortDeals(filterDeals(initialDeals, filters), filters.sort), [initialDeals, filters])
  const filteredSale = useMemo(() => sortDeals(filterDeals(saleDeals, { ...filters, dealTypes: [] }), filters.sort === 'value' ? 'value' : 'expiry'), [saleDeals, filters])
  const filteredMidSale = useMemo(() => sortDeals(filterDeals(midSaleDeals, { ...filters, dealTypes: [] }), filters.sort === 'value' ? 'value' : 'expiry'), [midSaleDeals, filters])
  // Reseller: skip genre filter (most have genres:['other']), keep platform + search
  const filteredReseller = useMemo(() => sortDeals(filterDeals(resellerDeals, { ...filters, genres: [], dealTypes: [] }), filters.sort === 'value' ? 'value' : 'expiry'), [resellerDeals, filters])

  // Free tabs
  const expiringSoon  = useMemo(() => filteredFree.filter(d => d.isExpiringSoon), [filteredFree])
  const hotDeals      = useMemo(() => [...filteredFree].sort((a, b) => b.originalPrice - a.originalPrice).slice(0, 8), [filteredFree])
  const trendingDeals = useMemo(() => {
    // Fallback: use originalPrice as proxy when igdbRating unavailable (Epic never returns ratings)
    return [...filteredFree]
      .filter(d => (d.igdbRating ?? d.metacriticScore ?? d.originalPrice) > 0)
      .sort((a, b) => {
        const rA = a.igdbRating ?? a.metacriticScore ?? (a.originalPrice * 0.5)
        const rB = b.igdbRating ?? b.metacriticScore ?? (b.originalPrice * 0.5)
        return rB - rA
      })
      .slice(0, 8)
  }, [filteredFree])

  const tabCounts = {
    expiring: expiringSoon.length,
    hot:      hotDeals.length,
    trending: trendingDeals.length,
    all:      filteredFree.length,
  }

  // safeTab: if selected tab is empty but 'all' has results, auto-switch
  const safeTab: SectionTab = tabCounts[activeTab] === 0 && tabCounts.all > 0 ? 'all' : activeTab

  // visibleFreeDeals uses safeTab (not activeTab) — fixes blank grid when tab auto-switches
  const visibleFreeDeals = useMemo(() => {
    switch (safeTab) {
      case 'expiring':  return expiringSoon
      case 'hot':       return hotDeals
      case 'trending':  return trendingDeals
      case 'all':       return filteredFree
    }
  }, [safeTab, expiringSoon, hotDeals, trendingDeals, filteredFree])

  const maxSaleDiscount = filteredSale.length > 0
    ? Math.max(...filteredSale.map(d => { const c = d.discountPercent ?? 0; return c <= 1 ? Math.round(c * 100) : Math.round(c) }).filter(n => n > 0), 0)
    : 0

  return (
    <div className="min-h-screen flex flex-col">
      <Header onSearch={q => setFilters(f => ({ ...f, search: q }))} lastUpdated={lastUpdated ?? undefined} />
      {flashDeals.length > 0 && <FlashTicker deals={flashDeals} />}
      <FilterBar filters={filters} onChange={setFilters} totalCount={filteredFree.length + filteredSale.length} />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6">

        {/* Hero */}
        <section className="text-center py-10 sm:py-12">
          <h1 className="font-display font-bold tracking-tight mb-3">
            <span className="block text-4xl sm:text-5xl text-primary leading-tight">Free Games</span>
            <span className="block text-3xl sm:text-4xl leading-tight mt-1" style={{ color: 'var(--free-color)' }}>
              Click · Claim · Play
            </span>
          </h1>
          <p className="text-secondary text-sm max-w-sm mx-auto mt-3">
            {noFreeGames
              ? 'No free games at the moment — check back soon.'
              : `${initialDeals.length} paid title${initialDeals.length !== 1 ? 's' : ''} free right now. Updated hourly.`}
          </p>
        </section>

        {/* Free Right Now */}
        {noFreeGames ? (
          <div className="pb-10"><NextDropCountdown /></div>
        ) : (
          <section className="pb-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg border border-theme bg-surface flex items-center justify-center">
                <Gift size={14} className="text-free" />
              </div>
              <div>
                <h2 className="font-display font-bold text-xl text-primary">Free Right Now</h2>
                <p className="text-xs text-muted mt-0.5">Claim before they expire — no purchase required</p>
              </div>
            </div>
            <SectionTabs active={safeTab} onChange={setActiveTab} counts={tabCounts} />
            <div className="py-8">
              <DealGrid deals={visibleFreeDeals} wishlistedIds={wishlistedIds} onWishlistToggle={toggleWishlist} animKey={safeTab} />
            </div>
          </section>
        )}

        {/* On Heavy Sale (70%+) */}
        {filteredSale.length > 0 && (
          <section className="pb-14 border-t border-theme pt-8">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg border border-theme bg-surface flex items-center justify-center">
                  <Flame size={14} className="text-red-400" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-xl text-primary">On Heavy Sale Right Now</h2>
                  <p className="text-xs text-muted mt-0.5">
                    {maxSaleDiscount > 0 ? `Up to ${maxSaleDiscount}% off` : '70%+ off'} on trusted stores — not free, but close
                  </p>
                </div>
              </div>
              <span className="text-[11px] border border-red-500/30 bg-red-500/10 text-red-400 px-2.5 py-1 rounded-full font-medium shrink-0">
                {filteredSale.length} deals
              </span>
            </div>
            <DealGrid deals={filteredSale} wishlistedIds={wishlistedIds} onWishlistToggle={toggleWishlist} />
          </section>
        )}

        {/* On Sale (30-69%) */}
        {filteredMidSale.length > 0 && (
          <section className="pb-14 border-t border-theme pt-8">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg border border-theme bg-surface flex items-center justify-center">
                  <Tag size={14} className="text-blue-400" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-xl text-primary">On Sale</h2>
                  <p className="text-xs text-muted mt-0.5">30–69% off on Steam, Epic, GOG and more</p>
                </div>
              </div>
              <span className="text-[11px] border border-blue-500/30 bg-blue-500/10 text-blue-400 px-2.5 py-1 rounded-full font-medium shrink-0">
                {filteredMidSale.length} deals
              </span>
            </div>
            <DealGrid deals={filteredMidSale} wishlistedIds={wishlistedIds} onWishlistToggle={toggleWishlist} />
          </section>
        )}

        {/* Zone separator — visually signals a different area is starting */}
        {filteredReseller.length > 0 && (
          <div className="relative flex items-center gap-4 py-4">
            <div className="flex-1 border-t border-dashed border-amber-500/20" />
            <span className="text-[10px] font-semibold text-amber-500/50 uppercase tracking-widest whitespace-nowrap">
              Third-Party Stores
            </span>
            <div className="flex-1 border-t border-dashed border-amber-500/20" />
          </div>
        )}

        {/* More Deals — Third-Party Stores */}
        {filteredReseller.length > 0 && (
          <section
            className="pb-14 pt-6 rounded-2xl mb-8 px-5"
            style={{ backgroundColor: 'rgba(217, 119, 6, 0.03)', border: '1px solid rgba(217, 119, 6, 0.12)' }}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg border border-amber-500/30 bg-amber-500/10 flex items-center justify-center">
                  <ShieldAlert size={14} className="text-amber-400" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-xl text-primary">More Deals</h2>
                  <p className="text-xs text-amber-400/70 mt-0.5">
                    Third-party storefronts · not sold by the publisher directly
                  </p>
                </div>
              </div>
              <span className="text-[11px] border border-amber-500/30 bg-amber-500/10 text-amber-400 px-2.5 py-1 rounded-full font-medium shrink-0">
                {filteredReseller.length} deals
              </span>
            </div>

            {/* Inline disclaimer — not a separate banner, part of the header */}
            <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl mb-6" style={{ backgroundColor: 'rgba(217, 119, 6, 0.06)', border: '1px solid rgba(217, 119, 6, 0.15)' }}>
              <ShieldAlert size={12} className="text-amber-400 shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-300/70 leading-relaxed">
                <strong className="text-amber-300/90">GamesPlanet, DLGamer, Green Man Gaming and similar</strong> are legitimate storefronts — but they are resellers, not publisher-direct stores like Steam or Epic. Prices are real. Check each store&apos;s reputation before purchasing.{' '}
                <span className="text-amber-500/50">G2A, CDKeys and key-resellers are excluded entirely.</span>
              </p>
            </div>

            <DealGrid deals={filteredReseller} wishlistedIds={wishlistedIds} onWishlistToggle={toggleWishlist} />
          </section>
        )}

        <ExpiredSection deals={recentlyExpired} />
      </main>
      <Footer />
    </div>
  )
}
