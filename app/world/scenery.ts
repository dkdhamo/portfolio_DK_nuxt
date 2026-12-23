import { Mesh, MeshBasicMaterial, Vector3, type Group, type Object3D } from 'three'
import type { Module } from '#shared/architecture'
import type { ProjectModel } from '#shared/projectMeta'
import { applyAccent, at, ball, box, boxShape, group, ink, plinth, ring, tones, tube, type Tone } from './kit'
import { projectModel } from './models'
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

/** Everything scripts/posters.mjs turns into a still picture: [scene, width, height]. */
export function pictures() {
  const list: Record<string, [() => Scenery, number, number]> = {}
  for (const name of Object.keys(modelTones) as ProjectModel[]) list['model-' + name] = [() => modelScenery(name, modelTones[name]), 512, 416]
  for (const name of Object.keys(modules) as Module[]) {
    list['part-' + name] = [() => ({
      object: group(modules[name](tones.background!)), view: { turn: -.3, lift: .4, size: 2.7, height: .95 }, update: () => false,
    }), 256, 240]
  }
  return list
}
