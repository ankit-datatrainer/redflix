import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
  AdditiveBlending,
  Color,
} from 'three'

// A shallow volume of drifting sparks sits between the key art and the HTML.
export function embers(root) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: false })
  if (!context) return
  const renderer = new WebGLRenderer({ canvas, context, alpha: true })
  canvas.className = 'embers'
  canvas.setAttribute('aria-hidden', 'true')
  root.append(canvas)
  const scene = new Scene()
  const camera = new PerspectiveCamera(48, 1, 0.1, 30)
  camera.position.z = 7
  const geometry = new BufferGeometry()
  const vertices = []
  for (let i = 0; i < 220; i++)
    vertices.push(Math.random() * 22 - 11, Math.random() * 10 - 5, Math.random() * 7 - 4)
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { time: { value: 0 }, tone: { value: new Color(0xff632e) } },
    vertexShader: `
      uniform float time;
      varying float glow;
      void main(){
        vec3 p=position;
        float seed=fract(sin(position.x*17.3)*985.17);
        p.y=mod(p.y+5.+time*(.05+seed*.14),10.)-5.;
        p.x+=sin(p.y+seed*6.+time*.4)*.23;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        glow=(.5+.5*sin(time*1.5+seed*80.))*.74;
        gl_PointSize=(10.+seed*25.)/(-mv.z);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform vec3 tone;
      varying float glow;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(tone,(1.-smoothstep(0.,1.,r))*glow);
      }`,
  })
  const sparks = new Points(geometry, material)
  scene.add(sparks)
  let x = 0,
    y = 0,
    raf,
    last = 0,
    visible = false
  function move(event) {
    x = (event.clientX / root.clientWidth - 0.5) * 0.42
    y = (event.clientY / root.clientHeight - 0.5) * 0.22
  }
  function draw(t) {
    if (!visible) return
    raf = requestAnimationFrame(draw)
    if (t - last < 33 || document.querySelector('dialog[open]')) return
    last = t
    camera.position.x += (x - camera.position.x) * 0.04
    camera.position.y += (y - camera.position.y) * 0.04
    material.uniforms.time.value = t / 1000
    renderer.render(scene, camera)
  }
  const resize = new ResizeObserver(() => {
    camera.aspect = root.clientWidth / root.clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(root.clientWidth, root.clientHeight, false)
  })
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    cancelAnimationFrame(raf)
    if (visible) raf = requestAnimationFrame(draw)
  })
  resize.observe(root)
  visibility.observe(root)
  root.addEventListener('pointermove', move)
  return () => {
    visible = false
    cancelAnimationFrame(raf)
    root.removeEventListener('pointermove', move)
    visibility.disconnect()
    resize.disconnect()
    geometry.dispose()
    material.dispose()
    renderer.dispose()
    canvas.remove()
  }
}
