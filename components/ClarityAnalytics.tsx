'use client'

import Script from 'next/script'
import { usePathname } from 'next/navigation'

/**
 * Microsoft Clarity: heatmaps (click, scroll, attention), session recordings
 * and rage/dead-click insights. Free, no traffic limits.
 *
 * The project ID is public (it ships in every page), so it lives here;
 * NEXT_PUBLIC_CLARITY_PROJECT_ID overrides it, e.g. for a staging project.
 * Loads only in production builds, so local dev visits don't pollute the data,
 * and never on /admin, so staff sessions aren't recorded.
 * Clarity masks typed input (names, addresses, emails) by default.
 */
const PROJECT_ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || 'znhcoyzsqk'

export default function ClarityAnalytics() {
  const pathname = usePathname()

  if (!PROJECT_ID || process.env.NODE_ENV !== 'production') return null
  if (pathname?.startsWith('/admin')) return null

  return (
    <Script id="ms-clarity" strategy="afterInteractive">
      {`(function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
      })(window, document, "clarity", "script", ${JSON.stringify(PROJECT_ID)});`}
    </Script>
  )
}
