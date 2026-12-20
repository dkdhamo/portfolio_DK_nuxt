import { useDb } from '../database/client'
import { activity } from '../database/schema'

export default defineNitroPlugin(app => {
  app.hooks.hook('afterResponse', async event => {
    const actor = event.context.studioActor
    if (!actor || getResponseStatus(event) >= 400 || ['GET','HEAD'].includes(event.method)) return
    try {
      await useDb().insert(activity).values({
        actor, action: event.method, target: getRequestURL(event).pathname.slice(0,180), created: Date.now(),
      })
    } catch { console.warn('Studio activity log unavailable') }
  })
})
