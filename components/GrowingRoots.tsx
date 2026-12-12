'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { preload } from 'react-dom'

// For every point of the drawing, when the growth reaches it: 0 at the trunk, 1 at the last
// tip, 16 bits across red and green. Traced from the artwork, so the two belong together.
const TIMING = '/images/roots-growth.png'
const SECONDS = 1.15
// How far through the growth the words below start to come in
const WORDS_AT = 0.42
// GroundLine unrolls first; by this point (ms) its roll has passed over the trunk
const ROLL_PASSED = 310
const MAX_WIDTH = 2200

const VERTEX = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(p.x, 1.0 - p.y);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D art;
uniform sampler2D timing;
uniform float now;
in vec2 uv;
out vec4 colour;

float at(ivec2 p) {
  vec2 c = texelFetch(timing, clamp(p, ivec2(0), textureSize(timing, 0) - 1), 0).rg;
  return (c.r * 255.0 * 256.0 + c.g * 255.0) / 65520.0;
}

void main() {
  // Blended by hand: the two bytes have to be joined before they can be averaged
  vec2 p = uv * vec2(textureSize(timing, 0)) - 0.5;
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  float t = mix(mix(at(i), at(i + ivec2(1, 0)), f.x), mix(at(i + ivec2(0, 1)), at(i + ivec2(1, 1)), f.x), f.y);
  float soft = 0.01;
  float grown = smoothstep(t, t + soft, now * (1.0 + soft));
  colour = vec4(texture(art, uv).rgb * grown, grown);
}`

async function loadBitmap(src: string) {
  const res = await fetch(src)
  if (!res.ok) throw new Error(`${src}: ${res.status}`)
  // The timing is numbers, not colour: take the bytes exactly as they are
  return createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
}

/**
 * The words under the roots (.after-roots) are hidden by a CSS animation that would bring them in
 * by itself after a long wait. This holds that animation, and returns the cue that lets it go.
 */
function holdWords() {
  const waiting = [...document.querySelectorAll('.after-roots')]
    .flatMap((el) => el.getAnimations())
    .filter((a) => Number(a.currentTime ?? 0) < Number(a.effect?.getTiming().delay))
  const first = Math.min(...waiting.map((a) => Number(a.effect?.getTiming().delay)))
  waiting.forEach((a) => a.pause())
  let held = true
  return () => {
    if (!held) return
    held = false
    for (const a of waiting) {
      a.currentTime = first
      a.play()
    }
  }
}

/** Sets the two pictures up for drawing. Returns a function that draws one moment of the growth. */
function prepare(canvas: HTMLCanvasElement, art: TexImageSource, timing: TexImageSource) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)

  const texture = (unit: number, name: string, image: TexImageSource, smooth: boolean) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST)
    if (smooth) gl.generateMipmap(gl.TEXTURE_2D)
    gl.uniform1i(gl.getUniformLocation(program, name), unit)
  }
  texture(0, 'art', art, true)
  texture(1, 'timing', timing, false)

  const now = gl.getUniformLocation(program, 'now')
  return (moment: number) => {
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform1f(now, moment)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

/**
 * The brand's roots, growing down out of the opening words: each one feels its way forward as
 * a fine point and thickens behind it, and every fork sets off at its own pace. The plain
 * picture stands underneath and takes over once they are grown.
 */
export default function GrowingRoots({ src }: { src: string }) {
  // Fetched along with the page, so the roots are ready as soon as the ground is
  preload(TIMING, { as: 'fetch', crossOrigin: 'anonymous' })
  const image = useRef<HTMLImageElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [stage, setStage] = useState<'waiting' | 'growing' | 'grown'>('waiting')

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let live = true
    let frame = 0
    let words: (() => void) | undefined
    // Anyone already scrolling, or arriving part way down, came to read: no waiting
    const onScroll = () => {
      if (window.scrollY > 8) words?.()
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    const grow = async () => {
      const picture = image.current
      const surface = canvas.current
      if (!picture || !surface) return
      const [timing] = await Promise.all([loadBitmap(TIMING), picture.decode()])
      if (!live) return
      // Too late: the picture has already begun to fade in by itself, so leave it be
      if (Number(getComputedStyle(picture).opacity) > 0) return
      surface.width = Math.min(MAX_WIDTH, Math.round(picture.clientWidth * window.devicePixelRatio))
      surface.height = Math.round((surface.width * 9) / 16)
      const draw = prepare(surface, picture, timing)
      if (!draw) return setStage('grown')
      draw(0)
      setStage('growing')
      words = holdWords()
      onScroll()

      let passed = 0
      let last = 0
      const ground = document.querySelector('.ground-line')?.getAnimations()[0]
      const step = (time: number) => {
        if (ground?.playState === 'running' && Number(ground.currentTime ?? 0) < ROLL_PASSED) {
          frame = requestAnimationFrame(step)
          return
        }
        // A slow phone drops frames to finish on time; only a real stall (a hidden tab) is waited out
        if (last) passed += Math.min(0.25, (time - last) / 1000)
        last = time
        const p = Math.min(1, passed / SECONDS)
        draw(1 - Math.pow(1 - p, 1.35)) // slows as the tips thin out
        if (p >= WORDS_AT) words?.()
        if (p < 1) frame = requestAnimationFrame(step)
        else setStage('grown')
      }
      frame = requestAnimationFrame(step)
    }

    grow().catch(() => live && setStage('grown'))
    return () => {
      live = false
      words?.()
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="relative">
      <Image
        ref={image}
        src={src}
        alt=""
        width={1500}
        height={844}
        priority
        quality={90}
        sizes="(max-width: 1500px) 100vw, 1500px"
        className={`aspect-video h-auto w-full ${stage === 'waiting' ? 'roots-waiting' : stage === 'growing' ? 'opacity-0' : ''}`}
      />
      <canvas ref={canvas} aria-hidden="true" className={`absolute inset-0 size-full ${stage === 'growing' ? '' : 'invisible'}`} />
    </div>
  )
}
