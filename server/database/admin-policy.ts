export function allowedAdmin(login: string, owner: unknown, local: boolean) {
  return (local && login === 'local-dev') || (!!owner && login === owner)
}

/** True when a request names the site it was sent to as the site it comes from. */
export function sameHost(origin?: string, host?: string) {
  try { return !!origin && !!host && new URL(origin).host === host } catch { return false }
}

export function validWrite(method: string, host?: string, origin?: string, site?: string, type?: string) {
  if (!sameHost(origin, host) || (site && site !== 'same-origin')) return false
  if (method !== 'DELETE' && !/^application\/json(?:;|$)/i.test(type ?? '')) return false
  const url = new URL(origin!)
  return url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname))
}
