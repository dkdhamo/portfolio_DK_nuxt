import { desc } from 'drizzle-orm'
import { useDb } from '../../database/client'
import { media } from '../../database/schema'

export default defineEventHandler(async event => {
  await requireAdmin(event)
  return useDb().select({id:media.id,caption:media.caption,width:media.width,height:media.height,created:media.created})
    .from(media).orderBy(desc(media.id))
})
