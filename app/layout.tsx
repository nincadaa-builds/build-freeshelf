import type { Metadata } from 'next'
import { ClerkProvider } from '@clerk/nextjs'
import { ThemeProvider } from 'next-themes'
import './globals.css'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://freeshelf.app'
const OG_IMAGE = `${SITE_URL}/api/og`

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default:  'FreeShelf',
    template: '%s | FreeShelf',
  },
  description: 'Never miss a free game. Tracks Epic, GOG, Steam, Prime Gaming and more. Updated hourly.',
  keywords: [
    'free games', 'free pc games', 'epic free games', 'gog giveaway',
    'prime gaming free games', 'steam free games', 'game deals',
    'free games this week', 'humble bundle free', 'itch.io free games',
  ],
  authors:  [{ name: 'FreeShelf' }],
  creator:  'FreeShelf',
  icons: {
    icon: [
      { url: '/favicon.ico',       sizes: 'any' },
      { url: '/favicon.svg',       type:  'image/svg+xml' },
      { url: '/favicon-96x96.png', type:  'image/png', sizes: '96x96' },
    ],
    apple:    [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
    shortcut: [{ url: '/favicon.ico' }],
  },
  manifest: '/site.webmanifest',
  openGraph: {
    type:        'website',
    siteName:    'FreeShelf',
    title:       'FreeShelf — Free Games Right Now',
    description: 'Never miss a free game. Updated hourly across Epic, GOG, Steam, Prime Gaming and more.',
    url:         SITE_URL,
    images: [{
      url:    OG_IMAGE,
      width:  1200,
      height: 630,
      alt:    'FreeShelf — Free Games Right Now',
    }],
  },
  twitter: {
    card:        'summary_large_image',
    title:       'FreeShelf — Free Games Right Now',
    description: 'Never miss a free game. Updated hourly.',
    images:      [OG_IMAGE],
  },
  robots: {
    index:             true,
    follow:            true,
    googleBot: {
      index:               true,
      follow:              true,
      'max-image-preview': 'large',
      'max-snippet':       -1,
    },
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <body suppressHydrationWarning>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem={false}
            themes={['dark', 'light']}
          >
            {children}
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  )
}
