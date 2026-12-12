import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  // Dev only: lets a phone on the local Wi-Fi or Tailscale use the dev server (ignored in production).
  allowedDevOrigins: ['192.168.0.104', '100.91.89.25'],
  // One address for search engines: www goes to the plain domain. /api is left out so
  // that a www page already open can still send its form or confirm its payment.
  async redirects() {
    return [
      {
        source: '/:path((?!api/).*)',
        has: [{ type: 'host', value: 'www.thegrounded.co.in' }],
        destination: 'https://thegrounded.co.in/:path*',
        permanent: true,
      },
    ]
  },
  // Pages that work as usual but should never be listed in search
  async headers() {
    return ['/admin/:path*', '/order-confirmation', '/enter-the-quiet'].map((source) => ({
      source,
      headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
    }))
  },
  images: {
    minimumCacheTTL: 86400, // cache optimised images for 24h (default 60s)
    qualities: [75, 90], // 90 for the full-bleed hero; 75 stays the default elsewhere
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'grounded-api.app.vazhemadom.com',
      },
    ],
  },
}

export default nextConfig
