const game = $('#game'),
  g = game.getContext('2d'),
  start = $('#start'),
  pause = $('#pause'),
  statusLine = $('#status')
const star = [
  '....y....',
  '...ywy...',
  '...ywy...',
  'yyywwwyyy',
  '.ywwwyy..',
  '..ywwyy..',
  '..yyyyy..',
  '.yyy.yyy.',
  '.y.....y.',
]
const rock = [
  '....rrrr....',
  '..rrpppprr..',
  '.rppppppppr.',
  '.rpddpppppr.',
  'rppddpppdppr',
  'rpppppppddpr',
  'rppppppppppr',
  'rpppddpppppr',
  '.rppddppppr.',
  '.rrpppppprr.',
  '...rrrrrr...',
]
const palette = { y: '#ffca3b', w: '#ffffda', r: '#ff634d', p: '#8e435f', d: '#482448' }
let best = Number(saved('dashBest')) || 0,
  phase = 'ready',
  score,
  lives,
  elapsed,
  invincible,
  spawnIn,
  items,
  sparks,
  heroY,
  target
const keys = new Set()
function reset() {
  score = 0
  lives = 3
  elapsed = 0
  invincible = 0
  spawnIn = 0.3
  items = []
  sparks = []
  heroY = target = 144
}
function change(next) {
  phase = next
  keys.clear()
  start.hidden = next === 'playing'
  pause.disabled = next !== 'playing'
  start.textContent = next === 'ready' ? 'Start flight' : next === 'paused' ? 'Resume' : 'Play again'
  statusLine.textContent =
    next === 'over'
      ? 'Flight over · Score ' + score + ' · Best ' + best
      : next === 'paused'
        ? 'Flight paused'
        : 'Catch gold stars. Dodge meteors. Three lives.'
  if (start.hidden) pause.focus()
  else start.focus()
  renderGame()
}
$('#play').onclick = () => {
  modal.showModal()
  reset()
  change('ready')
  if (!reduced.matches)
    gsap.fromTo(modal, { scale: 0.92, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3 })
}
$('#close').onclick = () => modal.close()
modal.onclose = () => {
  phase = 'ready'
  keys.clear()
}
start.onclick = () => {
  if (phase === 'over') reset()
  change('playing')
}
pause.onclick = () => change('paused')
window.addEventListener('blur', () => {
  if (phase === 'playing') change('paused')
})
modal.onkeydown = (e) => {
  if (['ArrowUp', 'ArrowDown', 'w', 's'].includes(e.key)) {
    e.preventDefault()
    keys.add(e.key)
  }
  if (!e.repeat && e.key.toLowerCase() === 'p' && ['playing', 'paused'].includes(phase))
    change(phase === 'paused' ? 'playing' : 'paused')
}
window.addEventListener('keyup', (e) => keys.delete(e.key))
game.onpointerdown = game.onpointermove = (e) => {
  if (phase !== 'playing') return
  const box = game.getBoundingClientRect()
  target = ((e.clientY - box.top) * 288) / box.height
}
function step(dt) {
  elapsed += dt
  invincible -= dt
  spawnIn -= dt
  if (keys.has('ArrowUp') || keys.has('w')) target = heroY - dt * 250
  if (keys.has('ArrowDown') || keys.has('s')) target = heroY + dt * 250
  target = Math.max(42, Math.min(267, target))
  heroY += Math.max(-dt * 335, Math.min(dt * 335, target - heroY))
  const speed = Math.min(280, 113 + elapsed * 3.3)
  if (spawnIn <= 0) {
    const lane = Math.floor(Math.random() * 5)
    items.push({ x: 500, y: 52 + lane * 51, gold: true })
    const hazards = elapsed > 20 ? [1, 3, 4] : [1, 3]
    for (const offset of hazards) items.push({ x: 500, y: 52 + ((lane + offset) % 5) * 51, gold: false })
    spawnIn = 145 / speed
  }
  for (const item of items) {
    item.x -= dt * speed
    if (Math.abs(item.x - 65) < 22 && Math.abs(item.y - heroY) < 19) {
      if (!item.gold && invincible > 0) continue
      if (item.gold) {
        score += 10
        if (score > best) {
          best = score
          save('dashBest', best)
        }
      } else {
        lives--
        invincible = 1.1
      }
      for (let i = 0; i < 14; i++)
        sparks.push({
          x: item.x,
          y: item.y,
          vx: Math.random() * 170 - 85,
          vy: Math.random() * 170 - 85,
          life: 0.36,
          color: item.gold ? '#ffd143' : '#ff6556',
        })
      item.x = -50
      if (lives === 0) {
        change('over')
        return
      }
    }
  }
  items = items.filter((item) => item.x > -25)
  sparks = sparks.filter((s) => {
    s.x += dt * s.vx
    s.y += dt * s.vy
    s.life -= dt
    return s.life > 0
  })
}
function renderGame() {
  g.drawImage(backdrop, 0, 0, 480, 288)
  g.drawImage(city, 0, 0, 480, 288)
  g.fillStyle = '#120e39a8'
  g.fillRect(0, 0, 480, 288)
  const rand = randomSequence(8)
  g.fillStyle = '#fff7dc'
  for (let i = 0; i < 72; i++)
    g.fillRect(
      Math.floor(480 - ((rand() * 480 + elapsed * ((i % 4) + 1) * 12) % 480)),
      Math.floor(rand() * 288),
      1,
      1,
    )
  g.fillStyle = '#171234'
  g.fillRect(0, 0, 480, 26)
  g.font = 'bold 14px Mono, monospace'
  g.fillStyle = '#fff8de'
  g.fillText('SCORE ' + score, 12, 18)
  g.fillText('BEST ' + best, 199, 18)
  g.fillStyle = '#ff7189'
  g.font = '18px Arial'
  g.fillText('♥ '.repeat(lives), 410, 19)
  g.save()
  g.scale(2, 2)
  if (invincible > 0) g.globalAlpha = 0.55
  for (let i = 0; i < 19; i++) {
    g.fillStyle = i % 2 ? '#ffb92b' : '#ff5855'
    g.fillRect(25 - i, Math.round(heroY / 2 + 2 + Math.sin(i * 0.45 + elapsed * 9)), 1, 2)
  }
  sprite(g, cat, 24, heroY / 2 - 6, fur)
  g.globalAlpha = 1
  for (const item of items)
    sprite(g, item.gold ? star : rock, item.x / 2 - (item.gold ? 4 : 6), item.y / 2 - 5, palette)
  g.restore()
  for (const s of sparks) {
    g.fillStyle = s.color
    g.fillRect(s.x, s.y, 3, 3)
  }
}
gsap.ticker.add((time, ms) => {
  if (phase === 'playing') {
    step(Math.min(0.04, ms / 1000))
    renderGame()
  }
})
