import {
  BufferGeometry, Color, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Object3D, Shape, ExtrudeGeometry,
  SphereGeometry, TorusGeometry, CapsuleGeometry, ConeGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { skies } from '../utils/skies'

/** One palette for the whole world. `request` is the theme's accent and marks the visitor's request. */
export const ink = {
  request: '#ff8a45', paper: '#f4efe3', stone: '#c9cfc8', dark: '#16211f', mint: '#8fe0c4', glass: '#bfe6ee', bug: '#ff5f8f',
}
/** Takes the theme's colours from the page. The default accent keeps its slightly deeper 3D orange. */
export function applyTheme() {
  const style = getComputedStyle(document.querySelector('.public-site') ?? document.body)
  const read = (name: string, otherwise: string) => { const value = style.getPropertyValue(name).trim(); return /^#[0-9a-f]{6}$/i.test(value) ? value : otherwise }
  const accent = read('--brand', '#ff914e')
  ink.request = accent.toLowerCase() === '#ff914e' ? '#ff8a45' : accent
  ink.bug = read('--bug', '#ff5f8f')
  for (const [name, tone] of Object.entries(tones)) tone.sky = read('--sky-' + name, skies[name]!)
}
export type Tone = { sky: string; body: string; light: string; deep: string }
export const tones: Record<string, Tone> = {
  intro: { sky: skies.intro!, body: '#3f8573', light: '#8cc9b6', deep: '#1f5145' },
  search: { sky: skies.search!, body: '#4f6fd6', light: '#a3b8ff', deep: '#2a3f94' },
  workers: { sky: skies.workers!, body: '#9a5bb0', light: '#dcb2ea', deep: '#612f74' },
  tests: { sky: skies.tests!, body: '#2f93a6', light: '#9bdbe6', deep: '#175a69' },
  ai: { sky: skies.ai!, body: '#7565d8', light: '#c1b8ff', deep: '#43369a' },
  projects: { sky: skies.projects!, body: '#6b9a57', light: '#bfe0aa', deep: '#3f6432' },
  background: { sky: skies.background!, body: '#5c7f9f', light: '#b7d0e6', deep: '#33506b' },
  connect: { sky: skies.connect!, body: '#3f8573', light: '#8cc9b6', deep: '#1f5145' },
  rose: { sky: skies.rose!, body: '#b9557a', light: '#f0b3c9', deep: '#77304f' },
  olive: { sky: skies.olive!, body: '#8f9150', light: '#dadba6', deep: '#5a5c2e' },
  clay: { sky: skies.clay!, body: '#a08067', light: '#e2cfbd', deep: '#68503f' },
  steel: { sky: skies.steel!, body: '#76808f', light: '#cfd6e1', deep: '#49515e' },
}

const materials = new Map<string, MeshStandardMaterial>()
const geometries = new Map<string, BufferGeometry>()
export function paint(color: string, glow = 0) {
  const key = color + glow
  let material = materials.get(key)
  if (!material) {
    material = new MeshStandardMaterial({ color, roughness: .62, metalness: 0 })
    if (glow) { material.emissive = new Color(color); material.emissiveIntensity = glow }
    materials.set(key, material)
  }
  return material
}
function shape<T extends BufferGeometry>(key: string, make: () => T) {
  let geometry = geometries.get(key)
  if (!geometry) { geometry = make(); geometries.set(key, geometry) }
  return geometry as T
}
export function eachMaterial(run: (material: MeshStandardMaterial, color: string) => void) {
  for (const [key, material] of materials) run(material, key.slice(0, 7))
}
export function disposeKit() {
  for (const item of [...materials.values(), ...geometries.values()]) item.dispose()
  materials.clear(); geometries.clear()
}

type Place = [number, number, number]
export function solid(geometry: BufferGeometry, color: string, at: Place = [0, 0, 0], glow = 0) {
  const mesh = new Mesh(geometry, paint(color, glow))
  mesh.position.set(...at)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
export const boxShape = (w: number, h: number, d: number, r = .07) =>
  shape(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)))
export const box = (w: number, h: number, d: number, color: string, at?: Place, r?: number, glow?: number) =>
  solid(boxShape(w, h, d, r), color, at, glow)
export const tube = (r: number, h: number, color: string, at?: Place, top = r, sides = 36, glow?: number) =>
  solid(shape(`c${r},${h},${top},${sides}`, () => new CylinderGeometry(top, r, h, sides)), color, at, glow)
export const ball = (r: number, color: string, at?: Place, glow?: number) =>
  solid(shape(`s${r}`, () => new SphereGeometry(r, 24, 16)), color, at, glow)
export const ring = (r: number, thick: number, color: string, at?: Place, glow?: number) =>
  solid(shape(`t${r},${thick}`, () => new TorusGeometry(r, thick, 12, 44)), color, at, glow)
export const cone = (r: number, h: number, color: string, at?: Place) =>
  solid(shape(`k${r},${h}`, () => new ConeGeometry(r, h, 24)), color, at)
export const pill = (r: number, length: number, color: string, at?: Place, glow?: number) =>
  solid(shape(`p${r},${length}`, () => new CapsuleGeometry(r, length, 6, 18)), color, at, glow)

export function group(...parts: Object3D[]) {
  const g = new Group()
  if (parts.length) g.add(...parts)
  return g
}
export function at<T extends Object3D>(object: T, x: number, y: number, z: number, turn = 0) {
  object.position.set(x, y, z)
  object.rotation.y = turn
  return object
}
/** The round base every scene stands on. */
export function plinth(tone: Tone, radius = 4.5) {
  return group(
    tube(radius, .34, tone.deep, [0, -.17, 0], radius - .05, 72),
    tube(radius - .28, .06, tone.body, [0, .03, 0], radius - .28, 72),
  )
}

/** The DK mark from the site header, as solid letters. The accent stroke is the launch ramp. */
export function logo(tone: Tone) {
  const flip = (y: number) => 16 - y
  const d = new Shape()
  d.moveTo(1, flip(3)); d.lineTo(13, flip(3)); d.absarc(13, 0, 13, Math.PI / 2, -Math.PI / 2, true)
  d.lineTo(1, flip(29)); d.lineTo(1, flip(12)); d.lineTo(7, flip(12)); d.lineTo(7, flip(23)); d.lineTo(13, flip(23))
  d.absarc(13, 0, 7, -Math.PI / 2, Math.PI / 2, false); d.lineTo(1, flip(9)); d.closePath()
  const poly = (points: [number, number][]) => {
    const s = new Shape(); points.forEach(([x, y], i) => i ? s.lineTo(x, flip(y)) : s.moveTo(x, flip(y))); s.closePath(); return s
  }
  const k = poly([[24, 3], [30, 3], [30, 13], [46, 29], [37, 29], [24, 16]])
  const stroke = poly([[24, 16], [37, 3], [46, 3], [30, 19], [30, 29], [24, 29]])
  const extrude = (key: string, s: Shape, depth: number) => shape('logo' + key, () => new ExtrudeGeometry(s, {
    depth, bevelEnabled: true, bevelThickness: .5, bevelSize: .4, bevelOffset: -.4, bevelSegments: 3, curveSegments: 28,
  }))
  const mark = group(
    solid(extrude('d', d, 7), ink.paper), solid(extrude('k', k, 7), ink.paper, [0, 0, -.3]),
    solid(extrude('o', stroke, 8.4), ink.request, [0, 0, .2]),
  )
  mark.scale.setScalar(.135)
  mark.position.set(-23.5 * .135, 13 * .135 + .16, -.5)
  const holder = group(mark, box(6.6, .18, 1.9, tone.deep, [0, .1, 0]))
  return holder
}
