'use client'

import { useState, useRef, useEffect } from 'react'
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { PLATFORMS } from '@/constants/platforms'
import { GENRE_LIST } from '@/constants/genres'
import type { FilterState, Platform, Genre, DealType, SortOption } from '@/types'

const DEAL_TYPES: { value: DealType; label: string }[] = [
  { value: 'timed-free',     label: 'Timed'     },
  { value: 'free-weekend',   label: 'Weekend'   },
  { value: 'permanent-free', label: 'Permanent' },
]

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'expiry',  label: 'Expiring Soon' },
  { value: 'value',   label: 'Highest Value' },
  { value: 'newest',  label: 'Just Added'    },
  { value: 'rating',  label: 'Best Rated'    },
]

interface FilterBarProps {
  filters:    FilterState
  onChange:   (filters: FilterState) => void
  totalCount: number
}

export default function FilterBar({ filters, onChange, totalCount }: FilterBarProps) {
  const [showGenre, setShowGenre] = useState(false)
  const [showSort,  setShowSort]  = useState(false)
  const genreRef = useRef<HTMLDivElement>(null)
  const sortRef  = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (genreRef.current && !genreRef.current.contains(e.target as Node)) setShowGenre(false)
      if (sortRef.current  && !sortRef.current.contains(e.target as Node))  setShowSort(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  function togglePlatform(p: Platform) {
    const next = filters.platforms.includes(p)
      ? filters.platforms.filter(x => x !== p)
      : [...filters.platforms, p]
    onChange({ ...filters, platforms: next })
  }

  function toggleType(t: DealType) {
    const next = filters.dealTypes.includes(t)
      ? filters.dealTypes.filter(x => x !== t)
      : [...filters.dealTypes, t]
    onChange({ ...filters, dealTypes: next })
  }

  function toggleGenre(g: Genre) {
    const next = filters.genres.includes(g)
      ? filters.genres.filter(x => x !== g)
      : [...filters.genres, g]
    onChange({ ...filters, genres: next })
  }

  function clearAll() {
    onChange({ ...filters, platforms: [], genres: [], dealTypes: [] })
  }

  const hasActiveFilters =
    filters.platforms.length > 0 ||
    filters.genres.length    > 0 ||
    filters.dealTypes.length > 0

  const currentSort = SORT_OPTIONS.find(o => o.value === filters.sort)?.label ?? 'Sort'

  // Only trusted platforms in the filter bar — resellers have showInFilter: false
  const filterablePlatforms = (Object.entries(PLATFORMS) as [Platform, typeof PLATFORMS[Platform]][])
    .filter(([key, meta]) => key !== 'other' && meta.showInFilter === true)

  return (
    <div
      className="border-b border-theme"
      style={{ backgroundColor: 'var(--surface)', position: 'relative', zIndex: 40 }}
    >
      {/* ROW 1 — Trusted platform tabs only */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center gap-1 pt-2 overflow-x-auto scrollbar-hide" style={{ msOverflowStyle: 'none' }}>
          <button
            onClick={() => onChange({ ...filters, platforms: [] })}
            className={cn(
              'px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all duration-150 whitespace-nowrap',
              filters.platforms.length === 0
                ? 'border-[var(--accent)] text-accent'
                : 'border-transparent text-muted hover:text-primary'
            )}
          >
            All Platforms
          </button>

          {filterablePlatforms.map(([key, meta]) => {
            const isActive = filters.platforms.includes(key)
            return (
              <button
                key={key}
                onClick={() => togglePlatform(key)}
                className={cn(
                  'px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all duration-150 whitespace-nowrap',
                  isActive
                    ? 'border-[var(--accent)] text-primary'
                    : 'border-transparent text-muted hover:text-primary hover:border-[var(--border-hover)]'
                )}
                style={isActive ? { borderColor: meta.color, color: meta.color } : {}}
              >
                {meta.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* ROW 2 — Type pills + Genre + Sort */}
      <div className="border-t border-theme" style={{ backgroundColor: 'var(--bg)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide flex-shrink-0 max-w-[60%] sm:max-w-none" style={{ msOverflowStyle: 'none' }}>
            <span className="text-[10px] font-semibold text-muted uppercase tracking-widest mr-1 whitespace-nowrap shrink-0">TYPE</span>
            {DEAL_TYPES.map(t => (
              <button
                key={t.value}
                onClick={() => toggleType(t.value)}
                className={cn(
                  'px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all duration-150 whitespace-nowrap shrink-0',
                  filters.dealTypes.includes(t.value)
                    ? 'border-[var(--accent)] bg-accent-muted text-accent'
                    : 'border-theme bg-surface text-muted hover:text-primary hover:border-theme-hover'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1" />

          {hasActiveFilters && (
            <button onClick={clearAll} className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-primary transition-colors shrink-0">
              <X size={11} />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}

          {/* Genre dropdown */}
          <div className="relative shrink-0" ref={genreRef}>
            <button
              onClick={() => { setShowGenre(v => !v); setShowSort(false) }}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium border transition-all duration-150',
                showGenre || filters.genres.length > 0
                  ? 'border-[var(--accent)] bg-accent-muted text-accent'
                  : 'border-theme bg-surface text-muted hover:text-primary hover:border-theme-hover'
              )}
            >
              Genre
              {filters.genres.length > 0 && (
                <span className="w-4 h-4 rounded-full text-white text-[9px] font-bold flex items-center justify-center" style={{ backgroundColor: 'var(--accent)' }}>
                  {filters.genres.length}
                </span>
              )}
              <ChevronDown size={11} className={cn('transition-transform duration-200', showGenre && 'rotate-180')} />
            </button>

            {showGenre && (
              <div className="absolute top-full right-0 mt-2 z-[100] w-72 rounded-xl border border-theme shadow-2xl p-4" style={{ backgroundColor: 'var(--surface-elevated, var(--surface))' }}>
                <p className="text-[10px] font-semibold text-muted uppercase tracking-widest mb-3">Filter by Genre</p>
                <div className="flex flex-wrap gap-2">
                  {GENRE_LIST.filter(g => g.value !== 'other').map(g => (
                    <button
                      key={g.value}
                      onClick={() => toggleGenre(g.value)}
                      className={cn(
                        'px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all duration-150',
                        filters.genres.includes(g.value)
                          ? 'border-[var(--accent)] bg-accent-muted text-accent'
                          : 'border-theme text-muted hover:text-primary hover:border-theme-hover'
                      )}
                      style={{ backgroundColor: filters.genres.includes(g.value) ? undefined : 'var(--bg)' }}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
                {filters.genres.length > 0 && (
                  <button onClick={() => onChange({ ...filters, genres: [] })} className="mt-3 text-[11px] text-muted hover:text-primary transition-colors">
                    Clear genres
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Sort dropdown */}
          <div className="relative shrink-0" ref={sortRef}>
            <button
              onClick={() => { setShowSort(v => !v); setShowGenre(false) }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium border border-theme bg-surface text-muted hover:text-primary hover:border-theme-hover transition-all duration-150"
            >
              <SlidersHorizontal size={11} />
              <span className="hidden sm:inline">{currentSort}</span>
              <ChevronDown size={11} className={cn('transition-transform duration-200', showSort && 'rotate-180')} />
            </button>

            {showSort && (
              <div className="absolute top-full right-0 mt-2 z-[100] w-44 rounded-xl border border-theme shadow-2xl overflow-hidden" style={{ backgroundColor: 'var(--surface-elevated, var(--surface))' }}>
                {SORT_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => { onChange({ ...filters, sort: opt.value }); setShowSort(false) }}
                    className={cn(
                      'w-full text-left px-4 py-2.5 text-[11px] font-medium transition-colors',
                      filters.sort === opt.value ? 'text-accent bg-accent-muted' : 'text-secondary hover:text-primary hover:bg-surface-hover'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <span className="text-[11px] text-muted shrink-0 pl-2 border-l border-theme hidden sm:block">
            <span className="font-semibold text-primary">{totalCount}</span> deals
          </span>
        </div>
      </div>
    </div>
  )
}
