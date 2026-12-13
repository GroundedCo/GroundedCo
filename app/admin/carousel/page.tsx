'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { ArrowLeft, Plus, Star, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import ImageUpload from '@/components/admin/ImageUpload'
import {
  buttonClass, dangerClass, EmptyLoom, headingClass, inputClass, labelClass, LoadingRows, PageHead, panelClass,
  primaryClass, rugButtonClass, rugPrimaryClass,
} from '@/components/admin/ui'

interface CarouselRow {
  id: string
  name: string
  carousel_image: string
  studio_image: string
  ugc_image: string
  review_author: string
  review_rating: number
  review_text: string
  review_date: string
  sort_order: number
  is_visible: boolean
}

export default function AdminCarouselPage() {
  const [items, setItems] = useState<CarouselRow[]>([])
  const [editing, setEditing] = useState<CarouselRow | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchItems = async () => {
    const { data } = await supabase
      .from('carousel_products')
      .select('*')
      .order('sort_order', { ascending: true })
    setItems(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    let active = true

    const load = async () => {
      const { data } = await supabase
        .from('carousel_products')
        .select('*')
        .order('sort_order', { ascending: true })

      if (!active) return
      setItems(data ?? [])
      setLoading(false)
    }

    load()

    return () => {
      active = false
    }
  }, [supabase])

  const toggleVisibility = async (item: CarouselRow) => {
    await supabase.from('carousel_products').update({ is_visible: !item.is_visible }).eq('id', item.id)
    fetchItems()
  }

  const deleteItem = async (id: string) => {
    if (!confirm('Are you sure? This cannot be undone.')) return
    await supabase.from('carousel_products').delete().eq('id', id)
    fetchItems()
  }

  const saveItem = async (item: CarouselRow) => {
    const { id, ...rest } = item
    if (id) {
      await supabase.from('carousel_products').update(rest).eq('id', id)
    } else {
      await supabase.from('carousel_products').insert(rest)
    }
    setEditing(null)
    fetchItems()
  }

  const newItem = (): CarouselRow => ({
    id: '',
    name: '',
    carousel_image: '',
    studio_image: '',
    ugc_image: '',
    review_author: '',
    review_rating: 5,
    review_text: '',
    review_date: '',
    sort_order: items.length + 1,
    is_visible: true,
  })

  // ─── Edit view ─────────────────────────
  if (editing) {
    const set = (patch: Partial<CarouselRow>) => setEditing({ ...editing, ...patch })
    const photos = [
      { key: 'carousel_image', label: 'Home page photo' },
      { key: 'studio_image', label: 'Studio photo' },
      { key: 'ugc_image', label: 'Photo in their home, shown on Real Homes' },
    ] as const
    return (
      <>
        <PageHead
          section="carousel"
          title={editing.name || (editing.id ? 'Edit rug' : 'New rug')}
          actions={
            <button type="button" onClick={() => setEditing(null)} className={rugButtonClass}>
              <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
              Whole carousel
            </button>
          }
        >
          Three photos and the words that go with them.
        </PageHead>

        <div className="space-y-5">
          <section className={`${panelClass} p-5 sm:p-6`}>
            <h2 className={`${headingClass} mb-4`}>Photos</h2>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {photos.map((p) => (
                <div key={p.key}>
                  <p className={labelClass}>{p.label}</p>
                  <ImageUpload currentUrl={editing[p.key]} onUpload={(url) => set({ [p.key]: url })} folder="carousel" />
                </div>
              ))}
            </div>
          </section>

          <section className={`${panelClass} space-y-4 p-5 sm:p-6`}>
            <h2 className={headingClass}>Words</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Rug name" value={editing.name} onChange={(v) => set({ name: v })} />
              <Field label="Place in the carousel" value={String(editing.sort_order)} onChange={(v) => set({ sort_order: parseInt(v) || 0 })} />
              <Field label="Reviewer" value={editing.review_author} onChange={(v) => set({ review_author: v })} />
              <Field label="Review date" value={editing.review_date} onChange={(v) => set({ review_date: v })} placeholder="March 2025" />
              <label className="block">
                <span className={labelClass}>Stars, 1 to 5</span>
                <input
                  type="number" min={1} max={5}
                  value={editing.review_rating}
                  onChange={(e) => set({ review_rating: parseInt(e.target.value) || 5 })}
                  className={`${inputClass} tabular-nums`}
                />
              </label>
            </div>
            <label className="block">
              <span className={labelClass}>Review</span>
              <textarea value={editing.review_text} onChange={(e) => set({ review_text: e.target.value })} rows={4} className={`${inputClass} resize-y`} />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setEditing(null)} className={buttonClass}>Cancel</button>
              <button type="button" onClick={() => saveItem(editing)} className={primaryClass}>{editing.id ? 'Save changes' : 'Add to carousel'}</button>
            </div>
          </section>
        </div>
      </>
    )
  }

  // ─── List View ─────────────────────────
  return (
    <>
      <PageHead
        section="carousel"
        title="Carousel"
        actions={
          <button type="button" onClick={() => setEditing(newItem())} className={rugPrimaryClass}>
            <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
            Add rug
          </button>
        }
      >
        Rugs in real homes, in the order visitors see them on the home page and the Real Homes page.
      </PageHead>

      {loading ? (
        <LoadingRows label="Loading the carousel" />
      ) : items.length === 0 ? (
        <EmptyLoom title="Nothing in the carousel">Add a rug with its photos and it joins the home page gallery.</EmptyLoom>
      ) : (
        <ol className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
          {items.map((item) => (
            <li key={item.id} className={`${panelClass} flex flex-col overflow-hidden`}>
              <button type="button" onClick={() => setEditing(item)} aria-label={`Edit ${item.name}`} className="group relative block aspect-[3/2] overflow-hidden bg-forest/10 -outline-offset-4">
                {item.carousel_image && (
                  <Image
                    src={item.carousel_image}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1536px) 40vw, 28vw"
                    className={`object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] ${item.is_visible ? '' : 'opacity-45 grayscale'}`}
                  />
                )}
                <span className="yarn absolute left-3 top-3 flex size-11 items-center justify-center rounded-full bg-muted-earth font-display text-xl leading-none text-cream">{item.sort_order}</span>
                {!item.is_visible && <span className="absolute right-3 top-3 rounded-full bg-cream px-3 py-1 font-sans text-[13px] font-semibold text-forest">Hidden from the site</span>}
              </button>
              <div className="flex flex-1 flex-col p-4 font-sans text-forest sm:p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-lg font-semibold leading-snug">{item.name}</h2>
                  <p className="flex shrink-0 items-center gap-1 text-sm tabular-nums" aria-label={`${item.review_rating} out of 5 stars`}>
                    <Star className="size-4 fill-current" strokeWidth={1.5} aria-hidden="true" />
                    {item.review_rating}
                  </p>
                </div>
                {item.review_text && <p className="mt-1 line-clamp-2 text-[15px] leading-snug text-forest/80">{item.review_text}</p>}
                <div className="mt-auto flex gap-2 pt-4">
                  <button type="button" onClick={() => setEditing(item)} className={primaryClass}>Edit</button>
                  <button type="button" onClick={() => toggleVisibility(item)} className={buttonClass}>{item.is_visible ? 'Hide' : 'Show'}</button>
                  <button type="button" onClick={() => deleteItem(item.id)} aria-label={`Delete ${item.name}`} className={`${dangerClass} ml-auto !px-3`}>
                    <Trash2 className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  )
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={inputClass} />
    </label>
  )
}
