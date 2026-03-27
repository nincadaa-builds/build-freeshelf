'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ExternalLink, Heart, Star, Zap, ShieldAlert } from 'lucide-react'
import { cn, formatPrice, getUrgencyLevel } from '@/lib/utils'
import type { NormalizedDeal } from '@/types'
import CountdownTimer from './CountdownTimer'
import PlatformBadge from './PlatformBadge'
import { GENRES } from '@/constants/genres'
import { isResellerPlatform, PLATFORMS } from '@/constants/platforms'

interface DealCardProps {
  deal: NormalizedDeal
  isWishlisted?: boolean
  onWishlistToggle?: (dealId: string, dealTitle: string, platform: string) => void
  style?: React.CSSProperties
}

function getSteamFallback(deal: NormalizedDeal): string | null {
  const steamMatch = deal.id.match(/^(?:steam|watchlist-(?:free|sale))-.*?(\d{4,9})/)
  if (steamMatch) return `https://cdn.akamai.steamstatic.com/steam/apps/${steamMatch[1]}/capsule_616x353.jpg`
  if (deal.claimUrl?.includes('store.steampowered.com/app/')) {
    const m = deal.claimUrl.match(/\/app\/(\d+)/)
    if (m) return `https://cdn.akamai.steamstatic.com/steam/apps/${m[1]}/capsule_616x353.jpg`
  }
  return null
}

export default function DealCard({ deal, isWishlisted = false, onWishlistToggle, style }: DealCardProps) {
  const [imgSrc, setImgSrc]         = useState<string | null>(deal.coverImage || null)
  const [triedSteam, setTriedSteam] = useState(false)
  const [wishlisted, setWishlisted] = useState(isWishlisted)

  const urgency    = getUrgencyLevel(deal.endDate)
  const isFree     = deal.currentPrice === 0
  const isReseller = isResellerPlatform(deal.platform)
  const storeName  = PLATFORMS[deal.platform]?.label ?? deal.platform
  const discount   = deal.discountPercent ?? (
    deal.originalPrice > 0 ? Math.round((1 - deal.currentPrice / deal.originalPrice) * 100) : 0
  )
  const rating = deal.igdbRating ?? deal.metacriticScore

  function handleImgError() {
    if (!triedSteam) {
      const steam = getSteamFallback(deal)
      if (steam) { setImgSrc(steam); setTriedSteam(true); return }
    }
    setImgSrc(null)
  }

  function handleWishlist(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    setWishlisted(v => !v)
    onWishlistToggle?.(deal.id, deal.title, deal.platform)
  }

  return (
    <article
      className={cn(
        'deal-card rounded-xl overflow-hidden group relative animate-card-in',
        // Reseller cards get a very subtle amber-tinted border to distinguish at a glance
        isReseller && 'ring-1 ring-amber-500/20'
      )}
      style={style}
    >
      {imgSrc && <div className="card-cover-wash" style={{ backgroundImage: `url(${imgSrc})` }} />}

      {/* Discount ribbon — threshold 30% for mid-sale, reseller deals */}
      {!isFree && discount >= 30 && (
        <div className="absolute top-0 right-0 w-16 h-16 overflow-hidden z-20 pointer-events-none">
          <div className={cn('deal-sale-ribbon', isReseller && 'bg-amber-600')}> -{discount}%</div>
        </div>
      )}

      <div className="relative z-10">
        {/* Cover image */}
        <div className="relative w-full aspect-[16/9] overflow-hidden bg-surface">
          {imgSrc ? (
            <Image
              src={imgSrc} alt={deal.title} fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              onError={handleImgError}
            />
          ) : (
            <div
              className="absolute inset-0 flex flex-col items-start justify-end p-3 gap-1"
              style={{
                background: `linear-gradient(135deg,
                  ${deal.platform === 'epic'  ? '#0078F2' :
                    deal.platform === 'gog'   ? '#7B2FBE' :
                    deal.platform === 'steam' ? '#1B2838' :
                    deal.platform === 'itch'  ? '#FA5C5C' :
                    isReseller                ? '#78350F' :
                    '#1A1A25'} 0%, var(--surface) 100%)`,
              }}
            >
              <PlatformBadge platform={deal.platform} showLabel={false} />
              <span className="text-xs font-semibold text-white/80 line-clamp-2 leading-snug">{deal.title}</span>
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[var(--surface)] via-transparent to-transparent opacity-60" />

          {/* Top row: platform badge + reseller label + wishlist */}
          <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
            <div className="flex flex-col gap-1 min-w-0">
              <PlatformBadge platform={deal.platform} />
              {/* "via StoreName" label — only on reseller cards, signals this isn't a first-party store */}
              {isReseller && (
                <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-amber-300/70 leading-none pl-0.5">
                  <ShieldAlert size={8} className="text-amber-400/80 shrink-0" />
                  3rd-party · not first-party store
                </span>
              )}
            </div>
            <button
              onClick={handleWishlist}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className={cn(
                'p-1.5 rounded-full border transition-all duration-200 backdrop-blur-sm shrink-0',
                wishlisted
                  ? 'bg-red-500/20 border-red-500/40 text-red-400'
                  : 'bg-black/30 border-white/10 text-white/60 hover:text-white/90 hover:bg-black/50'
              )}
            >
              <Heart size={13} className={cn(wishlisted && 'fill-current')} />
            </button>
          </div>

          {deal.isFresh && (
            <div className="absolute bottom-3 left-3">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 border border-indigo-500/40 text-indigo-400 backdrop-blur-sm">
                <Zap size={9} className="fill-current" />
                NEW
              </span>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-4 pt-3 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display font-semibold text-sm leading-snug text-primary line-clamp-2 flex-1">
              {deal.title}
            </h3>
            {rating && (
              <span className="inline-flex items-center gap-1 shrink-0 text-[11px] font-medium text-amber-400">
                <Star size={10} className="fill-current" />
                {rating}
              </span>
            )}
          </div>

          {deal.genres.length > 0 && deal.genres[0] !== 'other' && (
            <div className="flex flex-wrap gap-1">
              {deal.genres.slice(0, 3).map(g => (
                <span key={g} className="text-[10px] px-1.5 py-0.5 rounded bg-surface-hover text-muted border border-theme">
                  {GENRES[g]?.label ?? g}
                </span>
              ))}
            </div>
          )}

          {/* Price + timer */}
          <div className="flex items-center justify-between pt-1 border-t border-theme">
            <div className="flex items-baseline gap-2">
              {deal.originalPrice > 0 && (
                <span className="text-[11px] text-muted line-through">{formatPrice(deal.originalPrice, deal.currency)}</span>
              )}
              {isFree ? (
                <span className="text-sm font-bold text-free bg-free-muted px-2 py-0.5 rounded-full">FREE</span>
              ) : (
                <>
                  <span className="text-sm font-bold text-primary">{formatPrice(deal.currentPrice, deal.currency)}</span>
                  {discount > 0 && (
                    <span className={cn(
                      'text-[11px] font-bold px-1.5 py-0.5 rounded-full border',
                      isReseller
                        ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
                        : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                    )}>
                      -{discount}%
                    </span>
                  )}
                </>
              )}
            </div>
            <CountdownTimer endDate={deal.endDate} dealType={deal.dealType} currentPrice={deal.currentPrice} compact />
          </div>

          {/* CTA — amber for resellers, standard for trusted */}
          <a
            href={deal.claimUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            className={cn(
              'flex items-center justify-center gap-2 w-full py-2 px-4 rounded-lg',
              'text-sm font-semibold transition-all duration-200 border group/btn',
              isFree
                ? urgency === 'danger'
                  ? 'bg-red-500/10 border-red-500/40 text-red-400 hover:bg-red-500/20'
                  : urgency === 'warning'
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-400 hover:bg-amber-500/20'
                  : 'bg-accent-muted border-[var(--accent)] text-accent hover:opacity-80'
                : isReseller
                // Amber CTA for reseller deals — visually distinct from trusted emerald
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20'
                : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/20'
            )}
          >
            {isFree ? 'Claim Free' : isReseller ? `View on ${storeName}` : 'View Deal'}
            <ExternalLink size={13} className="transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
          </a>
        </div>
      </div>
    </article>
  )
}
