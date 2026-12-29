// Tiny local reference corpus. This demo compares words and quotes its source.
// It never sends a visitor's text to an inference service.
import { defaults } from './home'
export const guide = defaults.passages

/** Words that say nothing about the subject of a question. */
const small = new Set(('a about abt also am an and any anything are as at be been but by can could did do does dk doing ever for from get give got had has have he her him his how hw i id if im in into is it its ive ' +
  'just kannan know kind let like may me more much my of on or our please pls plz r say see she should show so some something tell than that the their them there they thing this to too u ur us use used uses using ' +
  'very was wat we were what when where which why will with would you your yours dhamodhara dhamodharan').split(' '))
/** "fails", "failed" and "failure" are one word here. */
export const stem = (word: string) => word.length > 4 ? word.replace(/(?:ures?|ings?|ed|s)$/, '') : word
/** ".NET", "C#" and "Node.js" stay whole, and common short names mean the long ones. */
const plain = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/n[’']t\b/g, ' not').replace(/[’'](?:s|re|m|ve|ll|d)\b/g, ' ').replace(/\b(what|where|who|how)s\b/g, '$1')
  .replace(/c#/g, 'csharp').replace(/\.net\b/g, ' dotnet').replace(/\b(node|next)[ .]?js\b|\bnode\b/g, (_, name) => (name ?? 'node') + 'js')
  .replace(/\b(react|vue|angular)[ .]?js\b/g, '$1').replace(/\bdot net\b/g, ' dotnet').replace(/\bc sharp\b/g, 'csharp')
  .replace(/\belastic search\b/g, 'elasticsearch').replace(/\b(java|type) script\b/g, '$1script').replace(/\bmongo(?: ?db)?\b/g, 'mongodb').replace(/\b(llm|api)s\b/g, '$1')
  .replace(/(^|[^.\w])js\b/g, '$1javascript').replace(/\bts\b/g, 'typescript').replace(/\bms ?sql\b/g, 'sql server')
  .replace(/\bfull[ -]?stack\b/g, 'fullstack').replace(/\b(front|back)[ -]end\b/g, '$1end')
  .replace(/\bmcp\b/g, 'model context protocol').replace(/\bk8s\b/g, 'kubernetes').replace(/\bmui\b/g, 'material ui')
/** The words that matter, by their stem. */
export function subject(text: string) {
  const found = new Map<string, string>()
  for (const word of plain(text).match(/[a-z0-9]+/g) ?? []) if (!small.has(word) && !found.has(stem(word))) found.set(stem(word), word)
  return found
}

/** A question to DK, not to the guide. */
export const personal = (text: string) => /\b(?:you|your|yours|yourself|u|ur|he|his|him|dk|dhamodhara\w*|kannan)\b/i.test(text)

/** One shared word is not an answer. All of a question must fit, or two words and most of it. */
export function retrieve(query: string, source = guide) {
  const input = subject(query), strict = personal(query)
  const matches = source.map((item, index) => {
    const words = subject([item.title, item.question, item.text].join(' '))
    const overlap = [...input].filter(([key]) => words.has(key)).map(([, word]) => word)
    const score = input.size ? overlap.length / Math.sqrt(input.size * words.size) : 0
    return { ...item, index, score, overlap }
  }).sort((a, b) => b.score - a.score || a.index - b.index)
  const fits = ({ overlap }: { overlap: string[] }) => {
    const share = overlap.length / input.size
    return share === 1 ? !strict || overlap.length > 1 : !strict && share >= .6 && overlap.length > 1
  }
  return { words: [...input.values()], matches, best: input.size ? matches.find(fits) ?? null : null }
}
