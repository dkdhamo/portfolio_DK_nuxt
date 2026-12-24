import { stopKeys, type StopKey, type StopText } from './journey'

/** Which projects get their own stop on the homepage, in page order. */
export type SceneChoice = { project: string; shown: boolean }
export const maxScenes = 60

/**
 * The full list for these projects. Saved choices come first, in their order.
 * Other projects follow in project order. They are shown unless a visible stop already demonstrates them.
 */
export function projectScenes(saved: SceneChoice[], projects: string[], stops: Record<StopKey, StopText>, visibleStops: string[]): SceneChoice[] {
  const known = new Set(projects), chosen = saved.filter(item => known.has(item.project))
  const taken = new Set(chosen.map(item => item.project))
  const demonstrated = new Set(stopKeys.filter(key => visibleStops.includes(key)).map(key => stops[key].project))
  return [
    ...chosen.map(({ project, shown }) => ({ project, shown })),
    ...projects.filter(slug => !taken.has(slug)).map(project => ({ project, shown: !demonstrated.has(project) })),
  ]
}

export function validScenes(value: unknown): value is SceneChoice[] {
  return Array.isArray(value) && value.length <= maxScenes && new Set(value.map(item => item?.project)).size === value.length &&
    value.every(item => item && typeof item === 'object' && Object.keys(item).length === 2 && typeof item.shown === 'boolean' &&
      typeof item.project === 'string' && /^[a-z0-9-]{1,100}$/.test(item.project))
}

/** The step to show when the visitor sends the request to a part: the next one there, or the first. */
export function stepAt(trace: { stage: number }[], from: number, stage: number) {
  const next = trace.findIndex((step, i) => i > from && step.stage === stage)
  return next >= 0 ? next : trace.findIndex(step => step.stage === stage)
}
