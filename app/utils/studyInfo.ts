type Study = { category: string; context: string; steps?: string[] }

const studies: Record<string, Study> = {
  'azure-devops-mcp-server': { category: 'Applied AI', context: 'Professional work', steps: ['Assistant', 'MCP server', 'DevOps API'] },
  'rag-knowledge-assistant': { category: 'Applied AI', context: 'Academic project', steps: ['Documents', 'Retrieval', 'Answer'] },
  'java-ee-to-spring-boot-migration': { category: 'Backend', context: 'Learning exercise', steps: ['React', 'Spring Boot', 'SQL'] },
  'ar-vr-foundation-website': { category: 'Web', context: 'Education website' },
  'multi-vendor-ecommerce': { category: 'Web', context: 'E-commerce' },
}

export function studyInfo(slug: string, projectType: string): Study {
  return Object.hasOwn(studies, slug) ? studies[slug]! : { category: projectType || 'Other', context: projectType || 'Project' }
}
