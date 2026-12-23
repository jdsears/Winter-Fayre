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
//   picture the browser draws: 4.5 to 1, or 3 to 1 for large ones;
//   nothing is asked of any other site, nothing fails to load, and the
//   browser has nothing to complain of.
//
// Then: the menu, by finger and by keyboard; each form, with a slip in it,
// when the email will not go, and sent; the same words with no script;
// nothing moving where movement is not wanted, and everything on show once
// it has moved; nothing jumping as the page loads; and how much a phone
// has to fetch.
//
// It starts the site itself, on a corner of the database in
// TEST_DATABASE_URL, and takes the corner away afterwards. Run it after
// a build (npm run check does both). Pictures go to CHECK_SCREENSHOTS
// (./screenshots, which git ignores). It uses the Playwright installed on
// the machine, which is not one of the site's dependencies.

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
import { fillWithInvented, STORY } from '../tests/support/invented.js'

const { chromium } = createRequire(import.meta.url)('playwright')
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SHOTS = path.resolve(process.env.CHECK_SCREENSHOTS || path.join(ROOT, 'screenshots'))
const DATABASE = process.env.TEST_DATABASE_URL || 'postgres://psa:psa@127.0.0.1:5432/psa_test'
const WIDTHS = { 320: 568, 360: 740, 375: 667, 390: 844, 512: 700, 720: 560, 768: 1024, 1024: 768, 1440: 900 }
const PASSWORD = 'an invented password'
// A phone's first load, in bytes, before any photograph or 3D.
const MOST_BYTES = 250 * 1024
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
const atFirst = ['story', 'awards', 'projects', 'news', 'alumni', 'about'].map(key => ({ ...listed.find(p => p.name === key), name: `${key}-at-first`, base: asSetUp }))

const browser = await chromium.launch()

// A page of a context of its own, listening for anything that goes wrong,
// handed to whatever wants to look at it and then closed. answers are the
// ones, other than a page as usual, that are meant to come.
async function visit(where, { base, path: to, status = 200 }, options, work, answers = [status]) {
  const meant = new RegExp(`status of (${answers.filter(a => a !== 200).join('|') || 'none'})\\b`)
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', ...options })
  const page = await context.newPage()
  page.on('pageerror', e => problem(where, `the script failed: ${e.message}`))
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !meant.test(m.text())) problem(where, `the browser complained: ${m.text()}`) })
  page.on('requestfailed', r => problem(where, `did not load: ${r.url()}`))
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
    runs.push({ el, node: n, words: n.data.replace(/\s+/g, ' ').trim().slice(0, 40), boxes, size, tall, bold: Number(style.fontWeight) >= 700, colour: style.color })
    if (size < 14) found.push(`words of ${size}px: "${n.data.trim().slice(0, 40)}"`)
    if (size < 16 && el.closest('main p:not(.badge, .place), main dd, main td, main th, main input, main label, main a.btn, .small')) found.push(`the page's own words are ${size}px: "${n.data.trim().slice(0, 40)}"`)
  }
  for (const r of runs) for (const b of r.boxes) if (b.left < -0.5 || b.right > wide + 0.5) { found.push(`cut off at the side: "${r.words}"`); break }
  // Words that spill out of the box that should hold them.
  for (const r of runs) {
    const box = r.el.closest('.btn, .badge, .card, .deep-card, .way, .sum, .sum-box, .total-box, .total-panel, .appeal-card, .date-box, .spirit > div, .form, .home, li, td, th, .field')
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

  // A phone zooms in on a box with smaller letters than this.
  for (const el of part.querySelectorAll('input:not([type=hidden]), select, textarea')) {
    if (!shown(el)) continue
    if (parseFloat(getComputedStyle(el).fontSize) < 16) found.push(`a box with letters of ${getComputedStyle(el).fontSize}: ${say(el)}`)
    if (!el.labels.length) found.push(`a box with no label: ${say(el)}`)
  }

  // Things to tap.
  const targets = [...part.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button]')].filter(shown).map((el) => {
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
  return { found, runs: runs.map(({ words, boxes, size, bold, colour }) => ({ words, boxes, large: size >= 24 || (bold && size >= 18.66), colour })), high: document.documentElement.scrollHeight }
}

// How well words stand out from what is really behind them. The page is
// drawn once with its words made clear, and the picture is measured
// behind each. A thin line passing behind a word is let go: what counts
// is the colour behind nine tenths of it.
const measurer = await (await browser.newContext()).newPage()
async function standOut(where, page, runs) {
  await page.evaluate(() => { for (const el of document.querySelectorAll('main *, header *, footer *')) if (!(el instanceof SVGElement)) el.style.setProperty('-webkit-text-fill-color', 'transparent', 'important') })
  const picture = (await page.screenshot({ fullPage: true, type: 'png' })).toString('base64')
  const poor = await measurer.evaluate(async ({ picture: data, runs: all }) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
    const draw = canvas.getContext('2d', { willReadFrequently: true })
    draw.drawImage(bitmap, 0, 0)
    const part = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
    const light = (r, g, b) => 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b)
    const out = []
    for (const run of all) {
      const [r, g, b, alpha = 1] = run.colour.match(/[\d.]+/g).map(Number)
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
    // What is folded away is looked at too.
    await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true })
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
  const height = WIDTHS[width]
  await visit(where, at, { viewport: { width, height }, javaScriptEnabled: script }, async (page) => {
    const opened = Date.now()
    const expect = async (what, ok) => { if (!await ok) problem(where, what) }
    const box = id => page.locator(`form.form [name="${id}"]`)
    const words = fields.find(f => !['name', 'email'].includes(f.id) && f.kind !== 'choice').id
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
    await expect('sends itself with nothing in it', page.evaluate(() => document.activeElement.name === 'name' && !document.querySelector('.form-said, .form-sent')))

    // One the browser lets through is looked at by the site.
    await page.evaluate(() => { document.querySelector('form.form').noValidate = true })
    await box('email').fill('ottoline')
    await box(words).fill(`Marmalade. ${WILL_NOT_GO}`)
    await send()
    await answered('slips', 'Not sent: ')
    if (await page.locator('.field-wrong').count() !== 2) problem(where, 'does not name both slips')
    await expect('loses what was typed', box(words).inputValue().then(v => v === `Marmalade. ${WILL_NOT_GO}`))

    // Put right, and the email will not go.
    await page.waitForTimeout(Math.max(0, 3300 - (Date.now() - opened)))
    await box('name').fill('Ottoline Penhaligon')
    await box('email').fill('ottoline@example.org')
    await send()
    if (/thank you/i.test(await answered('failed', 'Not sent: '))) problem(where, 'thanks someone for a message that did not go')
    await expect('loses what was typed when the email fails', box('name').inputValue().then(v => v === 'Ottoline Penhaligon'))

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

// The words on a page, for comparing it with and without its script.
const wordsShown = (page) => page.evaluate(() => [...document.querySelectorAll('main, footer')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).join(' | '))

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
  let bytes = 0
  wire.on('Network.loadingFinished', e => { bytes += e.encodedDataLength })
  // A slow phone signal, so that fonts and pictures arrive after the words.
  await wire.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200 * 1024, uploadThroughput: 90 * 1024 })
  await page.addInitScript(() => { window.jumped = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.jumped += e.value }).observe({ type: 'layout-shift', buffered: true }) })
  await page.goto(at.base + at.path, { waitUntil: 'networkidle' })
  await page.waitForTimeout(400)
  const jumped = await page.evaluate(() => window.jumped)
  if (jumped > 0.05) problem(where, `things jump about (${jumped.toFixed(3)})`)
  if (bytes > MOST_BYTES) problem(where, `${Math.round(bytes / 1024)} KB, over ${MOST_BYTES / 1024}`)
  console.log(`  ${at.name}: ${Math.round(bytes / 1024)} KB on a phone, layout movement ${jumped.toFixed(3)}`)
  await context.close()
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

const jobs = [
  ...everywhere.flatMap(p => Object.keys(WIDTHS).map(w => () => eachPage({ page: p, width: Number(w) }))),
  ...atFirst.flatMap(p => [360, 1440].map(width => () => eachPage({ page: p, width }))),
  ...[[320, 568], [360, 740], [390, 300], [768, 1024], [1440, 900]].map(([width, height]) => () => menu({ width, height })),
  ...pages.filter(p => FORMS[p.name]).flatMap(p => [[320], [390], [1440], [360, false]].map(([width, script]) => () => formOn({ page: p, width, script }))),
  ...everywhere.map(p => () => withoutScript(p)),
  ...everywhere.map(p => () => movement(p)),
  ...everywhere.map(p => () => loading(p)),
  lock,
]
const began = Date.now()
try {
  const queue = [...jobs]
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      try { await job(); done += 1 } catch (err) { problem('a check could not finish', err.stack.split('\n').slice(0, 3).join(' ')) }
    }
  }))
  for (const l of logged) problem('the site logged something', l)
} finally {
  await browser.close()
  for (const s of servers) { s.close(); s.closeAllConnections() }
  for (const { schema, db } of corners) { await db.close(); await whole.rows(`drop schema ${schema} cascade`) }
  await whole.close()
}
console.log(`${done} of ${jobs.length} checks finished in ${Math.round((Date.now() - began) / 1000)} seconds, with ${problems.length ? `${problems.length} problems` : 'no problems'}. Pictures are in ${path.relative(process.cwd(), SHOTS) || SHOTS}.`)
process.exitCode = problems.length || done !== jobs.length ? 1 : 0
