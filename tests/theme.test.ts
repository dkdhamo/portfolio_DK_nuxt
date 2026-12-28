import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { contrast, defaultTheme, themePresets } from '../shared/site'
import { failure, modelTones, skies, themeVars } from '../app/utils/skies'

test('the default theme keeps every stop colour, and other themes stay readable', () => {
  const original = themeVars(defaultTheme)
  for (const [name, sky] of Object.entries(skies)) assert.equal(original['--sky-' + name], sky)
  for (const [preset, theme] of Object.entries(themePresets)) {
    const colours = themeVars(theme)
    for (const name of Object.keys(skies)) {
      const sky = colours['--sky-' + name]!
      assert.match(sky, /^#[0-9a-f]{6}$/)
      assert.ok(contrast('#fbf9f5', sky) >= 7, `${preset}: text on ${name}`)
      assert.ok(contrast(theme.accent, sky) >= 4.5, `${preset}: accent on ${name}`)
    }
  }
})
test('all mixed colours are plain values, which older browsers understand too', () => {
  const colours = themeVars({ accent: '#5fe0b0', background: '#141414' })
  assert.deepEqual(['--brand-light', '--brand-soft', '--brand-deep', '--brand-faint', '--rule', '--raised', '--shade-rgb'].map(name => colours[name]),
    ['#82e7c1', '#b2f0d9', '#4aaf89', '#5fe0b01f', '#454545', '#202020', '16 16 16'])
  assert.equal(colours['--brand-line'], 'transparent')
  assert.equal(themeVars({ accent: '#ffffff', background: '#000000' })['--brand-line'], '#14201e', 'a white button on a light box gets an edge')
  const files = (readdirSync('app', { recursive: true }) as string[]).filter(name => /\.(vue|css)$/.test(name))
  for (const name of files) assert.doesNotMatch(readFileSync(join('app', name), 'utf8'), /color-mix\(/, name)
})
test('a failure never looks like the accent', () => {
  assert.equal(failure('#ff914e'), '#ff5f8f')
  assert.notEqual(failure('#ff9bc2'), '#ff5f8f')
})
test('every still picture holds the scene and, below it, the mark for the accent colour', async () => {
  const stops = ['intro', 'search', 'workers', 'tests', 'ai', 'projects', 'background', 'connect']
  const shapes: Record<string, number> = {
    ...Object.fromEntries([...Object.keys(modelTones).map(name => 'model-' + name), 'scene-mail', 'scene-lost'].map(name => [name, 4 / 3])), 'scene-pile': 8 / 7,
    ...Object.fromEntries(stops.map(name => [name, 900 / 776])), ...Object.fromEntries([...stops, 'scene-mail'].map(name => [name + '-phone', 1.5])),
  }
  for (const [name, shape] of Object.entries(shapes)) {
    const { width, height } = await sharp(`public/img/stills/${name}.webp`).metadata()
    assert.ok(Math.abs(width! / (height! / 2) - shape) < .01, `${name}: ${width} x ${height}`)
  }
})
test('no page fixes the original accent colour', () => {
  const files = (readdirSync('app', { recursive: true }) as string[]).filter(name => /\.(vue|css)$/.test(name) && !/admin/.test(name))
  for (const name of files) {
    const found = readFileSync(join('app', name), 'utf8').match(/(?<!var\(--brand, )#(ff914e|ff8a45|ffc9a6|ffc29a|ffb68c|b86c40)/i)
    assert.equal(found?.[0], undefined, name)
  }
})
