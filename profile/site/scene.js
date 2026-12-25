const $ = (s) => document.querySelector(s)
const sky = $('#sky'),
  ctx = sky.getContext('2d'),
  modal = $('dialog')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const trail = []
let stopped = reduced.matches,
  night,
  width,
  height,
  water,
  sceneTime = 0,
  pointerX = 0,
  pointerY = 0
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
function sprite(c, rows, x, y, colors) {
  rows.forEach((row, j) =>
    [...row].forEach((v, i) => {
      if (v !== '.') {
        c.fillStyle = colors[v]
        c.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1)
      }
    }),
  )
}
const fur = { '#': '#211838', w: '#fff6df', p: '#ff9975', r: '#f64959' }
sprite($('#cat').getContext('2d'), cat, 0, 0, fur)
const icons = [
  [
    '..##########..',
    '.############.',
    '.##........##.',
    '.##..####..##.',
    '.##........##.',
    '.##.######.##.',
    '.##........##.',
    '.#####..#####.',
    '..###..#####..',
    '..##..........',
  ],
  [
    '....##........',
    '...####...##..',
    '..######.####.',
    '.############.',
    '##############',
    '.############.',
    '..............',
    '..#...#...#...',
    '.#...#...#....',
  ],
  [
    '....######....',
    '...##....##...',
    '...##....##...',
    '...##....##...',
    '.############.',
    '.#####..#####.',
    '.#####..#####.',
    '.#####..#####.',
    '.############.',
  ],
  [
    '..##########..',
    '..#........#..',
    '..##########..',
    '..#..#..#..#..',
    '..##########..',
    '..#..#..#..#..',
    '..##########..',
    '..#..#..#..#..',
    '..##########..',
  ],
]
document.querySelectorAll('.project canvas').forEach((el, i) => {
  const c = el.getContext('2d')
  c.scale(2, 2)
  sprite(c, icons[i], 1, 4, { '#': ['#fc625a', '#419cec', '#29b99f', '#e58425'][i] })
})
function randomSequence(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const backdrop = document.createElement('canvas'),
  city = document.createElement('canvas')
function paint() {
  const scale = Math.max(2, sky.clientHeight / 320, sky.clientWidth / 720)
  width = sky.width = backdrop.width = city.width = Math.round(sky.clientWidth / scale)
  height = sky.height = backdrop.height = city.height = Math.round(sky.clientHeight / scale)
  water = Math.floor(height * 0.87)
  const c = backdrop.getContext('2d'),
    rand = randomSequence(97)
  const grad = c.createLinearGradient(0, 0, 0, water)
  const tones = night
    ? ['#100e30', '#2b215e', '#604288', '#e9698b', '#ffac70']
    : ['#73cfff', '#abe6ff', '#ffe6cb', '#ffbd98', '#ff897f']
  ;[0, 0.44, 0.69, 0.9, 1].forEach((v, i) => grad.addColorStop(v, tones[i]))
  c.fillStyle = grad
  c.fillRect(0, 0, width, height)
  const sunX = Math.floor(width * 0.59),
    sunY = water - 30
  const glow = c.createRadialGradient(sunX, sunY, 10, sunX, sunY, 75)
  glow.addColorStop(0, '#ffc768aa')
  glow.addColorStop(1, '#ff846600')
  c.fillStyle = glow
  c.fillRect(sunX - 76, sunY - 76, 152, 152)
  for (let i = -28; i <= 28; i++) {
    const w = Math.round(Math.sqrt(784 - i * i))
    if (i > 3 && i % 4 === 0) continue
    c.fillStyle = i < 0 ? '#fff7be' : '#ffdf85'
    c.fillRect(sunX - w, sunY + i, w * 2, 1)
  }
  for (let j = 0; j < 30; j++) {
    const x = rand() * width,
      y = water - 8 - rand() * 85
    c.fillStyle = night ? '#fa93a44d' : '#fff9da99'
    for (let k = 0; k < 8; k++) {
      const h = 1 + Math.floor(rand() * 5)
      c.fillRect(Math.floor(x + rand() * 49 - 22), Math.floor(y - h), Math.floor(rand() * 32 + 3), h)
    }
  }
  const b = city.getContext('2d')
  const colors = night
    ? ['#89477a', '#482f67', '#201d47', '#121331']
    : ['#e89093', '#b46c95', '#605486', '#342d60']
  colors.forEach((color, layer) => {
    for (let x = -20; x < width + 24;) {
      const w = Math.floor(6 + rand() * (9 + layer * 6))
      const edge = Math.min(1, Math.abs(x / width - 0.59) * 2.2)
      const h = Math.floor((12 + rand() * (16 + edge * 57)) * (1 - layer * 0.16))
      const y = water - h
      b.fillStyle = color
      b.fillRect(x, y, w, h)
      b.fillRect(x + 2, y - 3, w - 5, 4)
      if (rand() < 0.43) {
        b.fillRect(x + 3, y - 10, 1, 10)
        b.fillStyle = '#ff565a'
        b.fillRect(x + 3, y - 11, 1, 1)
      }
      b.fillStyle = '#ffab9644'
      b.fillRect(x + (x < sunX ? w - 2 : 0), y, 2, h)
      for (let u = 2; u < w - 2; u += 4)
        for (let v = 3; v < h; v += 4) {
          if (rand() < 0.56) continue
          b.fillStyle = rand() < 0.58 ? '#ffbe79' : night ? '#86cdfa' : '#ffe7b6'
          b.fillRect(x + u, y + v, 2, rand() < 0.7 ? 1 : 2)
        }
      x += w + Math.floor(rand() * 5)
    }
    if (layer === 1) {
      const t = Math.floor(width * 0.86)
      b.fillStyle = color
      for (let i = 0; i < 66; i++) {
        let half = 1 + Math.floor((i * i) / 390)
        b.fillRect(t - half, water - 66 + i, half * 2 + 1, 1)
      }
      b.fillRect(t - 5, water - 57, 11, 6)
      b.fillRect(t, water - 78, 1, 14)
      b.fillStyle = '#ff5966'
      b.fillRect(t, water - 79, 1, 2)
      b.fillStyle = '#ffd68d'
      b.fillRect(t - 4, water - 56, 9, 1)
    }
  })
  const sea = b.createLinearGradient(0, water, 0, height)
  sea.addColorStop(0, night ? '#463776' : '#706499')
  sea.addColorStop(1, night ? '#100e26' : '#27224a')
  b.fillStyle = sea
  b.fillRect(0, water, width, height - water)
  draw()
}
function draw() {
  const t = sceneTime,
    r = randomSequence(991)
  ctx.drawImage(backdrop, 0, 0)
  for (let i = 0; i < width * 0.42; i++) {
    const x = Math.floor(r() * width),
      y = Math.floor(r() * water * 0.82)
    ctx.fillStyle = night ? '#fff6cb' : '#ffffff'
    ctx.globalAlpha = 0.54 + 0.44 * Math.sin(t * 2 + i)
    ctx.fillRect(x, y, 1, 1)
    if (i % 12 === 0) {
      ctx.fillRect(x - 1, y, 3, 1)
      ctx.fillRect(x, y - 1, 1, 3)
    }
  }
  if (night) {
    const p = t % 7
    for (let i = 0; i < 28; i++) {
      ctx.globalAlpha = Math.max(0, 1 - i / 28 - p * 0.55)
      ctx.fillRect(Math.floor(width * 0.68 - p * 96 + i), Math.floor(8 + p * 50 - i / 2), 2, 1)
    }
  }
  ctx.globalAlpha = 1
  ctx.drawImage(city, Math.round(pointerX * 3), 0)
  for (let i = 0; i < width * 1.4; i++) {
    const x = r() * width,
      y = water + r() * (height - water)
    ctx.fillStyle = Math.abs(x - width * 0.59) < r() * 25 ? '#ffbc7b' : r() < 0.6 ? '#fc89b1' : '#80cdfa'
    ctx.globalAlpha = 0.26 + 0.24 * Math.sin(i + t * 3)
    ctx.fillRect(Math.floor(x + Math.sin(i + t) * 3), Math.floor(y), Math.floor(2 + r() * 8), 1)
  }
  ctx.globalAlpha = 1
  const x = Math.floor((t * 19 + width * 0.32) % (width + 56)) - 23,
    y = Math.floor(water - 49 + Math.sin(t * 2) * 4)
  for (let i = 0; i < 20; i++) {
    ctx.fillStyle = i % 2 ? '#ffaf6c' : '#ff5867'
    ctx.fillRect(x - i, y + 9 + Math.round(2 * Math.sin(t * 6 + i * 0.4)), 1, 2)
  }
  sprite(ctx, cat, x, y, fur)
  while (trail.length && t - trail[0].time > 0.65) trail.shift()
  for (const particle of trail) {
    const age = t - particle.time
    const size = Math.ceil(3 - age * 4)
    ctx.fillStyle = particle.color
    ctx.fillRect(
      Math.round(particle.x + particle.dx * age),
      Math.round(particle.y + particle.dy * age + 52 * age ** 2),
      size,
      size,
    )
  }
  for (let i = 0; i < 32; i++) {
    ctx.fillStyle = i % 2 ? '#ff9da6' : '#fff3c0'
    const px = (r() * width + t * 8 + pointerX * 10 + width) % width,
      py = (r() * height + t * 6 + pointerY * 5 + height) % height
    ctx.fillRect(Math.floor(px + 4 * Math.sin(t + i)), Math.floor(py), 2, 1)
  }
}
const toggle = $('#theme')
function syncTheme() {
  night = root.dataset.theme === 'dark'
  toggle.setAttribute('aria-pressed', night)
  paint()
}
toggle.onclick = () => {
  root.dataset.theme = night ? 'light' : 'dark'
  save('harborTheme', root.dataset.theme)
  syncTheme()
  if (!stopped) gsap.fromTo(sky, { opacity: 0.55 }, { opacity: 1, duration: 0.45, overwrite: true })
}
system.onchange = () => {
  if (!saved('harborTheme')) {
    root.dataset.theme = system.matches ? 'dark' : 'light'
    syncTheme()
  }
}
function clock() {
  $('time').textContent =
    new Date().toLocaleTimeString('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' ICT'
}
clock()
setInterval(clock, 10000)
syncTheme()
new ResizeObserver(paint).observe(sky)
const photo = $('figure')
function scatter(e, count) {
  const box = sky.getBoundingClientRect()
  const colors = ['#ff6959', '#ffcb35', '#fff6da', '#9b78ff']
  for (let i = 0; i < count; i++) {
    trail.push({
      x: ((e.clientX - box.left) * width) / box.width,
      y: ((e.clientY - box.top) * height) / box.height,
      dx: (Math.random() - 0.5) * (count > 1 ? 165 : 32),
      dy: -Math.random() * (count > 1 ? 95 : 32),
      time: sceneTime,
      color: colors[Math.floor(Math.random() * colors.length)],
    })
  }
  if (trail.length > 140) trail.splice(0, trail.length - 140)
}
$('header').onpointerdown = (e) => {
  if (!stopped && !e.target.closest('button,a')) scatter(e, 42)
}
$('header').onpointermove = (e) => {
  if (stopped || e.pointerType === 'touch') return
  scatter(e, 1)
  pointerX = (2 * e.clientX) / innerWidth - 1
  pointerY = (2 * e.clientY) / innerHeight - 1
  gsap.to(photo, {
    rotationY: pointerX * 16,
    rotationX: -pointerY * 12,
    rotation: 5 + pointerX * 4,
    transformPerspective: 700,
    duration: 0.55,
    overwrite: 'auto',
  })
}
$('header').onpointerleave = () => {
  pointerX = pointerY = 0
  gsap.to(photo, { rotationY: 0, rotationX: 0, rotation: 5, duration: stopped ? 0 : 0.6 })
}
function motion() {
  $('#motion').textContent = stopped ? '▶' : 'Ⅱ'
  $('#motion').setAttribute('aria-label', stopped ? 'Resume scene' : 'Pause scene')
  if (stopped) {
    gsap.getTweensOf(photo).forEach((tween) => tween.progress(1))
    $('header').onpointerleave()
  }
}
motion()
$('#motion').onclick = () => {
  stopped = !stopped
  motion()
}
reduced.onchange = () => {
  stopped = reduced.matches
  motion()
}
if (!stopped) {
  gsap.from('h1 path', { y: -8, opacity: 0, stagger: 0.055, duration: 0.7, ease: 'back.out(1.6)' })
  gsap.from('.meta,.intro p,.actions', { opacity: 0, y: 16, duration: 0.62, stagger: 0.12 })
  gsap.from(photo, { opacity: 0, scale: 0.7, y: -35, duration: 1, ease: 'elastic.out(1,.58)' })
}
let visible = true
new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(sky)
let lastDraw = 0
gsap.ticker.add((time) => {
  if (visible && !stopped && !modal.open && time - lastDraw >= 1 / 32) {
    sceneTime += Math.min(0.06, time - lastDraw)
    lastDraw = time
    draw()
  }
})
