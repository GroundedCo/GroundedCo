import type { Effect } from './stage.ts'

/** Mist: low and drifting, along the foot of the letters and the foot of the window. Drawn by the graphics card at half size. */

const DRAW = `precision highp float;
uniform vec2 size; uniform float time, foot;
float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
void main(){
  vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
  vec2 p=px/max(size.x,size.y)*2.4+vec2(-time*.045,time*.008);
  float f=fbm(p+.8*vec2(fbm(p+time*.03),fbm(p*1.3-time*.025)));
  float d=(px.y-foot)/(size.y*.13);
  float low=max(smoothstep(.6,1.,px.y/size.y)*.34, exp(-d*d)*1.05);
  float a=clamp(smoothstep(.3,.78,f)*1.28*low,0.,.85);
  gl_FragColor=vec4(vec3(.93,.94,.89)*a,a);
}`

export function mist(): Effect {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true })
  if (!gl) return () => {}
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, 'attribute vec2 at;void main(){gl_Position=vec4(at,0,1);}'], [gl.FRAGMENT_SHADER, DRAW]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return () => {}
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(program, 'at')
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  const [size, clock, footAt] = ['size', 'time', 'foot'].map((name) => gl.getUniformLocation(program, name))

  return ({ c, width, height, time, things }) => {
    const w = Math.round(width / 2)
    const h = Math.round(height / 2)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      gl.viewport(0, 0, w, h)
    }
    const letter = things.find((t) => t.letter)
    gl.uniform2f(size, w, h)
    gl.uniform1f(clock, time)
    gl.uniform1f(footAt, letter ? (letter.y + letter.h * 0.9) / 2 : -h * 9)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    c.drawImage(canvas, 0, 0, width, height)
  }
}
