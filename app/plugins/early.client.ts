/**
 * What a visitor did before this code arrived still counts: the last button pressed, noted by the default layout, and moved sliders.
 * Typed text has its own way, see useEarlyText.
 */
export default defineNuxtPlugin(nuxtApp => {
  const page = window as { acted?: number; pressed?: HTMLElement | null }
  // Vue puts sliders back to their start.
  const moved = [...document.querySelectorAll<HTMLInputElement>('input[type=range]')]
    .filter(slider => slider.value !== slider.defaultValue).map(slider => ({ slider, value: slider.value }))
  nuxtApp.hooks.hookOnce('app:suspense:resolve', () => {
    setTimeout(() => {
      for (const { slider, value } of moved) {
        slider.value = value
        slider.dispatchEvent(new Event('input', { bubbles: true }))
      }
      page.acted = 0
      const { pressed } = page, place = pressed?.getBoundingClientRect()
      pressed?.classList.remove('waiting')
      // Whoever has gone on to another part of the page does not wait for the answer any more.
      if (pressed && place && place.bottom > 0 && place.top < innerHeight) pressed.click()
    })
  })
})
