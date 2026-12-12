'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState, type ChangeEvent, type SyntheticEvent } from 'react'
import { ImagePlus, LoaderCircle, X } from 'lucide-react'

const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

type SubmissionState =
  | { status: 'idle'; message: '' }
  | { status: 'submitting'; message: '' }
  | { status: 'success'; message: string; name: string }
  | { status: 'error'; message: string }

// What people come for. Each answer brings its own photograph, and a question that makes the
// notes easier to write
const TOPICS = [
  {
    id: 'rug',
    label: 'Choosing a rug',
    ask: 'Which room is it for, and what is it like?',
    src: '/images/prana-living-room.jpg',
    // The living room again, closer in on the rug
    crop: 'object-[42%_100%] origin-[42%_88%] scale-[1.55]',
  },
  {
    id: 'size',
    label: 'The right size',
    ask: 'Roughly how big is the room, and what will stand on the rug?',
    src: '/images/hero-rug-pasture-portrait.png',
    crop: 'object-[50%_58%]',
  },
  {
    id: 'colours',
    label: 'Colours',
    ask: 'Which colours are in the room already, and which do you love?',
    src: '/images/yarn/yarn_green_1774982932059.png',
    crop: 'object-[50%_60%]',
  },
  {
    id: 'own',
    label: 'My own design',
    ask: 'What do you have in mind? A rough idea is enough.',
    src: '/images/wool_process/5_spinning.png',
    crop: 'object-center',
  },
] as const

export type Topic = (typeof TOPICS)[number]['id']

const GENERAL_ASK = 'The room, its size, the colours you love. Whatever comes to mind.'
const PHOTO_SIZES = '(max-width: 1023px) 100vw, 45vw'

// The inset shadow keeps the browser's autofill colour off the page
const FIELD_CLASS =
  'block w-full rounded-none border-b border-forest/55 bg-transparent text-lg text-forest caret-forest outline-none transition-[border-color,box-shadow] duration-200 hover:border-forest focus:border-forest focus:shadow-[0_1px_0_0_var(--color-forest)] autofill:shadow-[inset_0_0_0_100px_var(--color-cream)]'
const LABEL_CLASS = 'block text-base font-semibold'
const QUESTION_CLASS = 'text-xl font-semibold tracking-[-0.01em] text-balance'

function Optional() {
  return <span className="font-normal text-forest/75"> (optional)</span>
}

/** The consultation page: a photograph that answers what the visitor picks, beside a short form. */
export default function ConsultationForm({
  heading,
  intro,
  defaultNotes = '',
  defaultTopic,
}: {
  heading: string
  intro: string
  defaultNotes?: string
  defaultTopic?: Topic
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const thanksRef = useRef<HTMLHeadingElement>(null)
  const submissionInFlightRef = useRef(false)
  const [picked, setPicked] = useState<Topic[]>(defaultTopic ? [defaultTopic] : [])
  // The photograph on show, and the one it rolls out over
  const [photo, setPhoto] = useState<{ now?: Topic; before?: Topic }>({ now: defaultTopic, before: defaultTopic })
  const [room, setRoom] = useState<{ name: string; url: string } | null>(null)
  const [imageError, setImageError] = useState('')
  const [submission, setSubmission] = useState<SubmissionState>({ status: 'idle', message: '' })

  // Let go of each preview once it is replaced or the page is left
  useEffect(() => {
    if (!room) return
    return () => URL.revokeObjectURL(room.url)
  }, [room])

  // The form gives way to the thanks, so take the reader to the top
  useEffect(() => {
    if (submission.status !== 'success') return
    thanksRef.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [submission.status])

  function toggleTopic(id: Topic) {
    const next = picked.includes(id) ? picked.filter((t) => t !== id) : [...picked, id]
    setPicked(next)
    const now = next.at(-1)
    if (now !== photo.now) setPhoto({ now, before: photo.now })
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submissionInFlightRef.current) return

    const formData = new FormData(event.currentTarget)
    // The team reads one note, so what was picked goes at the top of it
    const topics = TOPICS.filter((t) => picked.includes(t.id)).map((t) => t.label)
    if (topics.length > 0) {
      const notes = String(formData.get('notes') ?? '').trim()
      formData.set('notes', [`Help with: ${topics.join(', ')}`, notes].filter(Boolean).join('\n\n'))
    }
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
  const ask = TOPICS.find((t) => t.id === picked.at(-1))?.ask ?? GENERAL_ASK
  const headingClass = 'font-display uppercase leading-[0.98] tracking-tighter text-balance'

  // The one on show lies on top; the one before it stays underneath until it is covered
  const layer = (id?: Topic) =>
    id === photo.now ? `z-2 ${photo.now !== photo.before ? 'photo-unroll' : ''}` : id === photo.before ? 'z-1' : 'invisible'

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:gap-y-10 xl:gap-x-24">
      {!sent && (
        <header className="lg:col-start-2">
          <h1 className={`${headingClass} text-[clamp(3rem,5.4vw,4.75rem)] text-maroon`}>{heading}</h1>
          <p className="mt-4 max-w-[34rem] text-[17px] leading-[1.7] text-forest/80 text-pretty">{intro}</p>
        </header>
      )}

      {/* The photograph stays in view beside the form */}
      <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <div className="relative isolate aspect-[4/3] overflow-hidden bg-olive lg:sticky lg:top-6 lg:aspect-auto lg:h-[calc(100svh-7.5rem)] lg:max-h-[54rem] lg:min-h-[32rem]">
          <div className={`absolute inset-0 ${layer()}`}>
            <Image
              src="/images/prana-living-room.jpg"
              alt="A pale hand-woven wool rug in a bright living room that opens onto a garden"
              fill
              preload
              quality={90}
              sizes={PHOTO_SIZES}
              className="object-cover object-[50%_100%] lg:object-[46%_50%]"
            />
          </div>
          {TOPICS.map((topic) => (
            <div key={topic.id} className={`absolute inset-0 overflow-hidden ${layer(topic.id)}`}>
              <Image src={topic.src} alt="" fill sizes={PHOTO_SIZES} className={`object-cover ${topic.crop}`} />
            </div>
          ))}
          {room && (
            // eslint-disable-next-line @next/next/no-img-element -- a local preview, never uploaded to be optimised
            <img key={room.url} src={room.url} alt="Your room" className="photo-unroll absolute inset-0 z-3 size-full object-cover" />
          )}
        </div>
      </div>

      {sent ? (
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <h1 ref={thanksRef} tabIndex={-1} className={`${headingClass} text-[clamp(3rem,5.4vw,4.75rem)] text-maroon wrap-anywhere outline-none focus-visible:shadow-none`}>
            Thank you, {submission.name}.
          </h1>
          <p className="mt-5 max-w-md text-lg leading-[1.7] text-forest/80">{submission.message}</p>
          <Link href="/" className="group mt-6 inline-flex min-h-11 items-center text-base font-semibold">
            <span className="border-b border-forest/50 pb-0.5 transition-colors duration-300 group-hover:border-forest">See our rugs</span>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} encType="multipart/form-data" className="space-y-11 lg:col-start-2">
          <fieldset>
            <legend className={QUESTION_CLASS}>What would you like help with?</legend>
            <p className="mt-1 text-base text-forest/75">Pick as many as you like.</p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {TOPICS.map((topic) => (
                <label
                  key={topic.id}
                  className="inline-flex h-12 cursor-pointer select-none items-center rounded-full border border-forest/45 px-4.5 text-base whitespace-nowrap transition-colors duration-300 hover:border-forest hover:bg-sage/50 has-checked:border-forest has-checked:bg-forest has-checked:text-cream has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-forest"
                >
                  <input type="checkbox" checked={picked.includes(topic.id)} onChange={() => toggleTopic(topic.id)} className="sr-only" />
                  {topic.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="consult-notes" className={QUESTION_CLASS}>
              Tell us about your room
              <Optional />
            </label>
            <p id="consult-ask" className="mt-1 text-base text-forest/75">{ask}</p>
            <textarea
              id="consult-notes"
              name="notes"
              rows={2}
              maxLength={1900}
              defaultValue={defaultNotes}
              aria-describedby="consult-ask"
              className={`${FIELD_CLASS} mt-2 min-h-20 resize-none py-2 leading-relaxed field-sizing-content`}
            />

            {/* The file input covers the whole row, so it can be clicked or dropped on */}
            <div className="mt-5 flex items-center gap-3">
              <div className="group relative flex min-h-16 min-w-0 flex-1 items-center gap-4 rounded-2xl border border-dashed border-forest/45 px-4 py-2.5 transition-colors duration-300 hover:border-forest hover:bg-sage/30 has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-forest">
                {room ? (
                  // eslint-disable-next-line @next/next/no-img-element -- a local preview, never uploaded to be optimised
                  <img src={room.url} alt="" className="size-11 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-maroon text-cream" aria-hidden="true">
                    <ImagePlus className="size-5" strokeWidth={1.5} />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate text-base font-semibold" aria-hidden="true">
                    {room ? room.name : 'Add a photo of your room'}
                  </span>
                  <span id="consult-image-help" aria-live="polite" className={`block text-sm ${imageError ? 'font-semibold text-maroon' : 'text-forest/75'}`}>
                    {imageError || (room ? 'Tap to change it' : 'JPG, PNG or WebP, up to 5 MB')}
                  </span>
                </span>
                <input
                  ref={fileInputRef}
                  name="image"
                  type="file"
                  aria-label={room ? `Change the photo of your room, ${room.name}` : 'Add a photo of your room (optional)'}
                  aria-describedby="consult-image-help"
                  accept={IMAGE_TYPES.join(',')}
                  onChange={chooseImage}
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                />
              </div>
              {room && (
                <button
                  type="button"
                  onClick={clearImage}
                  aria-label={`Remove ${room.name}`}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full border border-forest/45 transition-colors duration-300 hover:border-forest hover:bg-forest hover:text-cream"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <fieldset>
            <legend className={QUESTION_CLASS}>How can we reach you?</legend>
            <div className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              <div>
                <label htmlFor="consult-name" className={LABEL_CLASS}>Your name</label>
                <input id="consult-name" name="name" type="text" autoComplete="name" required maxLength={120} className={`${FIELD_CLASS} h-12`} />
              </div>
              <div>
                <label htmlFor="consult-mobile" className={LABEL_CLASS}>Mobile number</label>
                <input
                  id="consult-mobile"
                  name="mobileNumber"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  minLength={10}
                  maxLength={20}
                  className={`${FIELD_CLASS} h-12`}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="consult-email" className={LABEL_CLASS}>
                  Email
                  <Optional />
                </label>
                <input id="consult-email" name="email" type="email" autoComplete="email" maxLength={254} className={`${FIELD_CLASS} h-12`} />
              </div>
            </div>
          </fieldset>

          <div>
            <p aria-live="polite" className="mb-4 font-semibold text-maroon empty:hidden">
              {submission.message}
            </p>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex h-14 w-full items-center justify-center gap-3 rounded-full bg-forest px-10 text-xs font-bold uppercase tracking-[0.16em] whitespace-nowrap text-cream transition-colors duration-300 hover:bg-sage hover:text-forest disabled:cursor-wait disabled:opacity-65 sm:w-auto"
            >
              {sending && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {sending ? 'Sending' : 'Request consultation'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
