import { closeDb } from '../database/client'

/** The development server stops its worker after every change. A query that runs at that moment would crash the server. */
export default defineNitroPlugin(app => {
  app.hooks.hook('close', closeDb)
})
