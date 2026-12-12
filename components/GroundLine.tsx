/**
 * The ground under the About page's opening words, laid like a rug: a roll travels from left
 * to right, leaving the line behind it and getting smaller as it runs out. CSS only; without
 * motion the line is simply there. GrowingRoots waits for the roll to pass before it starts.
 */
export default function GroundLine({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`ground-track relative z-10 h-0.5 ${className}`}>
      <div className="ground-line h-full origin-left bg-forest" />
      <div className="ground-roll absolute bottom-0 left-[calc(var(--roll)/-2)] size-(--roll) origin-bottom opacity-0">
        <svg viewBox="0 0 40 40" className="ground-spin size-full overflow-visible" fill="none">
          {/* Half circles, each a little wider than the last: the rug seen from its end */}
          <path
            d="M20 20a3 3 0 0 1 6 0a6 6 0 0 1-12 0a9 9 0 0 1 18 0a12 12 0 0 1-24 0a15 15 0 0 1 30 0a18 18 0 0 1-36 0a18 18 0 0 1 36 0"
            className="fill-cream stroke-forest"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  )
}
