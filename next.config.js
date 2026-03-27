/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Allow SVG from placehold.co (used as fallback only)
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      // Epic Games — their API returns images from these CDNs
      { protocol: 'https', hostname: 'cdn1.epicgames.com' },
      { protocol: 'https', hostname: 'cdn2.unrealengine.com' },
      { protocol: 'https', hostname: 'store-images.s-microsoft.com' },
      // Steam
      { protocol: 'https', hostname: 'cdn.akamai.steamstatic.com' },
      { protocol: 'https', hostname: 'cdn.cloudflare.steamstatic.com' },
      { protocol: 'https', hostname: 'shared.akamai.steamstatic.com' },
      // GOG
      { protocol: 'https', hostname: 'images.gog-statics.com' },
      { protocol: 'https', hostname: 'items.gog-statics.com' },
      { protocol: 'https', hostname: 'images2.gog-statics.com' },
      // itch.io
      { protocol: 'https', hostname: 'img.itch.zone' },
      { protocol: 'https', hostname: 'static.itch.io' },
      // Prime / Amazon
      { protocol: 'https', hostname: 'images-na.ssl-images-amazon.com' },
      { protocol: 'https', hostname: 'gaming.amazon.com' },
      // ITAD / other stores
      { protocol: 'https', hostname: 'images.igdb.com' },
      { protocol: 'https', hostname: 'cdn.fanatical.com' },
      { protocol: 'https', hostname: 'assets.isthereanydeal.com' },
      // Fallback placeholder
      { protocol: 'https', hostname: 'placehold.co' },
    ],
  },
}

module.exports = nextConfig
