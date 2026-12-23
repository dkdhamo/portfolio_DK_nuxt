import { InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Color, Vector3, type Group, type Object3D } from 'three'
import type { Lookup, Race, TestWall, WorkerPool } from '#shared/sims'
import type { ProjectModel } from '#shared/projectMeta'
import { at, ball, box, boxShape, group, ink, logo, paint, pill, plinth, ring, tones, tube, type Tone } from './kit'
import { projectModel, type Model } from './models'

export type Act = { name: string; value?: number }
export type Label = { text: () => string; at: Vector3; strong?: boolean }
export type Station = {
  object: Group
  tone: Tone
  /** Camera angles in radians, the size of the subject and the height to look at. */
  view: { turn: number; lift: number; size: number; height: number }
  labels: Label[]
  /** Returns true while it still needs frames. */
  update: (dt: number, time: number, pointer: Object3D | null) => boolean
}
export type Content = {
  race: Race; pool: WorkerPool; wall: TestWall; lookup: Lookup
  projects: { title: string; model: ProjectModel }[]
  roles: string[]
  chosen: () => number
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
    object, tone, view: { turn: -.42, lift: .3, size: 7.8, height: 1.75 }, labels: [],
    update(dt, time, pointer) {
      const goal = pointer ? 1 : 0
      press = ease(press, goal, dt)
      mark.position.y = press * .12 + (idle ? Math.sin(time * 1.1) * .035 : 0)
      return idle || press !== goal
    },
  }
}

function search({ race }: Content): Station {
  const tone = tones.search!
  const object = group(plinth(tone))
  // Two lanes. The long one reads every shelf. The short one goes to an index and a cache.
  const lane = (z: number) => box(6.4, .1, .95, tone.deep, [-.55, .1, z], .05)
  object.add(lane(-1.15), lane(1.15))
  for (let i = 0; i < 7; i++) {
    const gate = group(box(.5, 1.15, .22, tone.body, [0, .65, -.52]), box(.5, .16, 1.15, tone.body, [0, 1.25, 0]))
    for (let j = 0; j < 3; j++) gate.add(box(.36, .16, .05, tone.light, [0, .4 + j * .26, -.39], .02))
    object.add(at(gate, -2.9 + i * .72, .1, -1.15))
  }
  object.add(at(group(tube(.62, .3, ink.paper, [0, .3, 0]), tube(.62, .3, tone.light, [0, .64, 0]), tube(.62, .3, ink.paper, [0, .98, 0]), tube(.3, .1, tone.body, [0, 1.18, 0])), -.7, .1, 1.95))
  object.add(at(group(box(.9, .6, .7, ink.mint, [0, .4, 0], .12), box(.5, .1, .05, ink.dark, [0, .45, .36], .02)), 1, .1, 1.95))
  const runners = [pill(.2, .34, ink.paper), pill(.2, .34, ink.request, undefined, .6)]
  runners.forEach((runner, i) => { runner.rotation.z = Math.PI / 2; runner.position.set(-3.4, .42, i ? 1.15 : -1.15); object.add(runner) })
  // Finish columns grow with elapsed time, so the result reads as a chart.
  const columns = [box(.8, 1, .8, ink.paper), box(.8, 1, .8, ink.request, undefined, .07, .3)]
  columns.forEach((column, i) => { column.position.set(3.35, 0, i ? 1.15 : -1.15); object.add(act(column, 'race')) })
  act(object, 'race')
  const tall = 3
  return {
    object, tone, view: { turn: -.5, lift: .5, size: 8.6, height: 1.15 },
    labels: [
      { text: () => Math.round(race.runs ? race.beforeTime : race.before) + ' ms', at: v(3.35, tall + .4, -1.15), strong: true },
      { text: () => Math.round(race.runs ? race.afterTime : race.after) + ' ms', at: v(3.35, tall * race.after / race.before + .5, 1.15), strong: true },
      { text: () => 'Before: read everything', at: v(-2, 1.95, -1.15) }, { text: () => 'After: index and cache', at: v(-.2, 1.9, 1.9) },
    ],
    update() {
      const idle = !race.runs
      for (const [i, time, full] of [[0, race.beforeTime, race.before], [1, race.afterTime, race.after]] as const) {
        runners[i]!.position.x = -3.4 + (idle ? 0 : time / full) * 6.1
        const height = Math.max(.08, tall * (idle ? full : time) / race.before)
        columns[i]!.scale.y = height
        columns[i]!.position.y = height / 2 + .06
      }
      return race.running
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
  const running = paint(ink.mint, .7), stopped = paint('#6f6573')
  return {
    object, tone, view: { turn: .26, lift: .66, size: 8.4, height: .7 },
    labels: [
      { text: () => `${pool.queue} waiting`, at: v(-2, 2.2, 0), strong: true },
      ...pool.workers.map((worker, i) => ({ text: () => worker.on ? `Worker ${i + 1}` : `Worker ${i + 1}: stopped`, at: v(1.05, 2.75, -2.2 + i * 2.1) })),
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
      pool.workers.forEach((worker, i) => {
        const m = machines[i]!
        m.light.material = worker.on ? running : stopped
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

function tests({ wall }: Content): Station {
  const tone = tones.tests!
  const object = group(plinth(tone))
  const size = .42
  const tiles = new InstancedMesh(boxShape(.18, .39, .39, .05), paint('#ffffff'), 100)
  tiles.castShadow = tiles.receiveShadow = true
  const spot = (tile: number) => [0, .55 + Math.floor(tile / 10) * size, -1.9 + (tile % 10) * size] as const
  const grown = new Float32Array(100)
  const colors = [new Color(ink.paper), new Color(tone.light)]
  for (let i = 0; i < 100; i++) tiles.setColorAt(i, colors[(i + Math.floor(i / 10)) % 2]!)
  const frame = group(box(.3, .16, 4.6, tone.deep, [0, .24, 0]), box(.3, .16, 4.6, tone.deep, [0, 4.62, 0]), box(.3, 4.5, .16, tone.deep, [0, 2.4, -2.24]), box(.3, 4.5, .16, tone.deep, [0, 2.4, 2.24]))
  object.add(tiles, frame)
  // The release sits behind the wall. Bugs that slip through land on it.
  object.add(at(group(box(1.3, .3, 3.2, tone.deep, [0, .2, 0]), box(1, .5, 2.8, tone.body, [0, .55, 0], .12)), 2.9, 0, 0))
  object.add(at(box(.9, .7, 3.4, tone.deep, [0, .4, 0], .12), -3.3, 0, 0))
  const bugs = wall.order.slice(0, 20).map(() => {
    const bug = group(ball(.15, ink.bug, undefined, .25), box(.05, .05, .5, ink.dark, [.03, -.02, 0], .02), box(.05, .05, .42, ink.dark, [-.07, -.02, 0], .02))
    bug.visible = false
    object.add(bug)
    return bug
  })
  act(object, 'fire')
  return {
    object, tone, view: { turn: -.72, lift: .3, size: 8.3, height: 2.05 },
    labels: [
      { text: () => `${wall.coverage}% covered`, at: v(0, 5.15, 0), strong: true },
      { text: () => 'Bugs', at: v(-3.3, 1.5, 0) },
      { text: () => wall.done ? `Released: ${wall.shots.length - wall.caught} got through` : 'Release', at: v(2.9, 1.7, 0) },
    ],
    update(dt) {
      let moving = wall.running
      for (let i = 0; i < 100; i++) {
        const goal = wall.covered(i) ? 1 : 0
        if (grown[i] !== goal) { grown[i] = ease(grown[i]!, goal, dt, 7 + (i % 7)); moving = true }
        const s = grown[i]!
        matrix.makeScale(s, s, s); matrix.setPosition(...spot(i)); tiles.setMatrixAt(i, matrix)
      }
      tiles.instanceMatrix.needsUpdate = true
      bugs.forEach((bug, i) => {
        const shot = wall.shots[i]
        bug.visible = !!shot
        if (!shot) return
        const [, y, z] = spot(shot.tile)
        const t = Math.max(0, wall.time - i * 90) / 1000
        const reach = Math.min(1, t / .62)
        const x = -3.3 + 3.1 * reach
        if (reach < 1) bug.position.set(x, .9 + (y - .9) * reach, z)
        else if (shot.caught) {
          const fall = Math.min(1, (t - .62) / .55)
          bug.position.set(-.25 - fall * .55 - (i % 4) * .22 * fall, Math.max(.24, y - fall * fall * (y - .24)), z)
        } else {
          const on = Math.min(1, (t - .62) / .6)
          bug.position.set(-.2 + 3.1 * on + (i % 3) * .18 * on, y + (.98 - y) * on * on, z * (1 - on * .35))
        }
      })
      return moving
    },
  }
}

function ai({ lookup }: Content): Station {
  const tone = tones.ai!
  const object = group(plinth(tone))
  const spots = { assistant: v(-3, .5, .9), server: v(-.1, .5, .3), builds: v(2.7, .5, -1.5), documents: v(2.7, .5, 1.7) }
  const path = (a: Vector3, b: Vector3) => {
    const length = a.distanceTo(b), track = box(length, .07, .26, tone.deep, [(a.x + b.x) / 2, .1, (a.z + b.z) / 2], .03)
    track.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
    object.add(track)
  }
  path(spots.assistant, spots.server); path(spots.server, spots.builds); path(spots.server, spots.documents)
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
  const cards = { builds: box(1.05, .75, .08, ink.request, [0, .9, 0], .05, .3), documents: box(1.05, .75, .08, ink.request, [0, 1, 0], .05, .3) }
  builds.add(cards.builds, area(2.6, 2.1, 2)); pages.add(cards.documents, area(2.4, 2.2, 2.2))
  object.add(act(at(builds, 2.75, 0, -1.9, -.3), 'ask', 0), act(at(pages, 2.75, 0, 1.75, -.3), 'ask', 1))
  const token = ball(.22, ink.request, undefined, .8)
  object.add(token)
  return {
    object, tone, view: { turn: .32, lift: .55, size: 8.5, height: 1.05 },
    labels: [
      { text: () => 'Assistant', at: v(-3, 2.6, .15) }, { text: () => 'MCP server', at: v(-.1, 1.6, -.35) },
      { text: () => 'Azure DevOps', at: v(2.75, 2.2, -1.9) }, { text: () => 'Documents', at: v(2.4, .05, 3.1) },
    ],
    update(dt, _, pointer) {
      const route = [spots.assistant, spots.server, spots[lookup.tool], spots.server, spots.assistant]
      const leg = Math.min(3, Math.floor(lookup.position)), t = lookup.position - leg
      token.position.lerpVectors(route[leg]!, route[leg + 1]!, t * t * (3 - 2 * t))
      token.position.y = .5 + Math.sin(t * Math.PI) * .7
      token.visible = lookup.running || !lookup.asked
      let moving = lookup.running
      for (const tool of ['builds', 'documents'] as const) {
        const rise = lookup.asked && lookup.tool === tool && lookup.position >= 1.9 ? 1.65 : .86
        const card = cards[tool], next = ease(card.position.y, rise, dt, 6)
        moving ||= next !== card.position.y
        card.position.y = next
        card.visible = next > .95
      }
      for (const [tool, item] of [builds, pages].entries()) {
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
      turn = wheel.rotation.y = next
      models.forEach((model, i) => {
        const active = i === chosen(), hovered = pointer?.userData.act?.value === i
        const size = ease(model.object.scale.x, active ? 1.12 : hovered ? .62 : .5, dt, 7)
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
  return { object, tone, view: { turn: -.38, lift: .42, size: 8, height: 1.35 }, labels, update: () => false }
}

function connect({ idle }: Content): Station {
  const tone = tones.connect!
  const flap = group(box(3, .1, 1.5, tone.light, [0, 0, .75], .05))
  flap.position.set(0, 1.95, -.98)
  const letter = box(2.6, 1.7, .1, ink.paper, [0, 1.5, .1], .05)
  const lines = [0, 1, 2].map(i => box([1.7, 1.9, 1.1][i]!, .1, .04, i ? ink.stone : ink.request, [[-.2, -.1, -.5][i]!, 1.95 - i * .3, .17], .02))
  const mail = act(group(
    box(3.1, 1.9, .16, tone.body, [0, 1, -.98], .08), box(3.1, .16, 2, tone.deep, [0, .16, 0], .06),
    box(.16, 1.5, 2, tone.body, [-1.5, .85, 0], .06), box(.16, 1.5, 2, tone.body, [1.5, .85, 0], .06), box(3.1, 1.35, .16, tone.light, [0, .8, .98], .08),
    letter, ...lines, flap,
  ), 'reply')
  const object = group(plinth(tone), at(mail, 0, .06, 0))
  let open = .75
  return {
    object, tone, view: { turn: -.4, lift: .46, size: 8.4, height: 1.2 }, labels: [],
    update(dt, time, pointer) {
      const next = ease(open, pointer ? 1 : .75, dt, 7)
      const moving = next !== open
      open = next
      flap.rotation.x = -open * 1.9
      const lift = (open - .75) * 2.4 + (idle ? Math.sin(time * 1.4) * .04 : 0)
      letter.position.y = 1.5 + lift
      lines.forEach((line, i) => { line.position.y = 1.95 - i * .3 + lift })
      return moving || idle
    },
  }
}

export const stations: Record<string, (content: Content) => Station> = {
  intro: start, search, workers, tests, ai, projects, background, connect,
}
