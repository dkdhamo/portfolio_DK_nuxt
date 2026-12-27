import {
  CatmullRomCurve3, Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, Object3D, PCFShadowMap,
  PerspectiveCamera, Raycaster, Scene, SRGBColorSpace, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { applyTheme, ball, disposeKit, group, ink, pill } from './kit'
import { drawsOnProcessor } from './support'
import { keepApart } from './tags'
import { stationOf, toneOf, type Act, type Content, type Station } from './stations'

const gap = 26
const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n))
const smooth = (t: number) => t * t * (3 - 2 * t)

export type WorldOptions = {
  canvas: HTMLCanvasElement
  labels: HTMLElement
  stops: string[]
  content: Content
  reduced: boolean
  low: boolean
  /** Accept a context that draws on the processor. Only when the visitor asked for 3D. */
  force: boolean
  onAct: (act: Act) => void
  /** What the visitor typed. The capsule carries it like a label. */
  words: () => string
}

export function createWorld({ canvas, labels: labelBox, stops, content, reduced, low, force, onAct, words }: WorldOptions) {
  applyTheme()
  const renderer = new WebGLRenderer({ canvas, antialias: !low, failIfMajorPerformanceCaveat: !force, powerPreference: 'high-performance' })
  if (!force && drawsOnProcessor(renderer)) {
    renderer.dispose()
    throw new Error('No graphics card')
  }
  renderer.outputColorSpace = SRGBColorSpace
  renderer.shadowMap.enabled = !low
  renderer.shadowMap.type = PCFShadowMap
  let density = low ? 1 : Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.5 : 1.75)

  const scene = new Scene()
  const sky = new Color()
  scene.background = sky
  const camera = new PerspectiveCamera(26, 1, 1, 120)
  scene.add(new HemisphereLight('#ffffff', '#5b6b78', 1.7))
  const sun = new DirectionalLight('#fff3df', 2.5)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 34 })
  sun.shadow.normalBias = .035
  scene.add(sun, sun.target)

  const built: (Station | undefined)[] = []
  const skies = stops.map(name => new Color(toneOf(name, content).sky))
  function station(index: number): Station {
    let item = built[index]
    if (!item) {
      item = built[index] = stationOf(stops[index]!, content)
      item.object.position.x = index * gap
      item.object.visible = false
      if (item.token) item.token.visible = false
      scene.add(item.object)
    }
    return item
  }

  // One line joins every stop. The accent capsule on it is the visitor's request.
  const points = stops.flatMap((_, i) => {
    const here = new Vector3(i * gap + (i ? 0 : 1.2), .12, i ? 4.15 : 2.6)
    return i ? [new Vector3((i - .5) * gap, 1.8 * (i % 2 ? 1 : -1), 1.5), here] : [here]
  })
  const curve = points.length > 1 ? new CatmullRomCurve3(points, false, 'catmullrom', .5) : null
  // The line shows only while travelling, so it never crosses text that someone is reading.
  let line: Mesh<TubeGeometry, MeshStandardMaterial> | undefined
  if (curve) {
    line = new Mesh(new TubeGeometry(curve, stops.length * 40, .045, 6), new MeshStandardMaterial({ color: ink.paper, roughness: .8, transparent: true, opacity: 0 }))
    scene.add(line)
  }
  const capsule = pill(.24, .42, ink.request, undefined, .75)
  capsule.rotation.z = Math.PI / 2
  const holder = group(capsule)
  const trail = Array.from({ length: low ? 0 : 7 }, (_, i) => ball(.17 - i * .019, ink.request, undefined, .7))
  scene.add(holder, ...trail)

  let position = 0, target = 0, width = 1, height = 1, narrow = false, band = false, flat = false
  let mouse: Vector2 | null = null, hovered: Object3D | null = null, lookX = 0, lookY = 0
  const spin = stops.map(() => ({ goal: 0, value: 0 }))
  let time = 0, first = true, slow = 0
  const ray = new Raycaster()
  const eye = new Vector3(), aim = new Vector3(), spot = new Vector3(), ahead = new Vector3()

  // Labels are ordinary text placed over the canvas, so they stay sharp at every size.
  // `x` and `y` say how far a tag has moved from its part to leave room for the others.
  type Placed = { node: HTMLElement; w: number; h: number; x: number; y: number; shown: boolean }
  const tags = new Map<number, Placed[]>()
  function tagsFor(index: number) {
    let list = tags.get(index)
    if (!list) {
      list = station(index).labels.map(label => {
        const node = document.createElement('span')
        if (label.strong) node.className = 'strong'
        labelBox.append(node)
        return { node, w: 0, h: 0, x: 0, y: 0, shown: false }
      })
      tags.set(index, list)
    }
    return list
  }

  const note = document.createElement('span')
  note.className = 'words'
  labelBox.append(note)
  function placeWords() {
    const text = words(), resting = Math.abs(position - Math.round(position)) < .02
    // Phones have little room, so the words show only while travelling there.
    const shown = !!text && position > .04 && !(band && resting)
    if (shown && note.textContent !== text) { note.textContent = text; note.dataset.half = String(note.offsetWidth / 2 + 6) }
    if (shown) {
      spot.copy(holder.position).project(camera)
      const half = Number(note.dataset.half) || 0
      const x = clamp((spot.x + 1) / 2 * width, half, Math.max(half, width - half)), y = (1 - spot.y) / 2 * height
      note.style.transform = `translate(${x.toFixed(1)}px,${(y - (band ? 20 : 30)).toFixed(1)}px) translate(-50%,-50%)`
    }
    note.style.opacity = shown ? '1' : '0'
  }

  function resize() {
    width = canvas.clientWidth || 1
    height = canvas.clientHeight || 1
    // Text sizes depend on the screen, so the tags are measured again.
    for (const list of tags.values()) for (const tag of list) tag.w = 0
    // A phone held sideways has room for text beside the scene.
    flat = innerHeight <= 520 && innerWidth >= 600
    narrow = !flat && (width < 900 || width <= 1100 && width / innerHeight <= .8)
    // On phones held upright the canvas is only the band above the text.
    band = narrow && height < innerHeight * .6
    renderer.setPixelRatio(density)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // Text sits on the left (or below on phones), so the subject moves to the free area.
    camera.setViewOffset(width, height, narrow ? 0 : -width * .225, band ? height * .035 : narrow ? height * .235 : flat ? height * -.03 : height * .045, width, height)
    camera.updateProjectionMatrix()
    first = true
  }
  function frameFor(index: number, out: Vector3, look: Vector3) {
    const { view, object } = station(index)
    const half = Math.tan(camera.fov * Math.PI / 360)
    const across = view.size * 1.16 / (2 * half * camera.aspect * (narrow ? .98 : .54))
    const down = view.size * .8 / (2 * half * (band ? .84 : narrow ? .44 : flat ? .62 : .8))
    const distance = Math.max(across, down)
    const turn = view.turn + lookX * .1, lift = view.lift + lookY * .06
    look.set(object.position.x, view.height, 0)
    out.set(Math.sin(turn) * Math.cos(lift), Math.sin(lift), Math.cos(turn) * Math.cos(lift)).multiplyScalar(distance).add(look)
  }

  const eyeB = new Vector3(), aimB = new Vector3()
  /** Draws one frame. Returns true while more frames are needed. */
  function frame(dt: number) {
    time += dt
    let busy = false
    const previous = position
    position = reduced || first ? (reduced ? Math.round(target) : target) : target + (position - target) * Math.exp(-dt * 7)
    if (Math.abs(position - target) < .0006) position = reduced ? Math.round(target) : target
    busy ||= previous !== position

    const base = clamp(Math.floor(position), 0, stops.length - 1), next = Math.min(stops.length - 1, base + 1)
    const between = position - base
    if (mouse && !reduced) {
      const x = mouse.x + (lookX - mouse.x) * Math.exp(-dt * 4), y = mouse.y + (lookY - mouse.y) * Math.exp(-dt * 4)
      busy ||= Math.abs(x - lookX) + Math.abs(y - lookY) > .0004
      lookX = x; lookY = y
    }

    frameFor(base, eye, aim)
    if (between) {
      frameFor(next, eyeB, aimB)
      const t = smooth(between)
      eye.lerp(eyeB, t); aim.lerp(aimB, t)
      const pull = Math.sin(t * Math.PI)
      eye.z += pull * 5; eye.y += pull * 1.6
    }
    camera.position.copy(eye)
    camera.lookAt(aim)
    sky.copy(skies[base]!).lerp(skies[next]!, between)
    sun.target.position.set(aim.x, 0, 0)
    sun.position.set(aim.x - 6, 13, 8)

    for (let i = 0; i < stops.length; i++) {
      // Only the current stop and the one being approached exist on screen.
      const near = clamp(1.35 - Math.abs(position - i) * 1.5)
      if (!near) { if (built[i]) built[i]!.object.visible = false; continue }
      const item = station(i)
      item.object.visible = true
      const size = near >= 1 ? 1 : smooth(near)
      item.object.scale.setScalar(Math.max(.001, size))
      const s = spin[i]!
      const value = reduced ? s.goal : s.goal + (s.value - s.goal) * Math.exp(-dt * 10)
      if (Math.abs(value - s.value) > .0005) busy = true
      s.value = value
      item.object.rotation.y = value
      if (item.update(reduced ? 1 : dt, reduced ? 0 : time, hovered, clamp(1 - Math.abs(position - i) * 4))) busy = true
    }

    if (line) {
      line.material.opacity = Math.sin(between * Math.PI) * .5
      line.visible = line.material.opacity > .02
    }
    if (curve && stops.length > 1) {
      const along = (p: number) => curve.getPoint(clamp(p / (stops.length - 1)), spot)
      holder.position.copy(along(position))
      curve.getTangent(clamp(position / (stops.length - 1)), ahead)
      holder.rotation.set(0, -Math.atan2(ahead.z, ahead.x), 0)
      // Some stops send the capsule through their own parts.
      const near = Math.round(position), token = station(near).token
      const seated = token ? smooth(clamp(1 - Math.abs(position - near) * 2.4)) : 0
      if (seated) { station(near).object.updateMatrixWorld(); holder.position.lerp(token!.getWorldPosition(ahead), seated); holder.rotation.y *= 1 - seated }
      holder.scale.setScalar(token ? 1 + (token.scale.x - 1) * seated : 1)
      const speed = clamp(Math.abs(position - previous) / Math.max(dt, .001) * 1.4)
      trail.forEach((dot, i) => {
        dot.visible = speed > .03
        dot.position.copy(along(position - Math.sign(target - previous || 1) * (i + 1) * .014 * speed))
      })
    }
    pick()
    renderer.render(scene, camera)
    if (placeLabels(dt)) busy = true
    placeWords()
    first = false
    // Lower the resolution when a real device cannot keep up, instead of dropping frames.
    slow = dt > .034 && dt < .2 ? slow + 1 : Math.max(0, slow - .25)
    if (slow > 24 && density > .8) { density = Math.max(.75, density * .75); slow = 0; resize(); first = false }
    return busy
  }

  /** Returns true while a tag is still moving out of the way. */
  function placeLabels(dt: number) {
    const index = Math.round(position), here = Math.abs(position - index) < .22
    for (const [at, list] of tags) if (!here || at !== index) for (const tag of list) { tag.node.style.opacity = '0'; tag.shown = false }
    if (!here) return false
    const item = station(index)
    const list = tagsFor(index).flatMap((tag, i) => {
      const label = item.labels[i]!, text = label.text()
      if (!text) { tag.node.style.opacity = '0'; tag.shown = false; return [] }
      if (tag.node.textContent !== text || !tag.w) { tag.node.textContent = text; tag.w = tag.node.offsetWidth; tag.h = tag.node.offsetHeight }
      spot.copy(label.at).applyMatrix4(item.object.matrixWorld).project(camera)
      const x = (spot.x + 1) / 2 * width, y = (1 - spot.y) / 2 * height
      return [{ tag, at: { x, y }, goal: { x, y, w: tag.w, h: tag.h, fixed: label.strong } }]
    })
    keepApart(list.map(entry => entry.goal), width, height)
    let moving = false
    for (const { tag, at, goal } of list) {
      const x = goal.x - at.x, y = goal.y - at.y, t = tag.shown && !reduced ? 1 - Math.exp(-dt * 12) : 1
      tag.x += (x - tag.x) * t; tag.y += (y - tag.y) * t
      if (Math.abs(x - tag.x) + Math.abs(y - tag.y) > .4) moving = true
      else { tag.x = x; tag.y = y }
      tag.shown = true
      tag.node.style.transform = `translate(${(at.x + tag.x).toFixed(1)}px,${(at.y + tag.y).toFixed(1)}px) translate(-50%,-50%)`
      tag.node.style.opacity = '1'
    }
    return moving
  }

  function actor(object: Object3D | null) {
    while (object && !object.userData.act) object = object.parent
    return object
  }
  function cast(point: Vector2) {
    ray.setFromCamera(point, camera)
    const hit = ray.intersectObject(station(Math.round(position)).object, true)[0]
    return actor(hit?.object ?? null)
  }
  function pick() {
    const found = mouse && Math.abs(position - Math.round(position)) < .1 ? cast(mouse) : null
    if (found !== hovered) { hovered = found; canvas.style.cursor = found ? 'pointer' : 'grab' }
  }
  const toPoint = (x: number, y: number) => {
    const rect = canvas.getBoundingClientRect()
    return new Vector2((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2)
  }

  resize()
  return {
    frame, resize,
    /** Builds one of the next stops ahead of time. Returns false when they are ready. */
    prepare() {
      const index = stops.findIndex((_, i) => !built[i] && i <= Math.round(target) + 3)
      if (index < 0) return false
      const { object } = station(index)
      object.visible = true
      renderer.compile(object, camera, scene)
      object.visible = false
      return true
    },
    get density() { return density },
    get position() { return position },
    set target(value: number) { target = clamp(value, 0, stops.length - 1) },
    get target() { return target },
    point(x: number, y: number) { mouse = toPoint(x, y) },
    leave() { mouse = null; hovered = null },
    click(x: number, y: number) {
      const found = cast(toPoint(x, y))
      if (found) onAct(found.userData.act as Act)
      return !!found
    },
    drag(amount: number) {
      const index = Math.round(position)
      const s = spin[index]!
      if (stops[index] === 'projects') return
      s.goal = clamp(s.goal + amount, -1.1, 1.1)
    },
    /** When the page goes away, its drawing area goes first. Chrome warns when parts that it is still preparing are deleted one by one. */
    dispose(leaving = false) {
      if (leaving) renderer.forceContextLoss()
      scene.traverse(node => { if (node instanceof Mesh && node.geometry instanceof TubeGeometry) { node.geometry.dispose(); (node.material as MeshStandardMaterial).dispose() } })
      disposeKit()
      labelBox.replaceChildren()
      renderer.dispose()
    },
  }
}
export type World = ReturnType<typeof createWorld>
