import type { Metadata, Viewport } from 'next'
import { Anton, Heebo, Hind_Siliguri, Geist } from 'next/font/google'
import './globals.css'
import { cn } from "@/lib/utils";
import { pageMetadata, SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from '@/lib/seo'
import ClarityAnalytics from '@/components/ClarityAnalytics'
import ScrollMemory from '@/components/ScrollMemory'
import Snowfall from '@/components/Snowfall'
import Weather from '@/components/Weather'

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

export const metadata: Metadata = {
  // Share previews need absolute URLs; pages override title/description via pageMetadata()
  metadataBase: new URL(SITE_URL),
  ...pageMetadata(SITE_TITLE, SITE_DESCRIPTION),
}

export const viewport: Viewport = {
  themeColor: '#01472e',
  // Draw behind the phone's gesture bar, so no strip of page colour is left under it
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={cn(anton.variable, heebo.variable, hindSiliguri.variable, "font-sans", geist.variable)} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body suppressHydrationWarning>
        {children}
        {/* Noise texture overlay — real element so pointer-events: none actually works on mobile */}
        <div className="noise-overlay" aria-hidden="true" />
        <ClarityAnalytics />
        <ScrollMemory />
        <Snowfall />
        <Weather />
      </body>
    </html>
  )
}
