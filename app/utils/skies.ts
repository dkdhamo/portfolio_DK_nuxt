import type { ProjectModel } from '#shared/projectMeta'

// Page colours of each stop. The 3D world uses the same values (app/world/kit.ts).
export const skies: Record<string, string> = {
  intro: '#12302a', search: '#17265a', workers: '#3b1d46', tests: '#0c3d49',
  ai: '#281f57', projects: '#24391f', background: '#1d2b3a', connect: '#12302a',
  // Extra families for projects.
  rose: '#471d34', olive: '#32341a', clay: '#3a2a20', steel: '#292d35',
}
/** Every project model keeps one colour family across its tile, case study and 3D. */
export const modelTones: Record<ProjectModel, keyof typeof skies> = {
  toolhub: 'ai', library: 'tests', migration: 'workers', headset: 'search', storefront: 'projects', stack: 'background',
  inspector: 'rose', splitter: 'olive', exam: 'clay', components: 'steel',
}
export const modelSky = (model: ProjectModel) => skies[modelTones[model]]!
