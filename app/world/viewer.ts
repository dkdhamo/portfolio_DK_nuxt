import {
  DirectionalLight, HemisphereLight, Object3D, PCFShadowMap, PerspectiveCamera, Raycaster, Scene, SRGBColorSpace,
  Vector2, Vector3, WebGLRenderer, type Group,
} from 'three'
import { disposeKit } from './kit'
import { drawsOnProcessor } from './support'

/**
 * Shows several small scenes on one page with a single WebGL context.
 * Each scene is drawn off screen, then copied to its own ordinary canvas,
 * so it scrolls perfectly with the page and costs nothing while it rests.
 */
export type Scenery = {
  object: Group
  view: { turn: number; lift: number; size: number; height: number }
  /** With `part` the label follows that object. */
  labels?: { text: string; at: Vector3; part?: Object3D; strong?: boolean }[]
  /** `interest` goes from 0 to 1 while the visitor points at it. Returns true while it needs more frames. */
  update: (dt: number, time: number, interest: number, hovered: number) => boolean
}
export type ViewOptions = {
  canvas: HTMLCanvasElement; tags?: HTMLElement; scenery: Scenery; reduced: boolean; force: boolean
  /** The browser took 3D away before the first picture. */
  failed: () => void
  /** The first picture is on the canvas. */
  shown?: () => void
}

const ease = (value: number, goal: number, dt: number, speed: number) => {
  const next = goal + (value - goal) * Math.exp(-dt * speed)
  return Math.abs(next - goal) < .001 ? goal : next
}

let engine: ReturnType<typeof createEngine> | undefined
function createEngine(force: boolean) {
  const renderer = new WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, alpha: true, failIfMajorPerformanceCaveat: !force })
  if (!force && drawsOnProcessor(renderer)) { renderer.dispose(); throw new Error('No graphics card') }
  renderer.outputColorSpace = SRGBColorSpace
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.setClearAlpha(0)
  const scene = new Scene()
  scene.add(new HemisphereLight('#ffffff', '#5b6b78', 1.7))
  const sun = new DirectionalLight('#fff3df', 2.5)
  sun.position.set(-6, 13, 8)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 34 })
  sun.shadow.normalBias = .035
  scene.add(sun)
  const camera = new PerspectiveCamera(26, 1, 1, 120)
  const active = new Set<{ frame: (dt: number, now: number) => boolean; awake: boolean }>()
  let request = 0, last = 0, width = 0, height = 0

  function loop(now: number) {
    request = 0
    const dt = last ? Math.min(.1, (now - last) / 1000) : .016
    last = now
    let again = false
    for (const view of active) if (view.awake) { view.awake = view.frame(dt, now); again ||= view.awake }
    if (again) wake()
    else last = 0
  }
  function wake() { if (!request && !document.hidden) request = requestAnimationFrame(loop) }
  document.addEventListener('visibilitychange', wake)
  renderer.domElement.addEventListener('webglcontextrestored', () => { for (const view of active) view.awake = true; wake() })
  return {
    renderer, scene, camera, active, wake,
    /** Grows the shared drawing area when a larger view needs it. */
    fit(w: number, h: number) {
      if (w <= width && h <= height) return
      width = Math.max(w, width); height = Math.max(h, height)
      renderer.setSize(width, height, false)
    },
    get height() { return height },
    dispose() {
      cancelAnimationFrame(request)
      document.removeEventListener('visibilitychange', wake)
      // The drawing area goes first. Chrome warns when parts that it is still preparing are deleted one by one.
      renderer.forceContextLoss()
      disposeKit()
      renderer.dispose()
    },
  }
}

export function createView({ canvas, tags, scenery, reduced, force, failed, shown }: ViewOptions) {
  const shared = engine ??= createEngine(force)
  const { renderer, scene, camera } = shared
  const { object, view, labels = [] } = scenery
  const context = canvas.getContext('2d')!
  const nodes = labels.map(label => {
    const node = document.createElement('span')
    node.textContent = label.text
    if (label.strong) node.className = 'strong'
    tags?.append(node)
    return node
  })
  const ray = new Raycaster(), mouse = new Vector2(9, 9), look = new Vector3(), spot = new Vector3()
  let width = 0, height = 0, visible = false, over = false, greeting = 0, drawn = false
  let interest = 0, spin = 0, spinGoal = 0, leanX = 0, leanY = 0, hovered = -1, time = 0, touched = 0, greeted = false

  function aim() {
    const half = Math.tan(camera.fov * Math.PI / 360), aspect = width / height
    const distance = Math.max(view.size * 1.16 / (2 * half * aspect), view.size * .8 / (2 * half * .92))
    const turn = view.turn + leanX * .12, lift = view.lift + leanY * .08
    look.set(0, view.height, 0)
    camera.aspect = aspect
    camera.position.set(Math.sin(turn) * Math.cos(lift), Math.sin(lift), Math.cos(turn) * Math.cos(lift)).multiplyScalar(distance).add(look)
    camera.lookAt(look)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    object.rotation.y = spin
    object.updateMatrixWorld(true)
  }
  function find() {
    ray.setFromCamera(mouse, camera)
    let hit: Object3D | null = ray.intersectObject(object, true)[0]?.object ?? null
    while (hit && hit.userData.part === undefined) hit = hit.parent
    return hit ? hit.userData.part as number : -1
  }

  const self = {
    awake: false,
    frame(dt: number, now: number) {
      if (!visible || !width) return false
      if (greeting) greeting = Math.max(0, greeting - dt)
      time += dt
      const goal = over || greeting ? 1 : 0
      const before = [interest, spin, leanX, leanY].join()
      interest = reduced ? 0 : ease(interest, goal, dt, 6)
      spin = reduced ? spinGoal : ease(spin, spinGoal, dt, 10)
      leanX = ease(leanX, over && !reduced ? mouse.x : 0, dt, 5)
      leanY = ease(leanY, over && !reduced ? mouse.y : 0, dt, 5)
      aim()
      hovered = over ? find() : -1
      const moving = scenery.update(reduced ? 1 : dt, reduced ? 0 : time, interest, hovered)
      const density = Math.min(devicePixelRatio, 2), w = Math.round(width * density), h = Math.round(height * density)
      shared.fit(w, h)
      scene.add(object)
      renderer.setViewport(0, 0, w, h)
      renderer.setScissor(0, 0, w, h)
      renderer.setScissorTest(true)
      renderer.render(scene, camera)
      scene.remove(object)
      // Phones take 3D away while another app is open. The last picture stays until it comes back.
      if (renderer.getContext().isContextLost()) { if (!drawn) failed(); return false }
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      context.clearRect(0, 0, w, h)
      // WebGL counts from the bottom, so the picture sits at the lower edge of the shared area.
      context.drawImage(renderer.domElement, 0, shared.height - h, w, h, 0, 0, w, h)
      labels.forEach((label, i) => {
        spot.copy(label.at)
        if (label.part) spot.z += label.part.position.z
        spot.applyMatrix4(object.matrixWorld).project(camera)
        nodes[i]!.style.transform = `translate(${((spot.x + 1) / 2 * width).toFixed(1)}px,${((1 - spot.y) / 2 * height).toFixed(1)}px) translate(-50%,-50%)`
      })
      if (!drawn) { drawn = true; shown?.() }
      const settled = before === [interest, spin, leanX, leanY].join()
      return !settled || !!greeting || (moving && (now - touched < 20000 || goal > 0 && !over))
    },
  }
  function wake() { self.awake = true; shared.wake() }
  const measure = new ResizeObserver(() => { width = canvas.clientWidth; height = canvas.clientHeight; wake() })
  measure.observe(canvas)
  // A short hello when it first comes into view shows that it is alive.
  const watcher = new IntersectionObserver(entries => {
    const entry = entries.at(-1)!
    visible = entry.isIntersecting
    if (entry.intersectionRatio > .6 && !reduced && !greeted) { greeted = true; greeting = 2.4; touched = performance.now() }
    if (visible) wake()
  }, { threshold: [0, .65] })
  watcher.observe(canvas)
  shared.active.add(self)

  return {
    /** The page changed something the scene shows. */
    wake() { touched = performance.now(); wake() },
    point(x: number, y: number) {
      const rect = canvas.getBoundingClientRect()
      mouse.set((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2)
      over = true; touched = performance.now()
      wake()
    },
    leave() { over = false; wake() },
    drag(amount: number) { spinGoal = Math.min(1.3, Math.max(-1.3, spinGoal + amount)); touched = performance.now(); wake() },
    /** The number of the part under this point, or -1. */
    part(x: number, y: number) {
      const rect = canvas.getBoundingClientRect()
      mouse.set((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2)
      aim()
      return find()
    },
    dispose() {
      watcher.disconnect(); measure.disconnect()
      nodes.forEach(node => node.remove())
      shared.active.delete(self)
      if (!shared.active.size) { shared.dispose(); if (engine === shared) engine = undefined }
    },
  }
}
export type View = ReturnType<typeof createView>
