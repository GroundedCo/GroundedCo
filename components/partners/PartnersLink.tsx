import Link from 'next/link'
import type { ReactNode } from 'react'

import { getPartners } from '@/lib/partners'

/** A way to the partners page, there only while it has someone on it. */
export default async function PartnersLink({ className, children }: { className: string; children: ReactNode }) {
  return (await getPartners()).length > 0 ? <Link href="/partners" className={className}>{children}</Link> : null
}
