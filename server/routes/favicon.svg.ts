import { markTile } from '../../shared/mark'

export default defineEventHandler(async event => sendBrand(event, 'image/svg+xml', markTile(await publishedTheme(event), 512)))
