import type { Group, Object3D } from 'three'
import { at, ball, box, cone, group, ink, pill, ring, tube, type Tone } from './kit'
import type { ProjectModel } from '#shared/projectMeta'

// One recognisable object per project, each about 3 units wide and standing on y = 0.
// `move` receives 0..1 (how much the visitor is interacting) and the time in seconds.
export type Model = { object: Group; move?: (interest: number, time: number) => void }
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Assistant screen plugged into a hub with three tools. */
function toolhub(tone: Tone): Model {
  const tools = [
    group(box(.62, .62, .3, tone.light), box(.34, .08, .32, ink.dark, [0, .1, .01]), box(.34, .08, .32, ink.dark, [0, -.1, .01])),
    group(box(.62, .62, .3, tone.light), at(ring(.16, .05, ink.dark), 0, 0, .15)),
    group(box(.62, .62, .3, tone.light), at(cone(.17, .3, ink.dark), 0, 0, .16)),
  ]
  const arms = tools.map((tool, i) => {
    const angle = -.75 + i * .75
    const arm = group(tube(.05, 1, ink.paper, [0, .5, 0]), at(tool, 0, 1.15, 0))
    arm.position.set(Math.sin(angle) * .5, 1.05, 0)
    arm.rotation.z = -angle
    tool.rotation.z = angle
    return arm
  })
  const screen = group(
    box(1.5, 1.02, .16, ink.paper, [0, .62, 0]), box(1.28, .78, .05, ink.dark, [0, .63, .08]),
    box(.6, .09, .05, tone.light, [-.22, .8, .11]), box(.86, .09, .05, tone.light, [-.09, .62, .11]), box(.4, .09, .05, ink.request, [-.32, .44, .11], .04, .5),
    box(.5, .12, .5, tone.body, [0, .06, 0]),
  )
  const hub = group(tube(.78, .9, tone.body, [0, .45, 0], .78, 6), tube(.6, .12, ink.paper, [0, .95, 0], .6, 6), ...arms)
  const cable = pill(.05, .9, ink.request, [-.42, .1, .35], .5)
  cable.rotation.z = Math.PI / 2
  const object = group(at(screen, -1.15, 0, .35, .35), at(hub, .72, 0, -.1), cable)
  return { object, move: (n, t) => arms.forEach((arm, i) => { arm.position.y = 1.05 + n * .14 * (1 + Math.sin(t * 3 + i * 1.6)) }) }
}

/** Shelves of documents. One matching page slides out. */
function library(tone: Tone): Model {
  const books: Object3D[] = []
  const object = group(
    box(2.7, .14, 1, tone.deep, [0, .07, 0]), box(2.7, .12, 1, tone.deep, [0, 1.12, 0]), box(2.7, .12, 1, tone.deep, [0, 2.16, 0]),
    box(.14, 2.2, 1, tone.deep, [-1.35, 1.1, 0]), box(.14, 2.2, 1, tone.deep, [1.35, 1.1, 0]), box(2.7, 2.1, .08, tone.body, [0, 1.1, -.46]),
  )
  const colors = [tone.light, ink.paper, tone.body, ink.stone]
  for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) {
    const height = .66 + ((i * 7 + row * 5) % 4) * .06
    const match = row === 1 && i === 4
    const book = box(.2, height, .72, match ? ink.request : colors[(i + row) % 4]!, [-1.08 + i * .27, .14 + row * 1.04 + height / 2, 0], .03, match ? .35 : 0)
    if (match) books.push(book)
    object.add(book)
  }
  return { object, move: n => { books[0]!.position.z = lerp(.12, .62, n) } }
}

/** A single old block on the left becomes separate modules on the right. */
function migration(tone: Tone): Model {
  const old = group(box(1.1, 2.1, 1.1, '#7c8079', [0, 1.05, 0], .04))
  for (let i = 0; i < 5; i++) old.add(box(.8, .05, .04, '#565a54', [0, .4 + i * .34, .56]))
  const modules: Object3D[] = []
  for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) {
    const part = box(.62, .58, .9, (x + y) % 2 ? tone.light : ink.paper, [.72 + x * .7, .32 + y * .66, 0], .1)
    part.userData.home = part.position.clone()
    modules.push(part)
  }
  const traveller = box(.5, .46, .7, ink.request, [-.1, 1.7, .25], .09, .35)
  const object = group(at(old, -1.2, 0, 0), ...modules, traveller)
  return {
    object,
    move: (n, t) => {
      const go = n ? (t * .55) % 1 : .5
      traveller.position.set(lerp(-1.1, .75, go), 1.55 + Math.sin(go * Math.PI) * .95, .55)
      modules.forEach((part, i) => part.position.setX(part.userData.home.x + n * .06 * (i % 2 ? 1 : -1)))
    },
  }
}

/** A headset with a small world floating in front of it. */
function headset(tone: Tone): Model {
  const strap = ring(.98, .1, tone.deep, [0, 1.15, -.55])
  strap.rotation.x = Math.PI / 2
  strap.scale.set(1, .95, 1.6)
  const orbit = group(ball(.3, tone.light), at(ball(.1, ink.request, undefined, .4), .55, 0, 0))
  const halo = ring(.55, .025, ink.paper)
  halo.rotation.x = Math.PI / 2.3
  const planet = at(group(orbit, halo), 0, 2.2, .75)
  const object = group(
    strap, box(2.1, 1.08, .86, ink.paper, [0, 1.12, .3], .3), box(1.82, .8, .3, ink.dark, [0, 1.12, .66], .14),
    box(.5, .07, .05, tone.light, [-.45, 1.32, .82]), tube(.16, .5, tone.deep, [0, .3, .1]), tube(.62, .12, tone.deep, [0, .06, .1]), planet,
  )
  return { object, move: (n, t) => { orbit.rotation.y = t * (.4 + n * 2); planet.position.y = 2.2 + n * .12 * Math.sin(t * 2.4) } }
}

/** One basket in front of two shops, with a parcel from each. */
function storefront(tone: Tone): Model {
  const shop = (color: string) => {
    const s = group(box(1.15, 1.3, .8, ink.paper, [0, .65, 0]), box(.36, .66, .05, ink.dark, [.28, .36, .4], .02), box(.4, .36, .05, tone.light, [-.24, .56, .4], .02))
    for (let i = 0; i < 5; i++) {
      const awning = box(.25, .1, .6, i % 2 ? ink.paper : color, [-.5 + i * .25, 1.24, .5], .03)
      awning.rotation.x = .5
      s.add(awning)
    }
    return s
  }
  const parcels = [box(.32, .32, .32, tone.light, undefined, .04), box(.32, .32, .32, tone.body, undefined, .04)]
  const basket = group(box(1, .08, .7, ink.request, [0, .1, 0], .03, .2))
  for (const x of [-.46, .46]) basket.add(box(.08, .42, .7, ink.request, [x, .3, 0], .03, .2))
  for (const z of [-.32, .32]) basket.add(box(1, .42, .06, ink.request, [0, .3, z], .03, .2))
  const object = group(at(shop(tone.body), -.82, 0, -.5, .16), at(shop(tone.deep), .82, 0, -.5, -.16), at(basket, 0, 0, .85), ...parcels)
  return {
    object,
    move: (n, t) => parcels.forEach((parcel, i) => {
      const side = i ? 1 : -1, go = n ? Math.min(1, (t * .6 + i * .5) % 1.35) : 1
      parcel.position.set(side * lerp(.95, .2, go), lerp(.5, .42, go) + Math.sin(go * Math.PI) * .75, lerp(.15, .85, go))
    }),
  }
}

/** Neutral model for projects without a dedicated one: interface, service, data. */
function stack(tone: Tone): Model {
  const layers = [
    group(tube(.95, .32, tone.deep, [0, .16, 0]), tube(.95, .32, tone.body, [0, .52, 0])),
    group(box(1.9, .42, 1.3, tone.light), box(.5, .1, .05, ink.dark, [-.5, 0, .65])),
    group(box(2.1, .12, 1.45, ink.paper), box(1.5, .03, .9, ink.dark, [0, .07, 0], .01), box(.6, .04, .2, ink.request, [-.3, .09, .1], .01, .4)),
  ]
  const object = group(...layers)
  return { object, move: n => { layers[1]!.position.y = lerp(.98, 1.2, n); layers[2]!.position.y = lerp(1.38, 1.95, n) } }
}

/** A row of test results. The lens finds the one that failed. */
function inspector(tone: Tone): Model {
  const heights = [.7, .95, .8, 1.95, 1.05]
  const bars = heights.map((h, i) => box(.42, h, .6, i === 3 ? ink.bug : i % 2 ? tone.light : ink.paper, [-1.16 + i * .58, .14 + h / 2, -.35], .06))
  const handle = pill(.1, .62, ink.request, [.48, -.62, 0], .4)
  handle.rotation.z = .65
  const lens = group(ring(.52, .085, ink.paper), handle)
  lens.rotation.x = -.12
  const object = group(box(3.2, .14, 1.7, tone.deep, [0, .07, 0]), ...bars, lens)
  return {
    object,
    move: (n, t) => lens.position.set(lerp(.58, Math.sin(t * 1.6) * 1.16, n), lerp(1.55, 1.3, n), .5),
  }
}

/** A block that is too large passes a cutter and arrives in the database as chunks. */
function splitter(tone: Tone): Model {
  const block = box(1.05, 1.5, 1.05, ink.request, [-1.2, .92, 0], .09, .3)
  const chunks = [0, 1, 2, 3].map(() => box(.3, .3, .3, ink.request, undefined, .05, .3))
  const gate = group(box(.16, 1.9, .16, tone.light, [0, .95, -.7]), box(.16, 1.9, .16, tone.light, [0, .95, .7]), box(.24, .24, 1.7, ink.paper, [0, 1.92, 0]))
  const blades = group(...[-.36, 0, .36].map(z => box(.05, .85, .05, ink.mint, [0, 1.42, z], .02)))
  const store = group(...[0, 1, 2].map(i => tube(.52, .42, i % 2 ? tone.light : ink.paper, [0, .3 + i * .48, 0])))
  const object = group(box(3.4, .12, 1.7, tone.deep, [0, .06, 0]), block, at(group(gate, blades), -.2, .06, 0), at(store, 1.3, .06, 0), ...chunks)
  return {
    object,
    move: (n, t) => {
      block.position.x = lerp(-1.2, -1.2 + Math.max(0, Math.sin(t * 2.2)) * .14, n)
      blades.position.y = -n * Math.max(0, Math.sin(t * 2.2)) * .3
      chunks.forEach((chunk, i) => {
        const go = n ? (t * .5 + i / 4) % 1 : [.1, .35, .6, .2][i]!
        chunk.position.set(lerp(0, .82, go), .3 + (n ? 0 : i === 3 ? .32 : 0), i % 2 ? .28 : -.24)
      })
    },
  }
}

/** An answer sheet in front of rows of candidates. */
function exam(tone: Tone): Model {
  const sheet = group(box(1.5, 1.85, .14, ink.paper, [0, 1.15, 0], .06))
  for (let i = 0; i < 3; i++) sheet.add(tube(.1, .06, i === 1 ? ink.request : ink.stone, [-.48, 1.65 - i * .46, .08], .1, 24, i === 1 ? .4 : 0), box(.8, .09, .04, i === 1 ? ink.dark : ink.stone, [.12, 1.65 - i * .46, .08], .02))
  sheet.children.forEach(part => { if ((part as { geometry?: { type: string } }).geometry?.type === 'CylinderGeometry') part.rotation.x = Math.PI / 2 })
  const people: Object3D[] = []
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6 + row * 2; i++) {
    const count = 6 + row * 2, angle = (i / (count - 1) - .5) * 1.9, radius = 1.15 + row * .42
    const person = group(pill(.1, .16, (i + row) % 3 ? tone.light : tone.body, [0, .2, 0]), ball(.09, ink.paper, [0, .47, 0]))
    people.push(at(person, Math.sin(angle) * radius * 1.05, .06, Math.cos(angle) * radius - .55))
  }
  const object = group(tube(.55, .16, tone.deep, [0, .08, -.95]), at(sheet, 0, 0, -.95), ...people)
  return { object, move: (n, t) => people.forEach((person, i) => { person.position.y = .06 + n * Math.max(0, Math.sin(t * 3 - i * .35)) * .14 }) }
}

/** Buttons, switches and sliders on one board. */
function components(tone: Tone): Model {
  const board = group(box(2.9, 2.2, .16, tone.deep, [0, 1.3, 0], .1), box(1.7, .16, .8, tone.body, [0, .08, 0]), box(.3, .3, .3, tone.body, [0, .2, 0]))
  const button = group(box(1.05, .42, .2, ink.request, [0, 0, 0], .12, .3), box(.5, .07, .04, ink.paper, [0, 0, .11], .02))
  const track = pill(.17, .34, tone.light); track.rotation.z = Math.PI / 2
  const knob = ball(.19, ink.paper, [.17, 0, .12])
  const rail = box(1.05, .08, .08, tone.light, undefined, .03), grip = ball(.14, ink.paper, [.2, 0, .06])
  const tick = group(box(.36, .36, .12, ink.mint, undefined, .07), at(box(.07, .2, .05, ink.dark, undefined, .02), .04, .01, .07), at(box(.07, .11, .05, ink.dark, undefined, .02), -.06, -.03, .07))
  tick.children[1]!.rotation.z = -.7; tick.children[2]!.rotation.z = .7
  const field = group(box(1.05, .4, .1, ink.paper, undefined, .07), box(.46, .07, .04, ink.stone, [-.2, 0, .06], .02))
  const card = group(box(1.05, .82, .12, ink.paper, undefined, .08), box(.85, .32, .04, tone.body, [0, .17, .07], .03), box(.6, .07, .04, ink.stone, [-.12, -.12, .07], .02), box(.4, .07, .04, ink.stone, [-.22, -.26, .07], .02))
  const parts = [at(button, -.68, 1.95, .16), at(group(track, knob), .36, 1.95, .16), at(tick, 1.06, 1.95, .16), at(field, -.68, 1.32, .16), at(card, .68, 1.12, .16), at(group(rail, grip), -.68, .78, .16)]
  const object = group(board, ...parts)
  board.rotation.x = 0
  return {
    object,
    move: (n, t) => {
      parts.forEach((part, i) => { part.position.z = .16 + n * (.1 + .1 * Math.max(0, Math.sin(t * 2.4 - i))) })
      knob.position.x = lerp(.17, Math.sin(t * 2.4) > 0 ? .17 : -.17, n)
      grip.position.x = lerp(.2, Math.sin(t * 1.5) * .42, n)
    },
  }
}

const makers: Record<ProjectModel, (tone: Tone) => Model> = { toolhub, library, migration, headset, storefront, stack, inspector, splitter, exam, components }

/** The envelope on the homepage and the Contact page. `pose` opens the flap and lifts the letter. */
export function envelope(tone: Tone) {
  const flap = group(box(3, .1, 2.02, tone.light, [0, 0, 1.01], .05))
  flap.position.set(0, 1.95, -.98)
  const letter = box(2.6, 1.7, .1, ink.paper, [0, 1.5, .1], .05)
  const widths = [1.7, 1.9, 1.1], lefts = [-.2, -.1, -.5]
  const lines = widths.map((width, i) => box(width, .1, .04, i ? ink.stone : ink.request, [lefts[i]!, 1.95 - i * .3, .17], .02))
  const starts = widths.map((width, i) => lefts[i]! - width / 2)
  const object = group(
    box(3.1, 1.9, .16, tone.body, [0, 1, -.98], .08), box(3.1, .16, 2, tone.deep, [0, .16, 0], .06),
    box(.16, 1.5, 2, tone.body, [-1.5, .85, 0], .06), box(.16, 1.5, 2, tone.body, [1.5, .85, 0], .06), box(3.1, 1.35, .16, tone.light, [0, .8, .98], .08),
    letter, ...lines, flap,
  )
  return {
    object, lines, letter,
    /** Draws a line from its left end, `amount` from 0 to 1, and returns where it stops. */
    write(i: number, amount: number) {
      const line = lines[i]!, long = widths[i]! * amount
      line.visible = amount > .01
      line.scale.x = Math.max(.001, amount)
      line.position.x = starts[i]! + long / 2
      return starts[i]! + long
    },
    pose(open: number, lift: number) {
      // Closed, the flap slopes down to the lower front edge. A lowered letter shrinks to fit under it.
      flap.rotation.x = .23 - open * 2.13
      const fit = 1 + Math.min(0, lift) * .5
      letter.position.y = 1.5 + lift
      letter.scale.y = fit
      lines.forEach((line, i) => { line.position.y = 1.5 + lift + (.45 - i * .3) * fit })
    },
  }
}

export function projectModel(name: ProjectModel, tone: Tone) {
  const model = makers[name](tone)
  model.move?.(0, 0)
  return model
}
