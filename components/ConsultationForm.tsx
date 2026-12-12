'use client'

import { useEffect, useRef, useState, type ChangeEvent, type SyntheticEvent } from 'react'
import { LoaderCircle, X } from 'lucide-react'
import EmptyRoom from '@/components/EmptyRoom'

const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

type SubmissionState =
  | { status: 'idle'; message: '' }
  | { status: 'submitting'; message: '' }
  | { status: 'success'; message: string; name: string }
  | { status: 'error'; message: string }

// Blanks in a sentence: each grows with what is typed into it. The inset shadow keeps the
// browser's autofill colour off the page
const blankClassName =
  'max-w-full rounded-none border-b-2 border-forest/25 bg-transparent py-1 font-semibold text-forest outline-none transition-colors field-sizing-content placeholder:font-normal placeholder:text-forest/70 hover:border-forest/50 focus:border-forest autofill:shadow-[inset_0_0_0_100px_var(--color-cream)]'

const BUTTON_CLASS =
  'inline-flex h-13 items-center justify-center gap-3 rounded-full bg-forest px-9 font-sans text-xs font-bold uppercase tracking-[0.16em] whitespace-nowrap text-cream transition-colors duration-300 hover:bg-sage hover:text-forest disabled:cursor-wait disabled:opacity-65'

/** The consultation request, written as a short letter beside a picture of the room it is about. */
export default function ConsultationForm({ defaultNotes = '' }: { defaultNotes?: string }) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const thanksRef = useRef<HTMLHeadingElement>(null)
  const submissionInFlightRef = useRef(false)
  const [room, setRoom] = useState<{ name: string; url: string } | null>(null)
  const [imageError, setImageError] = useState('')
  const [submission, setSubmission] = useState<SubmissionState>({ status: 'idle', message: '' })

  // Let go of each preview once it is replaced or the page is left
  useEffect(() => {
    if (!room) return
    return () => URL.revokeObjectURL(room.url)
  }, [room])

  // The whole page gives way to the thanks (see data-sent in the page), so take the reader to the top
  useEffect(() => {
    if (submission.status !== 'success') return
    thanksRef.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [submission.status])

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submissionInFlightRef.current) return

    const formData = new FormData(event.currentTarget)
    submissionInFlightRef.current = true
    setSubmission({ status: 'submitting', message: '' })

    try {
      const response = await fetch('/api/consultations', {
        method: 'POST',
        body: formData,
      })
      const result = (await response.json()) as { error?: string; message?: string }

      if (!response.ok) {
        setSubmission({
          status: 'error',
          message: result.error ?? 'We could not send your request. Please try again.',
        })
        return
      }

      setSubmission({
        status: 'success',
        message: result.message ?? 'Your consultation request has been received.',
        name: String(formData.get('name') ?? '').trim().split(/\s+/)[0],
      })
    } catch {
      setSubmission({
        status: 'error',
        message: 'We could not send your request. Check your connection and try again.',
      })
    } finally {
      submissionInFlightRef.current = false
    }
  }

  function clearImage() {
    if (fileInputRef.current) fileInputRef.current.value = ''
    setRoom(null)
    setImageError('')
  }

  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return clearImage()
    // A dropped file skips the picker's own filter
    const problem = !IMAGE_TYPES.includes(file.type)
      ? 'Please choose a JPG, PNG or WebP image.'
      : file.size > MAX_IMAGE_SIZE
        ? 'Please choose an image smaller than 5 MB.'
        : ''
    if (problem) {
      clearImage()
      setImageError(problem)
      return
    }
    setImageError('')
    setRoom({ name: file.name, url: URL.createObjectURL(file) })
  }

  const sent = submission.status === 'success'
  const sending = submission.status === 'submitting'

  return (
    <form
      onSubmit={handleSubmit}
      encType="multipart/form-data"
      className="grid grid-cols-[minmax(0,1fr)] gap-y-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-20"
    >
      {sent ? (
        <div data-sent className="lg:row-span-2">
          <h2 ref={thanksRef} tabIndex={-1} className="font-display text-[clamp(3.25rem,7.5vw,6.5rem)] uppercase leading-[0.95] tracking-tighter wrap-anywhere outline-none">
            Thank you, {submission.name}.
          </h2>
          <p className="mt-6 max-w-md text-xl leading-relaxed">{submission.message}</p>
        </div>
      ) : (
        <div className="space-y-4 text-2xl leading-[1.7] tracking-[-0.015em] sm:text-[2rem] sm:leading-[1.65]">
          <p>
            Hello, I&apos;m{' '}
            <input
              name="name"
              type="text"
              aria-label="Your name"
              autoComplete="name"
              required
              maxLength={120}
              placeholder="your name"
              className={blankClassName}
            />
          </p>
          <p>
            Please call me on{' '}
            <input
              name="mobileNumber"
              type="tel"
              aria-label="Your mobile number"
              inputMode="tel"
              autoComplete="tel"
              required
              minLength={10}
              maxLength={20}
              placeholder="mobile number"
              className={blankClassName}
            />
          </p>
          <p>
            or write to me at{' '}
            <input
              name="email"
              type="email"
              aria-label="Your email address (optional)"
              autoComplete="email"
              maxLength={254}
              placeholder="email, if you like"
              className={blankClassName}
            />
          </p>
        </div>
      )}

      {/* The room. The file input covers the whole frame, so it can be clicked or dropped on */}
      <div className={`lg:col-start-2 lg:row-span-2 lg:row-start-1 ${sent && !room ? 'max-lg:hidden' : ''}`}>
        <div className="group relative aspect-square overflow-hidden bg-olive has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-forest lg:aspect-[4/5]">
          {room ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local preview, never uploaded to be optimised
            <img src={room.url} alt="Your room" className="animate-fade-in absolute inset-0 size-full object-cover" />
          ) : (
            <EmptyRoom className="absolute inset-0 size-full" />
          )}
          {!sent && (
            <>
              <input
                ref={fileInputRef}
                name="image"
                type="file"
                aria-label="Add a photo of your room (optional)"
                aria-describedby="consult-image-help"
                accept={IMAGE_TYPES.join(',')}
                onChange={chooseImage}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-5 left-1/2 inline-flex h-11 -translate-x-1/2 items-center rounded-full bg-cream px-6 text-xs font-bold uppercase tracking-[0.12em] whitespace-nowrap text-forest transition-colors duration-300 group-hover:bg-forest group-hover:text-cream"
              >
                {room ? 'Change photo' : 'Add a photo of your room'}
              </span>
              {room && (
                <button
                  type="button"
                  onClick={clearImage}
                  aria-label={`Remove ${room.name}`}
                  className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-full bg-cream text-forest transition-colors duration-300 hover:bg-forest hover:text-cream"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </>
          )}
        </div>
        {!sent && (
          <p id="consult-image-help" aria-live="polite" className={`mt-3 text-sm ${imageError ? 'font-semibold text-maroon' : 'text-forest/75'}`}>
            {imageError || 'Optional. JPG, PNG or WebP, up to 5 MB.'}
          </p>
        )}
      </div>

      {!sent && (
        <div>
          <label htmlFor="consult-notes" className="text-2xl tracking-[-0.015em] sm:text-[2rem]">
            Here&apos;s what I have in mind:
          </label>
          <textarea
            id="consult-notes"
            name="notes"
            rows={3}
            maxLength={2000}
            defaultValue={defaultNotes}
            placeholder="The room, its size, colours you love, anything else that may help."
            className="mt-4 block min-h-28 w-full resize-none rounded-none border-b-2 border-forest/25 bg-transparent py-2 text-lg leading-relaxed outline-none transition-colors field-sizing-content placeholder:text-forest/75 hover:border-forest/50 focus:border-forest sm:text-xl"
          />
          <div className="mt-9 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-7">
            <button type="submit" disabled={sending} className={BUTTON_CLASS}>
              {sending && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {sending ? 'Sending' : 'Request consultation'}
            </button>
            <p className="max-w-60 text-sm leading-relaxed text-forest/75">We only need your name and number. The rest is up to you.</p>
          </div>
          <p aria-live="polite" className="mt-5 min-h-6 font-semibold text-maroon">
            {submission.message}
          </p>
        </div>
      )}
    </form>
  )
}
