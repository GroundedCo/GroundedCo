// One-point perspective: everything on the floor recedes to (200, 205)
const edge = (y: number) => 0.62 * (y - 205)
const across = (y: number) => `M${200 - edge(y)} ${y}H${200 + edge(y)}`
const band = (from: number, to: number) =>
  `M${200 - edge(from)} ${from}H${200 + edge(from)}L${200 + edge(to)} ${to}H${200 - edge(to)}Z`

const TOP = 306
const FOOT = 384

/** A bare room with nothing in it yet but a rug: what stands in until a visitor shows us theirs. */
export default function EmptyRoom({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className={className} fill="none">
      <path d="M0 0H400V500H0Z" className="fill-olive" />
      {/* Floor */}
      <path d="M110 280H290L400 371.7V500H0V371.7Z" className="fill-sage/55" />
      {/* Daylight, falling in from the window */}
      <path d="M146 152H206V232H146Z" className="fill-cream" />
      <g className="stroke-forest/45" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M110 130H290V280H110ZM110 130L0 38.3M290 130L400 38.3M110 280L0 371.7M290 280L400 371.7" />
        <path d="M146 152H206V232H146ZM176 152V232M146 188H206M141 232H211" />
        {/* A lamp */}
        <path d="M252 130V172M252 172C243 173 238 180 237 189H267C266 180 261 173 252 172Z" />
      </g>
      <g className="room-rug">
        <path d={band(TOP, FOOT)} className="fill-forest" />
        <path d={band(316, 321)} className="fill-sage" />
        <path d={band(327, 355)} className="fill-cream" />
        <path d={band(362, 369)} className="fill-sage" />
        {/* A row of diamonds down the middle band */}
        {[-3, -2, -1, 0, 1, 2, 3].map((i) => {
          const x = 200 + i * 23
          return <path key={i} d={`M${x - i * 1.2} 331L${x + 8} 341L${x + i * 1.2} 351L${x - 8} 341Z`} className="fill-forest" />
        })}
        {/* Fringe */}
        <g className="stroke-forest" strokeWidth="1.1" strokeLinecap="round">
          {Array.from({ length: 33 }, (_, i) => {
            const at = i / 16 - 1
            return <path key={i} d={`M${200 + at * edge(FOOT)} ${FOOT}L${200 + at * edge(FOOT + 7)} ${FOOT + 7}`} />
          })}
        </g>
        <path d={across(TOP)} className="stroke-forest" strokeWidth="1.2" />
      </g>
    </svg>
  )
}
