// node tools/cards.mjs [names]: draws the cards that links to the site
// bring with them (server/render/cards.js) into assets/cards, all of them
// or only those named, with a small copy of each for the admin. It is run by hand, when a page's name or a picture
// has changed, and what it makes is kept in the repository.
//
// They are drawn by the browser on this machine from what the site itself
// uses: its pictures, its letters and its colours. Each has its words
// written in the file's own notes as well, so that a test can tell when a
// card no longer says what its page is called.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { html, raw } from '../server/html.js'
import { SITE } from '../server/site.js'
import { CARDS, CARD_SIZE, SMALL_CARD, wordsOn } from '../server/render/cards.js'

const { chromium } = createRequire(import.meta.url)('playwright')
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'assets', 'cards')
const { width, height } = CARD_SIZE

const inside = (file, type) => `data:${type};base64,${readFileSync(path.join(ROOT, file)).toString('base64')}`
const picture = (name, size) => inside(`assets/pictures/${name}-${size}.webp`, 'image/webp')
const letters = (family, weight, style, file) => `@font-face { font-family: '${family}'; font-weight: ${weight}; font-style: ${style}; src: url('${inside(`client/fonts/${file}.woff2`, 'font/woff2')}') }`
const [colours] = /:root \{[\s\S]*?\n\}/.exec(readFileSync(path.join(ROOT, 'client', 'site.css'), 'utf8'))

const STYLE = `
${letters('Barlow Condensed', 700, 'normal', 'barlow-condensed-700')}
${letters('Barlow Condensed', 800, 'normal', 'barlow-condensed-800')}
${letters('Barlow', 500, 'normal', 'barlow-500')}
${letters('Lora', 500, 'italic', 'lora-500-italic')}
${colours}
* { box-sizing: border-box; margin: 0 }
body { width: ${width}px; height: ${height}px; overflow: hidden; position: relative; color: var(--white); font-family: Barlow; background: radial-gradient(90% 110% at 74% 44%, var(--lamp), var(--purple) 46%, var(--night)) }
.view { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 100% 62% }
.over { position: absolute; inset: 0; background: linear-gradient(90deg, var(--over), var(--over-less) 44%, transparent 72%) }
.thing { position: absolute; right: -26px; top: 50%; width: 660px; transform: translateY(-48%) }
header { position: absolute; left: 64px; top: 52px; display: flex; align-items: center; gap: 20px }
.shield { width: 92px; height: 92px; border-radius: 18px }
.name { font: 700 38px/1 'Barlow Condensed' }
.line { margin-top: 9px; font: italic 500 24px/1 Lora; color: var(--pale) }
main { position: absolute; left: 64px; bottom: 100px }
.high { top: 186px; bottom: auto }
.rule { width: 84px; height: 4px; background: var(--gold); margin-bottom: 22px }
h1 { font: 800 148px/.9 'Barlow Condensed'; text-transform: uppercase; width: max-content }
h1 span { display: block }
.view ~ main h1 { filter: drop-shadow(0 2px 18px var(--over-less)) }
.leaf { padding-bottom: .06em; background: linear-gradient(176deg, var(--leaf) 16%, var(--pale) 46%, var(--gold)); background-clip: text; -webkit-text-fill-color: transparent }
footer { position: absolute; left: 64px; bottom: 48px; font-size: 24px; color: var(--soft) }`

const drawn = (key, card) => html`<!doctype html><html lang="en-GB"><meta charset="utf-8"><style>${raw(STYLE)}</style><body>
${card.view ? html`<img class="view" src="${picture(`${card.view}-wide`, 2400)}" alt=""><div class="over"></div>` : html`<img class="thing" src="${picture(card.shows, 960)}" alt="">`}
<header><img class="shield" src="${inside('assets/brand/shield.webp', 'image/webp')}" alt=""><div><p class="name">${SITE.name}</p>${key !== 'home' && html`<p class="line">${SITE.tagline}</p>`}</div></header>
<main${card.high && html` class="high"`}><div class="rule"></div><h1>${card.words.map((w, i) => html`<span${i === card.words.length - 1 && html` class="leaf"`}>${w}</span>`)}</h1></main>
<footer>Registered charity ${SITE.number}</footer>`

mkdirSync(path.join(OUT, 'small'), { recursive: true })
const only = process.argv.slice(2)
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 })
for (const [key, card] of Object.entries(CARDS)) {
  if (only.length && !only.includes(key)) continue
  await page.setContent(String(drawn(key, card)), { waitUntil: 'load' })
  await page.evaluate(async (most) => {
    await document.fonts.ready
    await Promise.all([...document.images].map(i => i.decode()))
    // As large as its longest line and the room under the name let it be.
    const words = document.querySelector('h1')
    const { width: wide, height: tall } = words.getBoundingClientRect()
    words.style.fontSize = `${Math.floor(148 * Math.min(1, most / wide, 330 / tall))}px`
  }, card.view ? 700 : 510)
  const shot = sharp(await page.screenshot())
  const made = {
    [`${key}.jpg`]: await shot.clone().resize(width, height).jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: '4:4:4' }).withExif({ IFD0: { ImageDescription: wordsOn(card) } }).toBuffer(),
    [`small/${key}.webp`]: await shot.clone().resize(SMALL_CARD.width, SMALL_CARD.height).webp({ quality: 80, effort: 6 }).toBuffer(),
  }
  for (const [file, bytes] of Object.entries(made)) {
    writeFileSync(path.join(OUT, file), bytes)
    console.log(`assets/cards/${file}, ${Math.round(bytes.length / 1000)} KB`)
  }
}
await browser.close()
