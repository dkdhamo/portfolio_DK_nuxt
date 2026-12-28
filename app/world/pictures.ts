import { walkthroughs, type Module } from '#shared/architecture'
import { defaultWorld, drawnSteps } from '#shared/journey'
import { projectMeta, type ProjectModel } from '#shared/projectMeta'
import { BulkSearch, Crowd, Lookup, WorkerPool } from '#shared/sims'
import { modelTones } from '../utils/skies'
import { applyTheme, eachMaterial, group, ink, tones } from './kit'
import { lostScenery, mailScenery, modelScenery, modules, newLetter, pileScenery } from './scenery'
import { stationOf, stations, type Content } from './stations'
import type { Scenery } from './viewer'

// Used by scripts/posters.mjs only. Visitors never download this file.

type Picture = {
  make: () => Scenery; width: number; height: number
  /** Rows to cut off at the top. They move the scene up like the lens of the live camera does. */
  cut: number
  /** The size of the labels in pixels. */
  text: number
}
const picture = (make: () => Scenery, width: number, height: number, text = 15): Picture => ({ make, width, height, cut: 0, text })

/**
 * A homepage stop with exactly the framing of the live scene, so 3D can take over unnoticed: `frameFor` and `resize` in world.ts.
 * Beside the text the picture has 55 % of the window, and the scene fills 54 %. In the band above the text the scene fills .84 of the height.
 */
function stop(name: string, content: Content, phone = false, plain = false): Picture {
  const width = phone ? 624 : 900, height = phone ? 416 : 776, cut = Math.round(height * 2 * (phone ? .035 : .047))
  // A small view shows size * .8 / .92 of the scene in its height, or size * 1.16 in its width.
  const zoom = phone ? .92 / .84 * (1 + cut / height) : .55 / .54
  return {
    width, height: height + cut, cut,
    // Phones show the band about 200 px high, so its labels are as large there as the live ones, 11 px.
    text: phone ? 23 : 15,
    make() {
      applyTheme()
      const { object, view, labels, update } = stationOf(name, content)
      // Labels follow the state of the scene.
      update(0, 0, null)
      return {
        object, view: { ...view, size: view.size * zoom },
        labels: labels.flatMap(label => {
          const text = plain ? timeless(name, label.text()) : label.text()
          return text ? { text, at: label.at, strong: label.strong } : []
        }),
        update: (dt, time) => { update(dt, time, null); return false },
      }
    },
  }
}

/** The label without what the admin can change: "Limit: 4,096" is "Limit", and the steps of the career have no names. */
function timeless(name: string, label: string) {
  const words = name === 'background' ? '' : label.replace(/:? ?\d[\d,]* ?/, '')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** Everything that becomes a still picture. */
export function pictures(settings: Pick<Content, 'projects' | 'scenes'>) {
  const list: Record<string, Picture> = {}
  const content: Content = {
    projects: settings.projects, roles: drawnSteps, scenes: settings.scenes, step: () => 0, idle: false,
    // Between two projects, so none stands in front and no name is drawn. Their order is the choice of the admin.
    chosen: () => .5,
    bulk: new BulkSearch(defaultWorld.limit, defaultWorld.values), pool: new WorkerPool(), crowd: new Crowd(defaultWorld.people, defaultWorld.tested), lookup: new Lookup(),
  }
  for (const name of [...Object.keys(stations), ...Object.keys(content.scenes)]) {
    list[name] = stop(name, content)
    list[name + '-phone'] = stop(name, content, true)
  }
  // For the day when a number or an employer changes in the admin: `outdatedStills`.
  for (const name of ['search', 'tests', 'background']) {
    list[name + '-plain'] = stop(name, content, false, true)
    list[name + '-plain-phone'] = stop(name, content, true, true)
  }
  // At 4:3 a picture is as large as the live scene in every box. The high pile has the shape of its box on the About page.
  for (const name of Object.keys(modelTones) as ProjectModel[]) list['model-' + name] = picture(() => modelScenery(name, modelTones[name]), 512, 384)
  list['scene-pile'] = picture(() => pileScenery([7, 8, 5, 7, 4].map(count => ({ label: '', count })), 'tests', { active: 0 }), 640, 560)
  list['scene-mail'] = picture(() => mailScenery(newLetter()), 640, 480)
  list['scene-mail-phone'] = picture(() => mailScenery(newLetter()), 624, 416, 25)
  list['scene-lost'] = picture(lostScenery, 640, 480)
  for (const name of Object.keys(modules) as Module[]) {
    list['part-' + name] = picture(() => ({
      object: group(modules[name](tones.background!)), view: { turn: -.3, lift: .4, size: 2.7, height: .95 }, update: () => false,
    }), 256, 240)
  }
  return list
}

/** Keeps the shading of the accent parts visible. A glowing pale part would turn into a flat white shape. */
export function dimAccent() {
  eachMaterial((material, color) => { if (color === ink.request) material.emissiveIntensity = Math.min(material.emissiveIntensity, .2) })
}
/** Paints the accent parts white and everything else black. */
export function maskAccent() {
  eachMaterial((material, color) => {
    material.color.set('#000000'); material.roughness = 1
    material.emissive.set(color === ink.request ? '#ffffff' : '#000000'); material.emissiveIntensity = 1
  })
}
/** The homepage scenes of the projects that come with the site. */
export const builtIn = () => Object.fromEntries(Object.entries(walkthroughs).map(([slug, flow]) => ['project-' + slug, { slug, flow, model: projectMeta(slug, '').model }]))
export const modelOf = (project: { slug: string; projectType: string; presentation: Parameters<typeof projectMeta>[2] }) =>
  projectMeta(project.slug, project.projectType, project.presentation).model
