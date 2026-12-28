/** Moves the page just far enough to show what a press has changed. On a phone that can lie below the screen. */
export async function reveal(part?: Element | null) {
  await nextTick()
  part?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}
/** Closes the keyboard of a phone. It would cover the result. */
export function closeKeyboard() {
  if (matchMedia('(pointer: coarse)').matches && document.activeElement instanceof HTMLElement) document.activeElement.blur()
}
