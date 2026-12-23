// Plain simulation state. Vue shows it as text, the 3D world shows it as machines,
// and the tests run it directly. Nothing here touches the DOM.

/** Deterministic shuffle, so the server, the browser and the tests agree. */
export function shuffled(count: number, seed = 7) {
  const list = Array.from({ length: count }, (_, i) => i)
  let state = seed
  for (let i = count - 1; i > 0; i--) {
    state = (state * 16807) % 2147483647
    const j = state % (i + 1)
    ;[list[i], list[j]] = [list[j]!, list[i]!]
  }
  return list
}

export class Race {
  elapsed = 0
  running = false
  slow = 1
  runs = 0
  constructor(public before: number, public after: number) {}
  start(slow = 1) { this.elapsed = 0; this.slow = slow; this.running = true; this.runs++ }
  tick(ms: number) {
    if (!this.running) return
    this.elapsed = Math.min(this.before, this.elapsed + ms / this.slow)
    if (this.elapsed >= this.before) this.running = false
  }
  finish() { this.elapsed = this.before; this.running = false }
  /** Milliseconds shown for each lane. */
  get beforeTime() { return Math.min(this.elapsed, this.before) }
  get afterTime() { return Math.min(this.elapsed, this.after) }
  get done() { return this.runs > 0 && !this.running }
}

export type Worker = { on: boolean; busy: boolean; progress: number }
export class WorkerPool {
  static readonly capacity = 18
  queue = 4
  handled = 0
  stops = 0
  workers: Worker[] = [0, .35, .7].map(progress => ({ on: true, busy: true, progress }))
  private arrival = 0
  toggle(index: number) {
    const worker = this.workers[index]
    if (!worker) return
    worker.on = !worker.on
    if (!worker.on) this.stops++
  }
  resumeAll() { for (const worker of this.workers) worker.on = true }
  tick(ms: number) {
    // A new event arrives every 700 ms. Each worker needs 1.7 s, so three keep up and two do not.
    this.arrival += ms
    while (this.arrival >= 700) {
      this.arrival -= 700
      if (this.queue < WorkerPool.capacity) this.queue++
    }
    for (const worker of this.workers) {
      if (!worker.on) continue // A stopped worker keeps its item and its place.
      if (!worker.busy && this.queue > 0) { worker.busy = true; worker.progress = 0; this.queue-- }
      if (!worker.busy) continue
      worker.progress += ms / 1700
      if (worker.progress >= 1) { worker.busy = false; worker.progress = 0; this.handled++ }
    }
  }
  get running() { return this.workers.filter(worker => worker.on).length }
}

export type Shot = { tile: number; caught: boolean }
export class TestWall {
  static readonly tiles = 100
  static readonly bugs = 20
  coverage: number
  shots: Shot[] = []
  time = 0
  running = false
  results: Record<number, number> = {}
  readonly order = shuffled(TestWall.tiles)
  constructor(public before: number, public after: number) { this.coverage = before }
  covered(tile: number) { return this.order.indexOf(tile) < this.coverage }
  setCoverage(value: number) { this.coverage = value; this.shots = []; this.running = false; this.time = 0 }
  /** Both coverage levels face the same bugs, so the comparison is fair. */
  fire() {
    this.shots = shuffled(TestWall.tiles, 41).slice(0, TestWall.bugs).map(tile => ({ tile, caught: this.covered(tile) }))
    this.time = 0
    this.running = true
  }
  tick(ms: number) {
    if (!this.running) return
    this.time += ms
    if (this.time >= 3200) this.finish()
  }
  finish() {
    if (!this.shots.length) return
    this.time = 3200
    this.running = false
    this.results = { ...this.results, [this.coverage]: this.caught }
  }
  get caught() { return this.shots.filter(shot => shot.caught).length }
  get done() { return this.shots.length > 0 && !this.running }
}

export type Tool = 'builds' | 'documents'
/** The request visits the assistant, the tool server and one tool, then returns. */
export class Lookup {
  static readonly path = ['assistant', 'server', 'tool', 'server', 'assistant'] as const
  tool: Tool = 'builds'
  position = 0
  running = false
  asked = 0
  ask(tool: Tool) { this.tool = tool; this.position = 0; this.running = true; this.asked++ }
  tick(ms: number) {
    if (!this.running) return
    this.position = Math.min(4, this.position + ms / 620)
    if (this.position >= 4) this.running = false
  }
  finish() { this.position = 4; this.running = false }
  get step() { return Math.min(4, Math.floor(this.position + .02)) }
  get done() { return this.asked > 0 && !this.running }
}

/** Questions about a build use the DevOps tool. Everything else searches the sample guide. */
export function chooseTool(question: string): Tool {
  return /\b(build|pipeline|deploy(ed|ment)?)\b/i.test(question) && /\b(42|pass(ed)?|fail(ed)?|status|succeed(ed)?|finish(ed)?|running|did|is)\b/i.test(question)
    ? 'builds' : 'documents'
}
