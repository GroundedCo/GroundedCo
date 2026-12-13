/**
 * One loose maroon thread for an empty stretch of page. It wanders in from the edge of the
 * screen, loops once, and ends where the eye should go next.
 *
 * Give it a place and a height with `className`. The drawing runs far past its own box, so the
 * page around it needs `overflow-clip` (not `overflow-hidden`, which stops it following the scroll).
 */
const THREADS = {
  /** From the left, then straight down at the bottom right corner */
  drop: {
    viewBox: '0 0 480 280',
    d: 'M-1100 60C-800 130 -420 0 -200 50C-60 82 60 132 180 132C282 132 330 66 286 32C248 4 192 30 204 84C218 150 320 196 410 202C466 206 480 236 480 280',
  },
  /** Short and centred, for phones */
  dropShort: {
    viewBox: '0 0 390 124',
    d: 'M-400 -60C-260 -90 -110 -50 -10 30C50 78 150 86 214 60C252 44 250 8 222 8C190 8 186 52 194 84C197 98 195 110 195 124',
  },
  /** From the right, down to a tag hung at 10% across, 200 down */
  tag: {
    viewBox: '0 0 600 750',
    d: 'M1700 60C1300 -10 780 10 520 50C400 70 330 128 230 128C150 128 110 70 150 36C185 8 232 36 218 86C200 140 60 120 60 200',
  },
  /** The same for phones, where the tag hangs further in */
  tagShort: {
    viewBox: '0 0 600 750',
    d: 'M900 30C760 60 640 10 520 40C430 62 380 110 300 108C225 106 190 60 225 30C258 4 300 30 286 72C270 118 150 100 150 170',
  },
  /** From the left, arriving level at the right */
  arrive: {
    viewBox: '0 0 600 200',
    d: 'M-900 60C-620 30 -240 200 60 170C190 157 250 100 210 56C176 20 120 50 134 108C150 172 330 210 440 160C510 128 550 100 600 100',
  },
}

export default function LooseThread({
  shape,
  onLoad = false,
  still = false,
  width = 3,
  className = '',
}: {
  shape: keyof typeof THREADS
  /** Draw as the page opens, for threads that are on screen from the start */
  onLoad?: boolean
  /** Already there, for threads that hold something up */
  still?: boolean
  width?: number
  className?: string
}) {
  const { viewBox, d } = THREADS[shape]
  return (
    <svg aria-hidden="true" className={`art-thread pointer-events-none overflow-visible ${still ? 'thread-still' : onLoad ? 'thread-now' : ''} ${className}`} viewBox={viewBox} fill="none">
      <path pathLength={1} style={{ strokeWidth: width }} d={d} />
    </svg>
  )
}