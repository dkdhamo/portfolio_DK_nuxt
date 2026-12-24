import type { World } from '~/world/world'
import { BulkSearch, Crowd, Lookup, WorkerPool, type Tool } from '#shared/sims'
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
    bulk, pool, crowd, lookup, chosen, deeds, words, current, reduced, live, wake, draw, sleep,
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
    choose(index: number) { chosen.value = index; wake() },
  }
}
export type Journey = ReturnType<typeof createJourney>
export const journeyKey: InjectionKey<Journey> = Symbol('journey')
/** Slugs of the projects visitors can open. */
export const publishedKey: InjectionKey<Ref<Set<string>>> = Symbol('published')
/** The stops in page order, with their names. */
export const stopsKey: InjectionKey<Ref<{ name: string; label: string }[]>> = Symbol('stops')
export const useJourney = () => inject(journeyKey)!
