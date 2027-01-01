import type { Kind } from '@/lib/weather/settings'

import styles from './WeatherScene.module.css'

/** The wool, as overlapping curls. Measured from the ground between the sheep's feet. */
const FLEECE = [[-27, -25, 13], [-27, -37, 14], [-13, -45, 15], [4, -47, 15], [19, -41, 14], [24, -28, 13], [10, -23, 15], [-9, -22, 15]]
const CURLS = ['M-31 -36q5 -7 10 -1t-4 7', 'M-14 -45q6 -6 10 1t-5 6', 'M5 -42q6 -6 10 1t-5 6', 'M-17 -26q6 -6 10 1t-5 6', 'M5 -25q5 -6 9 1t-4 5']
const WOOL = '#fbf5e3'
const FACE = '#4a3a2d'

const RAIN = [44, 61, 79, 96, 113, 131, 148, 166, 183, 200, 326, 341, 357, 372, 388, 403]
const SNOW = [48, 74, 101, 127, 152, 178, 204, 229, 258, 284, 309, 334, 358, 384, 402]
const STARS = [[62, 22], [104, 40], [138, 15], [183, 31], [221, 12], [268, 34], [306, 18]]
const FIREFLIES = [[92, 84], [143, 66], [198, 92], [318, 78], [352, 96]]

/** The mascot. Asleep with its legs tucked in at night, otherwise up, looking about. */
function Sheep({ asleep }: { asleep: boolean }) {
  return (
    <g>
      <ellipse cx="0" cy="1" rx="40" ry="4" fill="#01321f" opacity=".16" />
      {asleep
        ? <g fill={FACE}><rect x="-16" y="-5" width="17" height="6" rx="3" /><rect x="7" y="-5" width="17" height="6" rx="3" /></g>
        : <g stroke={FACE} strokeWidth="5.5" strokeLinecap="round"><path d="M-21 -16V-2.5M-10 -14V-2.5M9 -14V-2.5M19 -16V-2.5" /></g>}
      <g transform={asleep ? 'translate(0 12)' : undefined}>
        <g className={styles.breathe}>
          <circle className={styles.tail} cx="-41" cy="-33" r="6" fill={WOOL} />
          <g fill={WOOL}>
            {FLEECE.map(([x, y, r]) => <circle key={`${x},${y}`} cx={x} cy={y} r={r} />)}
            <rect x="-28" y="-44" width="50" height="28" rx="10" />
          </g>
          <g fill="none" stroke="#c9bd9c" strokeWidth="1.6" strokeLinecap="round">{CURLS.map((d) => <path key={d} d={d} />)}</g>
        </g>
        <g transform={asleep ? 'translate(35 -33) rotate(10)' : 'translate(35 -48)'}>
          <g className={asleep ? undefined : styles.look}>
            <ellipse cx="-12" cy="-3" rx="7.5" ry="3.6" fill={FACE} transform="rotate(-18 -12 -3)" />
            <g className={styles.ear}><ellipse cx="12" cy="-3" rx="7.5" ry="3.6" fill={FACE} transform="rotate(18 12 -3)" /></g>
            <path d="M-9 -5C-9 -14 9 -14 9 -5C9 3 7 14 0 14S-9 3 -9 -5Z" fill={FACE} />
            <g fill={WOOL}><circle cx="-6" cy="-11" r="5" /><circle cx="0" cy="-13.5" r="6" /><circle cx="6" cy="-11" r="5" /></g>
            {asleep
              ? <path d="M-6.5 -1q2.4 2.4 4.8 0M1.7 -1q2.4 2.4 4.8 0" fill="none" stroke={WOOL} strokeWidth="1.4" strokeLinecap="round" />
              : (
                <g className={styles.blink}>
                  <g fill="#fff"><circle cx="-4" cy="-1" r="2.7" /><circle cx="4" cy="-1" r="2.7" /></g>
                  <g fill="#1a1714"><circle cx="-3.5" cy="-.8" r="1.5" /><circle cx="4.5" cy="-.8" r="1.5" /></g>
                </g>
              )}
            <path d="M-2.6 8q2.6 2.2 5.2 0" fill="none" stroke="#a98d74" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        </g>
      </g>
    </g>
  )
}

/** A washing line by the workshop. Rugs hang on it only in dry daylight, as they do there. */
function DryingLine({ rug }: { rug: boolean }) {
  return (
    <g>
      <path d="M74 112V52M178 112V52" stroke="#7d5a3c" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M74 55Q126 63 178 55" fill="none" stroke="#7d5a3c" strokeWidth="1.3" />
      {rug && (
        <g className={styles.rug}>
          <path d="M98 58.5Q126 61 154 58.5V97H98Z" fill="#800000" />
          <path d="M103 64.5Q126 66 149 64.5V92H103Z" fill="none" stroke="#fefae0" strokeWidth="1.4" />
          <path d="M126 69L137 78.5L126 88L115 78.5Z" fill="#ccd5ae" />
          <path d="M126 74L131 78.5L126 83L121 78.5Z" fill="#800000" />
          <path d="M100 97v4M105 97v4M110 97v4M115 97v4M120 97v4M125 97v4M130 97v4M135 97v4M140 97v4M145 97v4M150 97v4" stroke="#fefae0" strokeWidth="1.4" />
        </g>
      )}
    </g>
  )
}

const Umbrella = () => (
  <g className={styles.umbrella}>
    <path d="M6 -3V-98" stroke="#7d5a3c" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M-50 -74C-44 -104 56 -104 62 -74Q53 -80 43.5 -74Q34 -80 24.5 -74Q15 -80 6 -74Q-3 -80 -12.5 -74Q-22 -80 -31.5 -74Q-41 -80 -50 -74Z" fill="#800000" />
    <path d="M6 -96.5Q-9 -90 -12.5 -74M6 -96.5Q21 -90 24.5 -74" fill="none" stroke="#fefae0" strokeWidth="1" opacity=".45" />
  </g>
)

const Cloud = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <g className={styles.drift} style={{ animationDelay: `${-x / 30}s` }}>
      <path d="M-24 8a9 9 0 0 1 2 -17a13 13 0 0 1 24 -4a10 10 0 0 1 17 7a7.5 7.5 0 0 1 1 14Z" fill="var(--cloud)" />
    </g>
  </g>
)

/** The mascot out in the weather, at the foot of the weather card. Still for visitors who ask for less motion. */
export default function WeatherScene({ kind, className = '' }: { kind: Kind; className?: string }) {
  const wet = kind === 'rain' || kind === 'storm'
  return (
    <div aria-hidden="true" data-kind={kind} className={`${styles.scene} ${className}`}>
      <svg viewBox="0 0 440 136" preserveAspectRatio="xMidYMax slice" className="block h-34 w-full overflow-visible">
        {kind === 'sunny' && <g className={styles.sun}><circle cx="338" cy="32" r="25" fill="#f0c65a" opacity=".28" /><circle cx="338" cy="32" r="15" fill="#edb93f" /></g>}
        {kind === 'night' && (
          <>
            <path d="M345 18a15 15 0 1 0 13 23a12.5 12.5 0 0 1 -13 -23Z" fill="#f6edc4" />
            {STARS.map(([x, y], i) => <circle key={x} className={styles.star} cx={x} cy={y} r="1.1" fill="#fefae0" style={{ animationDelay: `${-i * 0.9}s` }} />)}
          </>
        )}
        {kind !== 'night' && kind !== 'mist' && <><Cloud x={96} y={28} size={0.8} />{kind !== 'sunny' && <><Cloud x={214} y={22} size={1.1} /><Cloud x={346} y={30} size={0.95} /></>}</>}

        <path d="M0 96Q70 72 150 90T300 84T440 92V136H0Z" fill="var(--hill)" />
        <path d="M0 110Q110 103 220 109T440 107V136H0Z" fill="var(--ground)" />
        <DryingLine rug={kind === 'sunny' || kind === 'cloudy'} />

        {wet && RAIN.map((x, i) => <path key={x} className={styles.drop} d={`M${x + 8} -56l-2 10`} stroke="#eef3ea" strokeWidth="1.4" strokeLinecap="round" style={{ animationDelay: `${-((i * 7) % 16) / 10}s` }} />)}
        <g transform="translate(262 117)">
          {wet && <Umbrella />}
          <Sheep asleep={kind === 'night'} />
        </g>
        {kind === 'snow' && SNOW.map((x, i) => <circle key={x} className={styles.flake} cx={x} cy="-48" r={i % 3 ? 1.6 : 2.3} fill="#fff" style={{ animationDelay: `${-((i * 5) % 15) / 1.7}s` }} />)}
        {kind === 'mist' && [64, 84, 104].map((y, i) => <rect key={y} className={styles.mist} x="-60" y={y} width="560" height="15" rx="7.5" fill="#fff" opacity=".42" style={{ animationDelay: `${-i * 3}s` }} />)}
        {kind === 'night' && FIREFLIES.map(([x, y], i) => (
          <g key={x} className={styles.firefly} style={{ animationDelay: `${-i * 1.7}s` }}>
            <circle cx={x} cy={y} r="5" fill="#e3ee5a" opacity=".22" /><circle cx={x} cy={y} r="1.6" fill="#f1f78f" />
          </g>
        ))}
        {kind === 'storm' && <rect className={styles.flash} x="-400" y="-70" width="1240" height="210" fill="#fefae0" />}
      </svg>
    </div>
  )
}
