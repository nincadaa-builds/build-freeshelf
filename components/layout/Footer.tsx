import Link from 'next/link'
import { PLATFORMS } from '@/constants/platforms'

export default function Footer() {
  return (
    <footer className="border-t border-theme mt-10 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-10">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="font-display font-bold text-lg text-primary">FreeShelf</span>
            </div>
            <p className="text-sm text-muted leading-relaxed">
              Never miss a free game again. Updated hourly.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">Platforms</h4>
            <ul className="space-y-2">
              {(['epic', 'gog', 'steam', 'prime'] as const).map((p) => (
                <li key={p}>
                  <Link
                    href={`/platform/${p}`}
                    className="text-sm text-secondary hover:text-primary transition-colors"
                  >
                    {PLATFORMS[p].label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">Genres</h4>
            <ul className="space-y-2">
              {(['action', 'rpg', 'adventure', 'strategy'] as const).map((g) => (
                <li key={g}>
                  <Link
                    href={`/genre/${g}`}
                    className="text-sm text-secondary hover:text-primary transition-colors capitalize"
                  >
                    {g}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">Account</h4>
            <ul className="space-y-2">
              {[
                { href: '/wishlist', label: 'My Wishlist' },
                { href: '/search',   label: 'Price Check'   },
                { href: '/sign-in',  label: 'Sign In'       },
                { href: '/sign-up',  label: 'Create Account'},
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-secondary hover:text-primary transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-theme pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted">
            FreeShelf aggregates publicly available promotions. Not affiliated with any platform.
          </p>
          <p className="text-xs text-muted">
            Built by{' '}
            <a
              href="https://lonemagma.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors"
            >
              DevLone
            </a>
            {' · '}
            <a
              href="https://www.instagram.com/lonemagma"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors"
            >
              @lonemagma
            </a>
            {' · A '}
            <a
              href="https://pacify.site"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors"
            >
              Pacify
            </a>
            {' project'}
          </p>
        </div>
      </div>
    </footer>
  )
}
