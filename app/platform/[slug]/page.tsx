import { notFound } from 'next/navigation'
import { getCachedDeals } from '@/lib/kv'
import { PLATFORMS } from '@/constants/platforms'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import DealGrid from '@/components/deals/DealGrid'
import type { Platform, NormalizedDeal } from '@/types'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { fetchEpicDeals } from '@/lib/fetchers/epic'
import { fetchGOGDeals } from '@/lib/fetchers/gog'
import { fetchITADDeals } from '@/lib/fetchers/itad'
import { mergeAndNormalizeDeals } from '@/lib/fetchers/normalize'
import type { Metadata } from 'next'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://freeshelf.app'

interface Props { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return Object.keys(PLATFORMS).map(slug => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const meta = PLATFORMS[slug as Platform]
  if (!meta) return {}
  return {
    title: meta.label,
    description: `Free games currently available on ${meta.label}. Updated hourly.`,
    openGraph: {
      title: meta.label,
      description: `See all free games on ${meta.label} right now.`,
      images: [{ url: `${SITE_URL}/api/og?platform=${slug}`, width: 1200, height: 630 }],
    },
  }
}

export default async function PlatformPage({ params }: Props) {
  const { slug } = await params
  const platform = slug as Platform
  if (!PLATFORMS[platform]) notFound()
  const meta = PLATFORMS[platform]

  let allDeals: NormalizedDeal[] = []
  try {
    const cached = await getCachedDeals()
    if (cached && cached.length > 0) {
      allDeals = cached
    } else {
      const [epic, gog, itad] = await Promise.allSettled([
        fetchEpicDeals(), fetchGOGDeals(), fetchITADDeals(false),
      ])
      allDeals = mergeAndNormalizeDeals([
        epic.status  === 'fulfilled' ? epic.value  : [],
        gog.status   === 'fulfilled' ? gog.value   : [],
        itad.status  === 'fulfilled' ? itad.value  : [],
      ])
    }
  } catch { allDeals = [] }

  const now = new Date()
  const deals = allDeals
    .filter(d => d.platform === platform && (!d.endDate || new Date(d.endDate) > now))

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-primary transition-colors mb-6">
          <ChevronLeft size={14} /> All Platforms
        </Link>
        <div className="mb-8">
          <h1 className="font-display font-bold text-3xl text-primary">{meta.label}</h1>
          <p className="text-muted text-sm mt-1">
            {deals.length > 0
              ? `${deals.length} free game${deals.length !== 1 ? 's' : ''} available now`
              : 'No free games available on this platform right now'}
          </p>
        </div>
        <DealGrid deals={deals} />
      </main>
      <Footer />
    </div>
  )
}
