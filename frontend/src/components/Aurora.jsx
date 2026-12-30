import { useEffect, useRef } from 'react'
import { useTheme } from '@/app/providers/ThemeProvider'

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const FRAGMENT = `precision highp float;
uniform vec2 size;uniform float t;uniform float light;uniform vec2 mouse;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+7.1;a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  vec2 p=(uv-vec2(.5,.31))*vec2(size.x/size.y,1.);
  p+=mouse*.035;
  vec2 warp=vec2(fbm(p*1.6+t*.05),fbm(p*1.6-t*.04+4.));
  float field=fbm(p*1.8+warp*1.9+vec2(0.,-t*.07));
  float reach=exp(-dot(p*vec2(.85,1.35),p*vec2(.85,1.35))*2.6);
  float ribbon=pow(1.-abs(sin((field+p.y*.6)*6.2+t*.12)),3.);
  vec3 amber=vec3(1.,.70,.27),coral=vec3(.98,.40,.30),rose=vec3(.78,.27,.50);
  vec3 hue=mix(rose,coral,smoothstep(.25,.6,field));
  hue=mix(hue,amber,smoothstep(.45,.85,field+reach*.25));
  float power=(reach*(.32+field*.75)+ribbon*reach*.42)*mix(1.,.62,smoothstep(.45,.85,uv.y));
  vec3 dark=vec3(.051,.031,.063)+hue*power;
  vec3 day=mix(vec3(.961,.945,.965),mix(hue,vec3(1.),.35),clamp(power*.85,0.,.85));
  vec3 c=mix(dark,day,light);
  c+=(hash(gl_FragCoord.xy+fract(t))-.5)*.022;
  gl_FragColor=vec4(c,1.);
}`

function start(canvas, light) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  const uniform = (name) => gl.getUniformLocation(program, name)
  const [size, time, mouse] = [uniform('size'), uniform('t'), uniform('mouse')]
  gl.uniform1f(uniform('light'), light ? 1 : 0)

  const aim = [0, 0]
  const at = [0, 0]
  const draw = (seconds) => {
    at[0] += (aim[0] - at[0]) * 0.04
    at[1] += (aim[1] - at[1]) * 0.04
    gl.uniform1f(time, seconds)
    gl.uniform2f(mouse, at[0], at[1])
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const resize = () => {
    // Soft light needs few pixels, so draw small and let the browser scale it up.
    const scale = Math.min(0.5, 640 / canvas.clientWidth)
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale))
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale))
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(size, canvas.width, canvas.height)
  }
  return { draw, resize, aim, stop: () => gl.getExtension('WEBGL_lose_context')?.loseContext() }
}

/** Slow, drifting lamplight. Decorative: a CSS gradient sits underneath if WebGL is missing. */
export default function Aurora() {
  const hostRef = useRef(null)
  const { theme } = useTheme()

  useEffect(() => {
    const host = hostRef.current
    const canvas = document.createElement('canvas')
    host.append(canvas)
    const scene = start(canvas, theme === 'light')
    if (!scene) { canvas.remove(); return undefined }

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    let visible = false
    const loop = (now) => {
      scene.draw(now / 1000)
      frame = visible && !still ? requestAnimationFrame(loop) : 0
    }
    const sizes = new ResizeObserver(() => { scene.resize(); if (!frame) scene.draw(12) })
    sizes.observe(host)
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !frame && !still) frame = requestAnimationFrame(loop)
    })
    view.observe(host)
    const onMove = (event) => {
      scene.aim[0] = event.clientX / window.innerWidth - 0.5
      scene.aim[1] = 0.5 - event.clientY / window.innerHeight
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    return () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      view.disconnect()
      window.removeEventListener('pointermove', onMove)
      scene.stop()
      canvas.remove()
    }
  }, [theme])

  return <div className="aurora" ref={hostRef} aria-hidden="true" />
}
