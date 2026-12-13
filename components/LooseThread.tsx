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
  /** Come undone across the whole page, writing 404 on its way (not-found page) */
  lost: {
    viewBox: '0 0 1200 440',
    d: 'M-1500 300C-1050 420 -600 200 -260 310C-120 352 30 352 104 284C160 222 212 138 240 62C250 34 276 44 266 72C238 146 180 232 122 296C108 314 116 324 138 322C220 316 300 310 392 306C424 304 420 280 408 256C388 214 372 160 366 112C360 84 340 86 338 114C334 200 328 300 322 372C320 412 350 420 400 412C470 400 540 404 606 404C740 404 736 40 606 40C476 40 472 404 606 404C690 404 752 340 800 284C856 222 908 138 936 62C946 34 972 44 962 72C934 146 876 232 818 296C804 314 812 324 834 322C916 316 996 310 1088 306C1120 304 1116 280 1104 256C1084 214 1068 160 1062 112C1056 84 1036 86 1034 114C1030 200 1024 300 1018 372C1016 412 1046 420 1096 412C1290 380 1700 420 2700 330',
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