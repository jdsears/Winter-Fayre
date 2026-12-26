// The site's own pictures (assets/pictures/) and photographs
// (assets/photographs/), as server/render/pictures.js draws them: each is
// there at every size a page asks for, light enough for a phone, sent as
// what it is, and none is left over.

import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { sizeOf, readPictures } from '../server/assets.js'
import { PAGES } from '../server/pages.js'
import { RENDER } from '../server/render/index.js'
import { picturesOf, pictureFor, standsAt } from '../server/render/pictures.js'
import { PLACES, THINGS } from '../client/walk/plan.js'
import { PLACES as SPOTS } from '../server/places.js'
import { PROJECTS, STORIES } from '../server/starting.js'
import { startSite } from './support/site.js'
import { fillWithInvented } from './support/invented.js'

const [FOLDER, PHOTOGRAPHS] = ['pictures', 'photographs'].map(f => path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets', f))
const pictures = readPictures()

// Every page there is, with something in every list, open or hidden.
const pages = new Map()
let site
before(async () => {
  site = await startSite()
  await fillWithInvented(site.db)
  await site.db.rows('update pages set published = true')
  site.app.forgetContent()
  for (const p of PAGES.filter(p => RENDER.has(p.key))) pages.set(p.path, await site.page(p.path))
})

const imagesIn = (page) => [...page.matchAll(/<img\b[^>]*>/g)].map(m => m[0]).filter(i => i.includes('/pictures/'))
const addressesIn = (page) => [...page.matchAll(/\/pictures\/[^\s",]+/g)].map(m => m[0])

test('each file is as wide as its name says, and light enough for its size', () => {
  const files = [FOLDER, PHOTOGRAPHS].flatMap(folder => readdirSync(folder).map(f => [folder, f]))
  assert.ok(files.length > 20)
  for (const [folder, f] of files) {
    const [, wide] = /^[a-z]+(?:-[a-z]+)*-(\d+)\.webp$/.exec(f) || []
    assert.ok(wide, f)
    const bytes = readFileSync(path.join(folder, f))
    assert.equal(sizeOf(bytes).width, Number(wide), f)
    const most = Number(wide) <= 480 ? 50 : Number(wide) <= 960 ? 150 : Number(wide) <= 1600 ? 200 : 330
    assert.ok(bytes.length <= most * 1024, `${f} is ${Math.round(bytes.length / 1024)} KB`)
  }
})

test('each picture is kept at the sizes its place needs, all of one shape', () => {
  for (const name of pictures.names) {
    const files = pictures.get(name)
    assert.deepEqual(files.map(f => f.width), name.endsWith('-near') ? [480, 720, 960] : name.endsWith('-wide') ? [960, 1600, 2400] : [480, 720, 960], name)
    const shape = files.map(f => f.width / f.height)
    for (const s of shape) assert.ok(Math.abs(s / shape[0] - 1) < 0.01, `${name}: ${shape.join(', ')}`)
  }
})

test('every project and story the site starts with has its picture', () => {
  for (const p of PROJECTS) {
    assert.ok(picturesOf(p).length > 0, p.slug)
    for (const name of picturesOf(p)) assert.ok(pictures.get(name), `${p.slug}: ${name}`)
  }
  // A story that leads to a page not written yet waits for it.
  for (const s of STORIES.filter(s => !s.leadsTo || RENDER.has(s.leadsTo))) assert.ok(pictures.get(pictureFor(s)), s.slug)
  // One that an admin adds has none, and says so quietly.
  assert.deepEqual(picturesOf({ slug: 'something-new' }), [])
  assert.deepEqual(picturesOf(undefined), [])
  assert.equal(pictureFor({ slug: 'something-new' }), null)
})

test('every picture asked for is there, sent as what it is and kept for a year, and none is left over', async () => {
  const asked = new Set([...pages.values()].flatMap(addressesIn))
  assert.equal(asked.size, pictures.files.size, 'as many as are kept')
  for (const to of asked) {
    const res = await site.get(to)
    assert.equal(res.status, 200, to)
    assert.equal(res.headers.get('content-type'), 'image/webp', to)
    assert.equal(res.headers.get('cache-control'), 'public, max-age=31536000, immutable', to)
  }
  for (const to of ['/pictures/goals-480.webp', '/pictures/goals', '/pictures/', '/pictures/..%2F..%2Fpackage.json']) assert.equal((await site.get(to)).status, 404, to)
})

test('a page asks for the picture on its first screen at once, and the others as they come near', () => {
  for (const [at, page] of pages) {
    const images = imagesIn(page)
    const now = images.filter(i => i.includes(' fetchpriority="high"'))
    assert.ok(now.length <= 1, at)
    if (now.length) assert.equal(images.indexOf(now[0]), 0, at)
    for (const i of images) {
      assert.equal(i.includes(' loading="lazy"'), !now.includes(i), i)
      assert.match(i, / sizes="[^"]+"/)
      // Its room is kept at its true shape before it arrives.
      const [name, width, height] = [/\/pictures\/([a-z-]+)-\d+\./, / width="(\d+)"/, / height="(\d+)"/].map(r => r.exec(i)[1])
      const { width: w, height: h } = pictures.get(name).at(-1)
      assert.deepEqual([Number(width), Number(height)], [w, h], name)
    }
  }
})

test('a view of the College fields says what it shows, and that an artist imagined it', () => {
  const views = [...pages.values()].flatMap(imagesIn).filter(i => /-near-\d+\./.test(i))
  assert.ok(views.length >= 3)
  for (const i of views) assert.match(i, / alt="An artist(?:'|\u2019|&#39;)s impression of [^"]{30,200}"/)
  // The rest sit beside words that say the same, and a reader is not told twice.
  for (const page of pages.values()) assert.match(page, /Apart from the photographs, the pictures of the College and its equipment are illustrations\./)
})

test("the site's own photographs have nothing in them but the picture, and say what they show and when it was", () => {
  const own = Object.values(SPOTS).filter(p => p.own).map(p => ({ ...p.own, at: pages.get(PAGES.find(q => q.key === p.page).path) }))
  assert.deepEqual([...new Set(readdirSync(PHOTOGRAPHS).map(f => f.replace(/-\d+\.webp$/, '')))].sort(), own.map(o => o.file).sort())
  for (const { file, words, under, at } of own) {
    const [image] = imagesIn(at).filter(i => i.includes(`/pictures/${file}-`))
    assert.ok(image.includes(` alt="${words}"`), file)
    assert.ok(words.length > 40, file)
    assert.match(at, new RegExp(`<figure[^>]*>(?:(?!</figure>)[\\s\\S])*${file}-(?:(?!</figure>)[\\s\\S])*<figcaption[^>]*>${under}</figcaption>`))
  }
  // No day, place or phone is kept in one: a WebP of a single picture has
  // one part, and anything else would be another.
  for (const f of readdirSync(PHOTOGRAPHS)) {
    const bytes = readFileSync(path.join(PHOTOGRAPHS, f))
    assert.equal(bytes.toString('latin1', 12, 16), 'VP8 ', f)
    assert.equal(20 + bytes.readUInt32LE(16) + (bytes.readUInt32LE(16) % 2), bytes.length, f)
  }
})

// ---- the walk round the fields

const stopsIn = (page) => [...page.matchAll(/data-stop="([a-z]+)"/g)].map(m => m[1])

test('what stands on the fields is walked to, in the order the page tells of it, and ends at the current appeal', () => {
  assert.deepEqual(stopsIn(pages.get('/')), ['hello', 'goals', 'tables', 'posts', 'water', 'covers', 'give'])
  const stands = PROJECTS.map(standsAt).filter(Boolean)
  assert.deepEqual([...stands].sort(), [...THINGS].sort())
  for (const name of stands) assert.ok(PLACES[name], name)
  assert.equal(standsAt({ slug: 'something-an-admin-added' }), null)
  assert.equal(standsAt(null), null)
})

test('what is only for the walk is out of sight without it, and says only what the page says already', () => {
  const css = readFileSync(path.resolve(FOLDER, '../../client/site.css'), 'utf8')
  assert.match(css, /\.stage, \.walk-only \{ display: none \}/)
  const home = pages.get('/')
  const [, stage] = /<div class="stage" data-stage aria-hidden="true">([\s\S]*?)<\/div>/.exec(home)
  assert.equal(stage, '')
  const only = [...home.matchAll(/<li class="case walk-only"[\s\S]*?<\/li>/g)].map(m => m[0])
  assert.equal(only.length, 2)
  const rest = only.reduce((page, part) => page.replace(part, ''), home)
  for (const said of only.join('').matchAll(/<(h3|p)[^>]*>([^<]{4,})<\/\1>/g)) {
    if (said[2] !== 'Please name the fund in your JustGiving message.') assert.ok(rest.includes(said[2]), said[2])
  }
})

test('the terrace has an empty stage before its grid, out of sight until 3D is put on it', () => {
  const page = pages.get('/pave-the-pavilion')
  assert.match(page, /<section class="band band-deep" data-terrace aria-labelledby="terrace">\s*<div class="stage" data-stage aria-hidden="true"><\/div>\s*<div class="wrap terrace">/)
  assert.equal(page.match(/data-stage/g).length, 1)
})

test('with nothing being raised for, the walk ends where the page does', async () => {
  await site.db.rows("update projects set published = false where status = 'raising'")
  site.app.forgetContent()
  const home = await site.page('/')
  assert.deepEqual(stopsIn(home), ['hello', 'goals', 'tables', 'posts', 'water', 'give'])
  await site.db.rows("update projects set published = true where status = 'raising'")
  site.app.forgetContent()
})
