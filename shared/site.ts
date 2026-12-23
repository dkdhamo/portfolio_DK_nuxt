/** Site-wide choices from the Site editor: colours, page descriptions and extra links. */
export type Theme = { accent: string; background: string }
export const defaultTheme: Theme = { accent: '#ff914e', background: '#0d1a17' }
export const themePresets: Record<string, Theme> = {
  'Orange on pine': defaultTheme,
  'Amber on ink': { accent: '#f5b73b', background: '#0f1620' },
  'Mint on charcoal': { accent: '#5fe0b0', background: '#141414' },
  'Pink on plum': { accent: '#ff9bc2', background: '#1d1020' },
}
/** Text placed on the accent colour, and text placed on the page. */
const onAccent = '#1a0f07', paper = '#fbf9f5'
/** The lightest page colours on which the accent is used for links and marks. */
const skies = ['#0c3d49', '#24391f', '#12302a']

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
  }) as [number, number, number]
  return .2126 * r + .7152 * g + .0722 * b
}
export function contrast(a: string, b: string) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number]
  return (light + .05) / (dark + .05)
}
const isColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
/** Explains what is wrong with a theme. An empty list means every text stays readable. */
export function themeProblems(theme: unknown): string[] {
  const { accent, background } = (theme ?? {}) as Partial<Theme>
  if (!isColor(accent) || !isColor(background) || Object.keys(theme as object).length !== 2) return ['Choose an accent and a background colour.']
  const problems = []
  if (contrast(paper, background) < 7) problems.push('The background is too light for the text. Choose a darker colour.')
  if ([background, ...skies, onAccent].some(color => contrast(accent, color) < 4.5)) problems.push('The accent is too dark to read. Choose a lighter colour.')
  return problems
}

export const seoPages = { about: 'About', portfolio: 'Projects', contact: 'Contact' } as const
export type SeoPage = keyof typeof seoPages
export type PageSeo = { title: string; description: string }
export const emptyPages = (): Record<SeoPage, PageSeo> => ({
  about: { title: '', description: '' }, portfolio: { title: '', description: '' }, contact: { title: '', description: '' },
})
export function validPages(value: unknown) {
  const pages = value as Record<string, Record<string, unknown>>
  return !!value && typeof value === 'object' && Object.keys(value).length === 3 && Object.keys(seoPages).every(key => {
    const page = pages[key]
    return !!page && Object.keys(page).length === 2 && typeof page.title === 'string' && page.title.length <= 80 &&
      typeof page.description === 'string' && page.description.length <= 180
  })
}

export type SiteLink = { label: string; url: string }
export const maxLinks = 6
function safeLink(url: unknown) {
  if (typeof url !== 'string' || url.length > 500 || /[\s\\<>]/.test(url)) return false
  try { const parsed = new URL(url); return parsed.protocol === 'https:' && !parsed.username && !parsed.password } catch { return false }
}
export function validLinks(value: unknown, incomplete = false): value is SiteLink[] {
  return Array.isArray(value) && value.length <= maxLinks && value.every(link =>
    link && Object.keys(link).length === 2 && typeof link.label === 'string' && link.label.length <= 30 && typeof link.url === 'string' && link.url.length <= 500 &&
    (incomplete || (!!link.label.trim() && safeLink(link.url))))
}
