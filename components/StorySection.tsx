import Image from 'next/image'
import Link from 'next/link'
import { ROOTS_IMAGE } from '@/lib/about-page'

/** The way into the About page from the home page: its roots, and one line of its story. */
export default function StorySection({ rootsImage }: { rootsImage?: string }) {
  // overflow-clip, not hidden: a hidden box counts as a scroller, and the thread and roots would follow it instead of the page
  return (
    <section data-nav-theme="light" aria-labelledby="story-heading" className="relative -mt-13 overflow-clip text-center text-forest sm:-mt-18">
      {/* One loose thread, wandering in from the rugs above and down into the story. It fills the
          foot of the section before, so this one has no ground of its own to cover it with */}
      <div aria-hidden="true" className="mb-4 sm:mb-5">
        <svg className="art-thread block h-auto w-full sm:hidden" viewBox="0 0 390 124" fill="none">
          <path pathLength={1} style={{ strokeWidth: 2.5 }} d="M-10 30C50 78 150 86 214 60 252 44 250 8 222 8 190 8 186 52 194 84 197 98 195 110 195 122" />
        </svg>
        <svg className="art-thread relative left-1/2 hidden h-[190px] w-[1280px] -translate-x-1/2 overflow-visible sm:block" viewBox="0 0 1280 190" fill="none">
          <path pathLength={1} style={{ strokeWidth: 3 }} d="M-700 60C-400 10-200 10 0 60 200 112 440 130 620 96 712 78 716 14 662 12 606 10 610 84 632 126 642 146 640 164 640 188" />
        </svg>
      </div>
      <p className="mb-5 font-sans text-xs font-bold uppercase tracking-[0.2em] text-forest/75 sm:text-sm">Our story</p>
      <h2 id="story-heading" className="px-4 font-display text-[clamp(3rem,9.4vw,9rem)] uppercase leading-[0.95] tracking-tighter">
        A rug should <br />
        anchor a room.
      </h2>
      <div className="relative mt-[calc(-6px-1.9vw)] h-[clamp(300px,46vw,430px)]">
        {/* Multiplied, so the artwork's white paper becomes the page; the tips fade out behind the button */}
        <div className="story-roots absolute inset-y-0 left-1/2 w-[min(1000px,118%)] -translate-x-1/2 mix-blend-multiply">
          <Image
            src={rootsImage || ROOTS_IMAGE}
            alt=""
            fill
            quality={90}
            sizes="(max-width: 640px) 540px, (max-width: 850px) 118vw, 1000px"
            className="object-cover object-top [mask-image:linear-gradient(to_bottom,black_58%,transparent_94%)]"
          />
        </div>
        <Link
          href="/about"
          className="absolute bottom-11 left-1/2 inline-flex h-13 -translate-x-1/2 items-center justify-center rounded-full bg-forest px-9 font-sans text-xs font-bold uppercase tracking-[0.16em] whitespace-nowrap text-cream transition-colors duration-300 hover:bg-sage hover:text-forest"
        >
          See how we make them
        </Link>
      </div>
    </section>
  )
}
