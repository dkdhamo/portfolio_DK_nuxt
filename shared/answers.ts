import { companyOf, currentJob, jobPoints, yearsWorked, type Job } from './career'
import { stem, subject } from './retrieval'
import { chooseTool } from './sims'

/** What this site already says about DK. The assistant on the homepage quotes it and adds nothing. */
export type Facts = {
  name: string
  role: string
  tagline: string
  city: string
  email: string
  phone: string
  /** LinkedIn and GitHub, when the profile has them. */
  links: { name: string; url: string }[]
  /** The sentence that says which work DK is open to. */
  openTo: string
  jobs: (Job & { title: string; description: string })[]
  results: { value: string; label: string }[]
  /** The most important tools, and all skills with their groups. */
  main: string[]
  skills: { name: string; category: string }[]
  projects: { slug: string; title: string; summary: string; tools: string }[]
}
/** `track` names a click on the link in the statistics. */
export type Answer = { text: string; source: string; to: string; link: string; track?: string }

const keys = (words: string) => new Set(words.split(' ').map(stem))
const topics = {
  hired: keys('hire hired available availability open openings looking opportunity opportunities vacancy vacancies recruit recruiting collaborate collaboration job jobs role roles position interested offer offers'),
  education: keys('college university degree study studied studies education graduate graduated graduation school qualification qualifications bachelor major course'),
  years: keys('years year yrs yoe long experience experienced exp background senior junior fresher'),
  place: keys('based located location live living stay city country'),
  resume: keys('resume cv'),
  contact: keys('contact email mail phone mobile number call reach touch message write interview meeting meet talk speak chat connect'),
  projects: keys('project projects portfolio build built make made create created develop developed'),
  stack: keys('stack tech technology technologies skill skills skillset tool tools framework frameworks strength strengths expertise'),
  languages: keys('language languages'),
  me: keys('who yourself introduce introduction bio developer engineer programmer'),
  current: keys('work job role position title designation company employer employed employment current currently responsibility responsibilities'),
  previous: keys('last previous former earlier before'),
  history: keys('companies history career'),
  results: keys('proud achievement achievements accomplishment accomplishments result results impact'),
  name: keys('name mean stand'),
  site: keys('site website webpage'),
  help: keys('help ask question questions'),
}
/** Words that may stand around a topic without changing the question. */
const near = {
  job: keys('work job role position title designation company employer build built make made create created develop developed project projects start started join joined current currently still who name day task tasks responsibility responsibilities'),
  company: keys('long time many year years month months experience period duration tech technology technologies stack tool tools'),
  previous: keys('work job role position title company employer build built make made name'),
  history: keys('work job company employer professional past previous former before many name names list'),
  hired: keys('work new next full time fulltime engineer developer engineering change switch actively active current currently still want discuss talk join together company team project projects'),
  education: keys('where when which year finish finished complete completed highest computer science engineering go going went attend attended still name'),
  years: keys('many work professional total overall summary software engineer engineering developer industry job career level'),
  place: keys('work office current currently'),
  resume: keys('download copy latest updated current pdf link open view read find send share full email mail profile'),
  contact: keys('best way address profile link schedule directly touch send share detail details free available set up quick'),
  links: keys('profile account link url page address share connect open view'),
  projects: keys('biggest best favourite favorite main major key top 3 5 three five latest last recent recently important example examples list work many done completed share software application applications app apps product products name open view'),
  stack: keys('main best strongest top 3 5 three five set work programming current currently technical core key primary important area coding'),
  languages: keys('programming coding code write main best top primary strongest work'),
  results: keys('biggest best greatest main top most important work career professional project projects'),
  tool: keys('work experience skill skills build built make made done develop developed developer development engineer deploy deployed write code coding project projects app application service production good strong familiar comfortable proficient expert core professional knowledge hands microsoft'),
  area: keys('work experience skill skills tool tools technology technologies tech stack framework frameworks library libraries developer development engineer engineering software build side part good best main strong familiar knowledge app application applications service services platform platforms system systems architecture'),
  title: keys('work project build built make made app application experience many people problem solve purpose goal open view read'),
  site: keys('portfolio made make build built create created design designed develop developed who tech technology technologies stack framework tool tools'),
}
/** A greeting or a filler counts only when nothing else is left. */
const fillers = keys('hello hi hey now describe explain summarise summarize really actually brief briefly quick quickly')
/** These are part of many names, so they do not name a tool or a project by themselves. */
const common = keys('core server code query rest api design load testing test tool calling context model protocol streams toolkit practices learning boot custom responsive integration gateway payment ui the')
/** One word of a title is enough to mean that project, but not one of these. */
const vague = keys('ai online website platform knowledge analysis document event foundation component assistant java powered')
/** Many companies share these words, so they do not name one. */
const ordinary = keys('technology technologies tech solution solutions system systems software service services group labs lab digital global india consulting private limited pvt ltd inc llp company studio')
/** These are words of their own, not a known word with a wrong letter. */
const real = keys('contract stock drive driver serve protect reduce reduced broken white')
const languages = keys('csharp typescript javascript java python sql php golang ruby rust kotlin swift scala')
/** Kinds of tools that people ask for: the name, the words for it and the skills that belong to it. */
const kinds = [
  ['Cloud', 'cloud', 'aws gcp lambda functions'],
  ['Testing', 'testing test tests tested unit load automated automation', 'jest playwright k6 cypress vitest selenium junit xunit'],
  ['Messaging', 'messaging queue queues streaming stream broker event events driven', 'kafka akka rabbitmq sqs'],
  ['Containers', 'container containers', 'docker kubernetes podman'],
  ['Monitoring', 'monitoring observability', 'grafana prometheus kibana datadog'],
  ['CI/CD', 'ci cd pipeline pipelines', 'devops jenkins gitlab'],
].map(([name, asked, tools]) => ({ name: name!, parts: [...keys(asked!)], tools: keys(tools!) }))
/** Other words for a group of skills. The groups themselves are named in the admin. */
const areas = new Map([
  ['database', ['data']], ['db', ['data']], ['nosql', ['data']], ['cloud', ['platform', 'infrastructure']], ['devop', ['platform', 'infrastructure']], ['infrastructure', ['platform', 'devop']],
  ['server', ['backend']], ['api', ['backend']], ['client', ['frontend']], ['ui', ['frontend']], ['ml', ['ai']], ['llm', ['ai']],
])
/** What people type, and the words that this site uses for it. */
const spoken: [RegExp, string][] = [
  [/\b(?:i|we)(?: would|[’']d)? (?:want|need|like|love|wish) to\b/gi, ' '],
  [/\bgood (?:morning|afternoon|evening)\b/gi, 'hello'],
  [/\b(?:right now|at the moment|at present|these days|nowadays|today)\b/gi, 'now'],
  [/\byear of passing\b|\bpass(?:ed)?[ -]?out\b/gi, 'graduated'],
  [/\bcase stud(?:y|ies)\b/gi, 'project'], [/\bfind (?:you|u|him|dk)\b/gi, 'contact'],
  [/\b(?:rest(?:ful)?|web) apis?\b|\brest(?:ful)?\b/gi, 'rest api'],
  [/\bmessage (?:queue|broker|bus)\w*/gi, 'queue'],
  [/\b(?:gen(?:erative)?[ -]?ai|artificial intelligence)\b/gi, 'ai'],
  [/\burself\b/gi, 'yourself'], [/\bentity framework\b/gi, 'ef'], [/\blinked in\b/gi, 'linkedin'], [/\bgit hub\b/gi, 'github'],
]

const list = (names: string[]) => names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names.at(-1)
const short = (text: string) => text.length > 260 ? text.slice(0, text.lastIndexOf(' ', 258)) + '…' : text
const parts = (text: string) => [...subject(text).keys()]
/** "2 million values" and "In one grouped search" become one sentence. A name at the start of the label keeps its capital letter. */
const sentence = ({ value, label }: Facts['results'][number]) => value + (/^(?:in|of|on|online|with|for|from|at|by|per|across|over|under|to) /i.test(label) ? ' ' + label[0]!.toLowerCase() + label.slice(1) : ': ' + label) + '.'
/** One slip of the finger: a wrong, missing, extra or swapped letter, but not the first one. */
function slip(a: string, b: string) {
  if (a[0] !== b[0] || Math.abs(a.length - b.length) > 1) return false
  let i = 1
  while (i < a.length && a[i] === b[i]) i++
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
}

/** Answers a question about DK from the site's own text. A question with a word that is not understood gets no answer. */
export function answerAbout(question: string, facts: Facts): Answer | undefined {
  const asks = (pattern: RegExp) => pattern.test(question)
  const names = facts.skills.map(skill => skill.name), used = facts.projects.map(project => ({ ...project, parts: project.tools.split(',').map(tool => tool.trim()).filter(Boolean) }))
  const known = new Set([...Object.values(topics), ...Object.values(near), common].flatMap(set => [...set]).concat([...areas.keys()], kinds.flatMap(kind => kind.parts),
    [facts.city, ...names, ...facts.links.map(link => link.name), ...facts.skills.map(skill => skill.category), ...facts.jobs.map(entry => entry.company), ...facts.projects.flatMap(project => [project.title, project.summary, project.tools])].flatMap(parts)))
  const said = [...subject(spoken.reduce((text, [pattern, word]) => text.replace(pattern, word), question))]
    .map(([word, typed]) => known.has(word) || real.has(word) || typed.length < 5 ? word : [...known].find(other => other.length > 4 && slip(word, other)) ?? word)
  const words = said.filter(word => !fillers.has(word))
  const about = (topic: Set<string>, around = new Set<string>()) => words.some(word => topic.has(word)) && words.every(word => topic.has(word) || around.has(word))

  const history = { source: 'my work history', to: '/about', link: 'More about my work' }, skills = { source: 'my skills', to: '/about', link: 'See all my skills' }
  const who = [facts.name, facts.role].filter(Boolean).join(', ')
  const me = who || facts.tagline ? { text: short([who && who + '.', facts.tagline].filter(Boolean).join(' ')), source: 'my profile', to: '/about', link: 'More about me' } : undefined
  const place = facts.city ? { text: `I am based in ${facts.city}.`, source: 'my profile', to: '/contact', link: 'Contact me' } : undefined
  const site = { text: 'This is my portfolio. It is made with Nuxt, TypeScript and three.js.', source: 'this site', to: '/portfolio', link: 'See all projects' }
  const open = facts.openTo ? { text: facts.openTo, source: 'my contact page', to: '/contact', link: 'Contact me' } : undefined
  const stack = facts.main.length ? { ...skills, text: `Mostly ${list(facts.main)}.` } : undefined
  const results = facts.results.length ? { ...history, text: short(`From my work: ${facts.results.slice(0, 2).map(sentence).join(' And ')}`) } : undefined
  const work = facts.jobs.filter(entry => entry.type === 'work'), now = currentJob(facts.jobs) as Facts['jobs'][number] | undefined, years = yearsWorked(facts.jobs)
  const job = (entry?: Facts['jobs'][number]) => entry && { ...history, text: short(`${entry.title} at ${entry.company}, ${entry.year}. ${jobPoints(entry.description).lead}`.trim()) }
  const all = work.length ? { ...history, text: short(`${years ? years + '+ years of professional work: ' : 'I worked at '}${list(work.map(entry => `${companyOf(entry.company)} (${entry.year})`))}.`) } : undefined

  // Nobody can look up what DK likes, or the reason for a decision.
  if (asks(/\b(?:you|u|he|dk) (?:still |really )?like\b/i)) return
  if (asks(/\bwhy\b|\bwhat makes you\b/i)) return about(keys('hire choose pick'), keys('make')) || (asks(/\bmakes you\b/i) && about(keys('make'), keys('good great best special different unique stand out engineer developer candidate'))) ? results : undefined
  if (!words.length) {
    if (asks(/\bwhere (?:are|r|is) (?:you|u|he|dk)\b/i)) return place
    if (said.includes('now')) return job(now)
    if (asks(/\bwhat(?:[’']?s| is) this\b/i)) return site
    if (asks(/\bwhat (?:do|does) (?:you|u|he|dk) know\b/i)) return stack
    return said.length || asks(/\bwhat\b.*\b(?:do|does|can) (?:you|u|he|dk) do\b|\babout (?:you|u|him)\b|^\W*about\W*$|\bhow (?:are|r) (?:you|u)\b|\b(?:dk|dhamodhara\w*|kannan)\b/i) ? me : undefined
  }
  // The visitor wonders what is answering here.
  if (asks(/\b(?:is|are|r|am) (?:this|it|that|you|u|i)\b/i) && about(keys('ai bot chatbot robot gpt chatgpt claude human person real'), keys('talk chat speak assistant answer model'))) {
    return { ...site, text: 'No AI answers here. This page looks for the fitting text on this site, in your browser.', to: '/contact', link: 'Contact me' }
  }

  // Work. "We have a role for you" is an offer, "What is your role?" is not.
  if (open && asks(/\b(?:i|we)(?: have|[’']ve| got)\b|\b(?:for|with|join) (?:you|us|me|our)\b|\btogether\b/i) && about(new Set([...topics.hired, ...keys('work join')]), near.hired)) return open
  for (const [i, entry] of work.entries()) {
    const company = parts(companyOf(entry.company)), own = company.filter(word => !ordinary.has(word)), set = new Set(company)
    if (!company.length || !(own.length ? own.some(word => words.includes(word)) : company.every(word => words.includes(word)))) continue
    if (asks(/\bdoes (?!dk\b|he\b)/i)) return
    if (about(set, new Set([...near.job, ...near.company]))) return job(entry)
    if (words.some(word => topics.previous.has(word)) && about(new Set([...set, ...topics.previous]), near.previous)) return job(work[i + 1])
  }
  if (about(topics.history, near.history) || (asks(/\bdid\b/i) && about(keys('start started begin'), keys('work job professional career'))) || (words.join() === 'work' && asks(/\bwhere (?:have|has|did)\b/i))) return all
  const before = work.find(entry => entry !== now)
  if (before && about(topics.previous, near.previous)) return job(before)
  const shown = facts.projects.slice(0, 3).map(project => project.title)
  const projects = shown.length ? { text: facts.projects.length > 3 ? `This site shows ${facts.projects.length} projects. The first ones are ${list(shown)}.` : `This site shows ${list(shown)}.`, source: 'my projects', to: '/portfolio', link: 'See all projects' } : undefined
  // "Show me your work" means projects. "Where do you work?" does not.
  if (projects && asks(/\b(?:see|show|view|share|worked on)\b/i) && about(keys('work sample samples example examples demo demos'), keys('view share'))) return projects
  if (now && about(topics.current, near.job) && !about(topics.projects, near.projects)) return job(now)
  const degree = facts.jobs.find(entry => entry.type === 'education')
  if (degree && about(topics.education, near.education)) return { ...history, source: 'my education', text: `${degree.title}, ${degree.company}, ${degree.year}.` }
  // Only the work history and the degree have dates.
  if (asks(/\bwhen\b/i)) return

  // A project: two words of its title that are more than the name of a skill, or a special word when the rest of the question fits it too.
  const study = (project: Facts['projects'][number]) => ({ text: project.summary || project.title, source: 'my projects', to: '/portfolio/' + project.slug, link: 'Read the case study' })
  for (const project of facts.projects) {
    const title = new Set(parts(project.title)), named = words.filter(word => title.has(word))
    // "MCP server" has only common words, but four of them.
    if (named.length > 1 && (named.length > 3 || named.some(word => !common.has(word))) && !names.some(name => named.every(word => parts(name).includes(word))) && about(title, near.title)) return study(project)
  }
  const tools = new Set(names.flatMap(parts))
  const fitting = facts.projects.filter(project => parts(project.title).some(word => words.includes(word) && !common.has(word) && !vague.has(word) && !tools.has(word))
    && about(new Set(parts([project.title, project.summary, project.tools].join(' '))), near.title))
  if (fitting.length === 1) return study(fitting[0]!)

  // Skills, unless the question is about the sample load test or a sample build.
  if (chooseTool(question) === 'documents') {
    const groups = [...kinds.map(kind => ({ ...kind, skills: names.filter(name => parts(name).some(part => kind.tools.has(part))) })).filter(kind => kind.skills.length),
      ...[...new Set(facts.skills.map(skill => skill.category))].map(name => ({ name, parts: parts(name), skills: facts.skills.filter(skill => skill.category === name).map(skill => skill.name) }))]
    const asked = words.filter(word => !near.area.has(word)).map(word => groups.find(group => group.parts.includes(word)) ?? groups.find(group => group.parts.some(part => areas.get(word)?.includes(part))))
    if (asked.length && asked.every(Boolean)) {
      const chosen = [...new Set(asked)] as typeof groups, most = chosen.length > 1 ? 4 : 9
      return { ...skills, text: short(`From my skills list. ${chosen.map(group => `${group.name}: ${group.skills.length > most ? group.skills.slice(0, most).join(', ') + ' and more' : list(group.skills)}.`).join(' ')}`) }
    }
    // Tools by their names. A common word such as "query" counts only as a part of a tool that is named too.
    const rest = words.filter(word => !near.tool.has(word)), own = rest.filter(word => !common.has(word))
    const pick = (wanted: string[], from: string[]) => from.map(name => ({ name, parts: parts(name) })).filter(tool => wanted.every(word => tool.parts.includes(word)))
      .sort((a, b) => words.filter(word => b.parts.includes(word)).length - words.filter(word => a.parts.includes(word)).length || a.parts.length - b.parts.length)[0]?.name
    const find = (wanted: string[]) => pick(wanted, names) ?? pick(wanted, used.flatMap(project => project.parts))
    const found = own.map(word => find([word])), without = rest.filter(word => !found.some(name => name && parts(name).includes(word)))
    if (without.length) found.push(without.length > 1 ? find(without) : undefined)
    if (found.length && found.every(Boolean)) {
      const chosen = [...new Set(found)] as string[], mine = chosen.filter(item => names.includes(item)), other = chosen.filter(item => !names.includes(item)), several = chosen.length > 1 || / (?:and|&) /.test(chosen[0]!)
      const example = used.find(project => own.length ? rest.every(word => project.parts.some(part => parts(part).includes(word)))
        : project.parts.some(part => parts(part).every(word => parts(chosen[0]!).includes(word)) || parts(chosen[0]!).every(word => parts(part).includes(word))))
      const text = !other.length ? `${list(mine)} ${several ? 'are' : 'is'} on my skills list.${example ? ` I used ${several ? 'them' : 'it'} in “${example.title}”.` : ''}`
        : example ? `I used ${list(chosen)} in “${example.title}”.`
        : [mine.length ? `${list(mine)} ${mine.length > 1 ? 'are' : 'is'} on my skills list.` : '', ...other.map(item => `I used ${item} in “${used.find(project => project.parts.includes(item))!.title}”.`)].filter(Boolean).join(' ')
      return { ...skills, text, ...example && { source: other.length ? 'my projects' : 'my skills', to: '/portfolio/' + example.slug, link: 'Read the case study' } }
    }
  }
  if (about(topics.languages, near.languages)) {
    const spokenBy = (name: string) => parts(name).some(part => languages.has(part)), mine = names.filter(spokenBy)
    const also = [...new Set(used.flatMap(project => project.parts).filter(tool => spokenBy(tool) && !parts(tool).some(part => tools.has(part))))]
    const text = [mine.length ? `${list(mine)} ${mine.length > 1 ? 'are' : 'is'} on my skills list.` : '', also.length ? `In projects I ${mine.length ? 'also ' : ''}used ${list(also)}.` : ''].filter(Boolean).join(' ')
    if (text) return { ...skills, text }
  }
  if (stack && (about(topics.stack, near.stack) || (asks(/\b(?:good|best|great|strong) (?:at|in|with)\b/i) && about(keys('good best great strong'))))) return stack

  // The person.
  if (years && about(topics.years, near.years)) return { ...history, text: `${years}+ years of professional work.${now ? ` Now ${now.title} at ${now.company}.` : ''}` }
  if (place && about(new Set([...topics.place, ...parts(facts.city)]), near.place)) return place
  if (about(topics.resume, near.resume)) return { text: 'My resume is a PDF that you can read or download.', source: 'this site', to: '/resume', link: 'Open the resume' }
  const code = asks(/\b(?:see|show|view|where|share)\b/i) ? keys('code source repo repository repositories') : new Set<string>()
  const link = facts.links.find(({ name, url }) => url && about(new Set([...parts(name), ...name === 'GitHub' ? code : []]), near.links))
  if (link) return { text: `My ${link.name} profile is ${link.url.replace(/^https?:\/\/(?:www\.)?|\/$/g, '')}.`, source: 'my contact page', to: link.url, link: `Open ${link.name}`, track: 'social:' + link.name.toLowerCase() }
  if (facts.email && about(topics.contact, near.contact)) return { text: `Write to ${facts.email}, ${facts.phone ? `call ${facts.phone}, ` : ''}or use the contact form.`, source: 'my contact page', to: '/contact', link: 'Open the contact form' }
  if (open && about(topics.hired, new Set([...near.hired, ...parts(facts.openTo)]))) return open
  if (projects && about(topics.projects, near.projects)) return projects
  if (results && about(topics.results, near.results)) return results
  if (me && facts.name && about(topics.name, keys('full first last short'))) return { ...me, text: `${facts.name}, DK for short.` }
  if (about(topics.site, near.site) && !asks(/\b(?:a|an|my|our|another|any) (?:web ?)?(?:site|page)|\b(?:web)?(?:sites|pages)\b/i)) return site
  if (about(topics.help)) return { ...site, text: 'Ask about my work, my skills, a project, my resume or how to reach me.' }
  return about(topics.me, keys('software web fullstack')) || about(keys('fullstack')) ? me : undefined
}
