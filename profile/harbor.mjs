// Keep the moving scenery in groups so the browser animates one train,
// one trail, or one burst at a time.
export function scenery(dark, rect, each) {
  const navy = '#17152F'
  const cream = '#FFF2CB'
  const coral = '#FB5967'
  const gold = '#FFD669'
  const car = (x, front) =>
    `<g transform="translate(${x} 0)">` +
    rect(0, 0, 148, 33, navy, 5) +
    rect(2, 2, 144, 26, cream, 4) +
    rect(2, 21, 144, 5, coral, 0) +
    rect(19, -3, 56, 4, navy, 1) +
    each(7, i => {
      const left = 7 + i * 20
      if (i === 1 || i === 5)
        return rect(left, 5, 15, 23, '#51416A', 1) +
          rect(left + 2, 7, 11, 11, '#96DCE5', 0) + rect(left + 7, 6, 1, 22, navy, 0)
      return rect(left, 5, 15, 14, navy, 1) +
        rect(left + 2, 7, 11, 10, front && i === 6 ? '#71B9D5' : gold, 0) +
        rect(left + 3, 8, 9, 2, cream, 0) +
        rect(left + 4 + i % 3, 13, 4, 4, '#93567A', 0)
    }) +
    each(2, i => rect(14 + i * 98, 30, 21, 6, navy, 2)) +
    (front ? rect(143, 20, 7, 5, '#FFFFFF', 1) +
      '<path d="M150 20l64-9v22l-64-8Z" fill="#FFEF98" opacity=".42"/>' :
      rect(146, 23, 8, 5, navy, 1)) + '</g>'
  const rail =
    rect(0, 502, 1280, 41, navy, 0) +
    rect(0, 507, 1280, 3, '#78547E', 0) +
    each(43, i => rect(i * 30, 515, 21, 8, '#3A3058', 0)) +
    '<g transform="translate(120 466)"><g class="train">' +
    car(0, false) + car(152, false) + car(304, true) + '</g></g>' +
    each(10, i => {
      const x = 42 + i * 134
      return rect(x, 478, 4, 26, navy, 0) + rect(x - 3, 475, 10, 7, navy, 1) +
        rect(x - 1, 476, 6, 4, gold, 0)
    })
  const bursts = [[942, 332, 65], [1042, 290, 42], [1172, 423, 36]]
    .map(([x,y,r], i) => {
      const colors = dark ? [gold, '#A2FFFA', '#FF9EA0'] : ['#D83C66', '#6645B2', '#FFFDE4']
      return `<g transform="translate(${x} ${y})"><g class="burst" style="animation-delay:${-i*2-1}s">` +
        each(16, k => {
          const a = k * Math.PI / 8
          const radius = k % 2 ? r * .7 : r
          const pixel = (d, size, color) => rect(
            Math.round(d * Math.cos(a)) - size / 2,
            Math.round(d * Math.sin(a)) - size / 2, size, size, color, 0)
          return pixel(radius, 6, colors[i]) + pixel(radius * .76, 4, cream)
        }) + '</g></g>'
    }).join('')
  return { rail, bursts }
}

export const harborMotion = `
@media (prefers-reduced-motion:no-preference){
  .train{animation:crossing 14s linear infinite -4s}
  @keyframes crossing{from{transform:translateX(-650px)}to{transform:translateX(1250px)}}
  .burst{animation:burst 6s infinite}
  @keyframes burst{
    0%{transform:translateY(70px) scale(.07);opacity:0}
    7%{transform:translateY(0) scale(.07);opacity:1}
    19%{transform:scale(.95);opacity:1}
    34%,100%{transform:translateY(18px) scale(1.1);opacity:0}
  }
  .heart{transform-origin:center;transform-box:fill-box;animation:beat 4s infinite var(--lag)}
  @keyframes beat{0%,18%,100%{transform:none}8%{transform:translateY(-7px) scale(1.17)}}
  .lights{animation:twinkle 3.6s ease-in-out infinite alternate var(--lag)}
  @keyframes twinkle{0%,33%{opacity:.2}75%,100%{opacity:1}}
  .flight{animation:fly 3s ease-in-out infinite alternate}
  @keyframes fly{to{transform:translateY(-8px)}}
  .shine{animation:reveal .35s backwards var(--d),glint 5s infinite calc(1s + var(--d))}
  @keyframes reveal{from{opacity:0;transform:scale(.4)}}
  @keyframes glint{0%,12%,100%{transform:none}6%{transform:translateY(-5px);fill:var(--flash)}}
}`
