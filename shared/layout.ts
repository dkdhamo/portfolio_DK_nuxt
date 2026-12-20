// The keys are stable slot names. Published data cannot inject markup or component names.
export const groups = {
  homepage: ['intro','impact','ai','background','connect'],
  hero: ['portrait','introduction'],
  actions: ['projects','contact'],
  ai: ['stories','retrieval'],
  background: ['expertise','experience'],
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
  footer: ['identity','copyright'],
}
export type Group = keyof typeof groups
export const groupNames:Record<Group,string> = {
  homepage:'Homepage', hero:'Homepage hero', actions:'Hero buttons', ai:'Applied AI',
  background:'Background', about:'About page', profile:'Profile and highlights', timeline:'Work and education',
  portfolio:'Project index', card:'Project cards', details:'Project card details', study:'Case studies',
  story:'Case study narrative', contact:'Contact page', fields:'Message fields', navigation:'Main navigation', connect:'Homepage links', footer:'Footer',
}
export const fixed:Partial<Record<Group,string[]>> = {
  homepage:['intro'], hero:['introduction'], portfolio:['projects'], card:['description'],
  navigation:groups.navigation, fields:['name','email','message'], study:['story'], story:['approach'],
}
export const textDefaults = {
  tour:'3D project tour', search:'Try 3D search', projects:'Explore My Work', contact:'Get in Touch',
  impact:'Engineering Impact', ai:'Applied AI', aiIntro:'I use MCP to give an assistant access to developer tools. In my academic work, I used retrieval to ground answers in documents.',
  retrieval:'How retrieval works', expertise:'Technical Expertise', experience:'Experience & Education',
  about:'More about me', highlights:'Selected impact', skills:'What I work with',
  portfolioIntro:'I build tools for developers and applications for the web. Follow a build request, a document search or a checkout from input to result.',
  challenge:'The challenge', approach:'My approach', outcome:'Outcome', lessons:'What I learned',
  talk:"Let's talk", note:"I'm open to full-stack engineering roles and interesting build problems — APIs, front ends, or AI tooling. Send a note and I'll reply within a couple of days.",
  name:'Your Name', email:'Your Email', subject:'Subject (optional)', message:'Your Message',
  send:'Send Message', identity:'Dhamodhara Kannan', alias:'— DK — dkthecoder.online', copyright:'Dhamodhara Kannan. All rights reserved.',
}
export type Placement = { order:string[]; hidden:string[] }
export type Layout = { blocks:Record<Group,Placement>; copy:Record<keyof typeof textDefaults,string> }
export const groupKeys = Object.keys(groups) as Group[]
export const copyKeys = Object.keys(textDefaults) as (keyof typeof textDefaults)[]
export function initialLayout(home?:{sections:string[];hidden:string[]}):Layout {
  const blocks = {} as Layout['blocks']
  for (const k of groupKeys) blocks[k]={order:[...groups[k]],hidden:[]}
  if (home) {
    const legacy:Record<string,string> = {Impact:'impact','Applied AI':'ai',Background:'background'}
    blocks.homepage.order = ['intro', ...home.sections.map(k=>legacy[k]!), 'connect']
    blocks.homepage.hidden = home.hidden.map(k=>legacy[k]!)
  }
  return {blocks,copy:{...textDefaults}}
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
