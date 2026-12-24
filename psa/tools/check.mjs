// npm run check: the site in a real browser.
//
// Every open page, a news story, the page for an address with nothing at
// it, and the lock, at 320, 360, 375, 390, 512, 720, 768, 1024 and 1440
// wide. (320, 512 and 720 are also what a window of 640, 1024 or 1440
// becomes when it is made twice as large.) They have something in every
// list, all of it invented (tests/support/invented.js), so that every
// part of them is seen; and those that differ are looked at again as
// they are when the site is first set up. On each:
//
//   nothing is wider than the screen, cut off, or on top of something else;
//   everything tapped is at least 44 by 44 pixels and 8 from the next
//   (a link inside a sentence aside);
//   no words under 14 pixels, and none of the page's own under 16;
//   words stand out from what is really behind them, measured from the
//   picture the browser draws: 4.5 to 1, or 3 to 1 for large ones, and
//   gold leaf by the darkest gold in it;
//   every picture arrives, in its own shape;
//   nothing is asked of any other site, nothing fails to load, and the
//   browser has nothing to complain of.
//
// Then: the menu, by finger and by keyboard; each form, with a slip in it,
// when the email will not go, and sent; the calculators, whatever is
// typed in them, and the slabs; the same words with no script;
// nothing moving where movement is not wanted, and everything on show once
// it has moved; one page fading into the next; nothing jumping as the page
// loads; how much a phone has to fetch; and the two pictures in 3D, the
// walk round the fields and the pavilion's terrace, with the page as it
// was if one stops working.
//
// It starts the site itself, on a corner of the database in
// TEST_DATABASE_URL, and takes the corner away afterwards. Run it after
// a build (npm run check does both). Pictures go to CHECK_SCREENSHOTS
// (./screenshots, which git ignores). CHECK_ONLY names a few parts to run
// while something is being put right (pages, first, menu, forms, used,
// script, moving, loading, fading, walk, terrace, lock): a push needs them all. It uses
// the Playwright installed on the machine, which is not one of the site's
// dependencies.

import { createRequire } from 'node:module'
import { once } from 'node:events'
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from '../server/app.js'
import { createDb } from '../server/db.js'
import { migrate } from '../server/migrate.js'
import { FORMS } from '../server/forms.js'
import { PAGES } from '../server/pages.js'
import { RENDER } from '../server/render/index.js'
import { layOut, viewOf } from '../client/terrace/plan.js'
import { fillWithInvented, STORY } from '../tests/support/invented.js'
import { seen } from '../tests/support/seen.js'

const { chromium } = createRequire(import.meta.url)('playwright')
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SHOTS = path.resolve(process.env.CHECK_SCREENSHOTS || path.join(ROOT, 'screenshots'))
const DATABASE = process.env.TEST_DATABASE_URL || 'postgres://psa:psa@127.0.0.1:5432/psa_test'
const WIDTHS = { 320: 568, 360: 740, 375: 667, 390: 844, 512: 700, 720: 560, 768: 1024, 1024: 768, 1440: 900 }
const PASSWORD = 'an invented password'
// A phone's first load, in bytes, before any photograph or 3D, and what
// the pictures on and near the first screen may add to it.
const MOST_BYTES = 250 * 1024
const MOST_PICTURES = 400 * 1024
// And what a picture in 3D may be, model and all.
const MOST_WALK = 1.5 * 1024 * 1024
const MOST_TERRACE = 1024 * 1024
const AT_ONCE = Number(process.env.CHECK_AT_ONCE) || 4

const problems = []
let done = 0
const problem = (where, what) => { problems.push(`${where}: ${what}`); console.log(`  PROBLEM  ${where}: ${what}`) }

if (!existsSync(path.join(ROOT, 'dist', '.vite', 'manifest.json'))) { console.error('Run npm run build first.'); process.exit(1) }
mkdirSync(SHOTS, { recursive: true })

// No email is sent from here: a stand-in keeps what it is given, and will
// not send one with this in it.
const WILL_NOT_GO = 'This one will not go.'
const emails = []
const mail = { async send(email) { const goes = !email.text.includes(WILL_NOT_GO); if (goes) emails.push(email); return goes } }

// The site three times: with something in every list, as it is first set
// up with no email yet, and locked as it is before launch.
const whole = createDb({ url: DATABASE, max: 1 })
const corners = []
async function corner(name, fill = async () => {}) {
  const schema = `check_${name}_${process.pid}_${Date.now().toString(36)}`
  await whole.rows(`create schema ${schema}`)
  const db = createDb({ url: DATABASE, schema, max: 5 })
  corners.push({ schema, db })
  await migrate(db)
  await fill(db)
  return db
}
const [full, fresh] = [await corner('full', fillWithInvented), await corner('fresh')]
const logged = []
const log = { log() {}, warn: (...w) => logged.push(w.join(' ')), error: (...w) => logged.push(w.join(' ')) }
const servers = []
async function start(options) {
  const server = createApp({ log, ...options }).listen(0, '127.0.0.1')
  servers.push(server)
  await once(server, 'listening')
  return `http://127.0.0.1:${server.address().port}`
}
const open = await start({ db: full, mail, formsTo: ['psa@example.org'] })
const asSetUp = await start({ db: fresh })
const locked = await start({ db: fresh, previewPassword: PASSWORD })
const listed = PAGES.filter(p => RENDER.has(p.key) && p.starts).map(p => ({ name: p.key, path: p.path }))
const pages = [...listed.map(p => ({ ...p, base: open })), { name: 'news-story', path: `/news/${STORY.slug}`, base: open }]
const everywhere = [...pages, { name: 'not-found', path: '/nothing-here', base: open, status: 404 }, { name: 'lock', path: '/', base: locked, status: 403 }]
const atFirst = ['story', 'awards', 'projects', 'news', 'alumni', 'about', 'events', 'business', 'pavilion'].map(key => ({ ...listed.find(p => p.name === key), name: `${key}-at-first`, base: asSetUp }))

// Told to draw 3D by itself, slowly, where the machine has nothing to do it
// with. A browser of someone's own would say that it would be slow, and
// the page would leave it. willing() has it answer one way or the other:
// no, but where the 3D is what is being looked at.
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const willing = (page, yes) => page.addInitScript((goes) => {
  const get = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, how) { return !goes && how?.failIfMajorPerformanceCaveat ? null : get.call(this, kind, how && { ...how, failIfMajorPerformanceCaveat: false }) }
}, yes)

// A page of a context of its own, listening for anything that goes wrong,
// handed to whatever wants to look at it and then closed. answers are the
// ones, other than a page as usual, that are meant to come.
async function visit(where, { base, path: to, status = 200 }, options, work, answers = [status]) {
  const meant = new RegExp(`status of (${answers.filter(a => a !== 200).join('|') || 'none'})\\b`)
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', ...options })
  const page = await context.newPage()
  await willing(page, false)
  page.on('pageerror', e => problem(where, `the script failed: ${e.message}`))
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !meant.test(m.text()) && !/GL Driver Message/.test(m.text())) problem(where, `the browser complained: ${m.text()}`) })
  // Taking a picture of a whole page makes the window tiny for an instant,
  // and the browser may ask for a phone's picture and then think better of
  // it. One that is wanted and does not come is found in look().
  page.on('requestfailed', r => { if (r.failure()?.errorText !== 'net::ERR_ABORTED' || !new URL(r.url()).pathname.startsWith('/pictures/')) problem(where, `did not load: ${r.url()}`) })
  page.on('request', r => { if (!r.url().startsWith(base) && !r.url().startsWith('data:')) problem(where, `asked another site: ${r.url()}`) })
  try {
    const res = await page.goto(base + to, { waitUntil: 'load' })
    if (res.status() !== status) problem(where, `answered ${res.status()}, not ${status}`)
    await page.evaluate(() => document.fonts.ready)
    return await work(page)
  } finally {
    await context.close()
  }
}

// Run in the page: what is on it, where, and how big. within is the part
// to look at, when the rest is behind something.
function look(within = 'body') {
  const part = document.querySelector(within)
  const wide = document.documentElement.clientWidth
  const found = []
  const say = (el) => {
    const words = (el.getAttribute?.('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40)
    return `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? `.${el.className.split(' ').join('.')}` : ''}${words ? ` "${words}"` : ''}`
  }
  // Kept for someone listening, and cut away for someone looking.
  const cutAway = (el) => { for (let e = el; e; e = e.parentElement) if (getComputedStyle(e).clipPath === 'inset(50%)') return true; return false }
  const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest('.skip, [aria-hidden="true"]:not([data-count-up])') && !cutAway(el)

  if (document.documentElement.scrollWidth > wide) found.push(`scrolls sideways (${document.documentElement.scrollWidth} in ${wide})`)

  // Every run of words, as the browser laid it out.
  const runs = []
  const walk = document.createTreeWalker(part, NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement
    if (!n.data.trim() || !shown(el)) continue
    const range = document.createRange()
    range.selectNodeContents(n)
    const style = getComputedStyle(el)
    const boxes = [...range.getClientRects()].filter(r => r.width > 1 && r.height > 1).map(r => ({ left: r.left + scrollX, right: r.right + scrollX, top: r.top + scrollY, bottom: r.bottom + scrollY }))
    if (!boxes.length) continue
    const size = parseFloat(style.fontSize)
    // How tall the letters are: capitals leave the foot of their line empty.
    const tall = style.textTransform === 'uppercase' ? size * 0.8 : size
    // Gold leaf is several golds, and is as clear as the darkest of them. A
    // shadow of its own would be drawn over it and dull it.
    if (style.backgroundClip === 'text' && style.textShadow !== 'none') found.push(`a shadow drawn over gold leaf: "${n.data.trim().slice(0, 40)}"`)
    const colours = style.backgroundClip === 'text' ? style.backgroundImage.match(/rgba?\([^)]*\)/g) : [style.color]
    runs.push({ el, node: n, words: n.data.replace(/\s+/g, ' ').trim().slice(0, 40), boxes, size, tall, bold: Number(style.fontWeight) >= 700, colours })
    if (size < 14) found.push(`words of ${size}px: "${n.data.trim().slice(0, 40)}"`)
    if (size < 16 && el.closest('main p:not(.badge, .place), main dd, main td, main th, main input, main label, main a.btn, .small')) found.push(`the page's own words are ${size}px: "${n.data.trim().slice(0, 40)}"`)
  }
  for (const r of runs) for (const b of r.boxes) if (b.left < -0.5 || b.right > wide + 0.5) { found.push(`cut off at the side: "${r.words}"`); break }
  // Words that spill out of the box that should hold them.
  for (const r of runs) {
    const box = r.el.closest('.btn, .badge, .card, .case, .feature, .slab, .sum-box, .box, .tile, .total-panel, .letter-paper, .form, .home, li, td, th, .field, .amount, .preset, .money, .calc-sum, .calc-total, .slab-said')
    if (!box) continue
    const b = box.getBoundingClientRect()
    if (r.boxes.some(x => x.left < b.left + scrollX - 1 || x.right > b.right + scrollX + 1 || x.top < b.top + scrollY - 1 || x.bottom > b.bottom + scrollY + 1)) found.push(`spills out of ${say(box)}: "${r.words}"`)
  }

  // Words the stylesheet puts in front of others, such as a winner's year,
  // which are not in the page to be looked at as the rest are.
  for (const el of part.querySelectorAll('*')) {
    const before = getComputedStyle(el, '::before')
    if (!/[\p{L}\p{N}]/u.test(before.content.replace(/^(none|normal)$/, '')) || !shown(el)) continue
    const run = runs.find(r => el.contains(r.el))
    const edge = el.getBoundingClientRect().left + scrollX + parseFloat(getComputedStyle(el).paddingLeft) + parseFloat(before.width)
    if (run && !(run.boxes[0].left - edge >= 6)) found.push(`${before.content} runs into "${run.words}"`)
  }

  // Pictures: each has come, and none is squeezed or stretched.
  for (const img of part.querySelectorAll('img')) {
    if (!shown(img)) continue
    const { width, height } = img.getBoundingClientRect()
    if (!img.complete || !img.naturalWidth) found.push(`a picture that did not come: ${img.currentSrc || img.src}`)
    else if (getComputedStyle(img).objectFit !== 'cover' && Math.abs(width / height / (img.naturalWidth / img.naturalHeight) - 1) > 0.02) found.push(`a picture out of shape, ${Math.round(width)} by ${Math.round(height)}: ${img.currentSrc}`)
  }

  // A phone zooms in on a box with smaller letters than this.
  const isTick = (el) => el.matches('[type=checkbox], [type=radio]')
  for (const el of part.querySelectorAll('input:not([type=hidden]), select, textarea')) {
    if (!shown(isTick(el) && el.labels[0] || el)) continue
    if (!isTick(el) && parseFloat(getComputedStyle(el).fontSize) < 16) found.push(`a box with letters of ${getComputedStyle(el).fontSize}: ${say(el)}`)
    if (!el.labels.length) found.push(`a box with no label: ${say(el)}`)
  }

  // Things to tap. A box to tick is as large as its label, all of which
  // can be pressed.
  const targets = [...part.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button]')].map(el => (isTick(el) && el.labels[0]) || el).filter(shown).map((el) => {
    const r = el.getBoundingClientRect()
    // A link in the run of a sentence is as tall as its line, and may be.
    const inSentence = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.closest('p') && el.closest('p').textContent.trim() !== el.textContent.trim()
    // One that runs on to a second line is two boxes and not one round both.
    const boxes = (inSentence ? [...el.getClientRects()] : [r]).map(b => ({ left: b.left + scrollX, right: b.right + scrollX, top: b.top + scrollY, bottom: b.bottom + scrollY }))
    return { el, inSentence, boxes, ...boxes[0] }
  })
  const own = targets.filter(t => !t.inSentence)
  for (const t of own) if (t.right - t.left < 43.5 || t.bottom - t.top < 43.5) found.push(`small to tap, ${Math.round(t.right - t.left)} by ${Math.round(t.bottom - t.top)}: ${say(t.el)}`)
  for (let i = 0; i < own.length; i++) {
    for (let j = i + 1; j < own.length; j++) {
      const [a, b] = [own[i], own[j]]
      const across = Math.max(a.left, b.left) - Math.min(a.right, b.right)
      const down = Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)
      if (across < 7.5 && down < 7.5) found.push(`${Math.round(Math.max(across, down))} between ${say(a.el)} and ${say(b.el)}`)
    }
  }

  // Words on top of other words, or under something that is tapped.
  const over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4
  const tight = (b, tall) => { const trim = Math.max(0, (b.bottom - b.top - tall) / 2); return { ...b, top: b.top + trim, bottom: b.bottom - trim } }
  for (let i = 0; i < runs.length; i++) {
    for (let j = i + 1; j < runs.length; j++) {
      if (runs[i].boxes.some(a => runs[j].boxes.some(b => over(tight(a, runs[i].tall), tight(b, runs[j].tall))))) found.push(`on top of each other: "${runs[i].words}" and "${runs[j].words}"`)
    }
    for (const t of targets) if (!t.el.contains(runs[i].el) && runs[i].boxes.some(a => t.boxes.some(b => over(tight(a, runs[i].tall), b)))) found.push(`"${runs[i].words}" runs under ${say(t.el)}`)
  }

  // For measuring how words stand out: where each is, and its colour.
  return { found, runs: runs.map(({ words, boxes, size, bold, colours }) => ({ words, boxes, large: size >= 24 || (bold && size >= 18.66), colours })), high: document.documentElement.scrollHeight }
}

// How well words stand out from what is really behind them. The page is
// drawn once with its words made clear, and the picture is measured
// behind each. A thin line passing behind a word is let go: what counts
// is the colour behind nine tenths of it.
const measurer = await (await browser.newContext()).newPage()
async function standOut(where, page, runs, fullPage = true) {
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('main *, header *, footer *')) {
      if (el instanceof SVGElement) continue
      if (getComputedStyle(el).backgroundClip === 'text') el.style.setProperty('background-image', 'none', 'important')
      el.style.setProperty('-webkit-text-fill-color', 'transparent', 'important')
    }
  })
  const picture = (await page.screenshot({ fullPage, type: 'png' })).toString('base64')
  await page.evaluate(() => { for (const el of document.querySelectorAll('main *, header *, footer *')) if (!(el instanceof SVGElement)) for (const what of ['background-image', '-webkit-text-fill-color']) el.style.removeProperty(what) })
  const poor = await measurer.evaluate(async ({ picture: data, runs: all }) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
    const draw = canvas.getContext('2d', { willReadFrequently: true })
    draw.drawImage(bitmap, 0, 0)
    const part = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
    const light = (r, g, b) => 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b)
    const out = []
    for (const run of all) for (const colour of run.colours) {
      const [r, g, b, alpha = 1] = colour.match(/[\d.]+/g).map(Number)
      let worst = Infinity
      for (const box of run.boxes) {
        const x = Math.max(0, Math.floor(box.left)), y = Math.max(0, Math.floor(box.top))
        const w = Math.min(canvas.width - x, Math.ceil(box.right - box.left)), h = Math.min(canvas.height - y, Math.ceil(box.bottom - box.top))
        if (w < 1 || h < 1) continue
        const px = draw.getImageData(x, y, w, h).data
        const ratios = []
        for (let i = 0; i < px.length; i += 4 * 3) {
          const mix = (c, k) => c * alpha + px[i + k] * (1 - alpha)
          const a = light(mix(r, 0), mix(g, 1), mix(b, 2)), c = light(px[i], px[i + 1], px[i + 2])
          ratios.push((Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05))
        }
        ratios.sort((p, q) => p - q)
        worst = Math.min(worst, ratios[Math.floor(ratios.length * 0.1)])
      }
      if (worst < (run.large ? 3 : 4.5) - 0.02) out.push(`stands out ${worst.toFixed(1)} to 1: "${run.words}"`)
    }
    return out
  }, { picture, runs })
  for (const p of poor) problem(where, p)
}

async function eachPage({ page: at, width }) {
  const where = `${at.name} at ${width}`
  await visit(where, at, { viewport: { width, height: WIDTHS[width] } }, async (page) => {
    // What is folded away is looked at too, and pictures further down are
    // not waited for until someone gets there.
    await page.evaluate(async () => {
      for (const d of document.querySelectorAll('details')) d.open = true
      const images = [...document.images]
      for (const i of images) i.loading = 'eager'
      await Promise.all(images.map(i => i.decode().catch(() => {})))
    })
    const { found, runs } = await page.evaluate(look)
    for (const f of found) problem(where, f)
    await page.screenshot({ path: path.join(SHOTS, `${at.name}-${width}.png`), fullPage: true })
    await standOut(where, page, runs)
  })
}

// A form, as someone would fill it in.
async function formOn({ page: at, width, script = true }) {
  const where = `the form on ${at.name} at ${width}${script ? '' : ' with no script'}`
  const { fields, thanks, at: part } = FORMS[at.name]
  // A site of its own, since only so many are taken from one connection.
  const base = await start({ db: full, mail, formsTo: ['psa@example.org'] })
  // What is typed in one of its boxes marks each email as this one: the
  // first that is not for a name or an address, or the name if there is none.
  const words = fields.find(f => !['name', 'email'].includes(f.id) && [undefined, 'line', 'words'].includes(f.kind))?.id || 'name'
  const first = fields.find(f => f.ask).id
  const slips = fields.filter(f => f.ask && f.id !== words).length + (words === 'name')
  const ticks = fields.find(f => f.kind === 'ticks')
  const height = WIDTHS[width]
  await visit(where, { ...at, base }, { viewport: { width, height }, javaScriptEnabled: script }, async (page) => {
    const opened = Date.now()
    const expect = async (what, ok) => { if (!await ok) problem(where, what) }
    const box = id => page.locator(`form.form [name="${id}"]`)
    const send = () => Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('form.form button').click()])
    // What is said is on the screen that comes back, and is where someone
    // listening to the page starts.
    async function answered(state, status) {
      const said = page.locator(`#${part}-said`)
      const place = await said.boundingBox()
      if (!place || place.y < 0 || place.y + Math.min(place.height, 60) > height) problem(where, `${state}: what is said is off the screen`)
      await expect(`${state}: the keyboard is not at what is said`, said.evaluate(el => el === document.activeElement))
      await expect(`${state}: its title does not say so`, page.title().then(t => t.startsWith(status)))
      await page.screenshot({ path: path.join(SHOTS, `form-${at.name}-${state}-${width}${script ? '' : '-no-script'}-screen.png`) })
      const { found, runs } = await page.evaluate(look)
      for (const f of found) problem(`${where}, ${state}`, f)
      await page.screenshot({ path: path.join(SHOTS, `form-${at.name}-${state}-${width}${script ? '' : '-no-script'}.png`), fullPage: true })
      if (script) await standOut(`${where}, ${state}`, page, runs)
      return said.innerText()
    }

    // The browser itself stops one with nothing in it.
    await page.locator('form.form button').click()
    await expect('sends itself with nothing in it', page.evaluate(id => document.activeElement.name === id && !document.querySelector('.form-said, .form-sent'), first))

    // One the browser lets through is looked at by the site.
    await page.evaluate(() => { document.querySelector('form.form').noValidate = true })
    await box('email').fill('ottoline')
    if (words !== 'name') await box(words).fill(`Marmalade. ${WILL_NOT_GO}`)
    if (ticks) await page.getByText(ticks.options[1], { exact: true }).last().click()
    await send()
    await answered('slips', 'Not sent: ')
    if (await page.locator('.field-wrong').count() !== slips) problem(where, 'does not name every slip')
    await expect('loses what was typed', box('email').inputValue().then(v => v === 'ottoline'))
    if (words !== 'name') await expect('loses what was typed', box(words).inputValue().then(v => v === `Marmalade. ${WILL_NOT_GO}`))
    if (ticks) await expect('loses what was ticked', page.locator(`form.form [name="${ticks.id}"]:checked`).evaluateAll((all, one) => all.length === 1 && all[0].value === one, ticks.options[1]))

    // Put right, and the email will not go.
    await page.waitForTimeout(Math.max(0, 3300 - (Date.now() - opened)))
    const name = words === 'name' ? `Ottoline Penhaligon. ${WILL_NOT_GO}` : 'Ottoline Penhaligon'
    await box('name').fill(name)
    await box('email').fill('ottoline@example.org')
    await send()
    if (/thank you/i.test(await answered('failed', 'Not sent: '))) problem(where, 'thanks someone for a message that did not go')
    await expect('loses what was typed when the email fails', box('name').inputValue().then(v => v === name))

    // Then it will. A refresh afterwards does not send it again.
    const text = `Marmalade, ${at.name} ${width} ${script}.`
    await box(words).fill(text)
    await send()
    if (!(await answered('sent', 'Sent: ')).includes(thanks)) problem(where, 'does not say it has gone')
    await page.reload()
    await expect('does not say so again after a refresh', page.locator('.form-sent').isVisible())
    const count = emails.filter(e => e.text.includes(text)).length
    if (count !== 1) problem(where, `sent ${count} emails, not one`)
  }, [422, 503])
}

// Someone listens to a page while it is used: from here on nothing is
// asked of any server, this one included, but another size of a picture.
const sendsNothing = (where, page) => page.on('request', r => { if (!/^\/pictures\/[a-z0-9.-]+$/.test(new URL(r.url()).pathname) || new URL(r.url()).search) problem(where, `sent something: ${r.url()}`) })

// The two calculators, with sums no one would type and some they would.
async function monthly(width) {
  const where = `the monthly calculator at ${width}`
  await visit(where, pages.find(p => p.name === 'monthly'), { viewport: { width, height: WIDTHS[width] }, hasTouch: width < 700 }, async (page) => {
    sendsNothing(where, page)
    const says = async (when, ...sums) => {
      const [each, year, enter] = await page.evaluate(() => ['each', 'year', 'enter'].map(k => document.querySelector(`[data-${k}]`).textContent))
      if ([each, year, enter].join() !== sums.join()) problem(where, `${when}: says ${each}, ${year} and ${enter}, not ${sums.join(', ')}`)
    }
    await says('to begin with', '£12.50', '£150', '£10')
    await page.locator('.amount', { hasText: '£25' }).click()
    await says('£25', '£31.25', '£375', '£25')
    await page.getByLabel(/I am a UK taxpayer/).click()
    await says('£25 with no Gift Aid', '£25', '£300', '£25')
    // By keyboard, as any set of choices is.
    await page.locator('.amount input:checked').focus()
    await page.keyboard.press('ArrowRight')
    await says('the next one along', '£50', '£600', '£50')
    const { found, runs } = await page.evaluate(look, 'main')
    for (const f of found) problem(where, f)
    await page.screenshot({ path: path.join(SHOTS, `calculator-monthly-${width}.png`) })
    await standOut(where, page, runs)
  })
}

async function double(width) {
  const where = `the gift calculator at ${width}`
  await visit(where, pages.find(p => p.name === 'double'), { viewport: { width, height: WIDTHS[width] }, hasTouch: width < 700, permissions: ['clipboard-read', 'clipboard-write'] }, async (page) => {
    sendsNothing(where, page)
    const typed = page.getByLabel('Your gift', { exact: true })
    const read = () => page.evaluate(() => ({ ...Object.fromEntries(['gift', 'aid', 'match'].map(k => [k, document.querySelector(`[data-part=${k}]`).textContent])), total: document.querySelector('[data-total]').textContent, bars: [...document.querySelectorAll('[data-bar]')].map(b => new DOMMatrix(getComputedStyle(b).transform).a) }))
    for (const [words, gift, aid, match, total] of [
      ['1,000', '£1,000', '£250', '£1,000', '£2,250'],
      ['', '£0', '£0', '£0', '£0'],
      ['-50', '£0', '£0', '£0', '£0'],
      ['ten', '£0', '£0', '£0', '£0'],
      ['0.01', '£0.01', '£0', '£0.01', '£0.02'],
      ['999999999', '£999,999,999', '£249,999,999.75', '£999,999,999', '£2,249,999,997.75'],
    ]) {
      await typed.fill(words)
      await page.waitForTimeout(50)
      const said = await read()
      if ([said.gift, said.aid, said.match, said.total].join() !== [gift, aid, match, total].join()) problem(where, `of "${words}" it says ${JSON.stringify(said)}`)
      const whole = said.bars.reduce((a, b) => a + b, 0)
      if (said.bars.some(b => !(b >= 0 && b <= 1)) || Math.abs(whole - (total === '£0' ? 0 : 1)) > 0.01) problem(where, `of "${words}" its bars are ${said.bars.join(', ')}`)
      for (const f of (await page.evaluate(look, 'main')).found) problem(`${where}, with "${words}"`, f)
      if (words.length > 8) await page.screenshot({ path: path.join(SHOTS, `calculator-double-${width}.png`) })
    }
    await page.getByRole('button', { name: '£100', exact: true }).click()
    await page.getByLabel(/My employer matches/).click()
    const { total } = await read()
    if (total !== '£125' || await typed.inputValue() !== '100') problem(where, `£100 with Gift Aid alone comes to ${total}`)
    // The ready-made email, copied as it reads.
    const copy = page.getByRole('button', { name: 'Copy the words' })
    await copy.click()
    await page.getByRole('button', { name: 'Copied' }).waitFor()
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    if (!/^Hello,\n\nI have made a donation .*\n\nThank you\.$/s.test(copied)) problem(where, `copies this: ${copied}`)
  })
}

// The terrace: one slab at a time in gold, and what is said of it.
async function slabs(width) {
  const where = `the slabs at ${width}`
  await visit(where, pages.find(p => p.name === 'pavilion'), { viewport: { width, height: WIDTHS[width] }, hasTouch: width < 700 }, async (page) => {
    sendsNothing(where, page)
    const across = await page.locator('.paving-slabs').first().evaluate(row => new Set([...row.children].map(s => Math.round(s.getBoundingClientRect().left))).size)
    if (across !== (width < 600 ? 5 : 10)) problem(where, `has ${across} across`)
    const slab = (row, column) => page.locator(`[data-slab="Row ${row}, slab ${column}"]`)
    const said = async (when, name, words) => {
      const [n, w] = await page.evaluate(() => ['name', 'words'].map(k => document.querySelector(`[data-slab-${k}]`).textContent))
      if (n !== name || !words.test(w)) problem(where, `${when}: says "${n}", "${w}"`)
    }
    await slab(1, 2).click()
    await said('one slab', 'Row 1, slab 2', /with your mark on it/)
    await slab(6, 9).focus()
    await page.keyboard.press('Enter')
    await said('another, by keyboard', 'Row 6, slab 9', /with your mark on it/)
    const pressed = await page.locator('.slab[aria-pressed=true]').evaluateAll(all => all.map(s => s.dataset.slab).join())
    if (pressed !== 'Row 6, slab 9') problem(where, `has these in gold: ${pressed}`)
    const { found, runs } = await page.evaluate(look, 'main')
    for (const f of found) problem(where, f)
    await page.screenshot({ path: path.join(SHOTS, `slabs-${width}.png`), fullPage: true })
    await slab(2, 4).click()
    await said('one that is bought', 'Row 2, slab 4', /^Gold already: The Quince family\.$/)
    await slab(6, 9).click()
    await slab(6, 9).click()
    await said('the same one twice', 'Pick a slab', /how yours would look/)
    if (await page.locator('.slab[aria-pressed=true]').count()) problem(where, 'one is still in gold')
    await slab(6, 9).click()
    await standOut(where, page, runs)
  })
}

// The words on a page, for comparing it with and without its script. What
// belongs to the script, and what stands in for it, is left out.
const wordsShown = (page) => page.evaluate(() => {
  for (const e of document.querySelectorAll('.with-script, .without-script')) e.remove()
  return [...document.querySelectorAll('main, footer')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).join(' | ')
})

async function menu({ width, height }) {
  const where = `the menu at ${width} by ${height}`
  await visit(where, pages[0], { viewport: { width, height }, hasTouch: width < 700 }, async (page) => {
    const button = page.getByRole('button', { name: 'Menu', exact: true })
    const panel = page.locator('[data-menu-panel]')
    const expect = async (what, ok) => { if (!await ok) problem(where, what) }
    await expect('is open before it is asked for', panel.isHidden())
    await expect('is not said to be closed', button.getAttribute('aria-expanded').then(a => a === 'false'))
    await (width < 700 ? button.tap() : button.click())
    await expect('does not open', panel.isVisible())
    for (const f of (await page.evaluate(look, 'header')).found) problem(where, f)
    const box = await panel.boundingBox()
    if (Math.round(box.width) !== width) problem(where, `is ${box.width} wide`)
    if (box.y + box.height > height + 1) problem(where, 'runs off the bottom of the screen')
    const lefts = await panel.locator('.menu-group').evaluateAll(gs => new Set(gs.map(g => Math.round(g.getBoundingClientRect().left))).size)
    if (width < 600 && lefts !== 1) problem(where, `is ${lefts} columns`)
    const inside = await panel.evaluate((p) => { p.scrollTop = 1e5; return { scrolls: p.scrollHeight > p.clientHeight + 1, moved: p.scrollTop > 0 } })
    if (inside.scrolls && !inside.moved) problem(where, 'does not scroll inside itself')
    await page.screenshot({ path: path.join(SHOTS, `menu-${width}x${height}.png`) })
    await page.keyboard.press('Escape')
    await expect('does not close with Escape', panel.isHidden())
    await expect('does not give the keyboard back to the button', button.evaluate(b => b === document.activeElement))
    // By keyboard: open, and the next stop is the first link in it.
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await expect('is not next after its button', page.evaluate(() => Boolean(document.activeElement.closest('[data-menu-panel]'))))
    await expect('has no ring round the link the keyboard is on', page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none'))
    // Pressing the page closes it, where it leaves any page to press.
    if (box.y + box.height < height - 10) {
      await page.mouse.click(width / 2, height - 5)
      await expect('does not close when the page is pressed', panel.isHidden())
      await button.click()
    }
    await panel.getByRole('link', { name: 'About the PSA' }).click()
    await page.waitForURL('**/about')
    await expect('is open on the page it led to', page.locator('[data-menu-panel]').isHidden())
  })
}

async function withoutScript(at) {
  const where = `${at.name} with no script`
  const shown = await visit(where, at, {}, wordsShown)
  await visit(where, at, { javaScriptEnabled: false }, async (page) => {
    // Nothing is shown that would do nothing.
    const [controls, instead] = await page.evaluate(() => ['.with-script', '.without-script'].map(q => [...document.querySelectorAll(q)].filter(e => e.checkVisibility()).length))
    if (controls || instead !== await page.locator('.without-script').count()) problem(where, `shows ${controls} things that need one, and ${instead} instead of them`)
    if (at.name === 'monthly') await page.screenshot({ path: path.join(SHOTS, 'calculator-monthly-no-script.png') })
    if (await wordsShown(page) !== shown) problem(where, 'its words are not the same')
    if (at.status === 403) return
    await page.getByRole('link', { name: 'Menu', exact: true }).click()
    if (!page.url().endsWith('#every-page') || !await page.locator('#every-page').isVisible()) problem(where, 'Menu does not lead to the list of pages')
  })
}

async function movement(at) {
  await visit(`${at.name}, still`, at, {}, async (page) => {
    const count = await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)
    if (count) problem(`${at.name}, still`, `${count} things move where movement is not wanted`)
  })
  const where = `${at.name}, moving`
  await visit(where, at, { reducedMotion: 'no-preference' }, async (page) => {
    // Down the page as someone would go. A moment later nothing is left
    // faded, and a figure that counts up has reached what it should be.
    const high = await page.evaluate(() => document.documentElement.scrollHeight)
    for (let y = 0; y < high; y += 500) { await page.evaluate(to => window.scrollTo({ top: to, behavior: 'instant' }), y); await page.waitForTimeout(120) }
    for (const figure of await page.locator('[data-count-up]').all()) {
      await figure.scrollIntoViewIfNeeded()
      await page.waitForTimeout(1900)
      const [now, total] = await figure.evaluate(e => [e.textContent, e.previousElementSibling.textContent])
      if (now !== total) problem(where, `counts to ${now}, not ${total}`)
    }
    await page.waitForTimeout(700)
    const faded = await page.locator('.rise').evaluateAll(all => all.filter(e => Number(getComputedStyle(e).opacity) < 0.99).map(e => e.textContent.trim().slice(0, 30)))
    for (const f of faded) problem(where, `still faded after it was seen: "${f}"`)
  })
}

async function loading(at) {
  const where = `${at.name}, loading on a phone`
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
  const page = await context.newPage()
  const wire = await context.newCDPSession(page)
  await wire.send('Network.enable')
  let [bytes, pictures] = [0, 0]
  const isPicture = new Set()
  wire.on('Network.requestWillBeSent', e => { if (new URL(e.request.url).pathname.startsWith('/pictures/')) isPicture.add(e.requestId) })
  wire.on('Network.loadingFinished', e => { if (isPicture.has(e.requestId)) pictures += e.encodedDataLength; else bytes += e.encodedDataLength })
  // A slow phone signal, so that fonts and pictures arrive after the words.
  await wire.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200 * 1024, uploadThroughput: 90 * 1024 })
  await page.addInitScript(() => { window.jumped = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.jumped += e.value }).observe({ type: 'layout-shift', buffered: true }) })
  await page.goto(at.base + at.path, { waitUntil: 'networkidle' })
  await page.waitForTimeout(400)
  const jumped = await page.evaluate(() => window.jumped)
  if (jumped > 0.05) problem(where, `things jump about (${jumped.toFixed(3)})`)
  if (bytes > MOST_BYTES) problem(where, `${Math.round(bytes / 1024)} KB, over ${MOST_BYTES / 1024}`)
  if (pictures > MOST_PICTURES) problem(where, `${Math.round(pictures / 1024)} KB of pictures before anyone has scrolled, over ${MOST_PICTURES / 1024}`)
  console.log(`  ${at.name}: ${Math.round(bytes / 1024)} KB on a phone and ${Math.round(pictures / 1024)} KB of pictures, layout movement ${jumped.toFixed(3)}`)
  await context.close()
}

// One page fades into the next where movement is welcome, and not where it
// is not. Either way the next page is there.
async function fading(reducedMotion) {
  const where = `from page to page, ${reducedMotion === 'reduce' ? 'still' : 'moving'}`
  await visit(where, pages[0], { reducedMotion }, async (page) => {
    await page.addInitScript(() => window.addEventListener('pagereveal', e => { window.faded = Boolean(e.viewTransition) }))
    await page.goto(open + pages[0].path, { waitUntil: 'load' })
    await page.getByRole('contentinfo').getByRole('link', { name: 'About the PSA' }).click()
    await page.waitForURL('**/about')
    // The browser says so as it first shows the page, which may be a moment yet.
    const faded = await (await page.waitForFunction(() => window.faded !== undefined && { it: window.faded })).evaluate(f => f.it)
    if (faded !== (reducedMotion !== 'reduce')) problem(where, faded ? 'pages fade' : 'pages do not fade')
  })
}

// A page with a picture in 3D, in a browser that would draw one. begun is
// the class of a page it has been put on, and most is what it may weigh.
// light() is called when all of it has been seen, and says what it came to.
async function in3d(where, { name, begun, most }, { width, height }, work) {
  const at = pages.find(p => p.name === name)
  await visit(where, { ...at, path: '/about' }, { viewport: { width, height }, reducedMotion: 'no-preference', hasTouch: width < 700 }, async (page) => {
    await willing(page, true)
    await page.addInitScript(() => {
      window.jumped = 0
      new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.jumped += e.value }).observe({ type: 'layout-shift', buffered: true })
    })
    const wire = await page.context().newCDPSession(page)
    await wire.send('Network.enable')
    const is3d = new Set()
    let bytes = 0
    wire.on('Network.requestWillBeSent', e => { if (/^\/assets\/(?!site-|barlow|lora)/.test(new URL(e.request.url).pathname)) is3d.add(e.requestId) })
    wire.on('Network.loadingFinished', e => { if (is3d.has(e.requestId)) bytes += e.encodedDataLength })
    await page.goto(at.base + at.path, { waitUntil: 'networkidle' })
    await page.waitForSelector(begun)
    if (is3d.size) problem(where, 'is fetched before anyone has begun to scroll')
    await work(page, async () => {
      if (bytes > most) problem(where, `${Math.round(bytes / 1024)} KB, over ${most / 1024}`)
      const jumped = await page.evaluate(() => window.jumped)
      if (jumped > 0.02) problem(where, `things jump about (${jumped.toFixed(3)})`)
      console.log(`  ${where}: ${Math.round(bytes / 1024)} KB, layout movement ${jumped.toFixed(3)}`)
    })
  })
}
const stopDrawing = (page) => page.evaluate(() => document.querySelector('.stage-canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())

// The walk round the fields on the home page, in 3D, from stop to stop.
async function walkRound({ width, height, stops }) {
  const where = `the walk at ${width} by ${height}`
  await in3d(where, { name: 'home', begun: '.walking', most: MOST_WALK }, { width, height }, async (page, light) => {
    const read = () => page.evaluate(() => {
      const root = document.querySelector('.walking'), stage = root.querySelector('[data-stage]').getBoundingClientRect()
      const line = new DOMMatrix(getComputedStyle(root.querySelector('.walk-line')).transform).a
      return { stage: { top: stage.top, left: stage.left, width: stage.width, height: stage.height, bottom: stage.bottom }, along: line * (root.querySelectorAll('[data-stop]').length - 1), y: scrollY, wide: document.documentElement.scrollWidth }
    })
    const names = await page.locator('.walking [data-stop]').evaluateAll(all => all.map(s => s.dataset.stop))
    if (names.join() !== 'hello,goals,tables,posts,water,covers,give') problem(where, `goes to ${names.join(', ')}`)
    const seen = new Set()
    for (const name of stops) {
      const i = names.indexOf(name)
      // As a visitor would: this stop's words where words are read. They
      // rise a little as they come, so it is done twice.
      const goTo = () => page.evaluate((n) => {
        const root = document.querySelector('.walking'), stage = root.querySelector('[data-stage]').getBoundingClientRect(), stop = root.querySelector(`[data-stop=${n}]`).getBoundingClientRect()
        const line = stage.width < innerWidth * 0.9 ? innerHeight * 0.5 : stage.height + (innerHeight - stage.height) * 0.44
        window.scrollTo({ top: scrollY + (stop.top + stop.bottom) / 2 - line, behavior: 'instant' })
      }, name)
      await goTo()
      await page.waitForFunction(() => document.querySelector('.walking .stage.on'), null, { timeout: 60000 })
      await page.waitForTimeout(700)
      await goTo()
      await page.waitForFunction(([to, of]) => Math.abs(new DOMMatrix(getComputedStyle(document.querySelector('.walk-line')).transform).a * of - to) < 0.03, [i, names.length - 1], { timeout: 60000 })
      const now = await read()
      const { found, runs } = await page.evaluate(look, `.walking [data-stop=${name}]`)
      for (const f of found) problem(`${where}, ${name}`, f)
      if (now.wide > width) problem(where, `${name}: scrolls sideways`)
      if (width < 900) {
        if (Math.abs(now.stage.top) > 1) problem(where, `${name}: the fields are not at the top of the screen`)
        if (now.stage.height > height / 2 + 1 || height - now.stage.height < 320) problem(where, `${name}: the fields take ${Math.round(now.stage.height)} of ${height}`)
      }
      // Its words are on the screen, not behind the fields, and can be read.
      const here = runs.map(r => ({ ...r, boxes: r.boxes.map(b => ({ ...b, top: b.top - now.y, bottom: b.bottom - now.y })).filter(b => b.top > (width < 900 ? now.stage.bottom + 32 : 0) && b.bottom < height) })).filter(r => r.boxes.length)
      if (!here.length) problem(where, `${name}: none of its words can be seen`)
      const file = path.join(SHOTS, `walk-${name}-${width}.png`)
      seen.add((await page.screenshot({ path: file, clip: { x: Math.max(0, now.stage.left), y: Math.max(0, now.stage.top), width: now.stage.width, height: now.stage.height } })).length)
      await page.screenshot({ path: file })
      await standOut(`${where}, ${name}`, page, here, false)
    }
    if (seen.size !== stops.length || Math.min(...seen) < 60000) problem(where, `shows the same thing, or nothing (${[...seen].join(', ')})`)
    await light()

    // The 3D is taken away. The cards come back, with the visitor still
    // at the one they were reading.
    const place = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(document.querySelector('[data-stop=goals]').getBoundingClientRect().top)))))
    await page.evaluate(() => document.querySelector('[data-stop=goals]').scrollIntoView({ block: 'center', behavior: 'instant' }))
    await page.waitForTimeout(1000)
    const before = await place()
    await stopDrawing(page)
    await page.waitForSelector('.walking', { state: 'detached' })
    const after = await place()
    if (Math.abs(after - before) > height * 0.5) problem(where, `when it stops, the words being read move ${Math.round(after - before)} pixels`)
    if (!await page.locator('.case[data-stop=goals] .picture').isVisible() || await page.locator('.walk-only').first().isVisible()) problem(where, 'when it stops, the cards do not come back as they were')
  })
}

// The pavilion's terrace in 3D, over the grid of buttons. A slab picked in
// either is the one picked in the other.
async function terraceOver({ width, height }) {
  const where = `the terrace in 3D at ${width} by ${height}`
  await in3d(where, { name: 'pavilion', begun: '.terracing', most: MOST_TERRACE }, { width, height }, async (page, light) => {
    const read = () => page.evaluate(() => {
      const box = (q) => { const { top, left, width: w, height: h, bottom } = document.querySelector(q).getBoundingClientRect(); return { top, left, width: w, height: h, bottom } }
      const words = (q) => document.querySelector(q).textContent
      const grid = [...document.querySelectorAll('[data-slab]')]
      return {
        band: box('[data-terrace]'), stage: box('[data-stage]'), grid: box('.paving'), y: scrollY, wide: document.documentElement.scrollWidth,
        slabs: grid.map(s => ({ row: Number(s.dataset.row), column: Number(s.dataset.column), name: s.dataset.slab })),
        pressed: grid.filter(s => s.getAttribute('aria-pressed') === 'true').map(s => s.dataset.slab).join(), said: words('[data-slab-name]'), at: words('.terrace-at'), shown: Number(getComputedStyle(document.querySelector('.terrace-at')).opacity),
      }
    })
    const show = async (name) => {
      const { stage } = await read()
      const clip = { x: stage.left, y: Math.max(0, stage.top), width: stage.width, height: stage.height }
      const picture = await page.screenshot({ clip })
      await page.screenshot({ path: path.join(SHOTS, `terrace-${name}-${width}.png`) })
      return picture.length
    }
    // Its words first, just under the picture.
    await page.evaluate(() => window.scrollTo({ top: scrollY + document.querySelector('[data-terrace]').getBoundingClientRect().top + 1, behavior: 'instant' }))
    await page.waitForFunction(() => document.querySelector('.terracing .stage.on'), null, { timeout: 60000 })
    sendsNothing(where, page)
    await page.waitForTimeout(1500)
    const { found, runs } = await page.evaluate(look, '.terrace')
    for (const f of found) problem(where, f)
    let now = await read()
    if (now.wide > width) problem(where, 'scrolls sideways')
    if (Math.abs(now.stage.top) > 1 || Math.abs(now.stage.width - width) > 1) problem(where, `the terrace is not across the top of the screen (${JSON.stringify(now.stage)})`)
    if (now.stage.height > height / 2 + 1 || height - now.stage.height < 320) problem(where, `the terrace takes ${Math.round(now.stage.height)} of ${height}`)
    const here = runs.map(r => ({ ...r, boxes: r.boxes.map(b => ({ ...b, top: b.top - now.y, bottom: b.bottom - now.y })).filter(b => b.top > now.stage.bottom && b.bottom < height) })).filter(r => r.boxes.length)
    if (here.length < 3) problem(where, 'its words are not under it')
    await standOut(where, page, here, false)
    const empty = await show('empty')

    // Then the grid. One is picked there, and is said over the picture too.
    await page.evaluate(() => window.scrollTo({ top: scrollY + document.querySelector('.paving').getBoundingClientRect().top - document.querySelector('[data-stage]').getBoundingClientRect().height - 24, behavior: 'instant' }))
    await page.locator('[data-slab="Row 1, slab 2"]').click()
    await page.waitForTimeout(3200)
    now = await read()
    if ([now.pressed, now.said, now.at].some(w => w !== 'Row 1, slab 2') || now.shown < 0.99) problem(where, `picked in the grid: "${now.pressed}", "${now.said}", and over the picture "${now.at}"`)
    if (await show('picked') === empty) problem(where, 'the picture has not changed for the slab that was picked')
    // The same one again is put back.
    await page.locator('[data-slab="Row 1, slab 2"]').click()
    await page.waitForTimeout(3200)
    now = await read()
    if (now.pressed || now.at || now.shown > 0.01) problem(where, `put back: "${now.pressed}", and over the picture "${now.at}"`)

    // Then two in the picture itself, where the plan says that they are.
    for (const name of ['Row 5, slab 3', 'Row 2, slab 4']) {
      const plan = layOut(now.slabs)
      const i = now.slabs.findIndex(s => s.name === name)
      const picked = now.slabs.findIndex(s => s.name === now.pressed)
      const s = seen(viewOf(plan, now.stage.width / now.stage.height, { slab: picked, down: (height * 0.4 - now.band.top) / now.band.height }), now.stage.width / now.stage.height, { ...plan.at[i], z: 0.05 })
      const on = [now.stage.left + (1 + s.across) / 2 * now.stage.width, now.stage.top + (1 - s.up) / 2 * now.stage.height]
      await (width < 700 ? page.touchscreen.tap(...on) : page.mouse.click(...on))
      await page.waitForTimeout(3200)
      now = await read()
      // One that is bought is gold already, and says whose it is.
      const bought = name === 'Row 2, slab 4'
      if (now.said !== name || now.pressed !== (bought ? '' : name) || now.at !== (bought ? `${name}: The Quince family` : name)) problem(where, `${name}, pressed in the picture: "${now.pressed}", "${now.said}", and over the picture "${now.at}"`)
      await show(bought ? 'bought' : 'pressed')
    }
    await light()

    // The 3D is taken away. The grid is as it was, with the visitor still at it.
    const before = now.grid.top
    await stopDrawing(page)
    await page.waitForSelector('.terracing', { state: 'detached' })
    await page.waitForTimeout(200)
    const after = await page.evaluate(() => document.querySelector('.paving').getBoundingClientRect().top)
    if (Math.abs(after - before) > 2) problem(where, `when it stops, the grid moves ${Math.round(after - before)} pixels`)
    await page.locator('[data-slab="Row 6, slab 9"]').click()
    if (await page.locator('[data-slab-name]').textContent() !== 'Row 6, slab 9' || await page.locator('.terrace-at, .stage-canvas').count()) problem(where, 'when it stops, the grid is not as it was')
  })
}

// Where 3D is not wanted or will not run, it is never begun, and nothing
// is fetched for it.
const WITHOUT = {
  walk: { path: '/', part: '[data-walk]', begun: '.walking', instead: '.case[data-stop=goals] .picture' },
  terrace: { path: '/pave-the-pavilion', part: '[data-terrace]', begun: '.terracing', instead: '.slab >> nth=0' },
}
async function no3d({ of, why, width = 390, height = 844, to = '', draws = true, ...options }) {
  const where = `no ${of}, ${why}`
  const { path: at, part, begun, instead } = WITHOUT[of]
  await visit(where, { base: open, path: '/about' }, { viewport: { width, height }, reducedMotion: 'no-preference', ...options }, async (page) => {
    await willing(page, draws)
    page.on('request', r => { if (/\/assets\/(scene|things|ground)/.test(r.url())) problem(where, `fetched ${r.url()}`) })
    await page.goto(open + at + to, { waitUntil: 'networkidle' })
    await page.evaluate(q => document.querySelector(q).scrollIntoView({ behavior: 'instant' }), part)
    await page.waitForTimeout(1800)
    if (await page.locator(begun).count() || await page.locator('.stage-canvas').count()) problem(where, 'it began')
    if (!await page.locator(instead).isVisible()) problem(where, 'what is there without it is not there')
  })
}

async function lock() {
  const where = 'the lock'
  await visit(where, { ...everywhere.at(-1), path: '/about' }, {}, async (page) => {
    await page.getByLabel('Password').fill('not this')
    await page.getByRole('button', { name: 'Open the site' }).click()
    if (!await page.getByRole('alert').isVisible()) problem(where, 'says nothing of a wrong password')
    for (const f of (await page.evaluate(look)).found) problem(`${where}, after a wrong password`, f)
    await page.screenshot({ path: path.join(SHOTS, 'lock-wrong-390.png'), fullPage: true })
    await page.getByLabel('Password').fill(PASSWORD)
    await page.keyboard.press('Enter')
    await page.waitForURL('**/about')
    if (!/Parents and staff/.test(await page.getByRole('heading', { level: 1 }).textContent())) problem(where, 'does not open on the page asked for')
    await page.getByRole('contentinfo').getByRole('link', { name: 'Home' }).click()
    if (!/Celebrating/.test(await page.getByRole('heading', { level: 1 }).textContent())) problem(where, 'asks again on the next page')
  })
}

const parts = {
  // The forms wait for their seconds to pass, so they start first.
  forms: pages.filter(p => FORMS[p.name]).flatMap(p => [[320], [390], [1440], [360, false]].map(([width, script]) => () => formOn({ page: p, width, script }))),
  pages: everywhere.flatMap(p => Object.keys(WIDTHS).map(w => () => eachPage({ page: p, width: Number(w) }))),
  first: atFirst.flatMap(p => [360, 1440].map(width => () => eachPage({ page: p, width }))),
  menu: [[320, 568], [360, 740], [390, 300], [768, 1024], [1440, 900]].map(([width, height]) => () => menu({ width, height })),
  used: [320, 390, 1440].flatMap(width => [() => monthly(width), () => double(width), () => slabs(width)]),
  script: everywhere.map(p => () => withoutScript(p)),
  moving: everywhere.map(p => () => movement(p)),
  loading: everywhere.map(p => () => loading(p)),
  fading: ['reduce', 'no-preference'].map(wish => () => fading(wish)),
  walk: [
    { width: 390, height: 844, stops: ['hello', 'goals', 'covers'] },
    { width: 360, height: 640, stops: ['tables', 'give'] },
    { width: 1440, height: 900, stops: ['hello', 'posts', 'water'] },
  ].map(way => () => walkRound(way)).concat([
    { why: 'where less movement is wanted', reducedMotion: 'reduce' },
    { why: 'where 3D would be slow', draws: false },
    { why: 'on a phone on its side', width: 740, height: 360 },
    { why: 'for someone sent further down the page', to: '#ways' },
  ].map(way => () => no3d({ of: 'walk', ...way }))),
  terrace: [[390, 844], [360, 640], [1440, 900]].map(([width, height]) => () => terraceOver({ width, height })).concat([
    { why: 'where less movement is wanted', reducedMotion: 'reduce' },
    { why: 'where 3D would be slow', draws: false },
  ].map(way => () => no3d({ of: 'terrace', ...way }))),
  lock: [lock],
}
const only = (process.env.CHECK_ONLY || '').split(',').filter(Boolean)
for (const part of only) if (!parts[part]) { console.error(`There is no part called ${part}.`); process.exit(1) }
const jobs = Object.entries(parts).flatMap(([part, list]) => (!only.length || only.includes(part) ? list : []))
const began = Date.now()
try {
  // 3D is drawn by the processor here, which leaves little for anything
  // beside it, so it comes last and by itself.
  const is3d = (job) => parts.walk.includes(job) || parts.terrace.includes(job)
  for (const queue of [jobs.filter(j => !is3d(j)), jobs.filter(is3d)]) {
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        try { await job(); done += 1 } catch (err) { problem('a check could not finish', err.stack.split('\n').slice(0, 3).join(' ')) }
      }
    }))
  }
  for (const l of logged) problem('the site logged something', l)
} finally {
  await browser.close()
  for (const s of servers) { s.close(); s.closeAllConnections() }
  for (const { schema, db } of corners) { await db.close(); await whole.rows(`drop schema ${schema} cascade`) }
  await whole.close()
}
console.log(`${done} of ${jobs.length} checks finished in ${Math.round((Date.now() - began) / 1000)} seconds, with ${problems.length ? `${problems.length} problems` : 'no problems'}. Pictures are in ${path.relative(process.cwd(), SHOTS) || SHOTS}.`)
process.exitCode = problems.length || done !== jobs.length ? 1 : 0
