import type { Metadata, Viewport } from 'next'
import { Anton, Heebo, Hind_Siliguri, Geist } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/Providers'
import { cn } from "@/lib/utils";
import { pageMetadata } from '@/lib/seo'
import ClarityAnalytics from '@/components/ClarityAnalytics'
import ScrollMemory from '@/components/ScrollMemory'

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const anton = Anton({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-anton',
  display: 'swap',
})

const heebo = Heebo({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  variable: '--font-heebo',
  display: 'swap',
})

const hindSiliguri = Hind_Siliguri({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-hind-siliguri',
  display: 'swap',
})

const SITE_TITLE = 'Grounded — Handcrafted Rugs Rooted in Tradition'
const SITE_DESCRIPTION =
  'Handcrafted rugs and carpets woven by master artisans across India. Natural fibres, time-honoured techniques, and designs that ground your home in warmth and character.'

export const metadata: Metadata = {
  // Share previews need absolute URLs; pages override title/description via pageMetadata()
  metadataBase: new URL('https://thegrounded.co.in'),
  ...pageMetadata(SITE_TITLE, SITE_DESCRIPTION),
}

export const viewport: Viewport = {
  themeColor: '#01472e',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={cn(anton.variable, heebo.variable, hindSiliguri.variable, "font-sans", geist.variable)} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Providers>
          {children}
          {/* Noise texture overlay — real element so pointer-events: none actually works on mobile */}
          <div className="noise-overlay" aria-hidden="true" />
        </Providers>
        <ClarityAnalytics />
        <ScrollMemory />
      </body>
    </html>
  )
}
