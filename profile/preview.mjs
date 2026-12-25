import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8')
async function page() {
  const html = await read('README.md')
  const panels = ['light', 'dark'].map((theme) => {
    const cards = html.replace(/<source[^>]+>/g, '').replaceAll('-light.svg', '-' + theme + '.svg')
    return `<section id="${theme}"><main>${cards}</main></section>`
  })
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>GitHub profile preview</title>
<style>
body{margin:0;font:16px system-ui;background:#fff}
nav{position:sticky;top:0;padding:12px;background:#21262d;text-align:center;color:#fff}
nav a{margin:0 12px;color:#fff}
section{padding:24px 12px;scroll-margin-top:46px}
main{max-width:830px;margin:auto}
p{margin:0 0 16px;font-size:0;display:flex;justify-content:center;gap:2%}
picture,a:has(picture){display:contents}
img{height:auto;align-self:start}
#dark{background:#0d1117}
</style><nav>README preview · <a href="#light">Light</a><a href="#dark">Dark</a></nav>${panels.join('')}</html>`
}
createServer(async (req, res) => {
  try {
    const path = req.url.slice(1)
    if (!path) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(await page())
    } else if (/^profile\/cards\/[\w-]+\.svg$/.test(path)) {
      res.setHeader('Content-Type', 'image/svg+xml')
      res.end(await read(path))
    } else res.writeHead(404).end()
  } catch {
    res.writeHead(404).end()
  }
}).listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173/'))
