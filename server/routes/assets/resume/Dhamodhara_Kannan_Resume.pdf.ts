import { bundledResume } from '../../../../shared/resume'

/** The resume that comes with the site. */
export default defineEventHandler(async event => {
  const current = await currentResume(event), used = current.endsWith(bundledResume)
  return used || await signedIn(event) ? sendPdf(event, await includedResume(), used) : leadToResume(event, current)
})
