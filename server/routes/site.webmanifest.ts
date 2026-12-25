export default defineEventHandler(async event => {
  const { background } = await publishedTheme()
  return sendBrand(event, 'application/manifest+json', JSON.stringify({
    name: 'Dhamodhara Kannan (DK)',
    short_name: 'DK',
    description: 'Portfolio and case studies of Dhamodhara Kannan (DK), full-stack software engineer.',
    start_url: '/',
    display: 'standalone',
    background_color: background,
    theme_color: background,
    icons: [192, 512].map(size => ({ src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png', purpose: 'any' })),
  }))
})
