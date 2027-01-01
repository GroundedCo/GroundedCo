import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import PageBar from '@/components/PageBar'
import s from '@/components/partners/Partners.module.css'
import PartnersList from '@/components/partners/PartnersList'
import SubFooter from '@/components/SubFooter'
import { getPartners } from '@/lib/partners'
import { countOf } from '@/lib/partners-doc'
import { pageMetadata } from '@/lib/seo'

export const dynamic = 'force-dynamic' // partners come and go in admin

export async function generateMetadata(): Promise<Metadata> {
  if ((await getPartners()).length === 0) return { title: 'Page not found — Grounded' }
  return pageMetadata('Our Spatial Partners — Grounded', 'Architects, interior designers and spatial studios registered with Grounded: see their work and how to reach them.', '/partners')
}

export default async function PartnersPage() {
  const partners = await getPartners()
  if (partners.length === 0) notFound()

  return (
    <main className="min-h-screen overflow-x-clip bg-cream font-sans text-forest">
      <PageBar />
      <header className="mx-auto grid max-w-7xl gap-x-16 gap-y-3 px-6 pb-6 pt-6 md:px-12 md:pt-2 lg:grid-cols-[1fr_minmax(0,26rem)] lg:items-end lg:pb-8">
        <h1 className={`${s.titleMask} text-[clamp(2.125rem,4.6vw,4rem)] font-semibold leading-[1.08] tracking-tight`}><span className={s.title}>Our spatial partners</span></h1>
        <p className="text-[17px] leading-[1.6] text-pretty text-forest/80">
          {countOf(partners.length)} {partners.length > 1 && 'Choose one to see their work and how to reach them.'}
        </p>
      </header>
      <PartnersList partners={partners} />
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 px-6 py-14 md:flex-row md:items-center md:px-12">
        <p className="text-[17px] leading-[1.6]">Partners see one of one rugs early and commission custom sizes and palettes.</p>
        <Link href="/spatial-partners#register" className="inline-flex min-h-13 items-center whitespace-nowrap rounded-full bg-forest px-7 font-semibold text-cream transition-colors duration-300 hover:bg-sage hover:text-forest">
          Register your practice
        </Link>
      </div>
      <SubFooter />
    </main>
  )
}
