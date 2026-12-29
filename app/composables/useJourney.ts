import type { World } from '~/world/world'
import { BulkSearch, Crowd, Lookup, WorkerPool, type Tool } from '#shared/sims'
import type { Walkthrough } from '#shared/architecture'
import type { ProjectMeta } from '#shared/projectMeta'
import { noDeeds, type WorldSettings } from '#shared/journey'

/**
 * Owns the simulations and the single animation loop of the homepage.
 * The loop runs only while something on screen is moving.
 */
export function createJourney(settings: WorldSettings) {
  const bulk = reactive(new BulkSearch(settings.limit, settings.values)) as BulkSearch
  const pool = reactive(new WorkerPool()) as WorkerPool
  const crowd = reactive(new Crowd(settings.people, settings.tested)) as Crowd
  const lookup = reactive(new Lookup()) as Lookup
  const chosen = ref(0)
  /** How far the request has travelled through each project. */
  const steps = reactive<Record<string, number>>({})
  const deeds = reactive(noDeeds())
  /** The words the visitor sent. The capsule carries them from stop to stop. */
  const words = ref('')
  const current = ref('intro')
  const reduced = ref(false)
  const live = ref(false)
  let world: World | undefined
  let frame = 0, last = 0, touched = -Infinity
  /** Gentle motion starts with the first input and stops after this long without any, to save power. */
  const rest = 20000

  function loop(now: number) {
    frame = 0
    const ms = last ? Math.min(100, now - last) : 16
    last = now
    bulk.tick(ms); crowd.tick(ms); lookup.tick(ms)
    if (current.value === 'workers') pool.tick(ms)
    const moving = world?.frame(ms / 1000) || current.value === 'workers'
    if (bulk.running || crowd.running || lookup.running || (moving && now - touched < rest)) draw()
    else last = 0
  }
  function draw() { if (!frame && !document.hidden) frame = requestAnimationFrame(loop) }
  function wake() { touched = performance.now(); draw() }
  function sleep() { cancelAnimationFrame(frame); frame = 0; last = 0 }
  // Visitors who prefer less motion get the result straight away.
  function settle(sim: { finish: () => void }) { if (reduced.value) sim.finish(); wake() }

  return {
    bulk, pool, crowd, lookup, chosen, steps, deeds, words, current, reduced, live, wake, draw, sleep,
    /** The stop a link or "Send it" is taking the visitor to, until that scroll ends. */
    heading: '',
    attach(next: World | undefined) { world = next; live.value = !!next; draw() },
    configure(next: WorldSettings) {
      Object.assign(bulk, new BulkSearch(next.limit, next.values))
      Object.assign(crowd, new Crowd(next.people, next.tested))
    },
    setValues(count: number) { bulk.set(count); wake() },
    sendSearch() {
      if (bulk.values >= deeds.values) Object.assign(deeds, { values: bulk.values, split: bulk.refused })
      bulk.start(); settle(bulk)
    },
    toggleWorker(index: number) {
      pool.toggle(index)
      deeds.stopped = Math.max(deeds.stopped, pool.workers.filter(worker => !worker.on).length)
      wake()
    },
    resumeWorkers() { pool.resumeAll(); wake() },
    sendBad() { pool.sendBad(); wake() },
    setCrowd(count: number) { crowd.set(count); deeds.people = Math.max(deeds.people, crowd.goal); settle(crowd) },
    ask(tool: Tool) { lookup.ask(tool); settle(lookup) },
    /** Moves the request to the next step, or to `to`. After the last one it starts again. */
    step(slug: string, count: number, to?: number) {
      const next = to ?? ((steps[slug] ?? 0) + 1) % count
      steps[slug] = next
      if (next === count - 1 && !deeds.followed.includes(slug)) deeds.followed.push(slug)
      wake()
    },
    choose(index: number) { chosen.value = index; wake() },
    /** Shows the result of a press. On phones the scene or the bottom bar can cover it. */
    show(result?: Element | null, core?: Element | null) { this.heading = ''; reveal(result, core) },
  }
}
export type ProjectStop = { slug: string; /** The name its still picture is saved under. */ origin: string; title: string; summary: string; employer?: string; meta: ProjectMeta; flow?: Walkthrough }
export type Journey = ReturnType<typeof createJourney>
export const journeyKey: InjectionKey<Journey> = Symbol('journey')
/** Slugs and titles of the projects visitors can open. */
export const publishedKey: InjectionKey<Ref<Map<string, string>>> = Symbol('published')
/** The stops in page order, with their names. */
export const stopsKey: InjectionKey<Ref<{ name: string; label: string; part?: boolean; /** Its still picture is out of date. */ outdated?: boolean }[]>> = Symbol('stops')
export const useJourney = () => inject(journeyKey)!
