export const modelNames = {
  toolhub: 'Tool hub', library: 'Document library', migration: 'Migration, old to new',
  headset: 'VR headset', storefront: 'Shop with several sellers', stack: 'Service stack',
  inspector: 'Test results under a lens', splitter: 'Large block cut into chunks', exam: 'Exam hall', components: 'Interface parts',
}
export type ProjectModel = keyof typeof modelNames
export type ProjectMeta = { category: string; context: string; model: ProjectModel }

const known: Record<string, ProjectMeta> = {
  'azure-devops-mcp-server': { category: 'Applied AI', context: 'Professional work', model: 'toolhub' },
  'rag-knowledge-assistant': { category: 'Applied AI', context: 'Academic and personal project', model: 'library' },
  'load-test-analysis-agent': { category: 'Applied AI', context: 'Professional work', model: 'inspector' },
  'document-search-and-event-workers': { category: 'Backend', context: 'Professional work', model: 'splitter' },
  'online-exam-platform': { category: 'Web', context: 'Professional work', model: 'exam' },
  'material-ui-component-library': { category: 'Web', context: 'Professional work', model: 'components' },
  'java-ee-to-spring-boot-migration': { category: 'Backend', context: 'Learning exercise', model: 'migration' },
  'ar-vr-foundation-website': { category: 'Web', context: 'Education website', model: 'headset' },
  'multi-vendor-ecommerce': { category: 'Web', context: 'E-commerce', model: 'storefront' },
}

type Named = { former?: string[] } | null | undefined
/** The name this file knows a project by. A project keeps its model, category and steps when its web address changes. */
export const originOf = (slug: string, saved?: Named) => [slug, ...(saved?.former ?? [])].find(name => Object.hasOwn(known, name)) ?? slug

/** True when `public/img/scenes` holds a still picture of this project's homepage scene. */
export const hasPicture = (slug: string, model: ProjectModel) => Object.hasOwn(known, slug) && known[slug]!.model === model

/** Values saved in the admin win. The rest keeps older projects working. */
export function projectMeta(slug: string, projectType: string, saved?: { category?: string; context?: string; model?: ProjectModel | ''; former?: string[] } | null): ProjectMeta {
  const name = originOf(slug, saved), base = Object.hasOwn(known, name) ? known[name]!
    : { category: projectType || 'Other', context: projectType || 'Project', model: 'stack' as const }
  return {
    category: saved?.category?.trim() || base.category,
    context: saved?.context?.trim() || base.context,
    model: saved?.model && Object.hasOwn(modelNames, saved.model) ? saved.model : base.model,
  }
}
