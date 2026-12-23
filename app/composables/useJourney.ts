import type { World } from '~/world/world'
import { Lookup, Race, TestWall, WorkerPool } from '#shared/sims'
import type { WorldSettings } from '#shared/journey'

/**
 * Owns the simulations and the single animation loop of the homepage.
 * The loop runs only while something on screen is moving.
 */
export function createJourney(settings: WorldSettings) {
  const race = reactive(new Race(settings.searchBefore, settings.searchAfter)) as Race
  const pool = reactive(new WorkerPool()) as WorkerPool
  const wall = reactive(new TestWall(settings.coverageBefore, settings.coverageAfter)) as TestWall
  const lookup = reactive(new Lookup()) as Lookup
  const chosen = ref(0)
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
    race.tick(ms); wall.tick(ms); lookup.tick(ms)
    if (current.value === 'workers') pool.tick(ms)
    const moving = world?.frame(ms / 1000) || current.value === 'workers'
    if (race.running || wall.running || lookup.running || (moving && now - touched < rest)) draw()
    else last = 0
  }
  function draw() { if (!frame && !document.hidden) frame = requestAnimationFrame(loop) }
  function wake() { touched = performance.now(); draw() }
  function sleep() { cancelAnimationFrame(frame); frame = 0; last = 0 }
  // Visitors who prefer less motion get the result straight away.
  function settle(sim: { finish: () => void }) { if (reduced.value) sim.finish(); wake() }

  return {
    race, pool, wall, lookup, chosen, current, reduced, live, wake, draw, sleep,
    attach(next: World | undefined) { world = next; live.value = !!next; draw() },
    configure(next: WorldSettings) {
      Object.assign(race, new Race(next.searchBefore, next.searchAfter))
      Object.assign(wall, new TestWall(next.coverageBefore, next.coverageAfter))
    },
    startRace(slow = 1) { race.start(slow); settle(race) },
    toggleWorker(index: number) { pool.toggle(index); wake() },
    resumeWorkers() { pool.resumeAll(); wake() },
    setCoverage(value: number) { wall.setCoverage(value); wake() },
    fire() { wall.fire(); settle(wall) },
    ask(tool: 'builds' | 'documents') { lookup.ask(tool); settle(lookup) },
    choose(index: number) { chosen.value = index; wake() },
  }
}
export type Journey = ReturnType<typeof createJourney>
export const journeyKey: InjectionKey<Journey> = Symbol('journey')
export const useJourney = () => inject(journeyKey)!
