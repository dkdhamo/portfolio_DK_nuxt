// The keys are stable slot names. Published data cannot inject markup or component names.
export const groups = {
  homepage: ['intro','search','workers','tests','ai','projects','scenes','background','connect'],
  hero: ['portrait','introduction'],
  actions: ['projects','contact'],
  background: ['experience','expertise'],
  about: ['profile','skills','timeline'],
  profile: ['bio','highlights'],
  timeline: ['work','education'],
  portfolio: ['intro','filters','projects'],
  card: ['artwork','description'],
  details: ['summary','path','technology'],
  study: ['diagram','story','gallery','next'],
  story: ['challenge','approach','outcome','example'],
  contact: ['channels','form'],
  fields: ['name','email','subject','message'],
  navigation: ['home','about','portfolio','contact'],
  connect: ['about','linkedin','github','contact'],
  footer: ['identity','links','copyright'],
}
export type Group = keyof typeof groups
export const groupNames:Record<Group,string> = {
  homepage:'Homepage', hero:'Homepage hero', actions:'Hero buttons',
  background:'Background', about:'About page', profile:'Profile and highlights', timeline:'Work and education',
  portfolio:'Project index', card:'Project cards', details:'Project card details', study:'Case studies',
  story:'Case study narrative', contact:'Contact page', fields:'Message fields', navigation:'Main navigation', connect:'Homepage links', footer:'Footer',
}
export const fixed:Partial<Record<Group,string[]>> = {
  homepage:['intro'], hero:['introduction'], portfolio:['projects'], card:['description'],
  navigation:groups.navigation, fields:['name','email','message'], study:['story'], story:['approach'],
}
export const textDefaults = {
  ask:'Ask a question and send it through my work', launch:'Send it', projects:'See my projects', contact:'Contact me',
  work:'Projects', reply:'Your request made it. Now send one to me.',
  replyNote:'I’m open to full-stack engineering roles and interesting build problems.',
  expertise:'What I work with', experience:'Where I have worked',
  about:'More about me', highlights:'Selected impact', skills:'What I work with',
  portfolioIntro:'I build tools for developers and applications for the web. Follow a build request, a document search or a checkout from input to result.',
  challenge:'The challenge', approach:'My approach', outcome:'Outcome', lessons:'What I learned',
  talk:'Let’s talk', note:'I’m open to full-stack engineering roles and interesting build problems: APIs, front ends or AI tooling. Send a note and I’ll reply within a couple of days.',
  name:'Your name', email:'Your email', subject:'Subject (optional)', message:'Your message',
  send:'Send message', identity:'Dhamodhara Kannan', alias:'— DK — dkthecoder.online', copyright:'Dhamodhara Kannan. All rights reserved.',
}
/** Earlier defaults. A saved text that was never edited takes the new wording. */
export const formerText:Partial<typeof textDefaults> = {
  ask:'Send a request through my work',
  replyNote:"I'm open to full-stack engineering roles and interesting build problems.",
  talk:"Let's talk", note:"I'm open to full-stack engineering roles and interesting build problems — APIs, front ends, or AI tooling. Send a note and I'll reply within a couple of days.",
  name:'Your Name', email:'Your Email', message:'Your Message', send:'Send Message',
}
export type Placement = { order:string[]; hidden:string[] }
export type Layout = { blocks:Record<Group,Placement>; copy:Record<keyof typeof textDefaults,string> }
export const groupKeys = Object.keys(groups) as Group[]
export const copyKeys = Object.keys(textDefaults) as (keyof typeof textDefaults)[]
export function initialLayout(home?:{sections?:string[];hidden?:string[]}):Layout {
  const blocks = {} as Layout['blocks']
  for (const k of groupKeys) blocks[k]={order:[...groups[k]],hidden:[]}
  if (home?.sections) {
    // Revisions from before the journey homepage had three movable sections.
    const legacy:Record<string,string[]> = {Impact:['search','workers','tests'],'Applied AI':['ai'],Background:['projects','scenes','background']}
    blocks.homepage.order = ['intro', ...home.sections.flatMap(k=>legacy[k] ?? []), 'connect']
    blocks.homepage.hidden = (home.hidden ?? []).flatMap(k=>legacy[k] ?? []).filter(k=>k!=='projects' && k!=='scenes')
  }
  return {blocks,copy:{...textDefaults}}
}
/** Brings a saved layout up to the current slots and text fields, keeping every choice that still applies. */
export function normalizeLayout(saved:unknown):Layout {
  const layout = initialLayout()
  const old = saved as Partial<Layout> | undefined
  const beforeJourney = !old?.blocks?.homepage?.order?.includes('search')
  for (const k of groupKeys) {
    const entry = old?.blocks?.[k]
    // The old default order of this section was never a choice, and jobs now lead it.
    if (k==='background' && beforeJourney && entry?.order?.join()==='expertise,experience' && !entry.hidden?.length) continue
    if (!Array.isArray(entry?.order) || !Array.isArray(entry?.hidden)) continue
    const keys = groups[k]
    const order = [...new Set(entry.order)].filter(key=>keys.includes(key))
    // New slots go next to their default neighbour instead of the end of the page.
    keys.forEach((key,i)=>{ if (!order.includes(key)) order.splice(i ? order.indexOf(keys[i-1]!)+1 : 0,0,key) })
    const hidden = [...new Set(entry.hidden)].filter(key=>keys.includes(key) && !fixed[k]?.includes(key))
    layout.blocks[k] = {order, hidden: hidden.length < keys.length ? hidden : []}
  }
  for (const k of copyKeys) if (typeof old?.copy?.[k] === 'string' && old.copy[k] !== formerText[k]) layout.copy[k] = old.copy[k]
  return layout
}
export function validLayout(value:Layout, incomplete=false) {
  if (!value || !value.blocks || !value.copy || Object.keys(value).length !== 2 ||
      Object.keys(value.blocks).length !== groupKeys.length || Object.keys(value.copy).length !== copyKeys.length) return false
  return copyKeys.every(k=>{
    const v = value.copy[k]
    return typeof v === 'string' && (incomplete || !!v.trim()) && v.length <= (textDefaults[k].length > 90 ? 500 : 90)
  }) && groupKeys.every(k=>{
    const entry = value.blocks[k]
    const keys = groups[k]
    return !!entry && Object.keys(entry).length === 2 && [entry.order,entry.hidden].every(list=>
      Array.isArray(list) && list.length === new Set(list).size && list.every(key=>keys.includes(key))) &&
      entry.order.length === keys.length && entry.hidden.length < keys.length &&
      !entry.hidden.some(key=>fixed[k]?.includes(key))
  })
}
export function visible(layout:Layout, group:Group) {
  const {order,hidden}=layout.blocks[group]
  return order.filter(key=>!hidden.includes(key))
}
