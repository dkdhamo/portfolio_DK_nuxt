import type { ProjectModel } from '#shared/projectMeta'
import { contrast, defaultTheme, type Theme } from '#shared/site'

// Page colours of each stop, for the default theme.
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
/** A sky as CSS. The layout sets the variable from the theme. */
export const skyOf = (name: string) => `var(--sky-${name}, ${skies[name]})`
export const modelSky = (model: ProjectModel) => skyOf(modelTones[model])

const parts = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]
/** Mixes two colours. An amount of 0 keeps the first, 1 gives the second. */
export function mix(from: string, to: string, amount: number) {
  const a = parts(from), b = parts(to)
  return '#' + a.map((value, i) => Math.round(value + (b[i]! - value) * amount).toString(16).padStart(2, '0')).join('')
}
function hue(hex: string) {
  const [r, g, b] = parts(hex), top = Math.max(r, g, b), range = top - Math.min(r, g, b)
  if (!range) return -1
  return ((top === r ? (g - b) / range : top === g ? 2 + (b - r) / range : 4 + (r - g) / range) * 60 + 360) % 360
}
/** Failures are pink, or red when the accent itself is pink, so they never look like an ordinary request. */
export function failure(accent: string) {
  const h = hue(accent)
  return h >= 300 && h <= 359 ? '#ff4a36' : '#ff5f8f'
}
/**
 * Every colour that depends on the theme, as CSS variables. The pages, the still pictures and the 3D all read these.
 * With another page colour, each stop keeps a hint of its own colour and takes the rest from the page.
 * The mixing happens here and not in the style sheets, because color-mix() is unknown to Safari before 16.2 and Chrome before 111.
 */
export function themeVars({ accent, background }: Theme) {
  const amount = background.toLowerCase() === defaultTheme.background ? 0 : .62, white = '#ffffff', black = '#000000'
  return {
    '--brand': accent, '--page': background, '--bug': failure(accent),
    '--brand-light': mix(accent, white, .22), '--brand-soft': mix(accent, white, .52), '--brand-deep': mix(accent, black, .22), '--brand-faint': accent + '1f',
    // On the light boxes a nearly white button would have no edge. The border of the others shows their own colour.
    '--brand-line': contrast(accent, '#fbf9f5') < 1.2 ? '#14201e' : 'transparent',
    '--rule': mix(background, white, .21), '--raised': mix(background, white, .05),
    // As three numbers, so that each place can choose how much shines through.
    '--shade-rgb': parts(mix(background, black, .22)).join(' '),
    ...Object.fromEntries(Object.entries(skies).map(([name, sky]) => ['--sky-' + name, mix(sky, background, amount)])),
  } as Record<string, string>
}
