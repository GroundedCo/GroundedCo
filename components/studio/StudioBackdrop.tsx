/**
 * Decorative backdrop for the Studio page, drawn in code: a warm limewash
 * plaster wall, dappled leaf shadow falling from the top left and the curve
 * of a green upholstered chair at the right edge.
 */

// Fine grain and larger mottling for the plaster, as tiling SVG noise.
const grain = svgUri(
  `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .35 0 0 0 0 .25 0 0 0 0 .15 0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
)

// Edge of the chair: everything right of this arc is upholstery.
const CHAIR = 'M150 0C215 230 270 520 300 900V0Z'

function svgUri(svg: string) {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

// ── Leaf shadow ────────────────────────────────────────────────────────────

const LEAF = (l: number, w: number) =>
  `M0 0C${l * 0.3} ${-w} ${l * 0.72} ${-w} ${l} 0C${l * 0.72} ${w} ${l * 0.3} ${w} 0 0Z`

/** A few drooping branches, laid out deterministically so SSR and client agree. */
function branches() {
  const specs = [
    { x: -40, y: -30, angle: 38, length: 620, bend: 0.0011 },
    { x: 120, y: -60, angle: 62, length: 520, bend: -0.0008 },
    { x: -60, y: 220, angle: 18, length: 560, bend: 0.0014 },
    { x: 280, y: -40, angle: 78, length: 360, bend: 0.0018 },
  ]
  const stems: string[] = []
  const leaves: string[] = []
  specs.forEach((s, bi) => {
    let x = s.x
    let y = s.y
    let a = (s.angle * Math.PI) / 180
    let d = `M${x.toFixed(1)} ${y.toFixed(1)}`
    for (let t = 0; t < s.length; t += 8) {
      a += s.bend * 8
      x += Math.cos(a) * 8
      y += Math.sin(a) * 8
      d += `L${x.toFixed(1)} ${y.toFixed(1)}`
      if (t % 40 === 0 && t > 20) {
        const side = (t / 40) % 2 === 0 ? 1 : -1
        const size = 1 - t / s.length / 2
        const jitter = ((t * 37 + bi * 101) % 23) - 11
        const deg = (a * 180) / Math.PI + side * (48 + jitter)
        const l = (58 + ((t + bi * 13) % 30)) * size
        leaves.push(
          `<path d="${LEAF(l, l * 0.3)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)})"/>`,
        )
      }
    }
    stems.push(d)
  })
  return { stems, leaves }
}

const { stems, leaves } = branches()

export default function StudioBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Plaster: warm base, a pool of light, mottling and grain */}
      <div className="absolute inset-0 bg-[#e9dcc4]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_55%_30%,rgba(255,248,232,0.85),transparent_70%)]" />
      {/* One untiled layer, so the mottling never shows a seam */}
      <svg className="absolute inset-0 h-full w-full opacity-40 mix-blend-multiply">
        <filter id="plaster-mottle" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.004 0.006" numOctaves="4" seed="7" />
          <feColorMatrix values="0 0 0 0 .55 0 0 0 0 .42 0 0 0 0 .28 0 0 0 1.4 -.55" />
        </filter>
        <rect width="100%" height="100%" filter="url(#plaster-mottle)" />
      </svg>
      <div className="absolute inset-0 opacity-[0.22] mix-blend-multiply" style={{ backgroundImage: grain }} />

      {/* Dappled leaf shadow, top left */}
      <svg
        className="absolute -left-10 -top-10 h-[760px] w-[900px] max-w-[95vw] mix-blend-multiply opacity-80 [mask-image:radial-gradient(ellipse_80%_80%_at_0%_0%,#000_35%,transparent_85%)]"
        viewBox="0 0 900 760"
        preserveAspectRatio="xMinYMin slice"
      >
        <defs>
          <filter id="leaf-soft" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="2" seed="3" result="warp" />
            <feDisplacementMap in="SourceGraphic" in2="warp" scale="16" />
            <feGaussianBlur stdDeviation="2.6" />
          </filter>
        </defs>
        <g filter="url(#leaf-soft)" fill="rgb(92 70 44 / 0.5)" stroke="rgb(92 70 44 / 0.42)">
          <g strokeWidth="5" fill="none">
            {stems.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
          <g stroke="none" dangerouslySetInnerHTML={{ __html: leaves.join('') }} />
        </g>
      </svg>

      {/* Green bouclé chair curving in from the right edge */}
      <svg
        className="absolute right-0 top-0 hidden h-[1100px] w-[24vw] max-w-[380px] md:block"
        viewBox="0 0 300 1100"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="chair-shade" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#2f3c1f" />
            <stop offset="0.35" stopColor="#4a5a30" />
            <stop offset="1" stopColor="#3b4a27" />
          </linearGradient>
          <filter id="chair-shadow" x="-30%" y="-5%" width="160%" height="110%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="14" />
            <feOffset dx="-14" dy="10" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.35" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="chair-boucle">
            <feTurbulence type="turbulence" baseFrequency="0.45" numOctaves="2" seed="5" />
            <feColorMatrix values="0 0 0 0 .1 0 0 0 0 .13 0 0 0 0 .06 0 0 0 .8 0" />
            <feComposite in2="SourceAlpha" operator="in" />
          </filter>
        </defs>
        <path d={CHAIR} fill="url(#chair-shade)" filter="url(#chair-shadow)" />
        <path d={CHAIR} fill="#000" filter="url(#chair-boucle)" opacity="0.55" />
      </svg>

      {/* Soft fall-off towards the floor */}
      <div className="absolute inset-x-0 bottom-0 h-72 bg-[linear-gradient(180deg,transparent,rgba(150,115,75,0.22))]" />
    </div>
  )
}
