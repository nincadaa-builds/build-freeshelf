'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Search, Heart, User, BarChart2 } from 'lucide-react'
import { SignInButton, UserButton, useUser } from '@clerk/nextjs'
import { cn } from '@/lib/utils'
import ThemeToggle from './ThemeToggle'

interface HeaderProps {
  onSearch?: (q: string) => void
  lastUpdated?: string
}

export default function Header({ onSearch, lastUpdated }: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false)

  // isLoaded=false means Clerk JS hasn't initialised yet (or failed to load)
  // isSignedIn=undefined until loaded
  let isLoaded = false
  let isSignedIn = false

  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const clerk = useUser()
    isLoaded   = clerk.isLoaded
    isSignedIn = !!clerk.isSignedIn
  } catch {
    // Clerk not available — render fallback
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-theme bg-surface/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0 group">
          <span className="font-display font-bold text-lg tracking-tight text-primary group-hover:text-accent transition-colors">
            FreeShelf
          </span>
          {lastUpdated && (
            <span className="hidden sm:inline-block text-[10px] text-muted border border-theme rounded-full px-2 py-0.5 ml-1">
              updated {lastUpdated}
            </span>
          )}
        </Link>

        {/* Desktop Search */}
        <div className="hidden md:flex flex-1 max-w-sm">
          <div className="relative w-full">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Search games…"
              onChange={(e) => onSearch?.(e.target.value)}
              className={cn(
                'w-full h-8 pl-9 pr-3 rounded-lg text-sm',
                'bg-[var(--bg)] border border-theme',
                'text-primary placeholder:text-muted',
                'focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/20',
                'transition-all duration-150'
              )}
            />
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">

          <button
            className="md:hidden p-1.5 rounded-lg border border-theme text-muted hover:text-primary transition-colors"
            onClick={() => setSearchOpen(v => !v)}
            aria-label="Search"
          >
            <Search size={15} />
          </button>

          <ThemeToggle />

          {/* Price search link */}
          <Link
            href="/search"
            className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium border border-theme text-muted hover:text-primary hover:border-[var(--accent)] transition-all"
          >
            <BarChart2 size={12} />
            Price Check
          </Link>

          {/* Auth area — always renders something */}
          {!isLoaded ? (
            // Clerk not loaded yet (or failed) — show a plain link fallback
            <Link
              href="/sign-in"
              className={cn(
                'h-8 px-3 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5',
                'bg-accent-muted border border-[var(--accent)] text-accent',
                'hover:opacity-80 transition-opacity'
              )}
            >
              <User size={13} />
              Sign in
            </Link>
          ) : isSignedIn ? (
            <>
              <Link
                href="/wishlist"
                className="p-1.5 rounded-lg border border-theme text-muted hover:text-primary transition-colors"
                aria-label="My Wishlist"
              >
                <Heart size={15} />
              </Link>
              <UserButton appearance={{ elements: { avatarBox: 'w-7 h-7' } }} />
            </>
          ) : (
            <SignInButton mode="modal">
              <button className={cn(
                'h-8 px-3 rounded-lg text-sm font-semibold',
                'bg-accent-muted border border-[var(--accent)] text-accent',
                'hover:opacity-80 transition-opacity'
              )}>
                Sign in
              </button>
            </SignInButton>
          )}
        </div>
      </div>

      {/* Mobile search bar */}
      {searchOpen && (
        <div className="md:hidden px-4 pb-3 border-t border-theme pt-3">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              autoFocus
              type="text"
              placeholder="Search games…"
              onChange={(e) => onSearch?.(e.target.value)}
              className={cn(
                'w-full h-9 pl-9 pr-3 rounded-lg text-sm',
                'bg-[var(--bg)] border border-theme',
                'text-primary placeholder:text-muted',
                'focus:outline-none focus:border-[var(--accent)]'
              )}
            />
          </div>
        </div>
      )}
    </header>
  )
}
