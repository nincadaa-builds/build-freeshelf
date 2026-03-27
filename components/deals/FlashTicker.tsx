'use client'

import { useEffect, useState } from 'react'
import { ExternalLink, Clock, ChevronDown, ChevronUp, X } from 'lucide-react'
import { cn, formatPrice, getUrgencyLevel } from '@/lib/utils'
import type { NormalizedDeal } from '@/types'
import CountdownTimer from './CountdownTimer'
import PlatformBadge from './PlatformBadge'

interface FlashTickerProps {
  deals: NormalizedDeal[]
}

export default function FlashTicker({ deals }: FlashTickerProps) {
  const [dismissed, setDismissed]   = useState(false)
  const [expanded,  setExpanded]    = useState(false)
  // Only show trusted-platform free deals — no resellers, no DLC
  const trusted = deals.filter(d => d.platform !== 'other' && d.currentPrice === 0)
  const [liveDeals, setLiveDeals] = useState(trusted)

  // Sync with server prop changes
  useEffect(() => {
    setLiveDeals(deals.filter(d => d.platform !== 'other' && d.currentPrice === 0))
  }, [deals])

  // Drop expired deals client-side without a reload
  useEffect(() => {
    const id = setInterval(() => {
      const now = new Date()
      setLiveDeals(prev => prev.filter(d => !d.endDate || new Date(d.endDate) > now))
    }, 10_000)
    return () => clearInterval(id)
  }, [])

  if (dismissed || liveDeals.length === 0) return null

  const urgent = liveDeals.filter(d => (d.hoursLeft ?? Infinity) <= 6)

  return (
    <div className={cn(
      'border-b border-theme transition-all duration-200',
      'bg-surface/80 backdrop-blur-sm'
    )}>
      {/* ── Collapsed bar (always visible) ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center gap-3 py-2">

          {/* Icon + label */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Clock size={12} className="text-amber-500" />
            <span className="text-[11px] font-semibold text-amber-500 uppercase tracking-wider">
              Ending Soon
            </span>
            <span className="text-[10px] font-bold bg-amber-500/15 border border-amber-500/30 text-amber-500 rounded-full px-1.5 py-0.5">
              {liveDeals.length}
            </span>
          </div>

          {/* Preview pills — show up to 3 in the bar */}
          <div className="flex items-center gap-2 flex-1 overflow-hidden min-w-0">
            {liveDeals.slice(0, 3).map(deal => (
              <PreviewPill key={deal.id} deal={deal} />
            ))}
            {liveDeals.length > 3 && (
              <span className="text-[10px] text-muted whitespace-nowrap shrink-0">
                +{liveDeals.length - 3} more
              </span>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1 shrink-0 ml-auto">
            <button
              onClick={() => setExpanded(v => !v)}
              className="flex items-center gap-1 text-[11px] text-muted hover:text-primary transition-colors px-2 py-1 rounded-lg hover:bg-surface-hover"
            >
              {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              <span className="hidden sm:inline">{expanded ? 'Less' : 'View all'}</span>
            </button>
            <button
              onClick={() => setDismissed(true)}
              className="p-1 rounded-lg text-muted hover:text-primary transition-colors hover:bg-surface-hover"
              aria-label="Dismiss"
            >
              <X size={12} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Expanded panel ── */}
      {expanded && (
        <div className="border-t border-theme">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {liveDeals.map(deal => (
                <ExpandedRow key={deal.id} deal={deal} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Preview pill in the collapsed bar ──────────────────────────────────
function PreviewPill({ deal }: { deal: NormalizedDeal }) {
  const urgency = getUrgencyLevel(deal.endDate)
  return (
    <a
      href={deal.claimUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border',
        'text-[10px] font-medium whitespace-nowrap shrink-0',
        'transition-colors hover:opacity-80',
        urgency === 'danger'
          ? 'border-red-500/30 bg-red-500/8 text-red-400'
          : urgency === 'warning'
          ? 'border-amber-500/30 bg-amber-500/8 text-amber-500'
          : 'border-theme bg-surface text-secondary'
      )}
    >
      <PlatformBadge platform={deal.platform} showLabel={false} />
      <span className="max-w-[120px] truncate">{deal.title}</span>
      <CountdownTimer endDate={deal.endDate} dealType={deal.dealType} compact className="text-[9px] opacity-80" />
    </a>
  )
}

// ── Full row in the expanded panel ─────────────────────────────────────
function ExpandedRow({ deal }: { deal: NormalizedDeal }) {
  const urgency = getUrgencyLevel(deal.endDate)
  return (
    <a
      href={deal.claimUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'flex items-center gap-3 px-3 py-2 rounded-lg border',
        'transition-all duration-150 group',
        urgency === 'danger'
          ? 'border-red-500/20 hover:border-red-500/40 hover:bg-red-500/5'
          : urgency === 'warning'
          ? 'border-amber-500/20 hover:border-amber-500/40 hover:bg-amber-500/5'
          : 'border-theme hover:border-theme-hover hover:bg-surface-hover'
      )}
    >
      <PlatformBadge platform={deal.platform} showLabel={false} />

      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-primary truncate">{deal.title}</p>
        <div className="flex items-center gap-2 mt-0.5">
          {deal.originalPrice > 0 && (
            <span className="text-[10px] text-muted line-through">
              {formatPrice(deal.originalPrice)}
            </span>
          )}
          <span className="text-[10px] font-bold text-free">FREE</span>
        </div>
      </div>

      <CountdownTimer
        endDate={deal.endDate}
        dealType={deal.dealType}
        compact
        className="text-[10px] shrink-0"
      />

      <ExternalLink
        size={11}
        className="text-muted group-hover:text-primary transition-colors shrink-0"
      />
    </a>
  )
}
