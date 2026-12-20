export const bundledResume = '/assets/resume/DK_resume_fullstack.pdf'

export function resumeUrl(raw: unknown): string {
  const value = typeof raw === 'string' ? raw.trim() : ''
  if (value === '/assets/resume/DK_resume_new_temp.pdf') return bundledResume
  if (/^\/(?![\\/])/.test(value) && !/[\u0000-\u001f\\]/.test(value)) return value
  if (/^https?:\/\//i.test(value) && URL.canParse(value)) return value
  return bundledResume
}
