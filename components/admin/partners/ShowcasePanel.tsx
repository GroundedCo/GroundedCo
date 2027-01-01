'use client'

import Image from 'next/image'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpRight, Plus, X } from 'lucide-react'

import ImageUpload from '@/components/admin/ImageUpload'
import LogoUpload from '@/components/admin/partners/LogoUpload'
import { Monogram } from '@/components/admin/cloth'
import { buttonClass, dangerClass, EmptyLoom, headingClass, hintClass, inputClass, labelClass, LoadingRows, Notice, panelClass, primaryClass } from '@/components/admin/ui'
import VideoUpload from '@/components/admin/vanya-editor/VideoUpload'
import { EMPTY_PARTNER, instagramName, isEmail, isPhone, isPublic, missingDetails, PARTNERS_SLUG, placeOf, readPartners, slugFor, websiteUrl, type Partner } from '@/lib/partners-doc'
import { createClient } from '@/lib/supabase/client'

// Not crypto.randomUUID: browsers leave it out on plain http, such as a phone opening the dev server by its IP address
const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
const newPartner = (from: Partial<Partner> = {}): Partner => ({ ...EMPTY_PARTNER, ...from, id: newId() })

/** What is typed but cannot be used, so it is never dropped from the page without a word. */
function mistakes(p: Partner): string[] {
  return [
    !p.name.trim() && 'Please give the studio a name.',
    p.phone.trim() && !isPhone(p.phone) && 'The phone number does not look right.',
    p.email.trim() && !isEmail(p.email) && 'The email does not look right.',
    p.instagram.trim() && !instagramName(p.instagram) && 'The Instagram name does not look right.',
    p.website.trim() && !websiteUrl(p.website) && 'The website address does not look right.',
  ].filter((m): m is string => !!m)
}

/**
 * The studios visitors see at /partners. `start` is a registration to begin a new one from.
 * Every change reads the saved list again first, so two people editing do not undo each other.
 */
export default function ShowcasePanel({ start, onStarted }: { start: Partial<Partner> | null; onStarted: () => void }) {
  const supabase = useMemo(() => createClient(), [])
  const [partners, setPartners] = useState<Partner[] | null>(null)
  const [draft, setDraft] = useState<Partner | null>(null)
  const [opened, setOpened] = useState('') // the draft as it was opened, to tell whether it changed
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const read = useCallback(async () => {
    const { data, error: e } = await supabase.from('site_pages').select('content').eq('slug', PARTNERS_SLUG).maybeSingle()
    if (e) throw new Error(e.message)
    const saved = readPartners(data?.content)
    if (!saved) throw new Error('the saved list could not be read')
    return saved
  }, [supabase])

  useEffect(() => {
    let active = true
    read().then(
      (saved) => { if (active) setPartners(saved) },
      (e: Error) => { if (active) setError(`The partners could not be loaded. Refresh to try again. (${e.message})`) },
    )
    return () => { active = false }
  }, [read])

  const dirty = !!draft && JSON.stringify(draft) !== opened
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const open = (p: Partner) => {
    if (dirty && !confirm('Leave this studio without saving your changes?')) return
    setError('')
    setDraft(p)
    setOpened(JSON.stringify(p))
  }
  const close = () => {
    if (dirty && !confirm('Leave this studio without saving your changes?')) return
    setError('')
    setDraft(null)
  }

  // A registration chosen on the other tab, once the saved list is here
  const [begun, setBegun] = useState<Partial<Partner> | null>(null)
  if (start && partners && start !== begun) {
    setBegun(start)
    if (!dirty) {
      const p = newPartner(start)
      setDraft(p)
      setOpened(JSON.stringify({ ...p, name: '' })) // counts as unsaved
      setError('')
    } else setError('Save or cancel the studio you are editing first, then add the registration again.')
  }
  useEffect(() => { if (start && start === begun) onStarted() }, [start, begun, onStarted])

  // Functional, so a photo that finishes uploading can't undo what was typed meanwhile
  const set = useCallback((patch: Partial<Partner>) => setDraft((d) => d && { ...d, ...patch }), [])
  const setMade = (patch: Partial<Partner['made']>) => setDraft((d) => d && { ...d, made: { ...d.made, ...patch } })
  const setWork = (change: (work: Partner['work']) => Partner['work']) => setDraft((d) => d && { ...d, work: change(d.work) })

  async function change(edit: (saved: Partner[]) => Partner[]) {
    setBusy(true)
    setError('')
    try {
      const next = edit(await read())
      const { error: e } = await supabase
        .from('site_pages')
        .upsert({ slug: PARTNERS_SLUG, title: 'Partners', content: JSON.stringify({ partners: next }), updated_at: new Date().toISOString() }, { onConflict: 'slug' })
      if (e) throw new Error(e.message)
      setPartners(next)
      return true
    } catch (e) {
      setError(`Nothing was saved. (${(e as Error).message})`)
      return false
    } finally {
      setBusy(false)
    }
  }

  async function save() {
    if (!draft) return
    const wrong = mistakes(draft)
    if (wrong.length) return setError(wrong.join(' '))
    const done = await change((saved) => {
      const taken = saved.filter((p) => p.id !== draft.id).map((p) => p.slug)
      const p = { ...draft, slug: draft.slug || slugFor(draft.name, draft.id, taken) }
      return saved.some((s) => s.id === p.id) ? saved.map((s) => (s.id === p.id ? p : s)) : [...saved, p]
    })
    if (done) setDraft(null)
  }

  /** Puts a saved studio on the website or takes it off, keeping everything written about it. */
  const show = (id: string, shown: boolean) => change((saved) => saved.map((p) => (p.id === id ? { ...p, shown } : p)))

  const move = (id: string, by: 1 | -1) => change((saved) => {
    const from = saved.findIndex((p) => p.id === id)
    const to = from + by
    if (from < 0 || to < 0 || to >= saved.length) return saved
    const next = [...saved]
    ;[next[from], next[to]] = [next[to], next[from]]
    return next
  })

  const remove = (p: Partner) => {
    if (confirm(`Remove "${p.name}" from the website? Their page and everything written on it is deleted. This can't be undone.`)) {
      change((saved) => saved.filter((s) => s.id !== p.id))
    }
  }

  if (!partners) return error ? <Notice>{error}</Notice> : <LoadingRows label="Loading partners" />

  if (draft) {
    const missing = missingDetails(draft)
    const field = (key: 'name' | 'practice' | 'city' | 'phone' | 'email' | 'instagram' | 'website', label: string, hint?: string) => (
      <label className="block">
        <span className={labelClass}>{label}</span>
        <input value={draft[key]} maxLength={160} onChange={(e) => set({ [key]: e.target.value })} className={inputClass} />
        {hint && <span className={`${hintClass} mt-1.5 block`}>{hint}</span>}
      </label>
    )
    return (
      <div className={`${panelClass} space-y-9 p-5 sm:p-7`}>
        <h2 className={headingClass}>{draft.slug ? 'Edit studio' : 'New studio'}</h2>

        <section className="grid gap-6 md:grid-cols-[17rem_1fr]">
          <div>
            <p className={labelClass}>Main photo</p>
            <ImageUpload key={draft.photo || 'empty'} currentUrl={draft.photo} folder="partners" onUpload={(photo) => set({ photo })} />
            <p className={`${hintClass} mt-2`}>Their latest project. Keep the subject in the middle: phones and computers trim the sides differently.</p>
            <div className="mt-6"><LogoUpload logo={draft.logo} onChange={(logo) => set({ logo })} /></div>
          </div>
          <div className="space-y-4">
            {field('name', 'Studio name')}
            <div className="grid gap-4 sm:grid-cols-2">
              {field('practice', 'What they practise', 'For example, Residential interiors')}
              {field('city', 'City')}
            </div>
            <label className="block">
              <span className={labelClass}>Introduction</span>
              <textarea rows={5} maxLength={1200} value={draft.about} onChange={(e) => set({ about: e.target.value })} className={`${inputClass} resize-y leading-relaxed`} />
              <span className={`${hintClass} mt-1.5 block`}>Two or three sentences, in the studio’s own words.</span>
            </label>
          </div>
        </section>

        <section>
          <h3 className={labelClass}>Contact details</h3>
          <p className={`${hintClass} mb-4`}>Everyone who visits the website can see these. Add only what the studio has agreed to share.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {field('phone', 'Phone')}
            {field('email', 'Email')}
            {field('instagram', 'Instagram')}
            {field('website', 'Website')}
          </div>
        </section>

        <section>
          <h3 className={labelClass}>Their work (optional)</h3>
          <p className={`${hintClass} mb-4`}>Visitors swipe through these in this order.</p>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {draft.work.map((w, i) => (
              <li key={w.photo} className="space-y-2">
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-olive">
                  <Image src={w.photo} alt="" fill sizes="320px" className="object-cover" />
                  <button type="button" onClick={() => setWork((all) => all.filter((x) => x !== w))} aria-label={`Remove project ${i + 1}`} className="absolute right-2 top-2 flex size-11 items-center justify-center rounded-full bg-cream text-forest transition-colors hover:bg-sage"><X className="size-4" strokeWidth={1.75} aria-hidden="true" /></button>
                </div>
                <input value={w.name} maxLength={120} aria-label={`Name of project ${i + 1}`} placeholder="Project name" onChange={(e) => setWork((all) => all.map((x, n) => (n === i ? { ...x, name: e.target.value } : x)))} className={inputClass} />
                <input value={w.place} maxLength={120} aria-label={`Place and year of project ${i + 1}`} placeholder="City, year" onChange={(e) => setWork((all) => all.map((x, n) => (n === i ? { ...x, place: e.target.value } : x)))} className={inputClass} />
              </li>
            ))}
            <li><ImageUpload folder="partners" resetAfterUpload onUpload={(photo) => setWork((all) => [...all, { photo, name: '', place: '' }])} /></li>
          </ul>
        </section>

        <section>
          <h3 className={labelClass}>Made with Grounded (optional)</h3>
          <p className={`${hintClass} mb-4`}>Appears once there is a photo or video. With a video, the photo shows while it loads.</p>
          <div className="grid gap-6 md:grid-cols-[17rem_1fr]">
            <div className="space-y-3">
              <ImageUpload key={draft.made.photo || 'empty'} currentUrl={draft.made.photo} folder="partners" aspect={5 / 4} onUpload={(photo) => setMade({ photo })} />
              {draft.made.video && <video src={draft.made.video} controls muted playsInline preload="metadata" className="aspect-[5/4] w-full rounded-xl bg-olive object-cover" />}
              <div className="flex flex-wrap gap-2">
                <VideoUpload folder="partners" trigger={draft.made.video ? 'Replace video' : 'Add a video'} label="Video of the project with Grounded" onUpload={(video) => setMade({ video })} />
                {draft.made.video && <button type="button" onClick={() => setMade({ video: '' })} className={dangerClass}>Remove video</button>}
                {draft.made.photo && <button type="button" onClick={() => setMade({ photo: '' })} className={dangerClass}>Remove photo</button>}
              </div>
            </div>
            <div className="space-y-4">
              <label className="block">
                <span className={labelClass}>About the project</span>
                <textarea rows={4} maxLength={800} value={draft.made.text} onChange={(e) => setMade({ text: e.target.value })} className={`${inputClass} resize-y leading-relaxed`} />
              </label>
              <div className="grid gap-4 sm:grid-cols-3">
                {([['rug', 'Rug'], ['size', 'Size'], ['material', 'Material']] as const).map(([key, label]) => (
                  <label key={key} className="block">
                    <span className={labelClass}>{label}</span>
                    <input value={draft.made[key]} maxLength={120} onChange={(e) => setMade({ [key]: e.target.value })} className={inputClass} />
                  </label>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="space-y-4 border-t border-forest/10 pt-6">
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" checked={draft.shown} onChange={(e) => set({ shown: e.target.checked })} className="mt-0.5 size-5 shrink-0 accent-forest" />
            <span>
              <span className="block font-sans text-[15px] font-semibold text-forest">Show on the website</span>
              <span className={hintClass}>{missing.length ? `Visitors will see them once these are added: ${missing.join(', ')}.` : 'Everything needed is here.'}</span>
            </span>
          </label>
          <Notice>{error}</Notice>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={save} disabled={busy} className={primaryClass}>{busy ? 'Saving…' : 'Save studio'}</button>
            <button type="button" onClick={close} disabled={busy} className={buttonClass}>Cancel</button>
          </div>
        </div>
      </div>
    )
  }

  const live = partners.filter(isPublic).length
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-sans text-[15px] text-forest/80">
          {live === 0 ? 'The partners page stays hidden until one studio is showing.' : `${live} of ${partners.length} showing on the website.`}
          {partners.length > 0 && ' Tick the studios visitors should see. The rest stay saved here.'}
        </p>
        <div className="flex flex-wrap gap-2">
          {live > 0 && <a href="/partners" target="_blank" className={buttonClass}>See the page<ArrowUpRight className="size-4" strokeWidth={1.75} aria-hidden="true" /></a>}
          <button type="button" onClick={() => open(newPartner())} className={primaryClass}><Plus className="size-4" strokeWidth={2} aria-hidden="true" />Add a studio</button>
        </div>
      </div>
      <Notice>{error}</Notice>
      {partners.length === 0 ? (
        <EmptyLoom title="No studios yet">Add one here, or open a registration and choose “Add to the website” to start with their details filled in.</EmptyLoom>
      ) : (
        <ul className={`${panelClass} divide-y divide-forest/10 overflow-hidden`}>
          {partners.map((p, i) => {
            const missing = missingDetails(p)
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 p-4 font-sans text-forest sm:px-5">
                <label className="-m-2 flex size-11 shrink-0 cursor-pointer items-center justify-center">
                  <input
                    type="checkbox"
                    checked={p.shown}
                    disabled={busy || (!p.shown && missing.length > 0)}
                    onChange={(e) => show(p.id, e.target.checked)}
                    aria-label={`Show ${p.name} on the website`}
                    className="size-5 cursor-pointer accent-forest disabled:cursor-not-allowed disabled:opacity-40"
                  />
                </label>
                <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-olive">
                  {p.photo ? <Image src={p.photo} alt="" fill sizes="80px" className="object-cover" /> : <Monogram of={p.name} className="absolute inset-0 size-full" />}
                </div>
                <div className="min-w-0 flex-1 basis-48">
                  <p className="break-words font-semibold">{p.name}</p>
                  <p className="break-words text-sm text-forest/75">{placeOf(p)}</p>
                  {missing.length > 0 && <p className="text-sm text-maroon">Before it can show, add: {missing.join(', ')}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => move(p.id, -1)} disabled={busy || i === 0} aria-label={`Move ${p.name} earlier`} className={buttonClass}><ArrowUp className="size-4" strokeWidth={1.75} aria-hidden="true" /></button>
                  <button type="button" onClick={() => move(p.id, 1)} disabled={busy || i === partners.length - 1} aria-label={`Move ${p.name} later`} className={buttonClass}><ArrowDown className="size-4" strokeWidth={1.75} aria-hidden="true" /></button>
                  <button type="button" onClick={() => open(p)} disabled={busy} aria-label={`Edit ${p.name}`} className={buttonClass}>Edit</button>
                  <button type="button" onClick={() => remove(p)} disabled={busy} aria-label={`Remove ${p.name}`} className={dangerClass}>Remove</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
