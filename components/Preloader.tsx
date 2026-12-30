'use client'

import styles from './Preloader.module.css'

const THREADS = 48
const ROWS = 14

/**
 * Runs while the page is still being read, before anything is painted, so it does not wait for
 * React. It only marks <html>: data-loom (on, then part) and data-weft (the name is being woven).
 * Preloader.module.css draws the rest; PART covers the parting there. A busy phone can start the
 * weaving late, so its end is read from the animations themselves, for up to WEAVE_LIMIT.
 */
const SCRIPT = `(function () {
  var KEY = 'grounded:loom', WARP = 350, WEAVE_LIMIT = 2000, PART = 1250, LONGEST = 3000, FONT_WAIT = 1200;
  try {
    if (sessionStorage.getItem(KEY)) return;
    sessionStorage.setItem(KEY, '1');
  } catch (e) { return }
  var marks = document.documentElement.dataset, start = performance.now(), weaving = 0, font = false;
  marks.loom = 'on';
  var letters = getComputedStyle(document.querySelector('[data-loom-word]')).fontFamily;
  document.fonts.load('40px ' + letters, 'GROUNDED').then(function () { font = true }, function () { font = true });
  function woven() {
    return Array.from(document.querySelectorAll('[data-loom-word]')).every(function (row) {
      return row.getAnimations().every(function (a) { return a.playState === 'finished' });
    });
  }
  var timer = setInterval(function () {
    var now = performance.now() - start;
    var pictures = Array.from(document.querySelectorAll('.hero-stage img'));
    var ready = now >= LONGEST || (pictures.length > 0 && pictures.every(function (p) { return p.complete }));
    if (now < WARP) return;
    if (!weaving && !ready) {
      if (font || now >= FONT_WAIT) { weaving = now; marks.weft = '' }
      return;
    }
    if (!ready || (weaving && now - weaving < WEAVE_LIMIT && !woven())) return;
    clearInterval(timer);
    marks.loom = 'part';
    setTimeout(function () { delete marks.loom; delete marks.weft }, PART);
  }, 50);
})()`

/** One side of the loom. Both sides draw the whole picture, so they line up until they part. */
function Half({ side }: { side: string }) {
  return (
    <div className={`${styles.half} ${side}`}>
      <div className={styles.loom}>
        {Array.from({ length: THREADS }, (_, i) => (
          <i key={i} className={styles.thread} style={{ left: `${((i + 0.5) / THREADS) * 100}%`, animationDelay: `${i * 4}ms` }} />
        ))}
        {Array.from({ length: ROWS }, (_, i) => {
          // Woven from the bottom up, the shuttle turning back at each edge
          const row = ROWS - 1 - i
          return (
            <div
              key={i}
              data-loom-word=""
              className={styles.row}
              style={{
                '--top': `${(row / ROWS) * 100}%`,
                '--bottom': `${100 - ((row + 1) / ROWS) * 100 - 0.3}%`,
                '--left': i % 2 ? '100%' : '0%',
                '--right': i % 2 ? '0%' : '100%',
                animationDelay: `${Math.round((i / (ROWS - 1)) * 600)}ms`,
              } as React.CSSProperties}
            />
          )
        })}
      </div>
    </div>
  )
}

/**
 * The home page's opening: GROUNDED woven on a loom while the pasture loads, then the threads
 * part onto it. Shown once per visit, on a full page load only, and never for more than
 * 3 seconds of waiting. Hidden unless the script above says otherwise.
 */
export default function Preloader() {
  return (
    <div className={styles.preloader} aria-hidden="true">
      <Half side={styles.left} />
      <Half side={styles.right} />
      {/* text/plain in the browser: moving here from another page must not run it */}
      <script
        type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: SCRIPT }}
      />
    </div>
  )
}
