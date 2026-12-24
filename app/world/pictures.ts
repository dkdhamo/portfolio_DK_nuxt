import { walkthroughs, type Module } from '#shared/architecture'
import { projectMeta, type ProjectModel } from '#shared/projectMeta'
import { BulkSearch, Crowd, Lookup, WorkerPool } from '#shared/sims'
import { modelTones } from '../utils/skies'
import { applyTheme, eachMaterial, group, ink, tones } from './kit'
import { lostScenery, mailScenery, modelScenery, modules, newLetter, pileScenery } from './scenery'
import { stationOf, stations, type Content } from './stations'
import type { Scenery } from './viewer'

// Used by scripts/posters.mjs only. Visitors never download this file.

/** A homepage stop, framed like the live one. */
function stop(name: string, content: Content): Scenery {
  applyTheme()
  const { object, view, labels, update } = stationOf(name, content)
  return {
    object, view: { ...view, height: view.height - view.size * .062 },
    labels: labels.map(label => ({ text: label.text(), at: label.at, strong: label.strong })),
    update: (dt, time) => { update(dt, time, null); return false },
  }
}

/** Everything that becomes a still picture: [scene, width, height]. */
export function pictures(settings: Pick<Content, 'projects' | 'roles' | 'scenes'> & { limit: number; values: number; people: number; tested: number }) {
  const list: Record<string, [() => Scenery, number, number]> = {}
  const content: Content = {
    projects: settings.projects, roles: settings.roles, scenes: settings.scenes, step: () => 0, idle: false, chosen: () => 0,
    bulk: new BulkSearch(settings.limit, settings.values), pool: new WorkerPool(), crowd: new Crowd(settings.people, settings.tested), lookup: new Lookup(),
  }
  for (const name of [...Object.keys(stations), ...Object.keys(content.scenes)]) list[name] = [() => stop(name, content), 900, 776]
  for (const name of Object.keys(modelTones) as ProjectModel[]) list['model-' + name] = [() => modelScenery(name, modelTones[name]), 512, 416]
  list['scene-pile'] = [() => pileScenery([7, 8, 5, 7, 4].map(count => ({ label: '', count })), 'tests', { active: 0 }), 640, 540]
  list['scene-mail'] = [() => mailScenery(newLetter()), 640, 540]
  list['scene-lost'] = [lostScenery, 640, 480]
  for (const name of Object.keys(modules) as Module[]) {
    list['part-' + name] = [() => ({
      object: group(modules[name](tones.background!)), view: { turn: -.3, lift: .4, size: 2.7, height: .95 }, update: () => false,
    }), 256, 240]
  }
  return list
}

/** Keeps the shading of the accent parts visible. A glowing pale part would turn into a flat white shape. */
export function dimAccent() {
  eachMaterial((material, color) => { if (color === ink.request) material.emissiveIntensity = Math.min(material.emissiveIntensity, .1) })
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
