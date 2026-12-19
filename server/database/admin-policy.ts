export function allowedAdmin(login: string, owner: unknown, local: boolean) {
  return (local && login === 'local-dev') || (!!owner && login === owner)
}

export function validWrite(method: string, host?: string, origin?: string, site?: string, type?: string) {
  if (!host || !origin || (site && site !== 'same-origin')) return false
  if (method !== 'DELETE' && !/^application\/json(?:;|$)/i.test(type ?? '')) return false
  try {
    const url = new URL(origin)
    return url.host === host && (url.protocol === 'https:' ||
      (url.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname)))
  } catch { return false }
}
