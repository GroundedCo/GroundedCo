'use client'

import { Fragment, useEffect, useRef } from 'react'

import { readRuns } from '@/lib/about-doc'
import { Paragraphs, renderInline, type AboutEdit } from './inline'
import { prepareRug, RUG_ASPECT, RUG_ENTRY, RUG_EXIT, RUG_STAGES } from './rug-drawing'

const Words = ({ text }: { text: string }) =>
  text.split(/\s+/).filter(Boolean).map((word, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="story-word">{word}</span>
    </Fragment>
  ))

/** A path measured once, so the thread can be let out to wherever the reader has got to. */
interface Thread {
  length: number
  reach: { y: number; at: number }[]
  sewn?: [number, number]
}

function measureThread(path: SVGPathElement, d: string, stitch?: { y: number; from: number; to: number }): Thread {
  path.setAttribute('d', d)
  const length = path.getTotalLength()
  const steps = Math.ceil(length / 4)
  const reach: Thread['reach'] = []
  let lowest = -Infinity
  let sewn: Thread['sewn']
  for (let i = 0; i <= steps; i++) {
    const at = (length * i) / steps
    const p = path.getPointAtLength(at)
    lowest = Math.max(lowest, p.y)
    reach.push({ y: lowest, at })
    if (stitch && Math.abs(p.y - stitch.y) < 0.5 && p.x >= stitch.from && p.x <= stitch.to) {
      sewn = [sewn?.[0] ?? at, at]
    }
  }
  return { length, reach, sewn }
}

/** How much thread is out once everything above this height has been reached. */
function lengthAt({ reach }: Thread, y: number) {
  let low = 0
  let high = reach.length
  while (low < high) {
    const mid = (low + high) >> 1
    if (reach[mid].y <= y) low = mid + 1
    else high = mid
  }
  return low ? reach[low - 1].at : 0
}

/** Solid thread, except where it is sewn: there it goes in and out. */
function dashes(out: number, sewn?: [number, number]) {
  if (!sewn || out <= sewn[0]) return `${out} 99999`
  const [from, to] = sewn
  const parts = [from]
  let at = from
  while (at < to && at < out) {
    parts.push(8)
    at += 8
    const stitch = Math.max(0.01, Math.min(11, out - at))
    parts.push(stitch)
    at += stitch
  }
  if (out > at) parts[parts.length - 1] += out - at
  return [...parts, 99999].join(' ')
}

// The ball's strands, for a ball one unit across the middle to its edge
const STRANDS = [
  'M-.96 -.2Q0 -.75 .9 -.42', 'M-1 .05Q0 -.5 .98 -.14', 'M-.96 .3Q0 -.2 1 .12', 'M-.84 .54Q0 .1 .92 .38',
  'M-.3 -.95Q-.75 0 -.36 .92', 'M0 -1Q-.45 0 -.08 1', 'M.3 -.95Q-.12 0 .22 .97', 'M.58 -.8Q.25 0 .5 .86',
  'M-.75 -.66Q.1 -.3 .62 .78', 'M-.5 -.86Q.35 -.4 .86 .5', 'M-.9 -.42Q-.2 0 .34 .94',
]

const clamp = (v: number) => Math.min(1, Math.max(0, v))

/**
 * The About page's introduction. A thread leaves the tip of the longest root, sews under the
 * opening line, and is woven into a rug that goes from sketch to blueprint to cloth as it is
 * scrolled past. It then runs through the photographs of the wool below ([data-wool]), bringing
 * each one in, and ends wound into a ball. Without motion (or script) the words stand as plain
 * text beside a finished rug, which is also how they are shown while being edited in admin.
 */
export default function Story({ lead, line, rest, story, edit }: { lead: string; line: string; rest: string; story: string; edit?: AboutEdit }) {
  const root = useRef<HTMLElement>(null)
  const opening = useRef<HTMLDivElement>(null)
  const aside = useRef<HTMLParagraphElement>(null)
  const words = useRef<HTMLDivElement>(null)
  const rug = useRef<HTMLCanvasElement>(null)
  const inward = useRef<SVGPathElement>(null)
  const onward = useRef<SVGPathElement>(null)
  const needle = useRef<SVGGElement>(null)
  const ball = useRef<SVGGElement>(null)

  const editing = !!edit
  // Measured again whenever the words change. While they are being typed, changes of size are enough
  const wording = editing ? '' : [lead, line, rest, story].join('\n')

  useEffect(() => {
    const section = root.current
    const canvas = rug.current
    const first = inward.current
    const second = onward.current
    const pin = needle.current
    const wound = ball.current
    const text = opening.current
    if (!section || !canvas || !first || !second || !pin || !wound || !text) return
    const wool = document.querySelector('[data-wool]')
    const photos = [...(wool?.querySelectorAll('[data-wool-photo]') ?? [])]
    const lastLabel = [...(wool?.querySelectorAll('[data-wool-label]') ?? [])].at(-1)

    const still = editing || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const drawRug = prepareRug(canvas)
    const wordEls = [...section.querySelectorAll<HTMLElement>('.story-word')]
    const stageEls = [...section.querySelectorAll<HTMLElement>('.story-stage')]
    let threads: [Thread, Thread] | undefined
    let wordSpots: number[] = []
    let stageSpots: number[] = []
    let rugBox = { top: 0, height: 0 }
    let live = true
    let ready = still
    let frame = 0
    let last = 0
    let photoSpots: { top: number; at: number }[] = []
    let yarn = { x: 0, y: 0, r: 0 }
    // How much of the first thread, the rug, the second thread and the ball is on show
    const now = [0, 0, 0, 0]

    const layout = () => {
      const base = section.getBoundingClientRect()
      const spot = (el: Element) => {
        const r = el.getBoundingClientRect()
        return { left: r.left - base.left, right: r.right - base.left, top: r.top - base.top, bottom: r.bottom - base.top, width: r.width, height: r.height }
      }
      const narrow = base.width < 768
      const content = spot(text)
      const cloth = spot(canvas)
      const tip = document.querySelector('[data-root-tip]')
      const cards = photos.map(spot)
      const from = tip ? spot(tip) : { left: base.width / 2, top: 0 }
      const left = content.left - (narrow ? 12 : 34)
      const right = narrow ? base.width - 12 : Math.min(base.width - 24, content.left + (text.parentElement?.clientWidth ?? content.width) - 60)

      const sewn = section.querySelector('[data-sewn]')
      const p = sewn && spot(sewn)
      // Down from the root and over to the margin
      const drop = content.top - from.top
      let d = `M${from.left} ${from.top}C${from.left} ${from.top + drop * 0.75} ${left} ${from.top + drop * 0.15} ${left} ${content.top + 6}`
      const bend = narrow ? 14 : 26
      const seam = p ? p.bottom : content.bottom + 20
      d += `V${seam - bend}Q${left} ${seam} ${left + bend} ${seam}H${right - bend}Q${right} ${seam} ${right} ${seam + bend}`
      // Down the other side, then across to the corner of the rug
      const passed = narrow && aside.current ? spot(aside.current).bottom : content.bottom
      const entry = { x: cloth.left + cloth.width * RUG_ENTRY.x, y: cloth.top + cloth.height * RUG_ENTRY.y }
      const turn = Math.max(seam + bend, Math.min(passed, entry.y - 70))
      const fall = entry.y - turn
      d += `V${turn}`
      if (narrow) {
        d += `C${right} ${turn + fall * 0.95} ${entry.x} ${turn + fall * 0.05} ${entry.x} ${entry.y}`
      } else {
        // With room to spare it takes a loop on the way
        const x = (right + entry.x) / 2
        const y = turn + fall * 0.55
        const r = Math.min(34, fall * 0.2)
        d += `C${right} ${y + r * 0.4} ${x + r * 5} ${y + r} ${x} ${y + r}`
        d += `C${x - r * 1.5} ${y + r} ${x - r * 1.5} ${y - r} ${x} ${y - r}`
        d += `C${x + r * 1.5} ${y - r} ${x + r * 1.2} ${y + r * 1.1} ${x - r * 2} ${y + r * 0.7}`
        d += `C${x - r * 7} ${y} ${entry.x} ${y - r} ${entry.x} ${entry.y}`
      }

      // Out of the last corner of the rug and on to the wool
      const exit = { x: cloth.left + cloth.width * RUG_EXIT.x, y: cloth.top + cloth.height * RUG_EXIT.y }
      const middle = (i: number) => cards[i].left + cards[i].width / 2
      const end = cards.length ? { x: middle(0), y: cards[0].top } : { x: base.width / 2, y: base.height }
      let e = `M${exit.x} ${exit.y}`
      const below = narrow && words.current ? spot(words.current) : null
      if (below && below.top > exit.y) {
        e += `C${exit.x} ${exit.y + 34} ${right} ${exit.y + 4} ${right} ${below.top + 6}V${below.bottom}`
        const gap = end.y - below.bottom
        e += `C${right} ${below.bottom + gap * 0.8} ${end.x} ${below.bottom + gap * 0.2} ${end.x} ${end.y}`
      } else {
        const gap = end.y - exit.y
        e += `C${exit.x} ${exit.y + gap * 0.8} ${end.x} ${exit.y + gap * 0.25} ${end.x} ${end.y}`
      }

      // In at the top of each photograph, behind it, and out towards the next
      const entries: string[] = []
      cards.forEach((card, i) => {
        entries.push(e)
        const x = middle(i)
        const next = cards[i + 1]
        if (next && narrow) {
          const gap = next.top - card.bottom
          e += `V${card.bottom}C${x} ${card.bottom + gap * 0.75} ${middle(i + 1)} ${next.top - gap * 0.75} ${middle(i + 1)} ${next.top}`
        } else if (next) {
          const y = card.top + (next.top - card.top) * 0.4
          e += `C${x} ${y + 24} ${card.right - card.width * 0.2} ${y + 10} ${card.right} ${y}`
          e += `C${card.right + card.width * 0.22} ${y - 14} ${middle(i + 1)} ${y - 34} ${middle(i + 1)} ${next.top}`
        } else if (lastLabel) {
          const label = spot(lastLabel)
          if (narrow) {
            // Out at the side, to a ball sitting on top of the last word
            const r = Math.min(36, (card.left - label.left) * 0.34)
            yarn = { r, x: label.left + r + 4, y: label.top - r - 12 }
            const y = yarn.y - r - 46
            e += `C${x} ${card.top + 40} ${card.left + 60} ${y} ${card.left} ${y}C${card.left - 30} ${y} ${yarn.x} ${y} ${yarn.x} ${yarn.y - r * 0.7}`
          } else {
            const r = Math.min(38, card.width * 0.11)
            yarn = { r, x: card.right - r - 6, y: Math.max(card.bottom + r + 14, (label.top + label.bottom) / 2) }
            e += `C${x} ${card.top + card.height * 0.5} ${yarn.x} ${card.bottom - card.height * 0.4} ${yarn.x} ${card.bottom}V${yarn.y - r * 0.7}`
          }
        }
      })
      photoSpots = entries.map((sofar, i) => {
        second.setAttribute('d', sofar)
        return { top: cards[i].top, at: second.getTotalLength() }
      })

      threads = [
        measureThread(first, d, p ? { y: seam, from: p.left, to: p.right } : undefined),
        measureThread(second, e),
      ]
      rugBox = { top: cloth.top, height: cloth.height }
      // Read along the line as well as down the page, so the words light in reading order
      wordSpots = wordEls.map((el) => {
        const w = spot(el)
        return w.top + (w.left / base.width) * w.height
      })
      stageSpots = stageEls.map((el) => spot(el).bottom)
    }

    const show = () => {
      if (!threads) return
      const paths = [first, second]
      pin.style.opacity = '0'
      threads.forEach((thread, i) => {
        const out = now[i * 2]
        paths[i].style.visibility = out > 1 ? 'visible' : 'hidden'
        paths[i].style.strokeDasharray = dashes(out, thread.sewn)
        if (still || out < 2 || out > thread.length - 3) return
        const a = paths[i].getPointAtLength(out - 1)
        const b = paths[i].getPointAtLength(out + 1)
        const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
        pin.style.opacity = '1'
        pin.setAttribute('transform', `translate(${b.x} ${b.y}) rotate(${angle})`)
      })
      drawRug?.(now[1])
      // The ball turns as it takes up thread
      wound.style.visibility = now[3] > 0.01 ? 'visible' : 'hidden'
      wound.setAttribute('transform', `translate(${yarn.x} ${yarn.y}) rotate(${(1 - now[3]) * -560}) scale(${yarn.r * (0.15 + now[3] * 0.85)})`)
    }

    const step = (time: number) => {
      frame = 0
      if (!threads || !ready) return
      const tall = window.innerHeight
      const top = section.getBoundingClientRect().top
      const reached = tall * 0.62 - top
      const starts = tall * 0.8
      const ends = Math.max(tall * 0.1, tall * 0.46 - rugBox.height / 2)
      const made = clamp((starts - (top + rugBox.top)) / (starts - ends))
      const aim = [
        lengthAt(threads[0], reached),
        made,
        now[1] > 0.97 ? lengthAt(threads[1], reached) : 0,
        yarn.r && now[2] > threads[1].length - 12 ? 1 : 0,
      ]
      const pace = 1 - Math.exp(-Math.min(64, last ? time - last : 16) / 170)
      last = time
      let moving = false
      aim.forEach((to, i) => {
        const gap = to - now[i]
        const close = i % 2 ? 0.0008 : 0.4
        if (Math.abs(gap) < close) now[i] = to
        else {
          now[i] += gap * (i === 3 ? pace * 0.35 : pace)
          moving = true
        }
      })
      const lit = tall * 0.72 - top
      wordEls.forEach((el, i) => el.toggleAttribute('data-lit', wordSpots[i] < lit))
      show()
      // Once in, a photograph stays. Anyone who has run ahead of the thread is not kept waiting
      photoSpots.forEach(({ top: y, at }, i) => {
        if (photos[i].hasAttribute('data-woven')) return
        if ((now[2] > 0 && now[2] >= at - 2) || y < tall * 0.42 - top) photos[i].setAttribute('data-woven', '')
      })
      // On phones these words come after the rug, so they also wait until they can be seen
      stageEls.forEach((el, i) =>
        el.toggleAttribute('data-on', now[1] >= RUG_STAGES[Number(el.dataset.stage)] && stageSpots[i] < tall * 0.8 - top),
      )
      const toWind = now[2] > threads[1].length - 12 && aim[3] === 0 && yarn.r > 0
      if (moving || toWind || (now[1] > 0.97 && aim[2] === 0 && reached > rugBox.top + rugBox.height)) frame = requestAnimationFrame(step)
      else last = 0
    }
    const wake = () => {
      frame ||= requestAnimationFrame(step)
    }

    const refit = () => {
      layout()
      if (still && threads) {
        now.splice(0, 4, threads[0].length, 1, threads[1].length, 1)
        show()
      } else wake()
    }

    if (!still) [section, wool].forEach((el) => el?.setAttribute('data-live', ''))
    refit()
    const observer = new ResizeObserver(refit)
    observer.observe(section)
    if (wool) observer.observe(wool)
    if (!still) {
      window.addEventListener('scroll', wake, { passive: true })
      window.addEventListener('resize', wake)
    }

    // The thread waits for the roots, which bring the words in once they have grown
    void Promise.allSettled([...text.getAnimations().map((a) => a.finished), document.fonts.ready]).then(() => {
      if (!live) return
      ready = true
      refit()
    })

    return () => {
      live = false
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', wake)
      ;[section, wool].forEach((el) => el?.removeAttribute('data-live'))
    }
  }, [editing, wording])

  return (
    <section ref={root} className="story relative">
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <defs>
          {/* The thread starts in the colour of the root it grows from */}
          <linearGradient id="story-thread" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="130">
            <stop offset="0" stopColor="#cd9c65" />
            <stop offset="1" stopColor="var(--color-maroon)" />
          </linearGradient>
        </defs>
        <path ref={inward} className="invisible fill-none stroke-[url(#story-thread)] stroke-2 [stroke-linecap:round]" />
        <path ref={onward} className="invisible fill-none stroke-maroon stroke-2 [stroke-linecap:round]" />
        <g ref={ball} className="invisible">
          <circle r="1" className="fill-maroon" />
          {STRANDS.map((d, i) => (
            <path key={d} d={d} className="fill-none [stroke-linecap:round]" stroke={i % 3 ? '#5e0000' : '#b5474a'} strokeWidth="0.07" />
          ))}
        </g>
        <g ref={needle} opacity="0">
          <path
            fillRule="evenodd"
            d="M-5 0C-5 -2.6 -1 -3 3 -2.7L32 0L3 2.7C-1 3 -5 2.6 -5 0ZM-2.5 0C-2.5 1.1 4 1.1 4 0C4 -1.1 -2.5 -1.1 -2.5 0Z"
            className="fill-forest"
          />
        </g>
      </svg>

      <div className="relative mx-auto max-w-6xl px-6 pb-24 pt-24 md:px-12 md:pb-32 md:pt-32">
        <div ref={opening} className="after-roots">
          {(lead || edit) && (
            <p className="max-w-[26rem] text-lg leading-[1.6] text-forest/80 text-balance sm:text-xl">
              {edit ? edit.text({ path: 'lead', value: lead, label: 'Lead-in', marks: ['bold'] }) : renderInline(lead)}
            </p>
          )}
          <p className="mt-5 text-[clamp(2.6rem,6.4vw,5.5rem)] leading-[1.08] tracking-[-0.035em] text-balance md:mt-7">
            {edit
              ? edit.text({ path: 'line', value: line, label: 'Large line', marks: ['seam'] })
              : readRuns(line).map(({ text, mark }, i) => (
                  <Fragment key={i}>
                    {i > 0 && ' '}
                    {mark === 'seam' ? (
                      <span data-sewn="" className={`mb-[0.22em] block w-fit pb-[0.06em] ${text.length <= 16 ? 'whitespace-nowrap' : ''}`}>
                        <Words text={text} />
                      </span>
                    ) : (
                      <Words text={text} />
                    )}
                  </Fragment>
                ))}
          </p>        </div>

        <div className="mt-12 grid gap-y-16 md:mt-44 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-x-16 md:gap-y-8 lg:gap-x-24">
          {(rest || edit) && (
            <p ref={aside} className="max-w-[34rem] text-lg leading-[1.7] text-pretty md:col-start-2 md:self-end md:text-xl">
              {edit ? edit.text({ path: 'rest', value: rest, label: 'Beside the rug, larger', marks: ['bold'] }) : renderInline(rest)}
            </p>
          )}
          <canvas
            ref={rug}
            role="img"
            aria-label="A rug being made: a pencil sketch of a sun over spreading roots, then a measured blueprint, then the finished weave"
            style={{ aspectRatio: RUG_ASPECT }}
            className={`mx-auto w-[min(76vw,21rem)] md:col-start-1 md:row-start-1 md:-ml-[2.5rem] md:w-full md:max-w-[29rem] ${rest || edit ? 'md:row-span-2' : ''}`}
          />
          {(story || edit) && (
            <div ref={words} className={`max-w-[34rem] space-y-5 text-base leading-[1.8] text-forest/80 sm:text-[17px] md:col-start-2 ${rest || edit ? 'md:self-start' : 'md:self-center'}`}>
              {edit
                ? edit.text({ path: 'story', value: story, label: 'Beside the rug', multi: true, marks: ['sketch', 'blueprint', 'woven', 'bold'] })
                : <Paragraphs text={story} />}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
