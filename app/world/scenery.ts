import { Mesh, MeshBasicMaterial, Vector3, type Group, type Object3D } from 'three'
import type { Module } from '#shared/architecture'
import type { ProjectModel } from '#shared/projectMeta'
import { applyAccent, at, ball, box, boxShape, group, ink, pill, plinth, ring, tones, tube, type Tone } from './kit'
import { envelope, projectModel } from './models'
import type { Scenery } from './viewer'
import { modelTones } from '../utils/skies'

/** One project's model on its plinth. */
export function modelScenery(name: ProjectModel, toneName: string): Scenery {
  applyAccent()
  const tone = tones[toneName]!, model = projectModel(name, tone)
  model.object.position.y = .06
  return {
    object: group(plinth(tone, 2.6), model.object),
    view: { turn: -.35, lift: .32, size: 5.9, height: .84 },
    update(_, time, interest) { model.move?.(interest, time); return interest > 0 },
  }
}

const reach = new MeshBasicMaterial({ visible: false })
const slab = (tone: Tone) => box(1.9, .16, 1.5, tone.deep, [0, .1, 0], .06)
/** The parts of a walkthrough. Each stands on its own slab, about 1.8 units wide. */
const modules: Record<Module, (tone: Tone) => Group> = {
  terminal: tone => group(slab(tone),
    box(1.7, 1.25, .16, ink.paper, [0, 1.25, 0], .12), box(1.45, .98, .05, ink.dark, [0, 1.26, .08], .06),
    box(.75, .1, .05, tone.light, [-.25, 1.5, .11], .03), box(1, .1, .05, tone.light, [-.12, 1.27, .11], .03), box(.5, .1, .05, tone.body, [-.37, 1.04, .11], .03),
    tube(.09, .5, tone.light, [0, .42, 0]), tube(.42, .08, tone.light, [0, .22, 0])),
  server: tone => {
    const g = group(slab(tone))
    for (let i = 0; i < 3; i++) g.add(
      box(1.35, .46, 1.05, i % 2 ? tone.light : ink.paper, [0, .44 + i * .54, 0], .08),
      box(.5, .08, .04, ink.dark, [-.3, .44 + i * .54, .53], .02), ball(.055, ink.mint, [.45, .44 + i * .54, .53], .7))
    return g
  },
  store: tone => {
    const g = group(slab(tone))
    for (let i = 0; i < 3; i++) g.add(tube(.68, .42, i % 2 ? tone.light : ink.paper, [0, .42 + i * .5, 0]))
    return g.add(at(ring(.4, .05, tone.deep), 0, 1.65, 0)) && g
  },
  pages: tone => {
    const g = group(slab(tone), box(1.5, .7, 1.05, tone.light, [0, .5, 0], .08))
    for (let i = 0; i < 5; i++) g.add(box(1.2, .85, .06, i === 2 ? ink.mint : ink.paper, [0, 1.05 + (i === 2 ? .22 : 0), -.36 + i * .18], .03))
    return g
  },
  index: tone => {
    const g = group(slab(tone))
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 2; z++) {
      const match = x === 1 && y === 1 && z === 1
      g.add(box(.36, .36, .36, match ? ink.mint : (x + y + z) % 2 ? tone.light : ink.paper, [-.5 + x * .5, .42 + y * .5, -.25 + z * .5 + (match ? .16 : 0)], .06, match ? .5 : 0))
    }
    return g
  },
  basket: tone => {
    const g = group(slab(tone), box(1.5, .1, 1, tone.light, [0, .3, 0], .04))
    for (const x of [-.71, .71]) g.add(box(.09, .62, 1, tone.light, [x, .58, 0], .04))
    for (const z of [-.46, .46]) g.add(box(1.5, .62, .08, tone.light, [0, .58, z], .04))
    return g.add(box(.55, .55, .5, ink.paper, [-.3, .78, 0], .05), box(.45, .4, .45, ink.mint, [.35, .7, .05], .05), at(ring(.62, .06, ink.paper), 0, .9, 0)) && g
  },
  chart: tone => group(slab(tone), ...[.7, .95, 1.75, 1.1].map((h, i) => box(.32, h, .6, i === 2 ? ink.bug : i % 2 ? tone.light : ink.paper, [-.66 + i * .44, .18 + h / 2, 0], .05))),
  people: tone => {
    const g = group(slab(tone))
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) g.add(at(group(pill(.15, .26, (i + row) % 2 ? tone.light : tone.body, [0, .3, 0]), ball(.14, ink.paper, [0, .7, 0])), -.66 + i * .44, .18 + (2 - row) * .2, -.45 + row * .45))
    return g.add(box(1.8, .2, .42, tone.deep, [0, .26, 0], .03), box(1.8, .4, .42, tone.deep, [0, .36, -.45], .03)) && g
  },
  queue: tone => {
    const g = group(slab(tone), box(1.8, .26, .72, tone.light, [0, .34, 0], .1))
    for (let i = 0; i < 4; i++) g.add(box(.34, .34, .42, i === 3 ? ink.mint : ink.paper, [-.66 + i * .44, .65, 0], .06))
    return g
  },
  kit: tone => group(slab(tone), box(1.6, 1.5, .14, tone.light, [0, 1, 0], .08),
    box(.66, .3, .14, ink.mint, [-.34, 1.42, .1], .09), at(ball(.15, ink.paper), .52, 1.42, .14), box(.5, .16, .08, tone.deep, [.4, 1.42, .08], .07),
    box(1.3, .28, .08, ink.paper, [0, 1, .1], .06), box(1.3, .07, .08, tone.deep, [0, .6, .09], .03), ball(.12, ink.paper, [.2, .6, .13])),
}

export type Walk = { active: number; from: number; progress: number }
/** Three parts joined by a track. The orange ball is the example request. */
export function walkScenery(stages: { label: string; model: Module }[], toneName: string, walk: Walk): Scenery {
  applyAccent()
  const tone = tones[toneName]!
  const spots = [new Vector3(-2.75, 0, .35), new Vector3(0, 0, -.75), new Vector3(2.75, 0, .35)]
  const base = plinth(tone, 4.6)
  const parts = stages.map((stage, i) => {
    const area = new Mesh(boxShape(2.1, 2.4, 1.9, .05), reach)
    area.position.y = 1.2
    const part = at(group(modules[stage.model](tone), area), spots[i]!.x, .05, spots[i]!.z, [.3, 0, -.3][i])
    part.userData.part = i
    return part as Object3D & Group
  })
  const front = (i: number) => new Vector3(spots[i]!.x, .35, spots[i]!.z + 1.45)
  const stops = [front(0), front(1), front(2)]
  const tracks = [0, 1].map(i => {
    const a = stops[i]!, b = stops[i + 1]!
    const track = box(a.distanceTo(b), .06, .22, tone.deep, [(a.x + b.x) / 2, .08, (a.z + b.z) / 2], .03)
    track.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
    return track
  })
  const token = ball(.24, ink.request, undefined, .8)
  const rise = [0, 0, 0]
  return {
    object: group(base, ...tracks, ...parts, token),
    view: { turn: 0, lift: .5, size: 8.8, height: .75 },
    labels: stages.map((stage, i) => ({ text: stage.label, at: new Vector3(spots[i]!.x, 2.7, spots[i]!.z) })),
    update(dt, _, __, hovered) {
      let moving = walk.progress < 1
      walk.progress = Math.min(1, walk.progress + dt / .75)
      const t = walk.progress, place = walk.from + (walk.active - walk.from) * t * t * (3 - 2 * t)
      const leg = Math.min(1, Math.floor(place)), part = place - leg
      token.position.lerpVectors(stops[leg]!, stops[leg + 1]!, part)
      token.position.y = .35 + Math.sin(part * Math.PI) * .55
      parts.forEach((object, i) => {
        const goal = i === walk.active && walk.progress > .6 ? 1 : i === hovered ? .5 : 0
        const next = goal + (rise[i]! - goal) * Math.exp(-dt * 9)
        rise[i] = Math.abs(next - goal) < .002 ? goal : next
        if (rise[i] !== goal) moving = true
        object.position.y = .05 + rise[i]! * .22
        object.scale.setScalar(1 + rise[i]! * .1)
      })
      return moving
    },
  }
}

const settle = (value: number, goal: number, dt: number, speed: number) => {
  const next = goal + (value - goal) * Math.exp(-dt * speed)
  return Math.abs(next - goal) < .002 ? goal : next
}

export type Pile = { active: number }
/** Skill groups as layers, one tile per skill. The chosen layer slides out and the orange ball rests on it. */
export function pileScenery(layers: { label: string; count: number }[], toneName: string, pile: Pile): Scenery {
  applyAccent()
  const tone = tones[toneName]!, step = .92, width = 4.7, depth = 2.6
  const bodies = [tone.light, tone.body]
  const height = (i: number) => .42 + (layers.length - 1 - i) * step
  const slabs = layers.map((layer, i) => {
    const slab = group(box(width, .66, depth, bodies[i % 2]!, [0, 0, 0], .1))
    for (let n = 0; n < Math.min(layer.count, 10); n++) slab.add(box(.18, .4, .1, ink.paper, [2.12 - n * .24, 0, depth / 2 + .03], .03))
    slab.position.y = height(i)
    slab.userData.part = i
    return slab
  })
  const token = ball(.24, ink.request, undefined, .8)
  const out: number[] = layers.map((_, i) => i === pile.active ? 1 : 0)
  let place = height(pile.active)
  const total = layers.length * step
  return {
    object: group(at(plinth(tone, 3.5), 0, 0, 0), ...slabs, token),
    view: { turn: -.42, lift: .3, size: Math.max(7, total * 1.72), height: total / 2 - .12 },
    labels: layers.map((layer, i) => ({ text: layer.label, at: new Vector3(-1.15, height(i), depth / 2 + .1), part: slabs[i] })),
    update(dt, _, __, hovered) {
      let moving = false
      slabs.forEach((slab, i) => {
        const goal = i === pile.active ? 1 : i === hovered ? .25 : 0, next = settle(out[i]!, goal, dt, 8)
        moving ||= next !== goal
        out[i] = next
        slab.position.z = next * 1.05
      })
      const goal = height(pile.active)
      place = settle(place, goal, dt, 7)
      token.position.set(width / 2 - .5, place + .57, depth / 2 - .35 + 1.05 * out[pile.active]!)
      return moving || place !== goal
    },
  }
}

export type Letter = { lines: boolean[]; sent: boolean }
/** The letter gains a line for every field filled in. Sending closes the flap and seals it. */
export function mailScenery(letter: Letter): Scenery {
  applyAccent()
  const tone = tones.connect!, mail = envelope(tone)
  const seal = tube(.26, .1, ink.request, [0, 1.2, 1.09], .26, 36, .4)
  seal.rotation.x = Math.PI / 2
  const hold = group(mail.object, seal)
  const filled = letter.lines.map(Number)
  let open = letter.sent ? 0 : .85, lift = 0, stamp = letter.sent ? 1 : 0, hop = 0
  return {
    object: group(plinth(tone, 2.9), hold),
    view: { turn: -.38, lift: .4, size: 7, height: 1.42 },
    update(dt, _, interest) {
      const count = letter.lines.filter(Boolean).length
      const goals = { open: letter.sent && lift < -.5 ? 0 : letter.sent ? .9 : .85, lift: letter.sent ? -.62 : count * .13 + interest * .1 }
      const before = [open, lift, stamp, hop, ...filled].join()
      lift = settle(lift, goals.lift, dt, 6)
      open = settle(open, goals.open, dt, 6)
      const closed = letter.sent && open < .12
      if (closed && !stamp) hop = 1
      stamp = settle(stamp, closed ? 1 : 0, dt, 12)
      hop = Math.max(0, hop - dt * 1.4)
      mail.pose(open, lift)
      mail.lines.forEach((line, i) => {
        filled[i] = settle(filled[i]!, letter.lines[i] ? 1 : 0, dt, 9)
        line.scale.x = Math.max(.001, filled[i]!)
        line.visible = filled[i]! > .01
      })
      seal.scale.setScalar(Math.max(.001, stamp))
      hold.position.y = .06 + Math.sin(hop * Math.PI) * .5
      return before !== [open, lift, stamp, hop, ...filled].join() || (letter.sent && !closed)
    },
  }
}

/** A request whose track stops before the server. Used as a still picture on the error page. */
export function lostScenery(): Scenery {
  applyAccent()
  const tone = tones.workers!
  const piece = box(1, .1, .5, tone.light, [.75, -.42, 1.5], .04)
  piece.rotation.set(.3, .5, -.5)
  return {
    object: group(plinth(tone, 3.6), at(modules.server(tone), 2.1, .05, -.7, -.35),
      box(2.6, .3, .7, tone.light, [-1.9, .2, .5], .06), box(.12, .9, .12, ink.paper, [-.75, .75, .15], .03), box(.12, .9, .12, ink.paper, [-.75, .75, .85], .03),
      box(.1, .2, .95, ink.paper, [-.75, 1.1, .5], .03), at(piece, .4, .2, 1.4), ball(.3, ink.request, [-1.25, .65, .5], .6)),
    view: { turn: -.3, lift: .42, size: 7.4, height: .7 }, update: () => false,
  }
}

/** Everything scripts/posters.mjs turns into a still picture: [scene, width, height]. */
export function pictures() {
  const list: Record<string, [() => Scenery, number, number]> = {}
  for (const name of Object.keys(modelTones) as ProjectModel[]) list['model-' + name] = [() => modelScenery(name, modelTones[name]), 512, 416]
  list['scene-pile'] = [() => pileScenery([7, 8, 5, 7, 4].map(count => ({ label: '', count })), 'tests', { active: 0 }), 640, 540]
  list['scene-mail'] = [() => mailScenery({ lines: [false, false, false], sent: false }), 640, 540]
  list['scene-lost'] = [lostScenery, 640, 480]
  for (const name of Object.keys(modules) as Module[]) {
    list['part-' + name] = [() => ({
      object: group(modules[name](tones.background!)), view: { turn: -.3, lift: .4, size: 2.7, height: .95 }, update: () => false,
    }), 256, 240]
  }
  return list
}
