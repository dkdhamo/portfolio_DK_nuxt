import { visible, type Group } from '#shared/layout'
import { defaultHome, type Homepage } from '#shared/home'
import type { SeoPage } from '#shared/site'

/** The published site content, shared by the layout with everything inside it. */
export const siteContentKey: InjectionKey<ComputedRef<Homepage>> = Symbol('site-content')
export function useSiteLayout() {
  const site = inject(siteContentKey, () => computed(() => defaultHome()), true)
  const blocks = (group: Group) => visible(site.value.layout, group)
  /** Page title and description from the Site editor, or the given defaults. */
  function seo(page: SeoPage, title: string, description: () => string) {
    return {
      seoTitle: computed(() => site.value.pages[page].title.trim() || title),
      seoDescription: computed(() => site.value.pages[page].description.trim() || metaDescription(description())),
    }
  }
  /** The picture for shared links. One from the Site editor counts for every page. */
  const share = (card: string) => absoluteUrl(site.value.seo?.image || card)
  return { blocks, share, copy: computed(() => site.value.layout.copy), links: computed(() => site.value.links), theme: computed(() => site.value.theme), seo }
}
