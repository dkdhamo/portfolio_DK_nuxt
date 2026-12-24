import sharp from 'sharp'
import { useDb } from '../../database/client'
import { media } from '../../database/schema'
import { bounded } from '../../../shared/publishing'

export default defineEventHandler(async event => {
  await requireAdmin(event)
  const input = await readJson(event, 3_000_000) as { caption?: unknown; data?: unknown } | null
  if (!input || !bounded(input.caption,160,true) || !bounded(input.data,2800000,true)) throw createError({statusCode:400})
  const file = Buffer.from(input.data,'base64')
  if (file.length > 2097152) throw createError({statusCode:413})
  const normalized = await normalizeImage(file).catch(() => {
    throw createError({statusCode:400,statusMessage:'Choose a single JPEG, PNG or WebP up to 16 megapixels'})
  })
  const [record] = await useDb().insert(media).values({
    caption: input.caption.trim(), bytes:normalized.data, width:normalized.info.width,
    height:normalized.info.height, created:Date.now(),
  }).returning({id:media.id})
  return record
})

async function normalizeImage(bytes: Buffer) {
  const image = sharp(bytes,{limitInputPixels:16000000, failOn:'error'})
  const meta = await image.metadata()
  if (!['jpeg','png','webp'].includes(meta.format ?? '') || (meta.pages ?? 1) !== 1) throw Error()
  return image.rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true})
    .webp({quality:84}).toBuffer({resolveWithObject:true})
}
