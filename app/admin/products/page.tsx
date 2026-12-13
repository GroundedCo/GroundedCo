'use client'

import { useState, useEffect, useCallback, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Copy, Eye, EyeOff, Minus, Plus, Trash2, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import ImageUpload from '@/components/admin/ImageUpload'
import {
  buttonClass, dangerClass, Drawer, EmptyLoom, headingClass, hintClass, inputClass, labelClass, LoadingRows, PageHead, panelClass,
  Part, primaryClass, rugButtonClass, rugPrimaryClass, StatusTag, type Tone,
} from '@/components/admin/ui'

interface ProductRow {
  id: string
  name: string
  subtitle: string
  price: number
  image: string
  photos: string[]
  badge: string
  description: string
  material: string
  dimensions: string
  weight: string
  origin: string
  technique: string
  pile_height: string
  care_instructions: string[]
  features: string[]
  delivery_estimate: string
  delivery_shipping: string
  delivery_return: string
  stock_count: number
  low_stock_threshold: number
  is_visible: boolean
  sort_order: number
  is_one_of_one?: boolean
  show_price?: boolean
  show_stock?: boolean
}

interface StockEntry {
  id: string
  product_id: string
  admin_email: string
  change_type: 'restock' | 'adjustment' | 'damage' | 'return' | 'sale'
  delta: number
  new_total: number
  notes: string
  created_at: string
}

const CHANGE_TYPES = {
  restock:    { label: 'Restock' },
  adjustment: { label: 'Adjustment' },
  damage:     { label: 'Damage' },
  return:     { label: 'Return' },
  sale:       { label: 'Sale' },
}

// ─── Stock and its history ───────────────────────────────────────────────────
function StockDrawer({
  product,
  onClose,
  onUpdated,
}: {
  product: ProductRow
  onClose: () => void
  onUpdated: () => void
}) {
  const supabase = createClient()
  const [entries, setEntries] = useState<StockEntry[]>([])
  const [loadingEntries, setLoadingEntries] = useState(true)
  const [saving, setSaving] = useState(false)

  // form state
  const [changeType, setChangeType] = useState<StockEntry['change_type']>('restock')
  const [direction, setDirection] = useState<'add' | 'remove'>('add')
  const [delta, setDelta] = useState(1)
  const [notes, setNotes] = useState('')

  // auto-set sensible direction when type changes
  const handleTypeChange = (t: StockEntry['change_type']) => {
    setChangeType(t)
    if (t === 'damage' || t === 'sale') setDirection('remove')
    else if (t === 'restock' || t === 'return') setDirection('add')
    // adjustment keeps current direction
  }

  // Stock shown in this drawer; updated locally after a save.
  const [stock, setStock] = useState(product.stock_count)

  const loadEntries = useCallback(async () => {
    const { data } = await supabase
      .from('stock_entries')
      .select('*')
      .eq('product_id', product.id)
      .order('created_at', { ascending: false })
      .limit(50)
    return (data as StockEntry[]) ?? []
  }, [supabase, product.id])

  const fetchEntries = useCallback(async () => {
    setEntries(await loadEntries())
    setLoadingEntries(false)
  }, [loadEntries])

  useEffect(() => {
    let active = true
    loadEntries().then(data => {
      if (!active) return
      setEntries(data)
      setLoadingEntries(false)
    })
    return () => { active = false }
  }, [loadEntries])

  const handleSave = async () => {
    if (delta === 0) return
    setSaving(true)

    const signedDelta = direction === 'remove' ? -Math.abs(delta) : Math.abs(delta)
    const newTotal = Math.max(0, stock + signedDelta)

    // Get current admin email
    const { data: { user } } = await supabase.auth.getUser()
    const adminEmail = user?.email ?? 'unknown'

    // Insert stock entry
    const { error: entryErr } = await supabase.from('stock_entries').insert({
      product_id: product.id,
      admin_email: adminEmail,
      change_type: changeType,
      delta: signedDelta,
      new_total: newTotal,
      notes: notes.trim(),
    })

    if (entryErr) {
      alert('Failed to save entry: ' + entryErr.message)
      setSaving(false)
      return
    }

    // Update product stock_count
    await supabase
      .from('featured_products')
      .update({ stock_count: newTotal })
      .eq('id', product.id)

    // Show the new total in the drawer straight away
    setStock(newTotal)

    setNotes('')
    setDelta(1)
    setSaving(false)
    fetchEntries()
    onUpdated() // refresh parent list
  }

  const removing = direction === 'remove'
  const nextTotal = removing ? Math.max(0, stock - delta) : stock + delta

  return (
    <Drawer section="products" title={product.name} sub="Stock and its history" onClose={onClose}>
      <div className="flex items-center gap-5 py-5">
        <div className="relative h-24 w-32 shrink-0 overflow-hidden bg-forest/10">
          {product.image && <Image src={product.image} alt="" fill className="object-cover" sizes="128px" />}
        </div>
        <div className="font-sans text-[15px] text-forest">
          <p className="font-display text-5xl leading-none tracking-tight">{stock}</p>
          <p className="mt-1.5">in stock now</p>
          <p className="text-forest/75">Warns at {product.low_stock_threshold} or fewer</p>
        </div>
      </div>

      <Part title="What changed?">
        <div role="group" aria-label="Reason" className="mt-2 flex flex-wrap gap-1.5">
          {(Object.keys(CHANGE_TYPES) as StockEntry['change_type'][]).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={changeType === t}
              onClick={() => handleTypeChange(t)}
              className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors lg:min-h-10 ${
                changeType === t ? 'bg-forest text-cream' : 'bg-forest/8 text-forest hover:bg-forest/15'
              }`}
            >
              {CHANGE_TYPES[t].label}
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-4">
          <div>
            <span className={labelClass}>Add or take away</span>
            <div role="group" aria-label="Add or take away" className="flex gap-1.5">
              {([['add', 'Add', Plus], ['remove', 'Take away', Minus]] as const).map(([key, text, Icon]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={direction === key}
                  onClick={() => setDirection(key)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${
                    direction === key ? 'bg-forest text-cream' : 'bg-forest/8 text-forest hover:bg-forest/15'
                  }`}
                >
                  <Icon className="size-4" strokeWidth={2} aria-hidden="true" />
                  {text}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="stock-quantity" className={labelClass}>How many</label>
            <input
              id="stock-quantity"
              type="number"
              min={1}
              value={delta}
              onChange={(e) => setDelta(Math.max(1, parseInt(e.target.value) || 1))}
              className={`${inputClass} !w-24 !bg-cream text-center font-semibold tabular-nums`}
            />
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="stock-notes" className={labelClass}>Note (optional)</label>
          <input
            id="stock-notes"
            type="text"
            placeholder="Supplier delivery, damaged in transit…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={`${inputClass} !bg-cream`}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button type="button" onClick={handleSave} disabled={saving || delta === 0} className={primaryClass}>
            {saving ? 'Saving…' : removing ? `Take away ${delta}` : `Add ${delta}`}
          </button>
          <p className="flex items-center gap-2 tabular-nums">
            {stock}
            <ArrowRight className="size-4" strokeWidth={1.75} aria-label="becomes" />
            <strong>{nextTotal}</strong> in stock
            {removing && stock - delta < 0 && <span className="text-forest/75">(can&rsquo;t go below 0)</span>}
          </p>
        </div>
      </Part>

      <Part title="History">
        {loadingEntries ? (
          <p role="status" className="text-forest/75">Loading…</p>
        ) : entries.length === 0 ? (
          <p>No changes recorded yet. The first one you save will show here.</p>
        ) : (
          <ul className="divide-y divide-forest/10">
            {entries.map((e) => (
              <li key={e.id} className="flex items-start gap-4 py-3">
                <span className={`w-12 shrink-0 pt-0.5 text-right font-display text-2xl leading-none tracking-tight ${e.delta < 0 ? 'text-maroon' : 'text-forest'}`}>
                  {e.delta > 0 ? `+${e.delta}` : `−${Math.abs(e.delta)}`}
                </span>
                <div className="min-w-0 flex-1">
                  <p><span className="font-semibold">{CHANGE_TYPES[e.change_type]?.label ?? e.change_type}</span>, leaving {e.new_total}</p>
                  {e.notes && <p className="break-words">{e.notes}</p>}
                  <p className="truncate text-[13px] text-forest/75">
                    {new Date(e.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}, {e.admin_email}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Part>
    </Drawer>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductRow[]>([])
  const [editing, setEditing] = useState<ProductRow | null>(null)
  const [loading, setLoading] = useState(true)
  const [stockProduct, setStockProduct] = useState<ProductRow | null>(null)
  const supabase = createClient()

  const loadProducts = useCallback(async () => {
    const { data } = await supabase
      .from('featured_products')
      .select('*')
      .order('sort_order', { ascending: true })
    return (data as ProductRow[]) ?? []
  }, [supabase])

  const fetchProducts = useCallback(async () => {
    setProducts(await loadProducts())
    setLoading(false)
  }, [loadProducts])

  useEffect(() => {
    let active = true
    loadProducts().then(data => {
      if (!active) return
      setProducts(data)
      setLoading(false)
    })
    return () => { active = false }
  }, [loadProducts])

  const toggleVisibility = async (p: ProductRow) => {
    await supabase.from('featured_products').update({ is_visible: !p.is_visible }).eq('id', p.id)
    fetchProducts()
  }

  const toggleDisplay = async (p: ProductRow, key: 'show_price' | 'show_stock') => {
    const current = key === 'show_price' ? p.show_price === true : p.show_stock !== false
    const { error } = await supabase.from('featured_products').update({ [key]: !current }).eq('id', p.id)
    if (error) alert('Failed to update: ' + error.message)
    fetchProducts()
  }

  const deleteProduct = async (id: string) => {
    if (!confirm('Remove this product permanently?')) return
    await supabase.from('featured_products').delete().eq('id', id)
    fetchProducts()
  }

  const saveProduct = async (p: ProductRow) => {
    const { id, ...rest } = p
    try {
      if (id) {
        const { error } = await supabase.from('featured_products').update(rest).eq('id', id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('featured_products').insert(rest)
        if (error) throw error
      }
      setEditing(null)
      fetchProducts()
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error')
      console.error('Save failed:', error)
      alert('Failed to save product: ' + error.message)
    }
  }

  const newProduct = (): ProductRow => ({
    id: '',
    name: '',
    subtitle: '',
    price: 0,
    image: '',
    photos: [],
    badge: '',
    description: '',
    material: '',
    dimensions: '',
    weight: '',
    origin: '',
    technique: '',
    pile_height: '',
    care_instructions: [],
    features: [],
    delivery_estimate: '',
    delivery_shipping: '',
    delivery_return: '',
    stock_count: 0,
    low_stock_threshold: 5,
    is_visible: true,
    sort_order: products.length + 1,
    show_price: true,
    show_stock: true,
  })

  // ─── Edit View ─────────────────────────
  if (editing) {
    const set = (patch: Partial<ProductRow>) => setEditing({ ...editing, ...patch })
    return (
      <>
        <PageHead
          section="products"
          title={editing.name || (editing.id ? 'Edit product' : 'New product')}
          actions={
            <button type="button" onClick={() => setEditing(null)} className={rugButtonClass}>
              <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
              All products
            </button>
          }
        >
          {editing.id ? 'Changes show on the site once you save.' : 'Add a photo, a name and a price to start.'}
        </PageHead>

        <div className="grid items-start grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="space-y-5 lg:sticky lg:top-5">
            <Group title="Photos">
              <div>
                <p className={labelClass}>Main photo (4:3)</p>
                <ImageUpload currentUrl={editing.image} onUpload={(url) => set({ image: url })} folder="featured" aspect={4 / 3} />
              </div>
              <div>
                <p className={labelClass}>More photos (square), {editing.photos.length} added</p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {editing.photos.map((url, i) => (
                    <div key={url + i} className="relative aspect-square overflow-hidden rounded-lg">
                      <Image src={url} alt={`Photo ${i + 1}`} fill className="object-cover" sizes="160px" />
                      <button
                        type="button"
                        onClick={() => set({ photos: editing.photos.filter((_, idx) => idx !== i) })}
                        className="absolute right-1.5 top-1.5 flex size-9 items-center justify-center rounded-full bg-cream text-maroon transition-colors hover:bg-sage"
                        aria-label={`Remove photo ${i + 1}`}
                      >
                        <X className="size-4" strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                  <ImageUpload
                    currentUrl=""
                    onUpload={(url) => set({ photos: [...editing.photos, url] })}
                    folder="featured"
                    resetAfterUpload
                    aspect={1}
                  />
                </div>
              </div>
            </Group>
          </div>

          <div className="space-y-5">
            <Group title="The rug">
              <Field label="Name" value={editing.name} onChange={(v) => set({ name: v })} />
              <Field label="Subtitle" value={editing.subtitle} onChange={(v) => set({ subtitle: v })} placeholder="200 × 300 cm · Pure New Wool" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <NumberField label="Price (₹)" value={editing.price} onChange={(v) => set({ price: v || 0 })} />
                <Field label="Badge" value={editing.badge} onChange={(v) => set({ badge: v })} placeholder="Best Seller, New Arrival" />
              </div>
              <label>
                <span className={labelClass}>Description</span>
                <textarea value={editing.description} onChange={(e) => set({ description: e.target.value })} rows={5} className={`${inputClass} resize-y`} />
              </label>
            </Group>

            <Group title="How it sells">
              <Choice checked={editing.is_one_of_one === true} onChange={(v) => set({ is_one_of_one: v })} title="One of 1 piece">
                Lists it under “One of 1”, where customers bid with “Inquire to Acquire” instead of buying.
              </Choice>
              <Choice checked={editing.show_price === true} onChange={(v) => set({ show_price: v })} title="Show the price">
                Puts the price on this rug&rsquo;s card.
              </Choice>
              <Choice checked={editing.show_stock !== false} onChange={(v) => set({ show_stock: v })} title="Show how many are left">
                Says “N available”. Sold-out rugs say Sold Out either way.
              </Choice>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <NumberField label="In stock" value={editing.stock_count} onChange={(v) => set({ stock_count: v || 0 })} />
                <NumberField label="Warn me at" value={editing.low_stock_threshold} onChange={(v) => set({ low_stock_threshold: v || 5 })} />
                <Field label="Place in list" value={String(editing.sort_order)} onChange={(v) => set({ sort_order: parseInt(v) || 0 })} />
              </div>
            </Group>

            <Group title="How it is made">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Material" value={editing.material} onChange={(v) => set({ material: v })} />
                <Field label="Dimensions" value={editing.dimensions} onChange={(v) => set({ dimensions: v })} />
                <Field label="Technique" value={editing.technique} onChange={(v) => set({ technique: v })} />
                <Field label="Pile height" value={editing.pile_height} onChange={(v) => set({ pile_height: v })} />
                <Field label="Weight" value={editing.weight} onChange={(v) => set({ weight: v })} />
                <Field label="Origin" value={editing.origin} onChange={(v) => set({ origin: v })} />
              </div>
            </Group>

            <Group title="Delivery">
              <Field label="Delivery estimate" value={editing.delivery_estimate} onChange={(v) => set({ delivery_estimate: v })} />
              <Field label="Shipping" value={editing.delivery_shipping} onChange={(v) => set({ delivery_shipping: v })} />
              <Field label="Return policy" value={editing.delivery_return} onChange={(v) => set({ delivery_return: v })} />
            </Group>

            <Group title="Product ID">
              {editing.id ? (
                <div className="flex items-center gap-2">
                  <input type="text" aria-label="Product ID" value={editing.id} readOnly className={`${inputClass} cursor-default font-mono !text-sm`} />
                  <button type="button" onClick={() => { navigator.clipboard.writeText(editing.id) }} className={buttonClass}>
                    <Copy className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    Copy
                  </button>
                </div>
              ) : (
                <div>
                  <input
                    type="text"
                    aria-label="Product ID"
                    value={editing.id}
                    onChange={(e) => set({ id: e.target.value })}
                    placeholder="Leave blank and one is made for you"
                    className={`${inputClass} font-mono !text-sm`}
                  />
                  <p className={`${hintClass} mt-1.5`}>This is the end of the checkout address: fp-maya gives /checkout/fp-maya.</p>
                </div>
              )}
            </Group>

            <div className="sticky bottom-4 z-10 flex justify-end gap-2 rounded-full bg-cream p-2 shadow-2xl">
              <button type="button" onClick={() => setEditing(null)} className={buttonClass}>Cancel</button>
              <button type="button" onClick={() => saveProduct(editing)} className={primaryClass}>
                {editing.id ? 'Save changes' : 'Create product'}
              </button>
            </div>
          </div>
        </div>
      </>
    )
  }

  // ─── List View ─────────────────────────
  const groups = [
    {
      key: 'regular',
      title: 'In the shop',
      hint: 'Bought directly with “Bring It Home”.',
      items: products.filter((p) => !p.is_one_of_one),
      oneOfOne: false,
    },
    {
      key: 'one-of-one',
      title: 'One of 1',
      hint: 'Listed apart on the site, with “Inquire to Acquire”.',
      items: products.filter((p) => p.is_one_of_one),
      oneOfOne: true,
    },
  ]

  return (
    <>
      {stockProduct && (
        <StockDrawer product={stockProduct} onClose={() => setStockProduct(null)} onUpdated={fetchProducts} />
      )}

      <PageHead
        section="products"
        title="Products"
        actions={
          <button type="button" onClick={() => setEditing(newProduct())} className={rugPrimaryClass}>
            <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
            Add product
          </button>
        }
      >
        Every rug on the site, with its price and how many are left.
      </PageHead>

      {loading ? (
        <LoadingRows label="Loading products" />
      ) : (
        <div className="space-y-12">
          {groups.map((group) => (
            <section key={group.key} aria-labelledby={`group-${group.key}`}>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 id={`group-${group.key}`} className="font-display text-3xl uppercase leading-none tracking-tight text-forest">
                    {group.title} <span className="text-forest/65">{group.items.length}</span>
                  </h2>
                  <p className="mt-1.5 font-sans text-[15px] text-forest/80">{group.hint}</p>
                </div>
                {group.oneOfOne && (
                  <button type="button" onClick={() => setEditing({ ...newProduct(), is_one_of_one: true, show_price: false })} className={buttonClass}>
                    <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                    Add One of 1
                  </button>
                )}
              </div>

              {group.items.length === 0 ? (
                <EmptyLoom title={group.oneOfOne ? 'No One of 1 pieces' : 'No rugs yet'}>
                  {group.oneOfOne ? 'Add one, or tick “One of 1 piece” when editing a rug.' : 'Add your first rug and it appears in the shop.'}
                </EmptyLoom>
              ) : (
                <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                  {group.items.map((p) => (
                    <li key={p.id} className={`${panelClass} flex flex-col overflow-hidden`}>
                      <button type="button" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`} className="group relative block aspect-[4/3] overflow-hidden bg-forest/10 -outline-offset-4">
                        {p.image && (
                          <Image
                            src={p.image}
                            alt=""
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1536px) 40vw, 28vw"
                            className={`object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] ${p.is_visible ? '' : 'opacity-45 grayscale'}`}
                          />
                        )}
                        {!p.is_visible && <span className="absolute left-3 top-3 rounded-full bg-cream px-3 py-1 font-sans text-[13px] font-semibold text-forest">Hidden from the site</span>}
                      </button>

                      <div className="flex flex-1 flex-col p-4 font-sans text-forest sm:p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <h3 className="text-lg font-semibold leading-snug">{p.name}</h3>
                            <p className="text-sm text-forest/75">{p.subtitle}</p>
                          </div>
                          <p className="shrink-0 font-display text-2xl leading-none tracking-tight">₹{p.price.toLocaleString('en-IN')}</p>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
                          <button type="button" onClick={() => setStockProduct(p)} className="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold lg:min-h-9">
                            <StatusTag tone={stockTone(p.stock_count, p.low_stock_threshold)}>{p.stock_count === 0 ? 'Sold out' : `${p.stock_count} in stock`}</StatusTag>
                            <span className="underline decoration-forest/35 underline-offset-4 group-hover:decoration-forest">Change</span>
                          </button>
                          <DisplayToggle what="Price" shown={p.show_price === true} onClick={() => toggleDisplay(p, 'show_price')} />
                          <DisplayToggle what="Stock" shown={p.show_stock !== false} onClick={() => toggleDisplay(p, 'show_stock')} />
                        </div>

                        <div className="mt-auto flex flex-wrap gap-2 pt-4">
                          <button type="button" onClick={() => setEditing(p)} className={primaryClass}>Edit</button>
                          {group.oneOfOne && <Link href={`/admin/bids?product=${encodeURIComponent(p.id)}`} className={buttonClass}>See bids</Link>}
                          <button type="button" onClick={() => toggleVisibility(p)} className={buttonClass}>{p.is_visible ? 'Hide' : 'Show'}</button>
                          <button type="button" onClick={() => deleteProduct(p.id)} aria-label={`Delete ${p.name}`} className={`${dangerClass} ml-auto !px-3`}>
                            <Trash2 className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  )
}

const stockTone = (count: number, threshold: number): Tone => (count === 0 ? 'lost' : count <= threshold ? 'waiting' : 'able')

function DisplayToggle({ what, shown, onClick }: { what: string; shown: boolean; onClick: () => void }) {
  const Icon = shown ? Eye : EyeOff
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={shown}
      aria-label={`${what} shown on the site`}
      title={shown ? `${what} is shown on the site. Click to hide it.` : `${what} is hidden on the site. Click to show it.`}
      className={`inline-flex min-h-11 items-center gap-1.5 text-sm transition-colors hover:text-forest hover:underline underline-offset-4 lg:min-h-9 ${shown ? 'text-forest' : 'text-forest/75'}`}
    >
      <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
      {what} {shown ? 'shown' : 'hidden'}
    </button>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${panelClass} space-y-4 p-5 sm:p-6`}>
      <h2 className={headingClass}>{title}</h2>
      {children}
    </section>
  )
}

function Choice({ checked, onChange, title, children }: { checked: boolean; onChange: (checked: boolean) => void; title: string; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-forest" />
      <span>
        <span className="block font-sans text-[15px] font-semibold text-forest">{title}</span>
        <span className={hintClass}>{children}</span>
      </span>
    </label>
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

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <input type="number" min={0} value={value} onChange={(e) => onChange(parseInt(e.target.value))} className={`${inputClass} tabular-nums`} />
    </label>
  )
}
