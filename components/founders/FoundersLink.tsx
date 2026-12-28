import type { ReactNode } from 'react'

import { getFounders } from '@/lib/founders'

/** A way to the founders, there only while visitors can see their page. */
export default async function FoundersLink({ className, children }: { className: string; children: ReactNode }) {
  return (await getFounders()) ? <a href="/founders" className={className}>{children}</a> : null
}
