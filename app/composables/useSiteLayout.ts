import { initialLayout, visible, type Layout, type Group } from '#shared/layout'

export const siteLayoutKey: InjectionKey<ComputedRef<Layout>> = Symbol('portfolio-layout')
export function useSiteLayout() {
  const layout = inject(siteLayoutKey, () => computed(() => initialLayout()), true)
  const blocks = (group: Group) => visible(layout.value,group)
  return { blocks, copy:computed(()=>layout.value.copy) }
}
