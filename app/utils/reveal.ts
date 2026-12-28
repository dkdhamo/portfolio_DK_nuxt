/** Moves the page just far enough to show what a press has changed. On a phone that can lie below the screen. Where `core` does not fit with the lines above it, it comes first. */
export async function reveal(part?: Element | null, core?: Element | null) {
  await nextTick()
  if (part && core) {
    const top = parseFloat(getComputedStyle(part).scrollMarginTop), bottom = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) || 0
    if (core.getBoundingClientRect().bottom - part.getBoundingClientRect().top > innerHeight - top - bottom) part = core
  }
  part?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}
/** Closes the keyboard of a phone. It would cover the result. */
export function closeKeyboard() {
  if (matchMedia('(pointer: coarse)').matches && document.activeElement instanceof HTMLElement) document.activeElement.blur()
}
