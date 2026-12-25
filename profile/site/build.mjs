import { readFile, writeFile, mkdir } from 'node:fs/promises'
import sharp from 'sharp'
import { lit } from '../pixels.mjs'

const file = (path) => new URL(path, import.meta.url)
const read = (path) => readFile(file(path), 'utf8')
const config = JSON.parse(await read('../config.json'))
const avatar = await sharp(await readFile(file('../' + config.photo)))
  .resize(216, 216)
  .png()
  .toBuffer()
const font = await readFile(
  file('../../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2'),
)
const title = [...config.name.toUpperCase()]
  .map((letter, i) => {
    let path = ''
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 5; x++) if (lit(letter, x, y)) path += 'M' + (i * 6 + x) + ' ' + y + 'h1v1h-1z'
    return '<path d="' + path + '"/>'
  })
  .join('')
const assets = {
  CSS: await read('style.css'),
  FONT: font.toString('base64'),
  AVATAR: avatar.toString('base64'),
  TITLE: title,
  NAME: config.name,
  USER: config.username,
  ROLE: config.role,
  LOCATION: config.location,
  GSAP: await read('../../node_modules/gsap/dist/gsap.min.js'),
  SCRIPT: (await read('scene.js')) + '\n' + (await read('game.js')),
  COUNT: String(config.projects.length).padStart(2, '0'),
  WORK: config.projects
    .map(
      (p, i) =>
        `<a class="project" href="${p.url}"><canvas width="32" height="32" aria-hidden="true"></canvas><div><h3>${p.name}</h3><p>${p.description}</p></div><small>${[p.language, ...p.tags].join(' / ')}</small><b>↗</b></a>`,
    )
    .join(''),
  STACK: config.stack.map((t) => '<span>' + t + '</span>').join(''),
  SOCIAL: config.links.Facebook,
  LICENSE: await read('../JetBrains-Mono-LICENSE.txt'),
}
const html = (await read('page.html')).replace(/@@(\w+)@@/g, (_, key) => assets[key])
await mkdir(file('../../docs/'), { recursive: true })
await writeFile(file('../../docs/index.html'), html)
