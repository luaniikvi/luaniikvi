// Each cell is a calendar day. Carve a connected maze and record the walk,
// including backtracking, so the cat can reach every contribution.
export function maze(weeks, colors, wall) {
  const width = weeks.length
  const pitch = Math.floor(1200 / width)
  const left = (1280 - width * pitch) / 2
  const top = 34
  const visited = new Map()
  const route = []
  const passages = new Set()
  let seed = 317
  function visit(i) {
    visited.set(i, route.length)
    route.push(i)
    const neighbors = []
    if (i % width) neighbors.push(i - 1)
    if (i % width < width - 1) neighbors.push(i + 1)
    if (i >= width) neighbors.push(i - width)
    if (i < 6 * width) neighbors.push(i + width)
    while (neighbors.length) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const [j] = neighbors.splice(Math.floor((seed / 2 ** 32) * neighbors.length), 1)
      if (visited.has(j)) continue
      passages.add(Math.min(i, j) + '-' + Math.max(i, j))
      visit(j)
      route.push(i)
    }
  }
  visit(0)
  const x = (i) => left + ((i % width) + 0.5) * pitch
  const y = (i) => top + (Math.floor(i / width) + 0.5) * pitch
  const at = (n) => ((100 * n) / route.length).toFixed(3) + '%'
  const frames = route
    .map((i, n) => {
      if (route[n - 1] + route[n + 1] === 2 * i) return ''
      return `${at(n)}{transform:translate(${x(i)}px,${y(i)}px)}`
    })
    .join('')
  let walls = ''
  let dots = ''
  let css = ''
  for (const [i, n] of visited) {
    const px = x(i) - pitch / 2
    const py = y(i) - pitch / 2
    if (i % width && !passages.has(i - 1 + '-' + i)) walls += `M${px} ${py}v${pitch}`
    if (i >= width && !passages.has(i - width + '-' + i)) walls += `M${px} ${py}h${pitch}`
    const day = weeks[i % width].contributionDays.find(
      (d) => new Date(d.date).getUTCDay() === Math.floor(i / width),
    )
    const count = day?.contributionCount || 0
    if (!count) continue
    const level = Math.min(4, Math.ceil(Math.log2(count + 1)))
    dots += `<circle class="food f${i}" cx="${x(i)}" cy="${y(i)}" r="${level + 2}" fill="${colors[level]}"/>`
    css += `.f${i}{animation-name:e${i}}@keyframes e${i}{${at(n)}{opacity:0}100%{opacity:0}}`
  }
  const cat = [
    '..##........##....',
    '..#p#......#p#....',
    '..#ww######ww#....',
    '.#wwwwwwwwwwww#...',
    '.#wwwwwwwwwwww#..#',
    '.#www#wwwwww#w#.#p',
    '.#www#wwwwww#w##pp',
    '.#wppwww##wwwp#pp#',
    '..#wwwwwwwwww#pp#.',
    '..#rrrrrrrrrr###..',
    '.#wwwwwwwwwwww#...',
    '.#ww##wwwww##ww#..',
    '..##..#####..##...',
  ]
  const sprite = Object.entries({ '#': '#211838', w: '#fff6df', p: '#ff9975', r: '#f64959' })
    .map(([key, fill]) => {
      let path = ''
      cat.forEach((row, j) =>
        [...row].forEach((v, k) => {
          if (v === key) path += `M${k - 9} ${j - 6}h1v1h-1z`
        }),
      )
      return `<path fill="${fill}" d="${path}"/>`
    })
    .join('')
  return `<style>@media (prefers-reduced-motion:no-preference){
    .cat{animation:run 56s linear infinite}
    @keyframes run{${frames}100%{transform:translate(${x(0)}px,${y(0)}px)}}
    .food{animation:56s steps(1,end) infinite}
    ${css}
  }</style>
  <g stroke="${wall}" stroke-width="3" fill="none" stroke-linecap="round">
    <rect x="${left}" y="${top}" width="${width * pitch}" height="${7 * pitch}" rx="6"/>
    <path d="${walls}"/>
  </g>${dots}<g class="cat" transform="translate(${x(0)} ${y(0)})">${sprite}</g>`
}
