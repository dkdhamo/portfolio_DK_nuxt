/** The largest file the server takes, and the longest side it keeps. See server/api/admin/media.post.ts. */
const limit = 2097152, side = 1600

/** Makes a photo or a screenshot fit for the upload. The server would scale it down anyway, but it cannot receive files this large. */
export async function shrinkPicture(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file)
  if (file.size <= limit && picture.width * picture.height <= 16e6) { picture.close(); return file }
  const scale = Math.min(1, side / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(picture.width * scale))
  canvas.height = Math.max(1, Math.round(picture.height * scale))
  const pen = canvas.getContext('2d')!
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  const write = (type: string) => new Promise<Blob | null>(done => canvas.toBlob(done, type, .94))
  // Safari cannot write WebP and gives a PNG, which can be too large.
  let small = await write('image/webp')
  if (!small || small.size > limit) {
    // A JPEG has no transparent parts. White looks better there than black.
    pen.globalCompositeOperation = 'destination-over'
    pen.fillStyle = '#fff'
    pen.fillRect(0, 0, canvas.width, canvas.height)
    small = await write('image/jpeg')
  }
  if (!small) throw new Error('This picture cannot be made smaller')
  return small
}
