export const defaultRole = 'Full-Stack Software Engineer'
export const defaultFocus = 'I build backend systems, full-stack applications and AI tools for developers.'

export function homepageIntro(info?: { title?: string; focus?: string } | null) {
  // Preserve legacy rotating titles until an editor chooses a single role.
  const title = info?.title?.trim()
  return {
    role: title && !title.includes(',') ? title : defaultRole,
    tagline: info?.focus?.trim() || defaultFocus,
  }
}

export function validIntroPatch(body: unknown): boolean {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return false
  const { title, focus } = body as Record<string, unknown>
  return (title === undefined || (typeof title === 'string' && !!title.trim() && title.length <= 100))
    && (focus === undefined || (typeof focus === 'string' && focus.length <= 180))
}
