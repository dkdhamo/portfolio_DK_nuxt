const things: Record<string, [one: string, all: string]> = {
  skills: ['a skill', 'the skills'], experience: ['an experience entry', 'the experience entries'], highlights: ['a result', 'the results'],
  projects: ['a project', 'the projects'], media: ['an image', 'the images'], files: ['a resume file', 'the resume files'], contacts: ['a message', 'the messages'],
}
const verbs: Record<string, string> = { POST: 'Added', PUT: 'Changed', DELETE: 'Deleted' }

/** The log keeps the kind of request and its address. This says in words what the owner did. */
export function describeChange(action: string, target: string): string {
  if (target === '/api/admin/home') return 'Published the site content'
  if (target === '/api/content/personal') return 'Saved the profile'
  if (target === '/api/admin/drafts') return 'Saved a private draft'
  const path = target.split('/').slice(3), name = (path[0] === 'entries' ? path[1] : path[0]) ?? ''
  const thing = Object.hasOwn(things, name) ? things[name] : undefined, verb = verbs[action]
  if (!thing || !verb) return 'Another change'
  if (path.at(-1) === 'order') return 'Changed the order of ' + thing[1]
  if (path.at(-1) === 'visibility') return 'Showed or hid ' + thing[0]
  if (name === 'contacts' && action === 'PUT') return 'Marked a message as read or new'
  return verb + ' ' + thing[0]
}

const sources: Record<string, string[]> = {
  LinkedIn: ['linkedin', 'linkedin app', 'linkedin.com', 'lnkd.in', 'com.linkedin.android'],
  GitHub: ['github', 'github.com', 'com.github.android'],
  Gmail: ['gmail', 'mail.google.com', 'com.google.android.gm'],
  'Google Docs': ['docs.google.com'],
  Google: ['google', 'google app', 'google.com', 'com.google.android.googlequicksearchbox'],
  WhatsApp: ['whatsapp', 'whatsapp.com', 'wa.me', 'com.whatsapp', 'com.whatsapp.w4b'],
  Telegram: ['telegram', 'telegram app', 'telegram.org', 't.me', 'org.telegram.messenger', 'org.telegram.messenger.web'],
  Instagram: ['instagram', 'instagram app', 'instagram.com', 'com.instagram.android'],
  Facebook: ['facebook', 'facebook app', 'facebook.com', 'com.facebook.katana'],
  X: ['twitter', 'x', 'x.com', 'twitter.com', 't.co', 'com.twitter.android'],
}
const known = new Map(Object.entries(sources).flatMap(([name, all]) => all.map(one => [one, name] as const)))

/** One name for a site, its short links, its app, and a tag like ?utm_source=linkedin. Any other source keeps its own name. */
export function sourceName(source: string): string {
  const plain = source.trim().toLowerCase().replace(/^(?:www\.)?google\.[a-z.]+$/, 'google')
  return known.get(plain) ?? known.get(plain.replace(/^[^.]+\./, '')) ?? source
}

const links: Record<string, string> = {
  cta_explore_work: 'Projects', cta_get_in_touch: 'Contact', cta_more_about_me: 'About', cv_download: 'Resume',
  email_click: 'Email address', phone_click: 'Phone number', 'social:linkedin': 'LinkedIn', 'social:github': 'GitHub',
}
const kinds: Record<string, string> = { case_study: 'Case study', live_demo: 'Live site', repo: 'Source code' }

/** The statistics keep a short code for every clicked link. This names the link. */
export function describeClick(code: string): string {
  if (Object.hasOwn(links, code)) return links[code]!
  const at = code.indexOf(':'), kind = code.slice(0, Math.max(at, 0)), rest = code.slice(at + 1)
  return Object.hasOwn(kinds, kind) ? kinds[kind] + ': ' + rest.replaceAll('-', ' ') : rest || 'A link'
}
