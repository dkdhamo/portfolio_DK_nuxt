export const bundledResume = '/assets/resume/Dhamodhara_Kannan_Resume.pdf'
/** Earlier names of the bundled file. They still work: the site sends them to the current resume. */
export const formerResumes = ['DK_resume.pdf', 'DK_resume_fullstack.pdf', 'DK_resume_new_temp.pdf'].map(name => '/assets/resume/' + name)

export function resumeUrl(raw: unknown): string {
  const value = typeof raw === 'string' ? raw.trim() : ''
  if (formerResumes.includes(value)) return bundledResume
  if (/^\/(?![\\/])/.test(value) && !/[\u0000-\u001f\\]/.test(value)) return value
  if (/^https?:\/\//i.test(value) && URL.canParse(value)) return value
  return bundledResume
}
