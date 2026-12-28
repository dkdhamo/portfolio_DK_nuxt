import type { Scenery, View } from '~/world/viewer'

type Options = {
  canvas: Ref<HTMLCanvasElement | undefined>
  tags?: Ref<HTMLElement | undefined>
  make: (scenes: typeof import('~/world/scenery')) => Scenery
  /** Called with the number of the part the visitor picked. */
  pick?: (part: number) => void
}

/** One small 3D scene: starts near the screen, turns when dragged, reports picks. Use inside a page that provides the 3D switch. */
export function useView({ canvas, tags, make, pick }: Options) {
  const control = inject(switch3DKey)!
  const ready = ref(false)
  let view: View | undefined
  let watcher: IntersectionObserver | undefined
  let gone = false, near = false

  async function start() {
    const idle = () => !gone && !view && near && control.wanted.value
    if (!idle()) return
    try {
      const [{ createView }, scenes] = await Promise.all([import('~/world/viewer'), import('~/world/scenery')])
      await sceneTurn()
      if (!idle()) return
      view = createView({
        canvas: canvas.value!, tags: tags?.value, scenery: make(scenes),
        reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, force: control.force.value,
        failed: control.fail,
        // Until then the still picture stays, so nothing blinks.
        shown: () => { ready.value = true },
      })
    } catch { control.fail() }
  }
  function stop() { view?.dispose(); view = undefined; ready.value = false }

  let held: { start: number; last: number; moved: boolean } | undefined
  const events = {
    pointerdown(e: PointerEvent) { if (view && e.isPrimary && !e.button) held = { start: e.clientX, last: e.clientX, moved: false } },
    pointermove(e: PointerEvent) {
      if (!view) return
      if (held && e.buttons) {
        if (Math.abs(e.clientX - held.start) > 6) held.moved = true
        if (held.moved) view.drag((e.clientX - held.last) * .009)
        held.last = e.clientX
      }
      if (e.pointerType !== 'mouse') return
      view.point(e.clientX, e.clientY)
      if (pick) canvas.value!.style.cursor = view.part(e.clientX, e.clientY) >= 0 ? 'pointer' : 'grab'
    },
    pointerleave() { view?.leave() },
  }
  /** Bind with `@click.capture`: turning a model must not open the link it sits in. */
  function click(e: MouseEvent) {
    if (held?.moved) { e.preventDefault(); e.stopPropagation() }
    else if (pick && view) {
      const part = view.part(e.clientX, e.clientY)
      if (part >= 0) pick(part)
    }
    held = undefined
  }

  watch(control.wanted, wanted => { if (wanted) start(); else stop() })
  // The admin preview can change the colours while the page is open.
  const { theme } = useSiteLayout()
  watch(() => JSON.stringify(theme.value), () => { if (view) { stop(); start() } }, { flush: 'post' })
  onMounted(() => {
    watcher = new IntersectionObserver(entries => { near = entries.at(-1)!.isIntersecting; if (near) start() }, { rootMargin: '200px' })
    watcher.observe(canvas.value!)
  })
  onBeforeUnmount(() => { gone = true; watcher?.disconnect(); stop() })
  return { ready, events, click, wake: () => view?.wake() }
}
