// Lime buttons drawn by one shared WebGL context: a slow liquid shading, a light sweep every few seconds,
// a soft highlight under the pointer and a ripple from where you press. The plain lime CSS background stays as the fallback.
;(() => {
  const buttons = [...document.querySelectorAll('.btn-primary, .btn-small')]
  if (!buttons.length) return
  const glCanvas = document.createElement('canvas')
  const gl = glCanvas.getContext('webgl', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false })
  if (!gl) return

  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
  const FRAG = `precision mediump float;
uniform vec2 uSize;uniform float uDpr;uniform float uTime;uniform vec2 uPtr;uniform float uHover;uniform vec3 uRip;uniform float uSheen;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 sz=uSize/uDpr;
  vec2 p=gl_FragCoord.xy/uDpr;p.y=sz.y-p.y;
  vec2 q=p*.03;
  float n=noise(q+vec2(uTime*.22,-uTime*.15))*.6+noise(q*2.1-vec2(uTime*.12,uTime*.2))*.4;
  vec3 lime=vec3(.706,.941,.235);
  vec3 col=lime*(.93+.13*n);
  // top edge catches light, bottom sits a touch darker: reads as a lens, not a flat sticker
  col*=1.+.07*(1.-smoothstep(0.,sz.y*.55,p.y))-.06*smoothstep(sz.y*.5,sz.y,p.y);
  // light sweep
  float s=(p.x+p.y*.7)-uSheen*(sz.x+260.)+130.;
  col+=vec3(1.,1.,.85)*.32*exp(-s*s/500.);
  // pointer highlight
  float d=length(p-uPtr);
  col+=vec3(1.,1.,.9)*.3*uHover*exp(-d*d/(sz.y*sz.y*1.1));
  // press ripple
  float age=uRip.z;
  float rd=length(p-uRip.xy)-age*sz.x*1.6;
  col+=vec3(1.)*.38*exp(-rd*rd/40.)*max(0.,1.-age*1.8);
  gl_FragColor=vec4(min(col,vec3(1.)),1.);
}`
  const sh = (t, src) => {
    const s = gl.createShader(t)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
  }
  const vs = sh(gl.VERTEX_SHADER, VERT)
  const fs = sh(gl.FRAGMENT_SHADER, FRAG)
  if (!vs || !fs) return
  const prog = gl.createProgram()
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const U = Object.fromEntries(['uSize', 'uDpr', 'uTime', 'uPtr', 'uHover', 'uRip', 'uSheen'].map((n) => [n, gl.getUniformLocation(prog, n)]))

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const dpr = Math.min(devicePixelRatio || 1, 2)
  const t0 = performance.now()
  const SHEEN = 4.2 // seconds between sweeps; each button is offset so they don't flash in unison

  const items = buttons.map((el, i) => {
    const c = document.createElement('canvas')
    c.className = 'btn-gl'
    c.setAttribute('aria-hidden', 'true')
    el.prepend(c)
    const it = { el, c, ctx: c.getContext('2d'), w: 0, h: 0, visible: false, hover: 0, hoverTo: 0, ptr: [0, 0], rip: [0, 0, 9], ripAt: -1e9, phase: i * 1.37 }
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect()
      it.ptr = [e.clientX - r.left, e.clientY - r.top]
      it.hoverTo = 1
    })
    el.addEventListener('pointerleave', () => (it.hoverTo = 0))
    el.addEventListener('pointerdown', (e) => {
      const r = el.getBoundingClientRect()
      it.rip = [e.clientX - r.left, e.clientY - r.top, 0]
      it.ripAt = performance.now()
      if (reduce) draw(it, performance.now())
    })
    return it
  })

  const size = (it) => {
    const r = it.el.getBoundingClientRect()
    it.w = r.width
    it.h = r.height
    it.c.width = Math.max(1, Math.round(r.width * dpr))
    it.c.height = Math.max(1, Math.round(r.height * dpr))
  }

  function draw(it, now) {
    const W = it.c.width
    const H = it.c.height
    if (glCanvas.width < W || glCanvas.height < H) {
      glCanvas.width = Math.max(glCanvas.width, W)
      glCanvas.height = Math.max(glCanvas.height, H)
    }
    const t = (now - t0) / 1000
    it.hover += (it.hoverTo - it.hover) * 0.15
    const ph = ((t + it.phase) % SHEEN) / SHEEN
    const sheen = reduce ? -1 : Math.min(1.2, ph * 2.4) // sweeps across in the first half, then rests off the edge
    gl.viewport(0, 0, W, H)
    gl.uniform2f(U.uSize, W, H)
    gl.uniform1f(U.uDpr, dpr)
    gl.uniform1f(U.uTime, reduce ? 0 : t)
    gl.uniform2f(U.uPtr, it.ptr[0], it.ptr[1])
    gl.uniform1f(U.uHover, it.hover)
    gl.uniform3f(U.uRip, it.rip[0], it.rip[1], reduce ? 9 : (now - it.ripAt) / 1000)
    gl.uniform1f(U.uSheen, sheen)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    it.ctx.clearRect(0, 0, W, H)
    it.ctx.drawImage(glCanvas, 0, glCanvas.height - H, W, H, 0, 0, W, H)
  }

  let raf = 0
  const loop = (now) => {
    let any = false
    for (const it of items) if (it.visible) { draw(it, now); any = true }
    raf = any && !reduce && document.visibilityState === 'visible' ? requestAnimationFrame(loop) : 0
  }
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(loop)
  }

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const it = items.find((x) => x.el === e.target)
      it.visible = e.isIntersecting
      if (it.visible) {
        size(it)
        if (reduce) draw(it, performance.now())
      }
    }
    kick()
  })
  for (const it of items) io.observe(it.el)
  addEventListener('resize', () => {
    for (const it of items) size(it)
    kick()
  })
  document.addEventListener('visibilitychange', kick)
  // Fonts change button widths once they load.
  document.fonts?.ready.then(() => {
    for (const it of items) size(it)
    kick()
  })
})()
