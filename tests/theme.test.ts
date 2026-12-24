import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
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
test('a failure never looks like the accent', () => {
  assert.equal(failure('#ff914e'), '#ff5f8f')
  assert.notEqual(failure('#ff9bc2'), '#ff5f8f')
})
test('every still picture has a mark for the accent colour', () => {
  const names = [...Object.keys(modelTones).map(name => 'model-' + name), 'intro', 'search', 'workers', 'tests', 'ai', 'projects', 'background', 'connect', 'scene-pile', 'scene-mail', 'scene-lost']
  for (const name of names) for (const part of ['', '-tint']) assert.ok(existsSync(`public/img/scenes/${name}${part}.webp`), name + part)
})
test('no page fixes the original accent colour', () => {
  const files = (readdirSync('app', { recursive: true }) as string[]).filter(name => /\.(vue|css)$/.test(name) && !/admin/.test(name))
  for (const name of files) {
    const found = readFileSync(join('app', name), 'utf8').match(/(?<!var\(--brand, )#(ff914e|ff8a45|ffc9a6|ffc29a|ffb68c|b86c40)/i)
    assert.equal(found?.[0], undefined, name)
  }
})
