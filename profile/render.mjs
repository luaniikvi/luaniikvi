import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import * as icons from 'simple-icons'
import subsetFont from 'subset-font'
import { sampleData, streaks, percentages } from './metrics.mjs'
import { lit } from './pixels.mjs'
import { maze } from './maze.mjs'
import { scenery, harborMotion } from './harbor.mjs'

const file = (path) => new URL(path, import.meta.url)
const config = JSON.parse(await readFile(file('config.json')))
const cached = await readFile(file('data/github.json'), 'utf8')
  .then(JSON.parse)
  .catch((e) => {
    if (e.code !== 'ENOENT') throw e
  })
const sample = cached?.username !== config.username
const data = sample ? sampleData() : cached
const portraitGrid = 72
const portraitStep = 360 / portraitGrid
const portrait = await sharp(await readFile(file(config.photo)))
  .rotate()
  .resize(portraitGrid, portraitGrid, { fit: 'cover' })
  .sharpen({ sigma: 1, m1: 1.4, m2: 1.6 })
  .toColourspace('srgb')
  .ensureAlpha()
  .raw()
  .toBuffer()
await mkdir(file('cards/'), { recursive: true })

const xml = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const number = (n) => n.toLocaleString('en-US')
const fonts = new Map()
async function embed(chars) {
  if (!chars) return ''
  const key = [...new Set(chars)].sort().join('')
  if (!fonts.has(key)) {
    const base = file('../node_modules/@fontsource/jetbrains-mono/files/')
    let css = ''
    for (const range of ['latin', 'latin-ext', 'vietnamese', 'cyrillic', 'greek']) {
      if (range !== 'latin' && !/[^\u0000-\u00ff]/.test(key)) continue
      const bytes = await readFile(new URL(`jetbrains-mono-${range}-500-normal.woff2`, base))
      const subset = await subsetFont(bytes, key, { targetFormat: 'woff2' })
      css += `@font-face{font-family:JB${range};src:url(data:font/woff2;base64,${subset.toString('base64')}) format('woff2')}`
    }
    fonts.set(key, css)
  }
  return fonts.get(key)
}

const themes = {
  light: ['#FFF6E4', '#E2C8BA', '#241C45', '#625478', '#F5E5D9', '#FFC2A2', '#FD8B7B', '#E24356', '#92234F'],
  dark: ['#15132E', '#393354', '#FFF5DE', '#C3B5DE', '#252144', '#51336A', '#A74C80', '#FF6969', '#FFD65B'],
}
const motion = `
text{font-family:JBlatin,JBlatin-ext,JBvietnamese,JBcyrillic,JBgreek,monospace}
@media (prefers-reduced-motion:no-preference){
  .a{transform-box:fill-box;transform-origin:center;animation:pop 12s var(--d) both}
  .wave{animation:wave 6s ease-in-out var(--lag) infinite;transform-box:fill-box;transform-origin:center}
  @keyframes wave{0%,14%,100%{transform:none}7%{transform:translateY(-6px) scale(1.08)}}
  .cursor{animation:blink 1.4s steps(1) infinite}
  @keyframes blink{55%{opacity:0}}
  .signal{animation:signal 5s ease-in-out var(--lag) infinite}
  @keyframes signal{0%,15%,100%{opacity:1}7%{opacity:.4}}
  .arrow{animation:arrow 4s ease-in-out infinite}
  @keyframes arrow{0%,30%,100%{transform:none}15%{transform:translate(6px,-6px)}}
  .rim{animation:trace 9s linear infinite}
  @keyframes trace{to{stroke-dashoffset:-1000}}
  .flip{animation-name:flip}
  .fall{animation-name:fall}
  .line{animation-name:line;transform-origin:top}
  .hot{animation-name:hot}
  @keyframes pop{0%{opacity:0;transform:scale(.4)}2%{transform:scale(1.07)}3%,100%{opacity:1;transform:none}}
  @keyframes flip{0%{opacity:0;transform:perspective(500px) rotateY(90deg)}4%,100%{opacity:1;transform:none}}
  @keyframes fall{0%{opacity:0;transform:translateY(-38px)}3%,100%{opacity:1;transform:none}}
  @keyframes line{0%{transform:scaleY(0)}12%,100%{transform:none}}
  @keyframes hot{0%{opacity:0}2%,100%{opacity:1}3%{filter:brightness(1.8)}7%{filter:none}}
}`
const rows = []
for (const [theme, palette] of Object.entries(themes)) {
  const dark = theme === 'dark'
  const [bg, border, ink, muted, empty, low, mid, red, accent] = palette
  const levels = palette.slice(4)
  let chars = ''
  const anim = (d, type = '') => (d == null ? '' : ` class="a ${type}" style="--d:${Math.round(d)}ms"`)
  const group = (content, d, type) => `<g${anim(d, type)}>${content}</g>`
  const loop = (type, lag, content) => `<g class="${type}" style="--lag:${lag}ms">${content}</g>`
  const rect = (x, y, w, h, fill, r = 3, d, type) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${anim(d, type)}/>`
  const sq = (x, y, w, color, d, type) => rect(x, y, w, w, color, Math.min(4, w * 0.2), d, type)
  function txt(x, y, s, size = 24, color = ink, anchor = 'start', limit = Infinity) {
    chars += s
    size = Math.min(size, Math.floor(limit / (0.61 * String(s).length)))
    return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${color}">${xml(s)}</text>`
  }
  function heading(label, w = 1280, metrics = false) {
    return (
      each(4, (i) => sq(38 + (i % 2) * 14, 33 + Math.floor(i / 2) * 14, 11, levels[i + 1], i * 85)) +
      txt(81, 56, label, 30) +
      (metrics && sample ? txt(w - 36, 54, 'Sample data', 19, muted, 'end') : '')
    )
  }
  async function card(id, w, h, alt, body, url, metrics = false) {
    if (metrics && sample) alt += ' (Sample data)'
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<title>${xml(alt)}</title><style>${await embed(chars)}${motion}${id === 'header' ? harborMotion : ''}</style>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="22" fill="${bg}" stroke="${border}" stroke-width="2"/>
${body}</svg>\n`
    chars = ''
    await writeFile(file(`cards/${id}-${theme}.svg`), svg)
    return { id, alt, url, width: w === 1280 ? 100 : w === 630 ? 49 : 23 }
  }
  const row = (...items) => {
    if (!dark) rows.push(items)
  }
  const slug = (s) =>
    s
      .toLowerCase()
      .replaceAll('++', 'plusplus')
      .replace(/[^a-z0-9]/g, '')
  function logo(name, x, y, size) {
    const icon =
      icons['si' + name] ??
      Object.values(icons).find((i) => slug(i.title) === slug(name) || i.slug === slug(name))
    const fallback = {
      Java: 'M4 10h14v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM18 11h2a3 3 0 0 1 0 6h-2M9 7c-4-3 3-3 0-6M14 7c-4-3 3-3 0-6',
      Email: 'M2 4h20v16H2zM2 5l10 8L22 5',
      LinkedIn: 'M3 9v12M3 3v1M9 21V9m0 6a6 6 0 0 1 12 0v6',
    }
    const path = icon
      ? `fill="${accent}" d="${icon.path}"`
      : `stroke="${accent}" stroke-width="1.8" fill="none" d="${fallback[name] ?? 'M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18'}"`
    return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24"><path ${path}/></svg>`
  }

  const shades = ['#24172E', '#472341', '#77405B', '#B35367', '#F77E6A', '#FFB58D', '#FFE5BB']
  // Animate diagonal strips instead of creating a separate animation for each pixel.
  const strips = Array(2 * portraitGrid - 1).fill('')
  for (let i = 0; i < portraitGrid ** 2; i++) {
    const [r, g, b, a] = portrait.subarray(i * 4, i * 4 + 4)
    const tone = Math.max(0, Math.min(6, Math.floor((0.3 * r + 0.6 * g + 0.1 * b - 18) / 24)))
    const x = i % portraitGrid,
      y = Math.floor(i / portraitGrid)
    strips[x + y] += sq(
      34 + x * portraitStep, 31 + y * portraitStep, portraitStep * 0.86,
      a < 125 ? empty : shades[tone],
    )
  }
  const face = strips.map((strip, i) => group(strip, i * 7, 'hot')).join('')
  const name = config.name.normalize('NFD').replace(/\p{M}/gu, '')
  const letters = [...name].flatMap((letter) => {
    const columns = letter === 'i' ? [2] : letter === 'l' ? [1, 2, 3] : [0, 1, 2, 3, 4]
    return [...columns.map((x) => ({ letter, x })), null]
  })
  const cols = Math.max(35, letters.length + 5)
  const step = Math.min(20, Math.floor(822 / cols))
  const start = 836 - (cols * step) / 2
  const grid = each(cols * 11, (i) => {
    const x = i % cols,
      y = Math.floor(i / cols),
      left = start + x * step,
      top = 137 + (y - 5.5) * step
    const noise = Math.abs(Math.sin(i * 91 + 3) * 7654) % 1
    const base = sq(left, top, step - 2.5, noise > 0.988 ? mid : noise > 0.75 ? low : empty)
    const column = letters[x - Math.floor((cols - letters.length + 1) / 2)]
    if (!column || y < 2 || y > 8 || !lit(column.letter, column.x, y - 2)) return base
    return base + sq(left, top, step - 2.5, accent, 320 + (1150 * x) / cols, 'shine')
  })
  const { rail, bursts } = scenery(dark, rect, each)
  const harbor = `<defs><linearGradient id="sky" x2="0" y2="1">
    <stop stop-color="${dark ? '#292058' : '#88D9FF'}"/><stop offset="1" stop-color="${dark ? '#EF7794' : '#FFCC9D'}"/>
    </linearGradient><clipPath id="frame"><rect x="2" y="2" width="1276" height="534" rx="21"/></clipPath></defs>
    <g clip-path="url(#frame)">` +
    rect(2, 2, 1276, 534, 'url(#sky)', 0) +
    each(5, j => loop('lights', -j * 730, each(22, k => {
      const i = j * 22 + k
      return sq(10 + (i * 397) % 1260, 8 + (i * i * 41) % 450, i%3+2, '#FFF7CE')
    }))) + bursts +
    '<circle cx="815" cy="470" r="54" fill="#FFED9D"/>' +
    each(2, j => each(52, i => {
      const x = i * 25 + j * 10 - 12
      const h = Math.round((1 + Math.sin(i * 74 + j)) * (12 + 21 * Math.abs(x - 815)/815)) + 30 - j * 18
      return rect(x, 505-h, 27, h, j ? '#241F48' : '#724777', 0) +
        each(Math.floor(h/10), k => rect(x + 3 + k%3 * 7, 510-h+k*9, 4, 4, k%2 ? '#FFC26D' : '#8FD6FF', 0))
    })) + rail + '</g>'
  row(
    await card(
      'header',
      1280,
      538,
      [config.name, config.role, config.location, 'Open interactive profile'].join(' • '),
      harbor + rect(24,21,379,379,'#FFF3D8',6) + face +
        rect(425,26,822,222,bg,12) +
        `<g style="--flash:${dark ? '#FFFFEE' : '#EA4662'}">${grid}</g>` +
        txt(435, 307, config.role + '  /  ' + config.location, 36, dark ? '#FFF7DF' : '#211836') +
        '<g class="flight">' +
        rect(435,340,314,64,'#211836',8) + rect(435,333,314,64,'#FFD65B',8) +
        '<path fill="#211836" d="M462 350h25v25h-5v-16l-19 19-4-4 19-19h-16Z"/>' +
        txt(503,375,'Open profile',30,'#211836') + '</g>' +
        each(3, i => loop('heart', 220 * i, txt(1125 + i * 50,374,'♥',43,'#A11C4B','end'))),
      'https://' + config.username + '.github.io/' + config.username + '/',
    ),
  )

  row(
    await card(
      'cat-maze',
      1280,
      222,
      'Pixel Harbor cat collecting GitHub contributions in a maze',
      maze(data.calendar.weeks, levels, dark ? '#8268BC' : '#9378AA'),
      null,
      true,
    ),
  )

  const log = config.about
    .map(([msg, date], i) => {
      const hash = createHash('sha1').update(msg).digest('hex').slice(0, 7)
      const y = 110 + 57 * i
      return group(
        sq(42, y - 15, 18, i ? mid : red) +
          txt(86, y, hash, 23, accent) +
          (i ? '' : txt(204, y, '(HEAD -> main)', 21, accent)) +
          txt(i ? 204 : 399, y, msg, 23, ink, 'start', i ? 835 : 640) +
          txt(1240, y, date, 21, muted, 'end', 180) +
          (i ? '' : '<g class="cursor">' + rect(1080, y - 20, 10, 23, accent, 1) + '</g>'),
        i * 360,
      )
    })
    .join('')
  row(
    await card(
      'about',
      1280,
      102 + 57 * config.about.length,
      config.about.map((a) => a.join(' — ')).join('. '),
      heading('git log --graph') + rect(49, 103, 4, (config.about.length - 1) * 57, mid, 2, 0, 'line') + log,
    ),
  )

  row(
    await card(
      'stack',
      1280,
      109 + 152 * Math.ceil(config.stack.length / 8),
      'Stack: ' + config.stack.join(', '),
      heading('Stack') +
        config.stack
          .map((name, i) => {
            const x = 38 + (i % 8) * 152,
              y = 86 + Math.floor(i / 8) * 152
            return group(
              rect(x, y, 139, 139, empty, 14) +
                loop('wave', 1650 + i * 120, logo(name, x + 42, y + 22, 55)) +
                txt(x + 69.5, y + 114, name, 20, ink, 'middle', 126),
              i * 98,
              'flip',
            )
          })
          .join(''),
    ),
  )

  const stats = {
    Commits: data.commits,
    PRs: data.prs,
    Issues: data.issues,
    Stars: data.stars,
    Repos: data.repos,
  }
  const max = Math.log1p(Math.max(1, ...Object.values(stats)))
  const towers = Object.entries(stats)
    .map(([label, n], i) => {
      const x = 87 + i * 114,
        count = Math.ceil((10 * Math.log1p(n)) / max)
      return (
        txt(x, 348, label, 22, muted, 'middle') +
        each(count * 4, (j) => loop('signal', 1800 + i * 140 + Math.floor(j / 4) * 90,
          sq(
            x - 37 + (j % 4) * 19,
            289 - Math.floor(j / 4) * 19,
            16,
            levels[1 + Math.floor((Math.floor(j / 4) * 4) / count)],
            i * 110 + j * 23,
            'fall',
          ),
        )) +
        group(txt(x, 295 - count * 19, number(n), 26, ink, 'middle', 108), i * 110 + count * 92)
      )
    })
    .join('')
  const statsCard = await card(
    'stats',
    630,
    384,
    Object.entries(stats)
      .map(([k, n]) => k + ' ' + n)
      .join(', '),
    heading('GitHub stats', 630, true) + towers,
    null,
    true,
  )

  const parts = percentages(data.languages)
  const colors = [accent, red, mid, low, muted, ink]
  const cells = parts.flatMap((p, i) => Array(p.count).fill(colors[i]))
  const legend = parts
    .map(({ name, count }, i) => {
      const y = 224 + (i - (parts.length - 1) / 2) * 43
      return (
        sq(323, y - 16, 17, colors[i], i * 100) +
        txt(354, y, name, 21, ink, 'start', 174) +
        txt(592, y, count + '%', 21, muted, 'end')
      )
    })
    .join('')
  const languagesCard = await card(
    'languages',
    630,
    384,
    'Languages: ' + (parts.map((p) => p.name + ' ' + p.count + '%').join(', ') || 'No data'),
    heading('Languages', 630, true) +
      each(10, x => loop('signal', 1700 + x * 95, each(10, y => {
        const i = x + y * 10
        return sq(38 + x * 25, 96 + y * 25, 21, cells[i] ?? empty, i * 15)
      }))) +
      (legend || txt(323, 226, 'No language data', 21, muted)),
    null,
    true,
  )
  row(statsCard, languagesCard)

  const { days, current, longest } = streaks(data.calendar)
  const levelsByName = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE']
  const range = (list) => (list.length ? [...new Set([list[0].date, list.at(-1).date])].join(' – ') : '—')
  const weeks = data.calendar.weeks
  const pitch = Math.min(17, Math.floor(910 / weeks.length))
  let lastMonth = -4
  const graph = weeks
    .map(({ contributionDays: list }, x) => {
      const left = 38 + x * pitch
      let label = ''
      if ((!x || list.some((d) => d.date.endsWith('-01'))) && x - lastMonth >= 4 && x < weeks.length - 2) {
        lastMonth = x
        label = txt(
          left,
          112,
          new Date(list.at(-1).date).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }),
          17,
          muted,
        )
      }
      return (
        label +
        list
          .map((d) => {
            const y = new Date(d.date).getUTCDay(),
              top = 134 + y * pitch
            const level = d.level ?? levelsByName.indexOf(d.contributionLevel)
            const index = longest.indexOf(d)
            return (
              sq(left, top, pitch - 3, levels[level], 15 * x + 18 * y) +
              (index < 0
                ? ''
                : sq(left, top, pitch - 3, accent, 1170 + (index * 930) / longest.length, 'hot'))
            )
          })
          .join('')
      )
    })
    .join('')
  const summary = [
    ['Contributions', data.calendar.totalContributions, range(days)],
    ['Current streak', current.length, range(current)],
    ['Longest streak', longest.length, range(longest)],
  ]
  const side = summary
    .map(([label, value, date], i) => {
      const y = 109 + i * 83
      return (
        txt(981, y, label, 20) +
        txt(1241, y, number(value), 25, accent, 'end', 84) +
        txt(981, y + 29, date, 18, muted)
      )
    })
    .join('')
  row(
    await card(
      'streak',
      1280,
      338,
      summary.map((a) => a.join(' ')).join('. '),
      heading('Contribution streak', 1280, true) +
        graph +
        side +
        rect(957, 86, 2, 220, border) +
        txt(38, 297, 'Less', 17, muted) +
        each(5, (i) => sq(94 + i * 21, 283, 16, levels[i])) +
        txt(208, 297, 'More', 17, muted) +
        txt(935, 297, 'Longest streak', 18, muted, 'end') +
        loop('wave', 0, sq(748, 283, 16, accent)),
      null,
      true,
    ),
  )

  row({ id: 'snake', width: 100, alt: 'Snake eating my GitHub contributions' })
  row(
    await card(
      'projects',
      1280,
      90,
      'Selected projects',
      heading('Selected projects') +
        each(12, (i) => loop('wave', i * 110, sq(948 + i * 25, 35, 20, levels[Math.floor(i / 3) + 1]))),
    ),
  )
  const projects = []
  for (const [i, p] of config.projects.entries()) {
    const lines = ['']
    for (const word of p.description.split(/\s+/)) {
      const line = (lines.at(-1) + ' ' + word).trim()
      if (line.length > 42 && lines.length < 3) lines.push(word)
      else lines[lines.length - 1] = line
    }
    const badges = p.tags.map((tag) => ({ tag, width: Math.round(tag.length * 11 + 24) }))
    let left = 592 - badges.reduce((n, b) => n + b.width + 8, 0) + 8
    const langWidth = left - 78
    const tags = badges
      .map(({ tag, width }, j) => {
        const x = left
        left += width + 8
        return group(
          rect(x, 192, width, 36, empty, 7) + txt(x + width / 2, 217, tag, 18, muted, 'middle'),
          700 + j * 170,
        )
      })
      .join('')
    projects.push(
      await card(
        'project-' + (i + 1),
        630,
        258,
        p.name + ' — ' + p.description + ' ' + p.language,
        each(4, (j) =>
          sq(37 + (j % 2) * 15, 36 + Math.floor(j / 2) * 15, 12, levels[((i + j) % 4) + 1], j * 115),
        ) +
          txt(82, 60, p.name, 29, ink, 'start', 470) +
          `<rect class="rim" x="3" y="3" width="624" height="252" rx="20" fill="none" stroke="${accent}" opacity=".8" stroke-width="3" pathLength="1000" stroke-dasharray="65 435"/>` +
          `<path class="arrow" d="M568 60l23-23m-20 0h20v20" fill="none" stroke="${accent}" stroke-width="4"/>` +
          lines.map((line, j) => txt(38, 104 + j * 30, line, 22, muted, 'start', 554)).join('') +
          sq(38, 201, 17, red, 520) +
          txt(67, 218, p.language, 20, ink, 'start', langWidth) +
          tags,
        p.url,
      ),
    )
  }
  for (let i = 0; i < projects.length; i += 2) row(...projects.slice(i, i + 2))
  const buttons = []
  for (const [label, url] of Object.entries(config.links)) {
    if (!url) continue
    buttons.push(
      await card(
        'link-' + slug(label),
        294,
        92,
        label,
        group(logo(label, 38, 25, 42), 160, 'flip') + txt(103, 55, label, 26, ink, 'start', 169),
        url,
      ),
    )
  }
  if (buttons.length) row(...buttons)
  row(
    await card(
      'footer',
      1280,
      104,
      'git push origin main — Everything up-to-date',
      txt(36, 61, 'git push origin main', 24) +
        each(
          25,
          (i) =>
            sq(363 + i * 22, 43, 18, empty) + loop('signal', i * 62, sq(363 + i * 22, 43, 18, levels[1 + Math.floor(i / 7)], i * 62)),
        ) +
        group(txt(1240, 61, 'Everything up-to-date', 23, accent, 'end'), 1660),
    ),
  )
}

const readme = rows
  .map(
    (items) =>
      '<p align="center">\n' +
      items
        .map(({ id, alt, url, width }) => {
          const prefix = id === 'snake' ? 'profile/snake/' : `profile/cards/${id}-`
          const picture = `<picture><source media="(prefers-color-scheme: dark)" srcset="${prefix}dark.svg"><img src="${prefix}light.svg" width="${width}%" alt="${xml(alt)}"></picture>`
          return url ? `<a href="${xml(url)}">${picture}</a>` : picture
        })
        .join('\n') +
      '\n</p>',
  )
  .join('\n\n')
await writeFile(file('../README.md'), readme + '\n')
// Remove obsolete generated project and link cards.
for (const name of await readdir(file('cards/'))) {
  if (/^((?:link-[a-z0-9]+)|project-\d+)-(dark|light)\.svg$/.test(name) && !readme.includes('profile/cards/' + name))
    await unlink(file('cards/' + name))
}
console.log(`Rendered ${rows.flat().length} cards in two themes with ${sample ? 'sample' : 'GitHub'} data.`)
