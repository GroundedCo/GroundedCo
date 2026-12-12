'use client'

import { useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { Check, ChevronDown, LoaderCircle } from 'lucide-react'

import { PRACTICE_TYPES, PROJECT_FOCUS, TIMELINES } from '@/lib/spatial-partners'

type SubmissionState =
  | { status: 'idle' | 'submitting' }
  | { status: 'success'; studio: string }
  | { status: 'error'; message: string }

// The inset shadow keeps the browser's autofill colour off the page
const FIELD_CLASS =
  'block h-12 w-full rounded-none border-b border-forest/55 bg-transparent text-lg text-forest caret-forest outline-none transition-[border-color,box-shadow] duration-200 hover:border-forest focus:border-forest focus:shadow-[0_1px_0_0_var(--color-forest)] autofill:shadow-[inset_0_0_0_100px_var(--color-cream)]'
const LABEL_CLASS = 'block text-base font-semibold'
const QUESTION_CLASS = 'text-xl font-semibold tracking-[-0.01em] text-balance'
const PILL_CLASS =
  'inline-flex h-12 cursor-pointer select-none items-center rounded-full border border-forest/45 px-4.5 text-base whitespace-nowrap transition-colors duration-300 hover:border-forest hover:bg-sage/50 has-checked:border-forest has-checked:bg-forest has-checked:text-cream has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-forest'

function Optional() {
  return <span className="font-normal text-forest/75"> (optional)</span>
}

export default function SpatialPartnerForm() {
  const inFlightRef = useRef(false)
  const thanksRef = useRef<HTMLHeadingElement>(null)
  const [submission, setSubmission] = useState<SubmissionState>({ status: 'idle' })

  // The form gives way to a short thank you, so bring the reader to it
  useEffect(() => {
    if (submission.status !== 'success') return
    thanksRef.current?.focus({ preventScroll: true })
    thanksRef.current?.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, [submission.status])

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlightRef.current) return

    const formData = new FormData(event.currentTarget)
    const projectFocus = formData.getAll('projectFocus').map(String)
    if (projectFocus.length === 0) {
      setSubmission({ status: 'error', message: 'Please choose at least one project focus.' })
      return
    }

    const payload = {
      studioName: formData.get('studioName'),
      leadDesigner: formData.get('leadDesigner'),
      practiceType: formData.get('practiceType'),
      regions: formData.get('regions'),
      portfolioUrl: formData.get('portfolioUrl'),
      projectFocus,
      timeline: formData.get('timeline'),
      email: formData.get('email'),
      phone: formData.get('phone'),
      notes: formData.get('notes'),
      website: formData.get('website'),
    }

    inFlightRef.current = true
    setSubmission({ status: 'submitting' })
    try {
      const response = await fetch('/api/spatial-partners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) {
        setSubmission({ status: 'error', message: result.error ?? 'We could not register your practice. Please try again.' })
        return
      }
      setSubmission({ status: 'success', studio: String(payload.studioName ?? '') })
    } catch {
      setSubmission({ status: 'error', message: 'We could not register your practice. Check your connection and try again.' })
    } finally {
      inFlightRef.current = false
    }
  }

  if (submission.status === 'success') {
    return (
      <div>
        <span className="flex size-12 items-center justify-center rounded-full bg-forest text-cream">
          <Check className="size-5" aria-hidden="true" />
        </span>
        <h3
          ref={thanksRef}
          tabIndex={-1}
          className="mt-7 font-display text-[clamp(2.5rem,4.4vw,4rem)] uppercase leading-[0.98] tracking-tighter text-balance wrap-anywhere outline-none focus-visible:shadow-none"
        >
          {submission.studio || 'Your studio'} is on file.
        </h3>
        <p className="mt-5 max-w-md text-lg leading-[1.7] text-forest/80">
          Thank you for registering. Our team reviews every practice personally and will be in touch within a few working days.
        </p>
        <button
          type="button"
          onClick={() => setSubmission({ status: 'idle' })}
          className="mt-6 inline-flex min-h-11 items-center text-base font-semibold underline decoration-forest/50 underline-offset-4 hover:decoration-forest"
        >
          Register another practice
        </button>
      </div>
    )
  }

  const submitting = submission.status === 'submitting'

  return (
    <form onSubmit={handleSubmit} className="space-y-12">
      {/* Honeypot: hidden from people and assistive tech */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="sp-website">Website</label>
        <input id="sp-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <fieldset>
        <legend className={QUESTION_CLASS}>Your practice</legend>
        <div className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2">
          <div>
            <label htmlFor="sp-studio" className={LABEL_CLASS}>Studio name</label>
            <input id="sp-studio" name="studioName" type="text" autoComplete="organization" required maxLength={160} className={FIELD_CLASS} />
          </div>
          <div>
            <label htmlFor="sp-lead" className={LABEL_CLASS}>Lead designer</label>
            <input id="sp-lead" name="leadDesigner" type="text" autoComplete="name" required maxLength={120} className={FIELD_CLASS} />
          </div>
          <div>
            <label htmlFor="sp-type" className={LABEL_CLASS}>Practice type</label>
            <div className="relative">
              <select id="sp-type" name="practiceType" required defaultValue="" className={`${FIELD_CLASS} cursor-pointer appearance-none pr-8 invalid:text-forest/75 [&>option]:bg-cream [&>option]:text-forest`}>
                <option value="" disabled>Select one</option>
                {Object.entries(PRACTICE_TYPES).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 top-1/2 size-5 -translate-y-1/2" strokeWidth={1.5} aria-hidden="true" />
            </div>
          </div>
          <div>
            <label htmlFor="sp-regions" className={LABEL_CLASS}>City or regions</label>
            <input id="sp-regions" name="regions" type="text" required maxLength={200} className={FIELD_CLASS} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="sp-portfolio" className={LABEL_CLASS}>Portfolio link</label>
            <input id="sp-portfolio" name="portfolioUrl" type="text" inputMode="url" autoComplete="url" required maxLength={500} aria-describedby="sp-portfolio-help" className={FIELD_CLASS} />
            <p id="sp-portfolio-help" className="mt-2 text-sm text-forest/75">Your website or Instagram page.</p>
          </div>
        </div>
      </fieldset>

      <fieldset>
        <legend className={QUESTION_CLASS}>What do you work on?</legend>
        <p className="mt-1 text-base text-forest/75">Pick as many as you like.</p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {Object.entries(PROJECT_FOCUS).map(([value, label]) => (
            <label key={value} className={PILL_CLASS}>
              <input type="checkbox" name="projectFocus" value={value} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={QUESTION_CLASS}>When might you need a rug?</legend>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {Object.entries(TIMELINES).map(([value, label]) => (
            <label key={value} className={PILL_CLASS}>
              <input type="radio" name="timeline" value={value} required className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={QUESTION_CLASS}>How can we reach you?</legend>
        <div className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2">
          <div>
            <label htmlFor="sp-email" className={LABEL_CLASS}>Email</label>
            <input id="sp-email" name="email" type="email" autoComplete="email" required maxLength={254} className={FIELD_CLASS} />
          </div>
          <div>
            <label htmlFor="sp-phone" className={LABEL_CLASS}>Phone or WhatsApp</label>
            <input id="sp-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required minLength={10} maxLength={20} className={FIELD_CLASS} />
          </div>
        </div>
      </fieldset>

      <div>
        <label htmlFor="sp-notes" className={QUESTION_CLASS}>
          Anything we should know?
          <Optional />
        </label>
        <p id="sp-notes-help" className="mt-1 text-base text-forest/75">A current project, a palette you are after, sizes you often specify.</p>
        <textarea
          id="sp-notes"
          name="notes"
          rows={2}
          maxLength={2000}
          aria-describedby="sp-notes-help"
          className={`${FIELD_CLASS} mt-2 h-auto min-h-20 resize-none py-2 leading-relaxed field-sizing-content`}
        />
      </div>

      <div>
        <p aria-live="polite" className="mb-4 font-semibold text-maroon empty:hidden">
          {submission.status === 'error' ? submission.message : ''}
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-14 w-full items-center justify-center gap-3 rounded-full bg-forest px-10 text-xs font-bold uppercase tracking-[0.16em] whitespace-nowrap text-cream transition-colors duration-300 hover:bg-sage hover:text-forest disabled:cursor-wait disabled:opacity-65 sm:w-auto"
        >
          {submitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
          {submitting ? 'Registering' : 'Register my practice'}
        </button>
      </div>
    </form>
  )
}
