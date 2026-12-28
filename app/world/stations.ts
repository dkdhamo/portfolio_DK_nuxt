import { CapsuleGeometry, Color, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Vector3, type Group, type Object3D } from 'three'
import type { BulkSearch, Crowd, Lookup, WorkerPool } from '#shared/sims'
import { tools } from '#shared/sims'
import type { ProjectModel } from '#shared/projectMeta'
import type { Walkthrough } from '#shared/architecture'
import { modelTones } from '../utils/skies'
import { inbox, modules, pencil } from './scenery'
import { at, ball, box, boxShape, group, ink, logo, paint, pill, plinth, ring, tones, tube, type Tone } from './kit'
import { envelope, projectModel, type Model } from './models'

export type Act = { name: string; value?: number }
export type Label = { text: () => string; at: Vector3; strong?: boolean }
export type Station = {
  object: Group
  tone: Tone
  /** Camera angles in radians, the size of the subject and the height to look at. */
  view: { turn: number; lift: number; size: number; height: number }
  labels: Label[]
  /** Where the visitor's capsule goes while it is here. Still pictures show this object instead. */
  token?: Object3D
  /** Returns true while it still needs frames. `here` goes to 1 as the visitor arrives, and is missing for still pictures. */
  update: (dt: number, time: number, pointer: Object3D | null, here?: number) => boolean
}
export type Content = {
  bulk: BulkSearch; pool: WorkerPool; crowd: Crowd; lookup: Lookup
  projects: { title: string; model: ProjectModel }[]
  roles: string[]
  chosen: () => number
  /** Projects with their own stop, by stop name. `step` is how far the request has travelled. */
  scenes: Record<string, { slug: string; model: ProjectModel; flow?: Walkthrough }>
  step: (slug: string) => number
  idle: boolean
}

export function act<T extends Object3D>(object: T, name: string, value?: number) {
  object.userData.act = { name, value } satisfies Act
  return object
}
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
const ease = (current: number, goal: number, dt: number, speed = 9) => {
  const next = goal + (current - goal) * Math.exp(-dt * speed)
  return Math.abs(next - goal) < .0008 ? goal : next
}
const matrix = new Matrix4()
/** An invisible, larger area that makes a small object easy to click or tap. */
const reach = new MeshBasicMaterial({ visible: false })
function area(w: number, h: number, d: number, y = h / 2) {
  const mesh = new Mesh(boxShape(w, h, d, .05), reach)
  mesh.position.y = y
  return mesh
}

function start({ idle }: Content): Station {
  const tone = tones.intro!, mark = act(logo(tone), 'launch')
  const object = group(plinth(tone), mark)
  let press = 0
  return {
    object, tone, view: { turn: -.42, lift: .3, size: 7.8, height: 1.5 }, labels: [],
    update(dt, time, pointer) {
      const goal = pointer ? 1 : 0
      press = ease(press, goal, dt)
      mark.position.y = press * .12 + (idle ? Math.sin(time * 1.1) * .035 : 0)
      return idle || press !== goal
    },
  }
}

function search({ bulk }: Content): Station {
  const tone = tones.search!
  const object = group(plinth(tone))
  const lanes = [-1.35, 1.35], start = -3.1, gate = .55, end = 2.95, cutter = -1.35
  // Each lane ends in a store of records behind a gate. The gate is the limit.
  const lamp = () => ring(.2, .06, tone.light, [0, 1.62, .22], .5)
  const built = lanes.map(z => {
    const light = lamp()
    object.add(box(6.6, .1, 1.5, tone.deep, [-.3, .1, z], .05),
      at(group(box(.26, 1.3, .24, ink.paper, [0, .65, -.62]), box(.26, 1.3, .24, ink.paper, [0, .65, .62]), box(.34, .34, 1.62, ink.paper, [0, 1.36, 0])), gate, .1, z))
    light.position.set(gate + .24, 1.46, z); light.rotation.y = Math.PI / 2
    const store = group(tube(.6, .28, tone.body, [0, .24, 0]), tube(.6, .28, tone.light, [0, .56, 0]), tube(.6, .28, tone.body, [0, .88, 0]))
    object.add(light, at(store, end + .35, .1, z))
    return { light, store }
  })
  // The splitter stands over the second lane.
  object.add(at(group(box(.5, .2, 1.9, ink.mint, [0, 2.35, 0], .08), box(.16, 2.3, .16, tone.body, [0, 1.15, -.88]), box(.16, 2.3, .16, tone.body, [0, 1.15, .88])), cutter, .1, lanes[1]!))
  const blade = box(.08, 1.1, 1.5, ink.paper, [cutter, 2.1, lanes[1]!], .02)
  object.add(blade)
  const blocks = lanes.map(() => box(1, 1, 1, ink.request, undefined, .1, .15))
  const chunks = Array.from({ length: 12 }, () => box(.36, .36, .36, ink.request, undefined, .06, .15))
  object.add(...blocks, ...chunks)
  act(object, 'bulk')
  const wait = paint(tone.light, .5), good = paint(ink.mint, .8), bad = paint(ink.bug, .9)
  let shown = bulk.excess
  const slide = (t: number, from: number, to: number) => { const p = Math.min(1, Math.max(0, (t - from) / (to - from))); return p * p * (3 - 2 * p) }
  const amount = () => bulk.values.toLocaleString('en-US')
  return {
    object, tone, view: { turn: -.46, lift: .46, size: 8.5, height: 1 },
    labels: [
      { text: () => amount() + ' values', at: v(start, 3.1, lanes[0]!), strong: true },
      { text: () => `Limit: ${bulk.limit.toLocaleString('en-US')}`, at: v(gate, 2.15, lanes[0]!) },
      { text: () => bulk.runs && bulk.refused && bulk.progress > .36 ? 'Before: refused' : 'Before', at: v(end + .35, 1.75, lanes[0]!) },
      { text: () => bulk.done ? 'After: answered' : 'After: split', at: v(end + .1, 1.75, lanes[1]!) },
    ],
    update(dt) {
      const next = ease(shown, bulk.excess, dt, 10), moving = next !== shown
      shown = next
      const t = bulk.runs ? bulk.progress : 0
      // Under the limit the block fits the gate. Above it, the block outgrows the gate.
      const fits = bulk.refused ? 0 : bulk.values / bulk.limit
      const height = .4 + fits * .35 + (bulk.refused ? .55 + shown * 1.15 : 0), length = .5 + fits * .2 + (bulk.refused ? .35 + shown * .5 : 0), deep = Math.min(1.3, .5 + height * .4)
      const [first, second] = blocks as [typeof blocks[0], typeof blocks[0]]
      for (const block of blocks) block!.scale.set(length, height, deep)
      const front = gate - .15 - length / 2
      let x = start + (bulk.refused ? front - start : end + .35 - start) * slide(t, 0, bulk.refused ? .36 : .8)
      if (bulk.refused) x -= Math.sin(slide(t, .36, .6) * Math.PI / 2) * .7
      first!.position.set(x, height / 2 + .16, lanes[0]!)
      first!.rotation.z = bulk.refused ? Math.sin(slide(t, .36, .6) * Math.PI) * .12 : 0
      first!.visible = bulk.refused || t < .8
      const split = bulk.refused ? slide(t, .22, .42) : 0
      second!.visible = bulk.refused ? split < 1 : t < .8
      second!.position.set(start + ((bulk.refused ? cutter : end + .35) - start) * slide(t, 0, bulk.refused ? .22 : .8), height / 2 + .16, lanes[1]!)
      if (split) second!.scale.x = Math.max(.01, length * (1 - split))
      blade.position.y = 2.1 - Math.abs(Math.sin(split * Math.PI * 5)) * .9
      chunks.forEach((chunk, i) => {
        const from = .24 + i * .034, p = slide(t, from, from + .36)
        chunk.visible = bulk.refused && i < bulk.chunks && p > 0 && p < 1
        chunk.position.set(cutter + .3 + (end + .1 - cutter) * p, .36, lanes[1]! + ((i % 3) - 1) * .38 * (1 - Math.max(0, p - .6)))
      })
      built[0]!.light.material = !bulk.runs || t < .36 ? wait : bulk.refused ? bad : good
      built[1]!.light.material = !bulk.runs || t < .45 ? wait : good
      built.forEach(({ store }, i) => { const s = i || !bulk.refused ? 1 + Math.sin(slide(t, .8, 1) * Math.PI) * .12 : 1; store.scale.set(s, 1, s) })
      return moving || bulk.running
    },
  }
}

function workers({ pool }: Content): Station {
  const tone = tones.workers!
  const object = group(plinth(tone))
  object.add(box(3.6, .24, 1.3, tone.deep, [-2, .16, 0]))
  const count = pool.constructor as typeof WorkerPool
  const waiting = new InstancedMesh(boxShape(.36, .36, .36, .06), paint(ink.request, .15), count.capacity)
  waiting.castShadow = waiting.receiveShadow = true
  object.add(waiting)
  const machines = pool.workers.map((_, i) => {
    const light = ring(.3, .07, ink.mint, [0, 1.62, .46], .7)
    const head = group(box(.24, .7, .24, ink.paper, [0, .32, 0]), box(.62, .16, .62, ink.paper))
    const item = box(.36, .36, .36, ink.request, [0, .5, .62], .06, .15)
    const machine = group(
      box(1.1, .3, 1.5, tone.deep, [0, .2, .2]), box(1, 2, .7, tone.body, [0, 1.1, -.3], .14), at(head, 0, 1.3, .62), light, item, area(1.6, 2.5, 1.9),
    )
    act(at(machine, 1.05, 0, -2.2 + i * 2.1), 'worker', i)
    machine.rotation.y = Math.PI / 2
    object.add(machine)
    return { machine, light, head, item, lean: 0 }
  })
  const out = tube(.62, .7, tone.light, [3.5, .4, 0], .72)
  object.add(out)
  const running = paint(ink.mint, .7), stopped = paint('#6f6573'), failing = paint(ink.bug, .6), plain = paint(ink.request, .15)
  // Events that failed three times wait here, apart from the rest.
  const tray = group(box(1.5, .16, 1.1, tone.deep, [0, .1, 0]), box(1.5, .4, .1, tone.light, [0, .3, .52], .04), box(1.5, .4, .1, tone.light, [0, .3, -.52], .04))
  const kept = Array.from({ length: 6 }, (_, i) => box(.34, .34, .34, ink.bug, [-.45 + (i % 3) * .45, .36 + Math.floor(i / 3) * .36, 0], .06, .3))
  tray.add(...kept)
  object.add(at(tray, -1.9, 0, 2.75))
  return {
    object, tone, view: { turn: .26, lift: .66, size: 8.4, height: .7 },
    labels: [
      { text: () => `${pool.queue + pool.bad} waiting`, at: v(-2, 2.2, 0), strong: true },
      { text: () => pool.aside ? `Set aside: ${pool.aside}` : 'Set aside', at: v(-1.9, 1.35, 2.75) },
      ...pool.workers.map((worker, i) => ({ text: () => !worker.on ? `Worker ${i + 1}: stopped` : worker.bad ? `Try ${worker.tries} of 3` : `Worker ${i + 1}`, at: v(1.05, 2.75, -2.2 + i * 2.1) })),
    ],
    update(dt, _, pointer) {
      for (let i = 0; i < count.capacity; i++) {
        const column = Math.floor(i / 3), row = i % 3
        const show = i < pool.queue ? 1 : 0
        matrix.makeScale(show, show, show)
        // Fill the belt first, then stack a second layer when the queue is long.
        const layer = column >= 6 ? 1 : 0
        matrix.setPosition(-.55 - (column % 6) * .5, .48 + layer * .4, -.42 + row * .42)
        waiting.setMatrixAt(i, matrix)
      }
      waiting.instanceMatrix.needsUpdate = true
      kept.forEach((cube, i) => { cube.visible = i < pool.aside })
      pool.workers.forEach((worker, i) => {
        const m = machines[i]!
        m.light.material = !worker.on ? stopped : worker.bad ? failing : running
        m.item.material = worker.bad ? failing : plain
        m.item.visible = worker.busy
        m.head.position.y = worker.on && worker.busy ? 1.02 + Math.abs(Math.cos(worker.progress * Math.PI * 4)) * .34 : 1.4
        m.lean = ease(m.lean, worker.on ? 0 : .16, dt)
        m.machine.rotation.x = m.lean
        const hovered = pointer?.userData.act?.value === i
        m.machine.scale.setScalar(ease(m.machine.scale.x, hovered ? 1.05 : 1, dt, 14))
      })
      return true
    },
  }
}

function tests({ crowd }: Content): Station {
  const tone = tones.tests!
  const total = crowd.tested
  // Curved rows that rise towards the back. One seat for each person in the load test.
  const seats: Vector3[] = []
  const inner = 1.15, outer = 4.05, arc = Math.PI * 1.12
  const space = Math.sqrt(arc * (outer * outer - inner * inner) / 2 / total)
  for (let radius = inner; seats.length < total; radius += space) {
    const count = Math.round(arc * radius / space)
    for (let i = 0; i < count && seats.length < total; i++) {
      const angle = Math.PI / 2 * 3 - arc / 2 + arc * (i + .5) / count
      seats.push(v(Math.cos(angle) * radius, .12 + (radius - inner) * .5, Math.sin(angle) * radius + .9))
    }
  }
  const object = group(plinth(tone))
  const size = Math.min(.06, space * .42)
  const people = new InstancedMesh(new CapsuleGeometry(size, size * 2.4, 2, 6), paint('#ffffff'), total)
  people.receiveShadow = true
  people.frustumCulled = false
  const real = new Color(ink.paper), simulated = new Color('#4fa9ff'), color = new Color()
  for (let i = 0; i < total; i++) people.setColorAt(i, color.copy(i < crowd.people ? real : simulated).offsetHSL(0, 0, ((i * 37) % 11 - 5) * .008))
  object.add(people)
  // The platform everyone is connected to.
  const pulse = ring(.62, .05, ink.mint, [0, .1, 0], .8)
  pulse.rotation.x = Math.PI / 2
  const sheet = group(box(1.05, 1.3, .1, ink.paper, [0, 1.35, 0], .08), ...[0, 1, 2].map(i => box(.5, .08, .04, i === 1 ? ink.request : ink.stone, [.12, 1.65 - i * .3, .07], .02)), ...[0, 1, 2].map(i => box(.14, .14, .04, i === 1 ? ink.request : ink.stone, [-.32, 1.65 - i * .3, .07], .03)))
  object.add(at(group(box(1.3, .5, .9, tone.deep, [0, .32, 0], .1), sheet, pulse), 0, .05, 1.75))
  act(object, 'crowd')
  let last = -1
  const place = (shown: number) => {
    // People take their seats in a short wave at the edge of the crowd. It narrows as the last ones arrive.
    const edge = Math.max(1, Math.min(140, Math.abs(crowd.goal - shown)))
    for (let i = 0; i < total; i++) {
      const here = Math.min(1, Math.max(0, (shown - i) / edge)), seat = seats[i]!
      matrix.makeScale(here, here, here)
      matrix.setPosition(seat.x, seat.y + size * 2.2 * here + (1 - here) * .5 * Math.min(1, here * 8), seat.z)
      people.setMatrixAt(i, matrix)
    }
    people.instanceMatrix.needsUpdate = true
  }
  return {
    object, tone, view: { turn: .12, lift: .56, size: 8.6, height: .95 },
    labels: [
      { text: () => Math.round(crowd.shown).toLocaleString('en-US') + ' online', at: v(0, 2.5, -2.6), strong: true },
      { text: () => 'Exam platform', at: v(0, .25, 2.85) },
    ],
    update(_, time) {
      if (crowd.shown !== last) { last = crowd.shown; place(last) }
      pulse.scale.setScalar(1 + (crowd.running ? Math.abs(Math.sin(time * 6)) * .16 : 0))
      return crowd.running
    },
  }
}

function ai({ lookup }: Content): Station {
  const tone = tones.ai!
  const object = group(plinth(tone))
  const spots = { assistant: v(-3, .5, .9), server: v(-.1, .5, .3), builds: v(3, .5, -.05), documents: v(1.7, .5, 2.45), signals: v(1.1, .5, -2.45) }
  const path = (a: Vector3, b: Vector3) => {
    const length = a.distanceTo(b), track = box(length, .07, .26, tone.deep, [(a.x + b.x) / 2, .1, (a.z + b.z) / 2], .03)
    track.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
    object.add(track)
  }
  path(spots.assistant, spots.server); path(spots.server, spots.builds); path(spots.server, spots.documents); path(spots.server, spots.signals)
  const reply = [0, 1, 2].map(i => box([.8, 1, .56][i]!, .1, .05, ink.request, [[-.2, -.1, -.32][i]!, 1.75 - i * .24, .1], .04, .5))
  const screen = group(box(1.75, 1.35, .18, ink.paper, [0, 1.5, 0], .14), box(1.48, 1.06, .06, ink.dark, [0, 1.52, .08], .08), ...reply, tube(.1, .8, tone.deep, [0, .5, 0]), tube(.5, .12, tone.deep, [0, .12, 0]))
  object.add(at(screen, -3, 0, .15, .35))
  const socket = group(tube(.86, .95, tone.body, [0, .55, 0], .86, 6), tube(.66, .14, ink.paper, [0, 1.08, 0], .66, 6))
  object.add(at(socket, -.1, 0, -.35))
  // Azure DevOps: a pipeline of three stages. Documents: a drawer of pages.
  const builds = group(box(1.7, .3, 1, tone.deep, [0, .2, 0]))
  for (let i = 0; i < 3; i++) builds.add(tube(.24, .3, i === 2 ? ink.mint : ink.paper, [-.55 + i * .55, .5, 0]))
  builds.add(box(1.1, .06, .1, tone.light, [0, .42, 0]))
  const pages = group(box(1.5, .7, 1, tone.body, [0, .4, 0], .1))
  for (let i = 0; i < 5; i++) pages.add(box(1.15, .62, .06, i === 2 ? tone.light : ink.paper, [0, .86, -.34 + i * .17], .03))
  const cards = { builds: box(1.05, .75, .08, ink.request, [0, .9, 0], .05, .3), documents: box(1.05, .75, .08, ink.request, [0, 1, 0], .05, .3), signals: box(1.05, .75, .08, ink.request, [0, 1, .1], .05, .3) }
  // Test data: bars that climb during the failed run, and a log sheet.
  const signals = group(box(1.9, .3, 1, tone.deep, [0, .2, 0]), ...[.3, .42, .95, .8].map((tall, i) => box(.22, tall, .22, i > 1 ? ink.bug : ink.paper, [-.7 + i * .3, .35 + tall / 2, 0], .04)), box(.55, .8, .08, ink.paper, [.62, .74, 0], .04))
  signals.add(cards.signals, area(2.4, 2.1, 1.8))
  builds.add(cards.builds, area(2.2, 2, 1.7)); pages.add(cards.documents, area(2.4, 2.2, 2.2))
  object.add(act(at(builds, 3.05, 0, -.35, -.3), 'ask', 0), act(at(pages, 1.75, 0, 2.6, -.2), 'ask', 1), act(at(signals, 1.1, 0, -2.75, -.1), 'ask', 2))
  const token = ball(.22, ink.request, undefined, .8)
  object.add(token)
  return {
    object, tone, view: { turn: .32, lift: .55, size: 8.5, height: 1.05 },
    labels: [
      { text: () => 'Assistant', at: v(-3, 2.6, .15) }, { text: () => 'MCP server', at: v(-.1, 1.6, -.35) },
      { text: () => 'Azure DevOps', at: v(3.15, 1.6, -.35) }, { text: () => 'Documents', at: v(3.35, 1.05, 2.45) },
      { text: () => 'Load test data', at: v(1.1, 1.95, -2.75) },
    ],
    update(dt, _, pointer) {
      const route = [spots.assistant, spots.server, spots[lookup.tool], spots.server, spots.assistant]
      const leg = Math.min(3, Math.floor(lookup.position)), t = lookup.position - leg
      token.position.lerpVectors(route[leg]!, route[leg + 1]!, t * t * (3 - 2 * t))
      token.position.y = .5 + Math.sin(t * Math.PI) * .7
      token.visible = lookup.running || !lookup.asked
      let moving = lookup.running
      for (const tool of tools) {
        const rise = lookup.asked && lookup.tool === tool && lookup.position >= 1.9 ? 1.65 : .86
        const card = cards[tool], next = ease(card.position.y, rise, dt, 6)
        moving ||= next !== card.position.y
        card.position.y = next
        card.visible = next > .95
      }
      for (const [tool, item] of [builds, pages, signals].entries()) {
        const next = ease(item.scale.x, pointer?.userData.act?.value === tool ? 1.07 : 1, dt, 14)
        moving ||= next !== item.scale.x
        item.scale.setScalar(next)
      }
      reply.forEach((line, i) => { line.visible = lookup.done && !!lookup.asked || (i === 0 && !lookup.asked) })
      return moving
    },
  }
}

function projects({ projects: list, chosen, idle }: Content): Station {
  const tone = tones.projects!
  const object = group(plinth(tone))
  const wheel = group()
  object.add(wheel)
  const step = Math.PI * 2 / Math.max(1, list.length)
  const radius = list.length > 1 ? 3 : 0
  const models: Model[] = list.map((project, i) => {
    const model = projectModel(project.model, tone)
    const stand = group(tube(1.05, .12, tone.deep, [0, .06, 0]), model.object, area(2.1, 1.9, 2.1))
    model.object.position.y = .12
    model.object.scale.setScalar(.5)
    act(at(stand, Math.sin(i * step) * radius, .06, Math.cos(i * step) * radius, i * step), 'project', i)
    wheel.add(stand)
    return model
  })
  let turn = 0, named = 0
  return {
    object, tone, view: { turn: 0, lift: .5, size: 8.6, height: .9 },
    labels: list.length ? [{ text: () => list[named]?.title ?? '', at: v(0, 4.5, 2.4), strong: true }] : [],
    update(dt, time, pointer) {
      named = pointer?.userData.act?.value ?? chosen()
      const full = Math.PI * 2
      let goal = -chosen() * step
      goal += Math.round((turn - goal) / full) * full
      const next = ease(turn, goal, dt, 5)
      let moving = next !== turn
      // The still picture has no project in front, so there all of them are larger.
      const others = Number.isInteger(chosen()) ? .5 : .76
      turn = wheel.rotation.y = next
      models.forEach((model, i) => {
        const active = i === chosen(), hovered = pointer?.userData.act?.value === i
        const size = ease(model.object.scale.x, active ? 1.12 : hovered ? .62 : others, dt, 7)
        moving ||= size !== model.object.scale.x
        model.object.scale.setScalar(size)
        model.move?.(active || hovered ? 1 : 0, time)
      })
      return moving || idle
    },
  }
}

function background({ roles }: Content): Station {
  const tone = tones.background!
  const object = group(plinth(tone))
  // Oldest entry first. Each step up is a later chapter.
  const steps = roles.slice(0, 5).reverse()
  const width = Math.min(2, 7 / Math.max(1, steps.length))
  const labels: Label[] = []
  steps.forEach((name, i) => {
    const height = .7 + i * .85, x = (i - (steps.length - 1) / 2) * width * 1.04
    const last = i === steps.length - 1
    object.add(box(width, height, 2.4, last ? ink.paper : i % 2 ? tone.light : tone.body, [x, height / 2 + .06, 0], .1))
    labels.push({ text: () => name, at: v(x, height + .75, 0), strong: last })
  })
  const flag = group(tube(.04, 1, ink.paper, [0, .5, 0]), box(.62, .38, .05, ink.request, [.33, .8, 0], .04, .3))
  if (steps.length) object.add(at(flag, (steps.length - 1) / 2 * width * 1.04 + .3, .76 + (steps.length - 1) * .85, -.6))
  return { object, tone, view: { turn: -.38, lift: .42, size: 8, height: 1.1 }, labels, update: () => false }
}

/** The visitor's capsule drops into the inbox and the flag goes up. Then the pencil starts a letter, as an invitation. */
function connect({ idle }: Content): Station {
  const tone = tones.connect!, mail = envelope(tone), crate = inbox(tone), pen = pencil(tone), SIZE = .98
  const from = v(1.5, .4, 2.5), slot = v(2.4, 2.1, -.5), desk = v(-1.5, .06, .1)
  const letter = act(at(mail.object, desk.x, desk.y, desk.z), 'reply'), post = act(at(crate.object, slot.x, .05, slot.z, -.3), 'reply')
  const token = pill(.24, .42, ink.request, undefined, .75)
  letter.scale.setScalar(SIZE)
  let age = 0, open = .85, lift = .3, away = 1
  return {
    object: group(plinth(tone), letter, post, act(pen, 'reply'), token), token,
    tone, view: { turn: -.22, lift: .34, size: 8.6, height: 1.4 }, labels: [{ text: () => 'My inbox', at: v(slot.x - .05, .62, slot.z + .8) }],
    update(dt, time, pointer, here) {
      // Still pictures show the end of the story.
      if (here === undefined) age = 6
      else if (here < .05) age = 0
      else if (here > .9) age += dt
      const hop = Math.min(1, Math.max(0, (age - .35) / 1.1)), landed = age - 1.45
      token.position.lerpVectors(from, slot, hop * hop * (3 - 2 * hop))
      token.position.y += Math.sin(hop * Math.PI) * 2.7
      token.scale.setScalar(here === undefined || hop < 1 ? 1 - Math.max(0, hop - .8) * 2 : .001)
      token.visible &&= hop < 1
      const jolt = landed > 0 && landed < .5 ? Math.sin(landed * Math.PI * 4) * .08 * (1 - landed * 2) : 0
      post.scale.set(1 + jolt, 1 - jolt, 1 + jolt)
      crate.pose(Math.min(1, Math.max(0, hop < .9 ? hop * 4 - .4 : (1 - hop) * 10)), Math.min(1, Math.max(0, landed * 2.4)))

      // Three lines, a pause, and a clean sheet again while gentle motion is allowed.
      const writing = Math.max(0, landed - .5), beat = idle && here !== undefined ? writing % 9 : Math.min(writing, 5)
      const wipe = Math.min(1, Math.max(0, 9 - beat) * 2)
      const line = Math.min(2, Math.floor(beat / 1.2)), busy = writing > 0 && beat < 3.6
      const before = open + lift + away
      open = ease(open, pointer ? .98 : .85, dt, 7)
      lift = ease(lift, (pointer ? .48 : .34) + (idle ? Math.sin(time * 1.4) * .03 : 0), dt, 7)
      mail.pose(open, lift)
      const ends = [0, 1, 2].map(i => mail.write(i, Math.min(1, Math.max(0, beat / 1.2 - i) * 1.25) * wipe))
      away = ease(away, busy && here !== undefined ? 0 : 1, dt, 7)
      const w = 1 - away, sheet = mail.letter.position.y
      pen.position.set(
        w * (desk.x + ends[line]! * SIZE) + away * -.9,
        w * (desk.y + (sheet + .45 - line * .3) * SIZE + Math.sin(time * 27) * .04) + away * .18 + Math.sin(away * Math.PI) * .6,
        w * (desk.z + .24) + away * 2.5)
      pen.rotation.set(.62 * w, 0, -.55 * w - 1.5 * away + Math.sin(time * 23) * .06 * w)
      return idle || age < 7 || before !== open + lift + away
    },
  }
}

/** One project: its model on a pedestal, with the three parts of its system in front. The request travels from part to part. */
function project({ scenes, step, idle }: Content, name: string): Station {
  const { slug, model: kind, flow } = scenes[name]!
  const tone = tones[modelTones[kind]]!, model = projectModel(kind, tone)
  const spots = [v(-2.95, .06, .85), v(0, .06, 1.95), v(2.95, .06, .85)], SIZE = .66
  const hero = act(group(tube(1.9, .5, tone.deep, [0, .25, 0], 1.8), model.object), 'step')
  model.object.position.y = .5
  const object = group(plinth(tone), at(hero, 0, .06, flow ? -1.35 : 0))
  if (!flow) {
    hero.scale.setScalar(1.25)
    let interest = 0
    return {
      object, tone, view: { turn: -.35, lift: .34, size: 8, height: 1.7 }, labels: [],
      update(_, time, pointer) { interest = pointer ? 1 : 0; model.move?.(interest, time); return idle || !!pointer },
    }
  }
  const parts = flow.stages.map((stage, i) => {
    const part = act(at(group(modules[stage.model](tone), area(2.2, 2.4, 2)), spots[i]!.x, spots[i]!.y, spots[i]!.z, [.5, 0, -.5][i]), 'stage', i)
    part.scale.setScalar(SIZE)
    return part
  })
  // The request waits in front of each part.
  const rests = [v(-2, .4, 2.15), v(0, .4, 3.25), v(2, .4, 2.15)]
  const tracks = [0, 1].map(i => {
    const a = rests[i]!, b = rests[i + 1]!, track = box(a.distanceTo(b) + .3, .05, .2, tone.deep, [(a.x + b.x) / 2, .1, (a.z + b.z) / 2], .02)
    track.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
    return track
  })
  const token = ball(.23, ink.request, undefined, .8)
  const lift = [0, 0, 0]
  const stageOf = () => flow.trace[Math.min(step(slug), flow.trace.length - 1)]!.stage
  let place = stageOf(), seen = step(slug), pulse = 0, glad = 0
  return {
    object: group(object, ...tracks, ...parts, token), tone, token, view: { turn: -.2, lift: .46, size: 8.7, height: 1.25 },
    labels: flow.stages.map((stage, i) => ({ text: () => stage.label, at: v(spots[i]!.x, i === 1 ? 1.75 : 2, spots[i]!.z) })),
    update(dt, time, pointer) {
      const now = step(slug), goal = stageOf(), last = now === flow.trace.length - 1
      if (now !== seen) { seen = now; pulse = 1 }
      const before = [place, pulse, glad, ...lift].join()
      place += Math.sign(goal - place) * Math.min(Math.abs(goal - place), dt * 1.7)
      pulse = Math.max(0, pulse - dt * 1.5)
      const leg = Math.min(1, Math.floor(place)), part = place - leg
      token.position.lerpVectors(rests[leg]!, rests[leg + 1]!, part * part * (3 - 2 * part))
      token.position.y += Math.sin(part * Math.PI) * .9 + (place === goal ? Math.sin(pulse * Math.PI) * .45 : 0)
      const arrived = Math.abs(goal - place) < .25, over = pointer?.userData.act as Act | undefined
      parts.forEach((item, i) => {
        lift[i] = ease(lift[i]!, i === goal && arrived ? 1 : over?.name === 'stage' && over.value === i ? .5 : 0, dt, 9)
        item.position.y = spots[i]!.y + lift[i]! * .16
        item.scale.setScalar(SIZE * (1 + lift[i]! * .14))
      })
      // The project itself comes to life when the request reaches its result, or under the pointer.
      glad = ease(glad, last && arrived || over?.name === 'step' ? 1 : 0, dt, 5)
      model.move?.(glad, time)
      return idle || glad > 0 || before !== [place, pulse, glad, ...lift].join()
    },
  }
}

export const toneOf = (name: string, content: Content) => tones[content.scenes[name] ? modelTones[content.scenes[name]!.model] : name]!
export const stationOf = (name: string, content: Content) => content.scenes[name] ? project(content, name) : stations[name]!(content)
export const stations: Record<string, (content: Content) => Station> = {
  intro: start, search, workers, tests, ai, projects, background, connect,
}
