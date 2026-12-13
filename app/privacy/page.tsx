import { createAnonServerClient } from '@/lib/supabase/server'
import LooseThread from '@/components/LooseThread'
import PageBar from '@/components/PageBar'
import SubFooter from '@/components/SubFooter'

export const metadata = {
  title: 'Privacy Policy — Grounded',
  description: 'The Grounded privacy policy and data practices.',
  alternates: { canonical: '/privacy' },
}

interface SitePage {
  slug: string
  title: string
  content: string
  updated_at: string
}

const FALLBACK: SitePage = {
  slug: 'privacy',
  title: 'Privacy Policy',
  content: 'Our full privacy policy is being updated. Please check back soon or contact us at hello@grounded.in.',
  updated_at: new Date().toISOString(),
}

async function getSitePage(slug: string): Promise<SitePage> {
  try {
    const supabase = createAnonServerClient()
    const { data, error } = await supabase
      .from('site_pages')
      .select('*')
      .eq('slug', slug)
      .single()

    if (error || !data) return FALLBACK
    return data as SitePage
  } catch {
    return FALLBACK
  }
}

export default async function PrivacyPage() {
  const page = await getSitePage('privacy')

  const updatedDate = new Date(page.updated_at).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <main className="min-h-screen overflow-x-clip bg-cream">
      <PageBar />

      {/* Header */}
      <section className="relative max-w-4xl mx-auto px-6 md:px-12 pt-20 pb-12">
        <p className="font-sans font-bold text-forest/75 text-xs tracking-[0.25em] uppercase mb-4">Legal</p>
        <h1 className="font-display text-forest text-5xl sm:text-7xl uppercase tracking-tighter leading-none mb-6">
          {page.title}
        </h1>
        <p className="font-sans text-forest/75 text-sm">Last updated: {updatedDate}</p>
        {/* In from the right, down to the end of the rule */}
        <LooseThread shape="drop" onLoad className="absolute right-12 bottom-0 hidden h-52 w-auto max-w-none origin-right -scale-x-100 xl:block" />
      </section>

      {/* Divider */}
      <div className="max-w-4xl mx-auto px-6 md:px-12">
        <div className="border-t border-forest/10" />
      </div>

      {/* Content */}
      <section className="max-w-4xl mx-auto px-6 md:px-12 py-16">
        <div className="max-w-2xl space-y-6">
          {page.content.split('\n').map((para, i) => {
            const trimmed = para.trim()
            if (!trimmed) return <div key={i} className="h-2" />
            // Treat lines starting with # as headings
            if (trimmed.startsWith('## ')) {
              return (
                <h2 key={i} className="font-display text-forest text-2xl uppercase tracking-tighter pt-4">
                  {trimmed.replace('## ', '')}
                </h2>
              )
            }
            if (trimmed.startsWith('# ')) {
              return (
                <h2 key={i} className="font-display text-forest text-3xl uppercase tracking-tighter pt-6">
                  {trimmed.replace('# ', '')}
                </h2>
              )
            }
            return (
              <p key={i} className="font-sans text-forest/70 text-base leading-relaxed">
                {trimmed}
              </p>
            )
          })}
        </div>
      </section>

      <SubFooter />
    </main>
  )
}
