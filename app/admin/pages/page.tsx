'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Check, Pencil } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { headingClass, hintClass, inputClass, labelClass, Notice, PageHead, panelClass, primaryClass, rugButtonClass, Tabs } from '@/components/admin/ui'

type Tab = 'contact' | 'about' | 'founders' | 'vanya' | 'privacy' | 'shipping'

interface ContactSettings {
  id?: string
  brand_name: string
  tagline: string
  email: string
  whatsapp: string
  location: string
  story_text: string
}

interface SitePage {
  slug: string
  title: string
  content: string
}

const CONTACT_DEFAULTS: ContactSettings = {
  brand_name: '',
  tagline: '',
  email: '',
  whatsapp: '',
  location: '',
  story_text: '',
}

const PAGE_DEFAULTS: SitePage = { slug: '', title: '', content: '' }

const TABS = [
  { key: 'contact', label: 'Contact' },
  { key: 'about', label: 'About' },
  { key: 'founders', label: 'Founders' },
  { key: 'vanya', label: 'Vanya' },
  { key: 'privacy', label: 'Privacy' },
  { key: 'shipping', label: 'Shipping' },
] as const satisfies { key: Tab; label: string }[]

const CONTACT_FIELDS: { key: keyof ContactSettings; label: string }[] = [
  { key: 'brand_name', label: 'Brand name' },
  { key: 'tagline', label: 'Tagline' },
  { key: 'email', label: 'Email' },
  { key: 'whatsapp', label: 'WhatsApp number' },
  { key: 'location', label: 'Location' },
]

export default function AdminPagesPage() {
  const supabase = createClient()
  const [tab, setTab] = useState<Tab>('contact')
  const [contact, setContact] = useState<ContactSettings>(CONTACT_DEFAULTS)
  const [privacy, setPrivacy] = useState<SitePage>({ ...PAGE_DEFAULTS, slug: 'privacy', title: 'Privacy Policy' })
  const [shipping, setShipping] = useState<SitePage>({ ...PAGE_DEFAULTS, slug: 'shipping', title: 'Shipping & Delivery' })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    supabase.from('contact_settings').select('*').limit(1).single()
      .then(({ data }) => {
        if (!active || !data) return
        setContact({
          id: data.id,
          brand_name: data.brand_name ?? '',
          tagline: data.tagline ?? '',
          email: data.email ?? '',
          whatsapp: data.whatsapp ?? '',
          location: data.location ?? '',
          story_text: data.story_text ?? '',
        })
      })

    supabase.from('site_pages').select('*').in('slug', ['privacy', 'shipping'])
      .then(({ data }) => {
        if (!active || !data) return
        const p = data.find((r) => r.slug === 'privacy')
        const s = data.find((r) => r.slug === 'shipping')
        if (p) setPrivacy({ slug: p.slug, title: p.title, content: p.content ?? '' })
        if (s) setShipping({ slug: s.slug, title: s.title, content: s.content ?? '' })
      })

    return () => { active = false }
  }, [supabase])

  const saveContact = async () => {
    setSaving(true)
    setError('')
    // contact_settings is a single-row table: update the loaded row by its
    // primary key, or create it if none exists yet.
    const { id, ...fields } = contact
    const { data, error } = id
      ? await supabase.from('contact_settings').update(fields).eq('id', id).select().single()
      : await supabase.from('contact_settings').insert(fields).select().single()
    setSaving(false)
    if (error) {
      setError(error.message)
      return
    }
    if (data) setContact((c) => ({ ...c, id: data.id }))
    flash()
  }

  const savePage = async (page: SitePage) => {
    setSaving(true)
    setError('')
    const { error } = await supabase
      .from('site_pages')
      .upsert({ ...page, updated_at: new Date().toISOString() }, { onConflict: 'slug' })
    setSaving(false)
    if (error) {
      setError(error.message)
      return
    }
    flash()
  }

  const flash = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <>
      <PageHead section="pages" title="Pages" actions={
        <Link href={`/${tab}`} target="_blank" className={`${rugButtonClass} hover:border-forest hover:bg-forest hover:text-cream`}>
          See the page
          <ArrowUpRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      }>
        The words on your Contact, About, Founders, Vanya, Privacy and Shipping pages.
      </PageHead>

      <div className="max-w-4xl space-y-5">
        <Tabs label="Pages" tabs={TABS} value={tab} onChange={setTab} />
        <Notice>{error}</Notice>

        <div className={`${panelClass} p-5 sm:p-7`}>
          {tab === 'contact' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {CONTACT_FIELDS.map(({ key, label }) => (
                  <label key={key} className="block">
                    <span className={labelClass}>{label}</span>
                    <input type="text" value={contact[key]} onChange={(e) => setContact({ ...contact, [key]: e.target.value })} className={inputClass} />
                  </label>
                ))}
              </div>
              <label className="block">
                <span className={labelClass}>Our story</span>
                <textarea rows={7} value={contact.story_text} onChange={(e) => setContact({ ...contact, story_text: e.target.value })} className={`${inputClass} resize-y leading-relaxed`} />
              </label>
              <SaveButton onClick={saveContact} saving={saving} saved={saved} />
            </div>
          )}

          {tab === 'about' && (
            <div className="font-sans text-forest">
              <h2 className={headingClass}>Edit it on the page itself</h2>
              <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed">
                The editor shows your About page as visitors see it. Click any words to change them, choose which phrases
                light up as the thread moves, and swap each photo. The design stays in place whatever you type.
              </p>
              <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed">Visitors see nothing until you press Save.</p>
              <Link href="/admin/pages/about" className={`${primaryClass} mt-5`}>
                <Pencil className="size-4" strokeWidth={1.75} aria-hidden="true" />
                Open the About editor
              </Link>
            </div>
          )}

          {tab === 'founders' && (
            <div className="font-sans text-forest">
              <h2 className={headingClass}>Edit it on the page itself</h2>
              <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed">
                The editor shows the founders page as visitors see it. Click any words to change or resize them, add each photo,
                then click the face so it stays in view, and zoom or resize as you like.
              </p>
              <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed">
                Visitors see the page, and its link in the footer, only once both founders have a photo and a testimonial and it is set to show.
              </p>
              <Link href="/admin/pages/founders" className={`${primaryClass} mt-5`}>
                <Pencil className="size-4" strokeWidth={1.75} aria-hidden="true" />
                Open the Founders editor
              </Link>
            </div>
          )}

          {tab === 'vanya' && (
            <div className="font-sans text-forest">
              <h2 className={headingClass}>Edit it on the page itself</h2>
              <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed">
                The editor shows the Vanya page as visitors see it. Click any words to change or resize them. Change or remove
                each photo, and add, move or remove materials, details, photos and videos.
              </p>
              <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed">Visitors see nothing until you press Save. Anything left empty stays off the page.</p>
              <Link href="/admin/pages/vanya" className={`${primaryClass} mt-5`}>
                <Pencil className="size-4" strokeWidth={1.75} aria-hidden="true" />
                Open the Vanya editor
              </Link>
            </div>
          )}

          {tab === 'privacy' && (
            <PageEditor page={privacy} onChange={setPrivacy} saving={saving} saved={saved} onSave={() => savePage(privacy)} />
          )}

          {tab === 'shipping' && (
            <PageEditor page={shipping} onChange={setShipping} saving={saving} saved={saved} onSave={() => savePage(shipping)} />
          )}
        </div>
      </div>
    </>
  )
}

function PageEditor({
  page,
  onChange,
  saving,
  saved,
  onSave,
  hint = 'Use # or ## for headings. Leave blank lines between paragraphs.',
}: {
  page: SitePage
  onChange: (p: SitePage) => void
  saving: boolean
  saved: boolean
  onSave: () => void
  hint?: string
}) {
  return (
    <div className="space-y-5">
      <label className="block">
        <span className={labelClass}>Page title</span>
        <input type="text" value={page.title} onChange={(e) => onChange({ ...page, title: e.target.value })} className={inputClass} />
      </label>
      <div>
        <label htmlFor="page-content" className={labelClass}>Words</label>
        <p className={`${hintClass} mb-2 max-w-[65ch]`}>{hint}</p>
        <textarea
          id="page-content"
          rows={18}
          value={page.content}
          onChange={(e) => onChange({ ...page, content: e.target.value })}
          className={`${inputClass} resize-y leading-relaxed`}
        />
      </div>
      <SaveButton onClick={onSave} saving={saving} saved={saved} />
    </div>
  )
}

function SaveButton({ onClick, saving, saved }: { onClick: () => void; saving: boolean; saved: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={saving} className={primaryClass}>
      {saved && <Check className="size-4" strokeWidth={2} aria-hidden="true" />}
      {saving ? 'Saving…' : saved ? 'Saved' : 'Save changes'}
    </button>
  )
}
