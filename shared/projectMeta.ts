export const modelNames = {
  toolhub: 'Tool hub', library: 'Document library', migration: 'Migration, old to new',
  headset: 'VR headset', storefront: 'Shop with several sellers', stack: 'Service stack',
}
export type ProjectModel = keyof typeof modelNames
export type ProjectMeta = { category: string; context: string; model: ProjectModel }

const known: Record<string, ProjectMeta> = {
  'azure-devops-mcp-server': { category: 'Applied AI', context: 'Professional work', model: 'toolhub' },
  'rag-knowledge-assistant': { category: 'Applied AI', context: 'Academic and personal project', model: 'library' },
  'java-ee-to-spring-boot-migration': { category: 'Backend', context: 'Learning exercise', model: 'migration' },
  'ar-vr-foundation-website': { category: 'Web', context: 'Education website', model: 'headset' },
  'multi-vendor-ecommerce': { category: 'Web', context: 'E-commerce', model: 'storefront' },
}

/** Values saved in the admin win. The rest keeps older projects working. */
export function projectMeta(slug: string, projectType: string, saved?: { category?: string; context?: string; model?: ProjectModel | '' } | null): ProjectMeta {
  const base = Object.hasOwn(known, slug) ? known[slug]!
    : { category: projectType || 'Other', context: projectType || 'Project', model: 'stack' as const }
  return {
    category: saved?.category?.trim() || base.category,
    context: saved?.context?.trim() || base.context,
    model: saved?.model && Object.hasOwn(modelNames, saved.model) ? saved.model : base.model,
  }
}
