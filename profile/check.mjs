import { readdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { SaxesParser } from 'saxes'
import { percentages, streaks } from './metrics.mjs'

const file = (path) => new URL(path, import.meta.url)
const html = await readFile(file('../README.md'), 'utf8')
const files = (await readdir(file('cards/'))).filter((f) => f.endsWith('.svg'))
for (const name of files) {
  const svg = await readFile(file('cards/' + name), 'utf8')
  const parser = new SaxesParser({ xmlns: true })
  parser.on('opentag', (node) => {
    assert.equal(node.uri, 'http://www.w3.org/2000/svg', name)
    assert(!['script', 'foreignObject', 'image', 'a', 'animate'].includes(node.local), name)
  })
  parser.write(svg).close()
  assert.match(svg, /^<svg /)
  if (svg.includes('<text ')) assert.match(svg, /data:font\/woff2;base64,/)
  assert.match(svg, /prefers-reduced-motion:no-preference/)
  assert.doesNotMatch(svg, /NaN|undefined|Infinity|:hover|@import|url\((?!data:|#(?:sky|frame)\))/, name)
  assert(html.includes('profile/cards/' + name), name)
}
const images = [
  ...html.matchAll(/<img src="profile\/cards\/(.+?)-light.svg" width="(100|49|23)%" alt="[^"]+">/g),
]
assert(images.length > 0)
assert.equal(files.length, images.length * 2)
for (const [, id] of images)
  for (const theme of ['light', 'dark']) assert(files.includes(id + '-' + theme + '.svg'))
assert.equal(
  percentages({ a: 1, b: 1, c: 1 }).reduce((sum, p) => sum + p.count, 0),
  100,
)
const runs = streaks({
  weeks: [{ contributionDays: [1, 1, 0, 1, 0].map((contributionCount) => ({ contributionCount })) }],
})
assert.equal(runs.longest.length, 2)
assert.equal(runs.current.length, 1)
console.log(`Validated ${files.length} SVGs, README references and metric checks.`)
