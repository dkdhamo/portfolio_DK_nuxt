// Tiny local reference corpus. This demo uses binary word vectors and
// extractive answers. It never sends a visitor's text to an inference service.
import { defaults } from './home'
export const guide = defaults.passages

const ignore = new Set('a an the its how do i where can why did to when and in'.split(' '))
function terms(text: string) {
  return new Set((text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(word => !ignore.has(word)))
}

export function retrieve(query: string, source = guide) {
  const passages = source.map((item, index) => ({ item, index, words: terms(item.title + ' ' + item.text) }))
  const input = terms(query)
  const matches = passages.map(({item, index, words}) => {
    const overlap = [...input].filter(word => words.has(word))
    const score = input.size ? overlap.length / Math.sqrt(input.size * words.size) : 0
    return { ...item, index, score, overlap }
  }).sort((a, b) => b.score - a.score || a.index - b.index)
  return { words: [...input], matches, best: matches[0]?.score ? matches[0] : null }
}
