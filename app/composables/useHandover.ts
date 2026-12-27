/**
 * Carries a question from the homepage to the contact form without putting it in the address,
 * so it does not reach the server, the history or the visitor statistics.
 */
export const useHandover = () => useState('handover', () => '')
/** The category chosen on the projects page. */
export const useWorkFilter = () => useState('work-filter', () => '')
export function handOver(question: string) {
  useHandover().value = question.trim()
  return navigateTo('/contact')
}
