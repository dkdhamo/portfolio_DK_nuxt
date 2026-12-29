/** The resume that comes with the site. The file is server/assets/resume.pdf. */
export const bundledResume = '/assets/resume/Dhamodhara_Kannan_Resume.pdf'
/** Earlier names of the bundled file. They still work: the site sends them to the current resume. */
export const formerResumes = ['DK_resume.pdf', 'DK_resume_fullstack.pdf', 'DK_resume_new_temp.pdf'].map(name => '/assets/resume/' + name)
/** Addresses that people guess. */
export const guessedResumes = ['/cv', '/cv.pdf', '/resume.pdf']

/** True for an address on this site that only leads to the current resume. Saved as the resume, it would lead round in a circle. */
export function leadsBack(raw: unknown): boolean {
  const path = String(raw ?? '').trim().replace(/^https?:\/\/(?:(?:www\.)?dkthecoder\.online|[\w-]+\.vercel\.app)(?=\/)/i, '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase()
  return ['/resume', ...guessedResumes, ...formerResumes].some(address => address.toLowerCase() === path)
}

export function resumeUrl(raw: unknown): string {
  const value = typeof raw === 'string' ? raw.trim() : ''
  if (leadsBack(value)) return bundledResume
  if (/^\/(?![\\/])/.test(value) && !/[\u0000-\u001f\\]/.test(value)) return value
  // Not URL.canParse: this runs in the header of every page, and Safari before 17 and Chrome before 120 do not know it.
  try { if (/^https?:\/\//i.test(value) && new URL(value)) return value } catch { /* No address. */ }
  return bundledResume
}
