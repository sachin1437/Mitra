import {
  AmbientLight, DirectionalLight, Group, PerspectiveCamera, Scene, WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

let model
const loadModel = () => {
  model ??= new GLTFLoader().loadAsync('/models/cute-robot.glb').catch((error) => {
    model = undefined // let a later mount try again
    throw error
  })
  return model
}

/** Draws the robot into `canvas`, filling its parent. Resolves once the first frame is on screen. */
export async function mountRobot(canvas, { signal, onLost }) {
  const gltf = await loadModel()
  if (signal.aborted) return

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })

  const scene = new Scene()
  const camera = new PerspectiveCamera(26, 1, 0.1, 20)
  camera.position.set(0, 0.04, 2.6)

  const key = new DirectionalLight('#fff8ee', 2.3)
  key.position.set(2, 3, 4)
  const rim = new DirectionalLight('#ffc46b', 1.6)
  rim.position.set(-3, 1.5, -2)
  scene.add(new AmbientLight('#ffffff', 1.7), key, rim)

  const robot = new Group()
  robot.add(gltf.scene.clone())
  // The file leaves this unset, which means "solid metal" and renders almost black.
  robot.traverse((part) => { if (part.isMesh) part.material.metalness = 0 })
  scene.add(robot)

  const host = canvas.parentElement
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(host)

  // Look towards the pointer, wherever it is on the page.
  const look = { x: 0, y: 0 }
  const onMove = (event) => {
    const box = host.getBoundingClientRect()
    look.x = Math.max(-1, Math.min(1, (event.clientX - box.left - box.width / 2) / (window.innerWidth / 2)))
    look.y = Math.max(-1, Math.min(1, (event.clientY - box.top - box.height / 2) / (window.innerHeight / 2)))
  }
  window.addEventListener('pointermove', onMove, { passive: true })

  let hopStart = -10
  const onHop = () => { hopStart = performance.now() / 1000 }
  host.addEventListener('robot:hop', onHop)

  let last = performance.now()
  renderer.setAnimationLoop((now) => {
    const ease = 1 - Math.exp(-Math.min((now - last) / 1000, 0.1) * 6)
    last = now
    const t = now / 1000
    const hop = Math.min(Math.max((t - hopStart) / 0.55, 0), 1)
    robot.rotation.y += (look.x * 0.6 - robot.rotation.y) * ease
    robot.rotation.x += (look.y * 0.18 - robot.rotation.x) * ease
    robot.rotation.z = Math.sin(t * 0.9) * 0.018
    robot.position.y = Math.sin(t * 1.4) * 0.008 + Math.sin(hop * Math.PI) * 0.07
    renderer.render(scene, camera)
  })

  const dispose = () => {
    renderer.setAnimationLoop(null)
    observer.disconnect()
    window.removeEventListener('pointermove', onMove)
    host.removeEventListener('robot:hop', onHop)
    canvas.removeEventListener('webglcontextlost', lost)
    renderer.dispose()
    renderer.forceContextLoss()
  }
  const lost = () => { dispose(); onLost() }
  canvas.addEventListener('webglcontextlost', lost)
  signal.addEventListener('abort', dispose, { once: true })
  renderer.render(scene, camera)
}
