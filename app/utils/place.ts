/**
 * What the visitor reads on the homepage: a stop at its own place, or else a line of its text and the gap above it.
 * A number of pixels does not tell that. Every stop is as tall as the window, and on phones the page is shorter while 3D runs.
 */
export type Place = { stop: string; line?: string; gap: number; scroll: number; page: number; size: string; chosen?: number }

export const windowSize = () => innerWidth + ' ' + innerHeight
const pageHeight = () => document.documentElement.scrollHeight
const topOf = (part: Element) => part.getBoundingClientRect().top
const margin = (part: Element) => parseFloat(getComputedStyle(part).scrollMarginTop) || 0
/** Where the text begins: below the scene on phones, elsewhere at the top of the window. */
const edge = (stop: Element) => margin(stop.querySelector('.panel :is(a, button)') ?? stop)
const linesOf = (stop: Element) => [...stop.querySelectorAll('.panel :is(h1, h2, h3, p, dt, label, button, a)')].filter(line => line.getClientRects().length)
const wordsOf = (line: Element) => line.textContent!.trim().slice(0, 60)

export function findPlace(stops: string[]): Place | undefined {
  for (const name of stops) {
    const stop = document.getElementById(name), below = (part: Element, space: number) => part.getBoundingClientRect().bottom > edge(stop!) + space
    if (!stop || !below(stop, 40)) continue
    const settled = Math.abs(topOf(stop) - margin(stop)) < innerHeight * .12
    const line = settled ? undefined : linesOf(stop).find(line => below(line, 4))
    // Where the text of a stop has ended, the next stop counts.
    if (!settled && !line) continue
    return {
      stop: name, line: line && wordsOf(line), gap: line ? topOf(line) - edge(stop) : topOf(stop) - margin(stop),
      scroll: scrollY, page: pageHeight(), size: windowSize(),
    }
  }
}

/** The same place in this window. When its size is new, a line stands near the top, and a stop at its own place. */
export function fitPlace(place: Place): Place {
  if (place.size === windowSize()) return place
  const stop = document.getElementById(place.stop), room = innerHeight - (stop ? edge(stop) : 0)
  return { ...place, gap: place.line ? Math.min(Math.max(place.gap, 16), room * .3) : 0, page: 0, size: windowSize() }
}

/** The scroll position that shows a place in the present layout. */
export function scrollOf(place: Place) {
  const { scroll, page, gap } = fitPlace(place), stop = document.getElementById(place.stop)
  if (Math.abs(page - pageHeight()) < 3) return scroll
  if (!stop) return
  const line = place.line ? linesOf(stop).find(line => wordsOf(line) === place.line) : undefined
  if (line) return topOf(line) + scrollY - edge(stop) - gap
  return topOf(stop) + scrollY - margin(stop) - (place.line ? 0 : gap)
}

/** Keeps the place with this entry of the browser's history, so Back and a reload find it again. */
export function keepInHistory(place: Place) {
  try { history.replaceState({ ...history.state, place }, '') } catch { /* Safari allows only so many changes in a short time. */ }
}
/** Has the visitor scrolled on before this code arrived? The default layout notes it, and it counts until the first page has opened. */
export const actedEarly = () => !!(window as { acted?: number }).acted
export const placeInHistory = () => actedEarly() ? undefined : history.state?.place as Place | undefined
