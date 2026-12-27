import { companyOf, currentJob, jobPoints, yearsWorked, type Job } from './career'
import { stem, subject } from './retrieval'

/** What this site already says about DK. The assistant on the homepage quotes it and adds nothing. */
export type Facts = {
  tagline: string
  city: string
  email: string
  /** The sentence that says which work DK is open to. */
  openTo: string
  jobs: (Job & { title: string; description: string })[]
  /** The most important tools, and all skills. */
  main: string[]
  skills: string[]
  projects: { slug: string; title: string; summary: string; tools: string }[]
}
export type Answer = { text: string; source: string; to: string; link: string }

const keys = (words: string) => new Set(words.split(' ').map(stem))
const topics = {
  hired: keys('hire hired available availability open looking opportunity opportunities vacancy recruit recruiting job jobs role roles position'),
  education: keys('college university degree study studied studies education graduate graduated graduation school qualification qualifications bachelor'),
  years: keys('years year long experience experienced career background'),
  place: keys('based located location live living city country'),
  resume: keys('resume cv'),
  contact: keys('contact email mail phone number call reach message write linkedin interview meeting meet'),
  projects: keys('project projects portfolio build built make made create created'),
  stack: keys('stack tech technology technologies skill skills tool tools language languages framework frameworks'),
  me: keys('who yourself hello hi hey introduce introduction bio'),
  current: keys('work job role position company employer current currently'),
  previous: keys('last previous former earlier before'),
}
/** Words that may stand around a topic without changing the question. */
const near = {
  job: keys('work job role position company employer build built make made create created develop developed project start started join joined current currently who task tasks responsibility responsibilities'),
  previous: keys('work job role position company employer build built make made'),
  hired: keys('work new full time fulltime engineer developer engineering'),
  education: keys('where when which year finish finished highest computer science engineering'),
  years: keys('many work professional total'),
  resume: keys('download copy latest pdf link open view read find send'),
  contact: keys('best way address profile link talk schedule directly touch send'),
  projects: keys('biggest best favourite favorite main latest last recent important example examples list work case study studies'),
  stack: keys('main best strongest top work programming'),
  tool: keys('work experience skill skills build built make made develop developed deploy deployed write code coding project projects app application service production'),
  title: keys('work project build built make made app application case study'),
}
/** These are part of many names, so they do not name a tool or a project by themselves. */
const common = keys('core server code query api apis design load testing test tool calling context model protocol streams toolkit practices learning boot custom responsive css integration gateway payment ui the')

const list = (names: string[]) => names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names.at(-1)
const short = (text: string) => text.length > 260 ? text.slice(0, text.lastIndexOf(' ', 258)) + '…' : text

/** Answers a question about DK from the site's own text. A question with a word that is not understood gets no answer. */
export function answerAbout(question: string, facts: Facts): Answer | undefined {
  const words = [...subject(question).keys()]
  const about = (topic: Set<string>, around = new Set<string>()) => words.some(word => topic.has(word)) && words.every(word => topic.has(word) || around.has(word))
  const history = { source: 'my work history', to: '/about', link: 'More about my work' }
  const me = facts.tagline ? { text: facts.tagline, source: 'my profile', to: '/about', link: 'More about me' } : undefined
  if (!words.length) return /\bwhat (?:do|can) (?:you|he) do\b|\babout (?:you|him)\b/i.test(question) ? me : undefined

  const work = facts.jobs.filter(entry => entry.type === 'work')
  const job = (entry: Facts['jobs'][number]) => ({ ...history, text: short(`${entry.title} at ${entry.company}, ${entry.year}. ${jobPoints(entry.description).lead}`.trim()) })
  for (const entry of work) if (about(new Set(subject(companyOf(entry.company)).keys()), near.job)) return job(entry)
  const now = currentJob(facts.jobs) as Facts['jobs'][number] | undefined, before = work.find(entry => entry !== now)
  if (before && about(topics.previous, near.previous)) return job(before)
  if (now && about(topics.current, near.job) && !about(topics.projects)) return job(now)
  const degree = facts.jobs.find(entry => entry.type === 'education')
  if (degree && about(topics.education, near.education)) return { ...history, source: 'my education', text: `${degree.title}, ${degree.company}, ${degree.year}.` }

  for (const project of facts.projects) {
    const title = new Set(subject(project.title).keys()), named = words.filter(word => title.has(word))
    if (named.length > 1 && named.some(word => !common.has(word)) && about(title, near.title)) {
      return { text: project.summary || project.title, source: 'my projects', to: '/portfolio/' + project.slug, link: 'Read the case study' }
    }
  }

  // Tools: every word names one of them, or stands around it.
  const own = words.filter(word => !near.tool.has(word) && !common.has(word))
  const used = facts.projects.map(project => ({ ...project, parts: project.tools.split(',').map(tool => tool.trim()).filter(Boolean) }))
  const best = (word: string, names: string[]) => names.map(name => ({ name, parts: [...subject(name).keys()] })).filter(({ parts }) => parts.includes(word))
    .sort((a, b) => a.parts.length - b.parts.length)[0]?.name
  const whole = own.length ? undefined : facts.skills.find(name => { const parts = [...subject(name).keys()]; return parts.length > 1 && parts.every(part => words.includes(part)) })
  const asked = whole ? words.filter(word => subject(whole).has(word)) : own
  const names = whole ? [whole] : own.map(word => best(word, facts.skills) ?? best(word, used.flatMap(project => project.parts)))
  if (names.length && names.every(Boolean)) {
    const known = [...new Set(names)] as string[], listed = known.every(item => facts.skills.includes(item))
    const example = used.find(project => asked.every(word => project.parts.some(part => subject(part).has(word))))
    const text = [listed ? `${list(known)} ${known.length > 1 ? 'are' : 'is'} on my skills list.` : '',
      example ? `I used ${listed ? known.length > 1 ? 'them' : 'it' : list(known)} in “${example.title}”.` : ''].filter(Boolean).join(' ')
    if (text) return { text, source: listed ? 'my skills' : 'my projects', ...(example ? { to: '/portfolio/' + example.slug, link: 'Read the case study' } : { to: '/about', link: 'See all my skills' }) }
  }

  const years = yearsWorked(facts.jobs)
  if (years && about(topics.years, near.years)) return { ...history, text: `${years}+ years of professional work.${now ? ` Now ${now.title} at ${now.company}.` : ''}` }
  if (facts.city && about(new Set([...topics.place, ...subject(facts.city).keys()]), keys('work office'))) return { text: `I am based in ${facts.city}.`, source: 'my profile', to: '/contact', link: 'Contact me' }
  if (about(topics.resume, near.resume)) return { text: 'My resume is a PDF that you can read or download.', source: 'this site', to: '/resume', link: 'Open the resume' }
  if (facts.email && about(topics.contact, near.contact)) return { text: `Write to ${facts.email}, or use the contact form.`, source: 'my contact page', to: '/contact', link: 'Open the contact form' }
  if (facts.openTo && about(topics.hired, near.hired)) return { text: facts.openTo, source: 'my contact page', to: '/contact', link: 'Contact me' }
  if (facts.main.length && about(topics.stack, near.stack)) return { text: `Mostly ${list(facts.main)}.`, source: 'my skills', to: '/about', link: 'See all my skills' }
  if (facts.projects.length && about(topics.projects, near.projects)) {
    const first = facts.projects.slice(0, 3).map(project => project.title)
    return { text: facts.projects.length > 3 ? `This site shows ${facts.projects.length} projects. The first ones are ${list(first)}.` : `This site shows ${list(first)}.`, source: 'my projects', to: '/portfolio', link: 'See all projects' }
  }
  return about(topics.me) ? me : undefined
}
