import { projects } from '../../../database/schema'

export default defineEventHandler(async event => {
  await requireAdmin(event)
  await saveOrder(projects as unknown as Parameters<typeof saveOrder>[0], entryIds(await readBody(event)))
  return { success: true }
})
