/** What a visitor did on the homepage. Kept in the page only, never sent or stored. */
export type Deeds = { question: string; answeredBy: string; values: number; split: boolean; stopped: number; aside: number; people: number; followed: string[] }
export const noDeeds = (): Deeds => ({ question: '', answeredBy: '', values: 0, split: false, stopped: 0, aside: 0, people: 0, followed: [] })
const plural = (n: number, one: string, many: string) => n.toLocaleString('en') + ' ' + (n === 1 ? one : many)
/** The receipt lists only what really happened. */
export function receipt(deeds: Deeds): { did: string; result: string }[] {
  const lines: { did: string; result: string }[] = []
  if (deeds.question) lines.push({ did: `Asked “${deeds.question}”`, result: deeds.answeredBy })
  if (deeds.values) lines.push({ did: `Searched ${plural(deeds.values, 'value', 'values')}`, result: deeds.split ? 'Split into chunks that fit' : 'Fitted in one search' })
  if (deeds.stopped) lines.push({ did: `Stopped ${plural(deeds.stopped, 'worker', 'workers')}`, result: deeds.stopped < 3 ? 'The others took over' : 'The queue waited' })
  if (deeds.aside) lines.push({ did: `Sent ${plural(deeds.aside, 'bad event', 'bad events')}`, result: 'Set aside after 3 tries' })
  if (deeds.people) lines.push({ did: `Filled the hall with ${plural(deeds.people, 'person', 'people')}`, result: 'All online at once' })
  if (deeds.followed.length) lines.push({ did: `Followed a request through ${plural(deeds.followed.length, 'project', 'projects')}`, result: 'All the way to the result' })
  return lines
}

/** The homepage follows one request. Each stop demonstrates a result from DK's work. */
export const stopKeys = ['search', 'workers', 'tests', 'ai'] as const
export type StopKey = typeof stopKeys[number]
export type StopText = { label: string; title: string; detail: string; note: string; /** Slug of the case study behind this stop, or empty. */ project: string }

export const defaultStops: Record<StopKey, StopText> = {
  search: {
    label: 'Search',
    title: 'I took one search from 4,096 values to 2 million',
    detail: 'A grouped search was refused as soon as it held more than 4,096 values. I split the values into chunks that Elasticsearch accepts, so people can search about 2 million at once.',
    note: 'Simulation. The limit and the 2 million are from my work.',
    project: 'document-search-and-event-workers',
  },
  workers: {
    label: 'Workers',
    title: 'I rebuilt how Kafka workers stop, resume and recover',
    detail: 'I led the move to Akka.NET Streams. A worker can now pause without losing its place, and an event that keeps failing is set aside so the others keep moving.',
    note: 'Simulation. Stop a worker or send a bad event, and watch the queue.',
    project: 'document-search-and-event-workers',
  },
  tests: {
    label: 'Exam',
    title: 'I built an exam platform that held 2,000 people at once',
    detail: 'It ran a live hiring exam with everyone online together. In a load test it held 4,000 simulated users.',
    note: 'Each figure is one person. Both numbers are from my work.',
    project: 'online-exam-platform',
  },
  ai: {
    label: 'AI tools',
    title: 'I built an AI agent that explains failed load tests',
    detail: 'It reads the test results, metrics and logs, then writes down the likely cause. It can look but not change anything.',
    note: 'Runs in your browser with sample data. Nothing you type is sent to an AI service.',
    project: 'load-test-analysis-agent',
  },
}

export type WorldSettings = {
  enabled: boolean
  idleMotion: boolean
  /** The old search refused anything above `limit`. The new one was used with up to `values`. */
  limit: number
  values: number
  /** People in the live exam, and simulated users in the load test. */
  people: number
  tested: number
}
export const defaultWorld: WorldSettings = { enabled: true, idleMotion: true, limit: 4096, values: 2_000_000, people: 2000, tested: 4000 }
/** The names in the still picture of the career. The pictures of the search and the exam show the numbers of `defaultWorld`. */
export const drawnSteps = ['TransPerfect', 'Codingmart Technologies', 'Degree']
/** Stops whose still picture shows a number or name that the admin has changed. They use the picture without them. */
export function outdatedStills(world: WorldSettings, steps: string[]) {
  const same = (...keys: ('limit' | 'values' | 'people')[]) => keys.every(key => world[key] === defaultWorld[key])
  // The scene has room for five steps.
  const checks = { search: same('limit', 'values'), tests: same('people'), background: steps.slice(0, 5).join('\n') === drawnSteps.join('\n') }
  return Object.entries(checks).filter(([, fine]) => !fine).map(([stop]) => stop)
}
/** The hall draws one figure per person, so it needs a ceiling. */
export const mostPeople = 6000

export function validStops(value: unknown, incomplete = false): value is Record<StopKey, StopText> {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== stopKeys.length) return false
  const limits = { label: 16, title: 90, detail: 450, note: 200 }
  return stopKeys.every(key => {
    const stop = (value as Record<string, Record<string, unknown>>)[key]
    return !!stop && Object.keys(stop).length === 5 && typeof stop.project === 'string' && /^([a-z0-9-]{1,100})?$/.test(stop.project) && Object.entries(limits).every(([field, limit]) => {
      const text = stop[field]
      return typeof text === 'string' && text.length <= limit && (incomplete || field === 'note' || !!text.trim())
    })
  })
}

export function validWorld(value: unknown): value is WorldSettings {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 6) return false
  const world = value as WorldSettings
  const between = (n: unknown, min: number, max: number) => Number.isInteger(n) && (n as number) >= min && (n as number) <= max
  return typeof world.enabled === 'boolean' && typeof world.idleMotion === 'boolean' &&
    between(world.limit, 1000, 1_000_000) && between(world.values, 2000, 1_000_000_000) && world.limit < world.values &&
    between(world.people, 100, mostPeople) && between(world.tested, 100, mostPeople) && world.people < world.tested
}
