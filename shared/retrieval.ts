// Tiny local reference corpus. This demo uses binary word vectors and
// extractive answers. It never sends a visitor's text to an inference service.
export const guide = [
  { title: 'Rollback', question: 'How do I undo a release?', text: 'To undo a release, redeploy the last stable version.' },
  { title: 'Build status', question: 'Where can I check a build?', text: 'Check the build status in the pipeline run summary.' },
  { title: 'Test failures', question: 'Why did a test fail?', text: 'When a test fails, compare its expected and actual results in the test log.' },
] as const

const ignore = new Set('a an the its how do i where can why did to when and in'.split(' '))
function terms(text: string) {
  return new Set((text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(word => !ignore.has(word)))
}

const passages = guide.map((item, index) => ({ item, index, words: terms(item.title + ' ' + item.text) }))

export function retrieve(query: string) {
  const input = terms(query)
  const matches = passages.map(({item, index, words}) => {
    const overlap = [...input].filter(word => words.has(word))
    const score = input.size ? overlap.length / Math.sqrt(input.size * words.size) : 0
    return { ...item, index, score, overlap }
  }).sort((a, b) => b.score - a.score || a.index - b.index)
  return { words: [...input], matches, best: matches[0]?.score ? matches[0] : null }
}
