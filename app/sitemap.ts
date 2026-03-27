import { MetadataRoute } from 'next'
import { PLATFORMS } from '@/constants/platforms'
import { GENRES } from '@/constants/genres'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://freeshelf.app'

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()

  const staticPages: MetadataRoute.Sitemap = [
    {
      url:              SITE_URL,
      lastModified:     now,
      changeFrequency:  'hourly',
      priority:         1,
    },
    {
      url:              `${SITE_URL}/search`,
      lastModified:     now,
      changeFrequency:  'weekly',
      priority:         0.8,
    },
    {
      url:              `${SITE_URL}/wishlist`,
      lastModified:     now,
      changeFrequency:  'weekly',
      priority:         0.6,
    },
  ]

  const platformPages: MetadataRoute.Sitemap = Object.keys(PLATFORMS).map(slug => ({
    url:             `${SITE_URL}/platform/${slug}`,
    lastModified:    now,
    changeFrequency: 'hourly' as const,
    priority:        0.7,
  }))

  const genrePages: MetadataRoute.Sitemap = Object.keys(GENRES).map(slug => ({
    url:             `${SITE_URL}/genre/${slug}`,
    lastModified:    now,
    changeFrequency: 'daily' as const,
    priority:        0.6,
  }))

  return [...staticPages, ...platformPages, ...genrePages]
}
