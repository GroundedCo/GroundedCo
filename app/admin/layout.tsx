export const dynamic = 'force-dynamic'

import type { Metadata } from 'next'
import AdminLayoutClient from './AdminLayoutClient'

// Staff pages stay out of search results
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminLayoutClient>{children}</AdminLayoutClient>
}
