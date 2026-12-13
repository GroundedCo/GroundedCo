/**
 * One colouring soaking up through a rug to replace the one before it, the way
 * dye climbs yarn: from the bottom, every thread at its own pace. Drawn on a
 * canvas laid over the rug's picture; where it has arrived it is opaque.
 */

const VERTEX = `
attribute vec2 a;
varying vec2 v;
void main() {
  v = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5);
  gl_Position = vec4(a, 0.0, 1.0);
}`

const FRAGMENT = `
precision highp float;
varying vec2 v;
uniform sampler2D rug;
uniform float progress;
uniform float turned;  // 1 when the rug lies on its side
uniform float hidden;  // share of the rug out of sight below the fold
uniform float aspect;  // width over height, as it lies
uniform float seed;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030) + seed);
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  float up = mix(1.0 - v.y, 1.0 - v.x, turned);
  float across = mix(v.x, 1.0 - v.y, turned) * aspect;
  float climb = clamp((up - hidden) / (1.0 - hidden), 0.0, 1.0);

  // Broad swells, then fingers, then single threads
  float lag = 0.50 * noise(vec2(across * 3.0, up * 1.6))
            + 0.28 * noise(vec2(across * 13.0, up * 3.5) + 17.0)
            + 0.22 * noise(vec2(across * 120.0, up * 7.0) + 41.0);
  float arrives = climb * 0.58 + clamp((lag - 0.18) / 0.64, 0.0, 1.0) * 0.42;

  float soft = 0.075;
  float dyed = smoothstep(arrives, arrives + soft, progress * (1.0 + soft));
  // Wet yarn is a little deeper where the dye is still travelling
  vec3 colour = texture2D(rug, v).rgb * (1.0 - 0.55 * dyed * (1.0 - dyed));
  gl_FragColor = vec4(colour * dyed, dyed);
}`

export interface DyeOptions {
  /** Whether the rug is drawn turned a quarter clockwise. */
  turned: boolean
  /** Share of the rug that is out of sight at the bottom, 0 to 1. */
  hidden: number
  duration: number
  onHalf?: () => void
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  return shader
}

export interface Dye {
  element: HTMLElement
  /** Resolves once the new colouring covers the whole rug; false if it was cut short. */
  fill: (img: HTMLImageElement, options: DyeOptions) => Promise<boolean>
  /** Takes the layer away again, once the picture beneath has caught up. */
  clear: () => void
  destroy: () => void
}

/** Gentle start and finish, steady in between. */
const ease = (t: number) => t * 0.55 + (t * t * (3 - 2 * t)) * 0.45

export function createDye(): Dye {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, preserveDrawingBuffer: true })
  let frame = 0
  let stopped = false
  let finish: ((done: boolean) => void) | null = null

  /** Runs `draw` from 0 to 1. Time only counts while frames are shown, so a hidden tab picks up where it left off. */
  const run = (duration: number, draw: (t: number) => void, onHalf?: () => void) =>
    new Promise<boolean>(resolve => {
      if (stopped) return resolve(false)
      finish = resolve
      let spent = 0
      let last = 0
      let halfway = false
      const tick = (now: number) => {
        spent += last ? Math.min(now - last, 50) : 0
        last = now
        const t = Math.min(1, spent / duration)
        draw(t)
        if (!halfway && t >= 0.5) { halfway = true; onHalf?.() }
        if (t < 1) frame = requestAnimationFrame(tick)
        else { finish = null; resolve(true) }
      }
      frame = requestAnimationFrame(tick)
    })

  const stop = () => {
    stopped = true
    cancelAnimationFrame(frame)
    finish?.(false)
    finish = null
  }

  const program = gl?.createProgram()
  if (gl && program) {
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX))
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT))
    gl.linkProgram(program)
  }

  // No WebGL here: the new colouring simply fades in
  if (!gl || !program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const img = new Image()
    img.alt = ''
    img.style.opacity = '0'
    return {
      element: img,
      fill: (next, { duration, onHalf }) => {
        img.src = next.src
        return run(duration / 2, t => { img.style.opacity = String(t) }, onHalf)
      },
      clear: () => { img.style.opacity = '0' },
      destroy: () => { stop(); img.remove() },
    }
  }

  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'a')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  for (const [key, value] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ]) gl.texParameteri(gl.TEXTURE_2D, key, value)
  const at = (name: string) => gl.getUniformLocation(program, name)
  const progress = at('progress'), turnedAt = at('turned'), hiddenAt = at('hidden'), aspectAt = at('aspect'), seedAt = at('seed')

  return {
    element: canvas,
    fill: (img, { turned, hidden, duration, onHalf }) => {
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      const ratio = canvas.width / canvas.height
      gl.uniform1f(turnedAt, turned ? 1 : 0)
      gl.uniform1f(hiddenAt, hidden)
      gl.uniform1f(aspectAt, turned ? 1 / ratio : ratio)
      gl.uniform1f(seedAt, Math.random()) // so no two changes climb alike
      return run(duration, t => {
        gl.uniform1f(progress, ease(t))
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }, onHalf)
    },
    clear: () => {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    },
    destroy: () => {
      stop()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      canvas.remove()
    },
  }
}
