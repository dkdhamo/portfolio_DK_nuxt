// Plain simulation state. Vue shows it as text, the 3D world shows it as machines,
// and the tests run it directly. Nothing here touches the DOM.
import { personal } from './retrieval'

/** The same search on two paths: the old one sends everything at once, the new one splits it. */
export class BulkSearch {
  static readonly smallest = 1000
  static readonly length = 3200
  values: number
  time = 0
  running = false
  runs = 0
  constructor(public limit: number, public most: number) { this.values = most }
  /** Turns a slider position (0 to 100) into a number of values. Each step multiplies, so small and huge both fit. */
  static at(position: number, most: number) {
    if (position >= 100) return most
    const exact = BulkSearch.smallest * (most / BulkSearch.smallest) ** (position / 100)
    const unit = 10 ** Math.max(1, Math.floor(Math.log10(exact)) - 1) / 2
    return Math.round(exact / unit) * unit
  }
  set(values: number) { this.values = values; this.time = 0; this.running = false; this.runs = 0 }
  start() { this.time = 0; this.running = true; this.runs++ }
  tick(ms: number) {
    if (!this.running) return
    this.time = Math.min(BulkSearch.length, this.time + ms)
    if (this.time >= BulkSearch.length) this.running = false
  }
  finish() { this.time = BulkSearch.length; this.running = false }
  get progress() { return this.time / BulkSearch.length }
  get refused() { return this.values > this.limit }
  /** How far past the limit, from 0 (fits) to 1 (the largest search). */
  get excess() { return this.refused ? Math.log(this.values / this.limit) / Math.log(this.most / this.limit) : 0 }
  /** Blocks to draw. An illustration, not the real number of chunks. */
  get chunks() { return this.refused ? 2 + Math.round(this.excess * 10) : 1 }
  get done() { return this.runs > 0 && !this.running }
}

export type Worker = { on: boolean; busy: boolean; progress: number; bad: boolean; tries: number }
export class WorkerPool {
  static readonly capacity = 18
  static readonly tries = 3
  queue = 4
  handled = 0
  stops = 0
  /** Events that will fail every time: waiting ones, and ones given up on. */
  bad = 0
  aside = 0
  workers: Worker[] = [0, .35, .7].map(progress => ({ on: true, busy: true, progress, bad: false, tries: 0 }))
  private arrival = 0
  toggle(index: number) {
    const worker = this.workers[index]
    if (!worker) return
    worker.on = !worker.on
    if (!worker.on) this.stops++
  }
  resumeAll() { for (const worker of this.workers) worker.on = true }
  sendBad() { this.bad++ }
  tick(ms: number) {
    // A new event arrives every 700 ms. Each worker needs 1.7 s, so three keep up and two do not.
    this.arrival += ms
    while (this.arrival >= 700) {
      this.arrival -= 700
      if (this.queue < WorkerPool.capacity) this.queue++
    }
    for (const worker of this.workers) {
      if (!worker.on) continue // A stopped worker keeps its item and its place.
      if (!worker.busy && (this.bad > 0 || this.queue > 0)) {
        worker.bad = this.bad > 0
        if (worker.bad) this.bad--; else this.queue--
        worker.busy = true; worker.progress = 0; worker.tries = 1
      }
      if (!worker.busy) continue
      worker.progress += ms / (worker.bad ? 900 : 1700)
      if (worker.progress < 1) continue
      worker.progress = 0
      if (worker.bad && worker.tries < WorkerPool.tries) { worker.tries++; continue }
      worker.busy = false
      if (worker.bad) this.aside++; else this.handled++
      worker.bad = false
    }
  }
  get running() { return this.workers.filter(worker => worker.on).length }
  /** True while a bad event waits or is being tried. */
  get trying() { return this.bad > 0 || this.workers.some(worker => worker.bad) }
}

/** People arriving at and leaving the exam. */
export class Crowd {
  goal: number
  shown: number
  constructor(public people: number, public tested: number) { this.goal = this.shown = people }
  set(count: number) { this.goal = Math.max(0, Math.min(this.tested, Math.round(count))) }
  tick(ms: number) {
    const step = this.tested * ms / 2200
    this.shown = this.goal > this.shown ? Math.min(this.goal, this.shown + step) : Math.max(this.goal, this.shown - step)
  }
  finish() { this.shown = this.goal }
  get running() { return this.shown !== this.goal }
}

export const tools = ['builds', 'documents', 'signals'] as const
/** Azure DevOps, the sample guide, or the results, metrics and logs of a load test. */
export type Tool = typeof tools[number]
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
    // The first question shows the way. The next ones take half the time.
    this.position = Math.min(4, this.position + ms / (this.asked > 1 ? 310 : 620))
    if (this.position >= 4) this.running = false
  }
  finish() { this.position = 4; this.running = false }
  get step() { return Math.min(4, Math.floor(this.position + .02)) }
  get done() { return this.asked > 0 && !this.running }
}

/** Load tests use the agent's signals. A named build, or one with a result to look up, uses the DevOps tool. Everything else searches the documents. */
export function chooseTool(question: string): Tool {
  if (personal(question)) return 'documents'
  if (/\b(load[- ]?tests?|latency|slow(er|ed)?|regress\w*|performance)\b/i.test(question)) return 'signals'
  return /\b(builds?|pipelines?|deployments?)\b/i.test(question) && /\b(\d+|pass(ed|es)?|fail(ed|s|ing)?|status|succeed(ed)?|finish(ed)?|running|green|red|broken?)\b/i.test(question)
    ? 'builds' : 'documents'
}
