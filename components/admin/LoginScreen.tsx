'use client'

import { useRef, useState, type SyntheticEvent } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { AuthError } from '@supabase/supabase-js'
import { ArrowLeft, Eye, EyeOff, LoaderCircle } from 'lucide-react'

import WarpThreads from '@/components/WarpThreads'
import { createClient } from '@/lib/supabase/client'

type Stage = 'idle' | 'working' | 'done'

// The inset shadow keeps the browser's autofill colour off the page
const FIELD_CLASS =
  'block h-12 w-full rounded-none border-b border-forest/55 bg-transparent text-lg text-forest caret-forest outline-none transition-[border-color,box-shadow] duration-200 hover:border-forest focus:border-forest focus:shadow-[0_1px_0_0_var(--color-forest)] aria-invalid:border-maroon autofill:shadow-[inset_0_0_0_100px_var(--color-cream)] autofill:[-webkit-text-fill-color:var(--color-forest)]'

function explain(error: AuthError) {
  if (error.code === 'invalid_credentials') return 'That email and password don’t match. Check them and try again.'
  if (error.status === 429) return 'Too many tries in a row. Wait a minute, then try again.'
  if (error.name === 'AuthRetryableFetchError') return 'We couldn’t reach the server. Check your connection and try again.'
  return error.message
}

/** Part-woven on arrival; signing in weaves the rest. The timing lives in globals.css (.login-loom). */
function Loom({ stage }: { stage: Stage }) {
  return (
    <div aria-hidden="true" className="relative h-[30svh] min-h-36 overflow-hidden bg-forest lg:h-auto">
      <WarpThreads />
      <div className="login-loom" data-stage={stage}>
        <div className="login-warp" />
        <div className="login-cloth">
          <Image src="/images/loom-rug.webp" alt="" fill priority sizes="(max-width: 1023px) 416px, 60vh" className="object-cover" />
        </div>
        <div className="login-weft">
          <svg className="login-shuttle" viewBox="0 0 96 20" fill="none">
            <path d="M0 10C16 1 30 0 48 0s32 1 48 10c-16 9-30 10-48 10S16 19 0 10Z" fill="#fefae0" />
            <rect x="28" y="6" width="40" height="8" rx="4" fill="#01472e" />
            <path d="M34 6v8m5-8v8m5-8v8m5-8v8m5-8v8m5-8v8" stroke="#ccd5ae" strokeWidth="2.5" />
          </svg>
        </div>
      </div>
    </div>
  )
}

export default function LoginScreen({ denied }: { denied: boolean }) {
  const passwordRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const [stage, setStage] = useState<Stage>('idle')
  const [showPassword, setShowPassword] = useState(false)
  const [rejected, setRejected] = useState(false)
  const [message, setMessage] = useState(denied ? 'Sign in with an admin account to open that page.' : '')

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    if (stage !== 'idle') return

    const data = new FormData(event.currentTarget)
    setStage('working')
    setMessage('')
    setRejected(false)

    const { error } = await createClient().auth.signInWithPassword({
      email: String(data.get('email')),
      password: String(data.get('password')),
    })

    if (error) {
      setStage('idle')
      setMessage(explain(error))
      if (error.code === 'invalid_credentials') {
        setRejected(true)
        passwordRef.current?.select()
      }
      return
    }

    setStage('done')
    router.replace('/admin')
  }

  const busy = stage !== 'idle'

  return (
    <main className="grid min-h-svh grid-rows-[auto_1fr] bg-cream font-sans text-forest selection:bg-sage lg:grid-cols-[minmax(27rem,5fr)_7fr] lg:grid-rows-1">
      <div className="lg:order-last lg:grid">
        <Loom stage={stage} />
      </div>

      <div className="flex flex-col px-6 pb-8 sm:px-12 lg:pb-24 lg:[@media(max-height:720px)]:pb-8">
        <div className="mx-auto flex h-16 w-full max-w-sm items-center justify-between lg:h-24 lg:max-w-none">
          <Link href="/" aria-label="Grounded, home" className="inline-flex min-h-11 items-center font-display text-xl uppercase tracking-tighter">
            Grounded
          </Link>
          <Link href="/" className="group inline-flex min-h-11 items-center gap-2 text-sm text-forest/75 transition-colors duration-200 hover:text-forest">
            <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" strokeWidth={1.5} aria-hidden="true" />
            Back to store
          </Link>
        </div>

        <div className="mx-auto w-full max-w-sm pt-4 lg:my-auto lg:pt-0">
          <h1 className="font-display text-[clamp(2.75rem,5vw,4.5rem)] uppercase leading-none tracking-tighter text-balance">
            Back to the loom
          </h1>
          <p className="mt-3 text-base leading-relaxed text-forest/75 text-balance lg:mt-5">
            Sign in to look after products, orders and the Studio.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 lg:mt-12">
            <div>
              <label htmlFor="login-email" className="block text-base font-semibold">Email</label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                aria-invalid={rejected || undefined}
                aria-describedby="login-message"
                className={FIELD_CLASS}
              />
            </div>

            <div className="mt-6">
              <label htmlFor="login-password" className="block text-base font-semibold">Password</label>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  aria-invalid={rejected || undefined}
                  aria-describedby="login-message"
                  className={`${FIELD_CLASS} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(shown => !shown)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-0 top-0.5 flex size-11 items-center justify-center rounded-full text-forest/75 transition-colors duration-200 hover:bg-forest/5 hover:text-forest"
                >
                  {showPassword
                    ? <EyeOff className="size-5" strokeWidth={1.5} aria-hidden="true" />
                    : <Eye className="size-5" strokeWidth={1.5} aria-hidden="true" />}
                </button>
              </div>
            </div>

            <p id="login-message" role="status" className="mt-5 text-base font-semibold text-maroon text-pretty empty:hidden">
              {message}
            </p>

            <button
              type="submit"
              disabled={busy}
              className="mt-8 inline-flex h-14 w-full items-center justify-center gap-3 rounded-full bg-forest px-10 text-xs font-bold uppercase tracking-[0.16em] text-cream transition-colors duration-300 hover:bg-sage hover:text-forest disabled:cursor-wait disabled:bg-forest disabled:text-cream"
            >
              {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {busy ? 'Signing in' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}
