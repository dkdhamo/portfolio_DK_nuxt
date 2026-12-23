/** The homepage follows one request. Each stop demonstrates a result from DK's work. */
export const stopKeys = ['search', 'workers', 'tests', 'ai'] as const
export type StopKey = typeof stopKeys[number]
export type StopText = { label: string; title: string; detail: string; note: string }

export const defaultStops: Record<StopKey, StopText> = {
  search: {
    label: 'Search',
    title: 'I cut search from 850 ms to under 200 ms',
    detail: 'Elasticsearch handles the query and Redis keeps repeat results close. I also fixed a query limit, so users can submit an entire set of values in one production request.',
    note: 'Times are from my work. The race replays them on your screen.',
  },
  workers: {
    label: 'Workers',
    title: 'I made event workers easier to pause, resume and recover',
    detail: 'When processing stops, a worker needs a clear way to resume. I led a migration that gave the team more control over that.',
    note: 'Simulation. Stop a worker and watch the queue.',
  },
  tests: {
    label: 'Tests',
    title: 'I raised test coverage from 40% to 85%',
    detail: 'I work test-first, with Jest for units and integrations and Playwright for whole journeys. Send the same bugs at both levels of coverage.',
    note: 'Illustration. Coverage shows which code the tests ran. It cannot promise that every bug is caught.',
  },
  ai: {
    label: 'AI tools',
    title: 'I gave an AI assistant tools, so it can look things up',
    detail: 'My MCP server connects an assistant to Azure DevOps, so developers can ask about a build without leaving their workflow. In my RAG project, answers come from retrieved documents.',
    note: 'Runs in your browser with sample data. Nothing you type is sent to an AI service.',
  },
}

export type WorldSettings = {
  enabled: boolean
  idleMotion: boolean
  searchBefore: number
  searchAfter: number
  coverageBefore: number
  coverageAfter: number
}
export const defaultWorld: WorldSettings = {
  enabled: true, idleMotion: true, searchBefore: 850, searchAfter: 200, coverageBefore: 40, coverageAfter: 85,
}

export function validStops(value: unknown, incomplete = false): value is Record<StopKey, StopText> {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== stopKeys.length) return false
  const limits = { label: 16, title: 90, detail: 450, note: 200 }
  return stopKeys.every(key => {
    const stop = (value as Record<string, Record<string, unknown>>)[key]
    return !!stop && Object.keys(stop).length === 4 && Object.entries(limits).every(([field, limit]) => {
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
    between(world.searchBefore, 50, 5000) && between(world.searchAfter, 20, 5000) && world.searchAfter < world.searchBefore &&
    between(world.coverageBefore, 0, 100) && between(world.coverageAfter, 0, 100) && world.coverageBefore < world.coverageAfter
}
