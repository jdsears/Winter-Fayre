// The pages and the rest of the site's addresses (server/app.js),
// against a real database.

import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import zlib from 'node:zlib'
import { request } from 'node:http'
import { PAGES, pageByKey } from '../server/pages.js'
import { RENDER } from '../server/render/index.js'
import { JUSTGIVING } from '../server/site.js'
import { KEPT_FOR_MS } from '../server/content.js'
import { corner, startSite, wordsOf } from './support/site.js'

let site
before(async () => { site = await startSite({ origin: 'https://example.org' }) })

// The pages that are written so far and published from the start.
const OPEN = PAGES.filter(p => RENDER.has(p.key) && p.starts)
const change = async (at, sql, values) => { await at.db.rows(sql, values); at.app.forgetContent() }
const linksIn = (page) => [...page.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map(m => m[1].replace(/&amp;/g, '&'))

test('every page is listed once, under one address', () => {
  for (const field of ['key', 'path', 'label']) assert.equal(new Set(PAGES.map(p => p[field])).size, PAGES.length, field)
  for (const p of PAGES) assert.match(p.path, /^\/([a-z0-9]+(-[a-z0-9]+)*)?$/)
  for (const key of RENDER.keys()) assert.ok(pageByKey(key), key)
})

test('each open page is a whole page, whatever a browser is allowed to run', async () => {
  for (const p of OPEN) {
    const res = await site.get(p.path)
    assert.equal(res.status, 200, p.path)
    assert.equal(res.headers.get('content-type'), 'text/html; charset=utf-8')
    const page = await res.text()
    assert.match(page, /^<!doctype html>\n<html lang="en-GB">/)
    assert.equal(page.match(/<h1[\s>]/g).length, 1, `${p.path} has one main heading`)
    assert.equal(page.match(/<main /g).length, 1)
    assert.match(page, /<title>[^<]{10,75}<\/title>/)
    assert.match(page, /<meta name="description" content="[^"]{40,180}">/, `${p.path} says what it is`)
    assert.ok(page.includes(`<link rel="canonical" href="https://example.org${p.path}">`))
    assert.ok(page.includes('<a class="skip" href="#words">'))
    // Nothing the site's own rules would refuse.
    assert.doesNotMatch(page, /\sstyle=|<style|\son[a-z]+=|javascript:/i, p.path)
    for (const [, attributes, inside] of page.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) { assert.match(attributes, /src="\/assets\//); assert.equal(inside, '') }
    // Headings go down one step at a time.
    let last = 0
    for (const [, level] of page.matchAll(/<h([1-6])[\s>]/g)) { assert.ok(Number(level) <= last + 1, `${p.path}: h${level} after h${last}`); last = Number(level) }
    // Pictures keep their room, and say what they are or that they are only decoration.
    for (const [img] of page.matchAll(/<img\b[^>]*>/g)) for (const need of [/\salt="/, /\swidth="\d+"/, /\sheight="\d+"/]) assert.match(img, need)
    const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])
    assert.equal(new Set(ids).size, ids.length, `${p.path}: every id once`)
    for (const [, id] of page.matchAll(/\s(?:aria-labelledby|aria-describedby|aria-controls)="([^"]+)"/g)) assert.ok(ids.includes(id), `${p.path}: ${id} is there`)
  }
})

test('the browser rules allow this site and nothing else', async (t) => {
  const res = await site.get('/')
  const rules = Object.fromEntries(res.headers.get('content-security-policy').split('; ').map(r => [r.split(' ')[0], r.split(' ').slice(1).join(' ')]))
  assert.equal(rules['default-src'], "'none'")
  for (const kind of ['script-src', 'style-src', 'img-src', 'font-src', 'connect-src', 'media-src', 'form-action']) assert.equal(rules[kind], "'self'", kind)
  for (const kind of ['frame-ancestors', 'object-src', 'base-uri', 'script-src-attr', 'style-src-attr']) assert.equal(rules[kind], "'none'", kind)
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(res.headers.get('x-powered-by'), null)
  assert.equal(res.headers.get('set-cookie'), null)
  assert.equal(res.headers.get('strict-transport-security'), null)
  const live = await startSite({ t, production: true })
  assert.match((await live.get('/')).headers.get('strict-transport-security'), /max-age=\d{7,}/)
})

test('once open, the site can be found, and says where its pages are', async () => {
  assert.equal((await site.get('/')).headers.get('x-robots-tag'), null)
  const robots = await site.page('/robots.txt')
  assert.match(robots, /Sitemap: https:\/\/example\.org\/sitemap\.xml/)
  assert.doesNotMatch(robots, /Disallow: \/$/m)
  const listed = [...(await site.page('/sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
  assert.deepEqual(listed, OPEN.map(p => `https://example.org${p.path}`))
})

test('every link leads somewhere', async () => {
  const seen = new Set()
  for (const p of [...OPEN.map(o => o.path), '/nothing-here']) {
    const page = await site.page(p)
    const ids = new Set([...page.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))
    for (const to of linksIn(page)) {
      if (to.startsWith('#')) { assert.ok(ids.has(to.slice(1)), `${p} links to ${to}`); continue }
      if (!to.startsWith('/')) { assert.match(to, /^https:\/\/[a-z.-]+\//, `${p} links to ${to}`); continue }
      if (seen.has(to)) continue
      seen.add(to)
      assert.ok([200, 302].includes((await site.get(to)).status), `${p} links to ${to}`)
    }
  }
  assert.ok(seen.has('/give'))
})

test('a hidden page is not there, and nothing anywhere leads to it', async (t) => {
  // Those that start hidden, and those not written yet, whatever their switch.
  for (const p of PAGES.filter(q => !OPEN.includes(q))) assert.equal((await site.get(p.path)).status, 404, p.path)
  const at = await startSite({ t, origin: 'https://example.org' })
  const about = pageByKey('about')
  const about_is_linked = async () => (await Promise.all([...OPEN.filter(p => p !== about).map(p => p.path), '/nothing-here', '/sitemap.xml'].map(async to => (await at.page(to)).includes(about.path)))).some(Boolean)
  assert.equal(await about_is_linked(), true)
  await change(at, "update pages set published = false where key = 'about'")
  assert.equal((await at.get(about.path)).status, 404)
  assert.equal(await about_is_linked(), false)
  await change(at, "update pages set published = true where key = 'about'")
  assert.equal((await at.get(about.path)).status, 200)
})

test('while the draw is hidden no page speaks of one', async () => {
  for (const p of OPEN) assert.doesNotMatch(wordsOf(await site.page(p.path)), /\b(draw|lottery|raffle|jackpot)\b/i, p.path)
})

test('no page has unfinished wording, a dash, or an exclamation mark', async () => {
  for (const p of [...OPEN.map(o => o.path), '/nothing-here']) {
    const words = wordsOf(await site.page(p))
    assert.doesNotMatch(words, /to be updated|to be confirmed|\btb[ac]\b|quote to come|placeholder|lorem|coming soon|in the live site|\bsample\b/i, p)
    // Nor a value that was not there when the page was drawn.
    assert.doesNotMatch(words, /\bundefined\b|\bnull\b|\bNaN\b|\[object/, p)
    assert.doesNotMatch(words, /[\u2012-\u2015]|\s-\s/, p)
    assert.doesNotMatch(words, /!/, p)
  }
})

test('totals are worked out from the entries', async (t) => {
  const at = await startSite({ t })
  assert.match(wordsOf(await at.page('/')), /invested £29,000 in sport/)
  await change(at, "update projects set amount_pence = 850000 where slug = 'table-tennis-tables'")
  await change(at, "update projects set amount_pence = 500000 where slug = 'rugby-post-protectors'")
  const words = wordsOf(await at.page('/'))
  assert.match(words, /invested £28,500 in sport/)
  assert.doesNotMatch(words, /29,000/)
  assert.match(words, /Wish list, about £4,750/)
  assert.match(words, /Now raising, £2,500 Cricket covers/)
})

test('a list with nothing in it is left out, and the page closes up', async (t) => {
  const at = await startSite({ t })
  await change(at, 'delete from projects')
  const page = await at.page('/')
  assert.doesNotMatch(wordsOf(page), /£0|Already funded|Now raising|Wish list|In recent years/)
  assert.match(wordsOf(page), /This is the permanent home for that story/)
  assert.doesNotMatch(page, /<ul[^>]*>\s*<\/ul>/)
})

test('markup typed into any field comes out as plain text', async (t) => {
  const at = await startSite({ t })
  const planted = '<img src=x onerror=alert(1)><script>alert(2)</script>"\'><b>'
  await change(at, "update projects set name = left($1, 120), summary = $1, place = $1, amount_unit = case when slug = 'colours-legacy-fund' then $1 else '' end", [planted])
  await change(at, "insert into texts (key, value) values ('home.wish.name', $1), ('home.wish.text', $1)", [planted])
  for (const p of OPEN) {
    const page = await at.page(p.path)
    assert.doesNotMatch(page, /<img src=x|<script>|onerror=alert\(1\)>(?!&)|"'><b>/, p.path)
  }
  const home = await at.page('/')
  assert.ok(home.includes('&lt;img src=x onerror=alert(1)&gt;&lt;script&gt;'))
})

test('a gift goes to the PSA\'s page on JustGiving, counted, with nothing said of the visitor', async (t) => {
  const at = await startSite({ t })
  const total = async (name) => (await at.db.one('select total from counts where name = $1', [name]))?.total ?? 0
  const res = await at.get('/give')
  assert.equal(res.status, 302)
  assert.equal(res.headers.get('location'), JUSTGIVING)
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer')
  assert.match(res.headers.get('cache-control'), /no-store/)
  assert.equal((await at.get('/give/cricket-covers')).headers.get('location'), JUSTGIVING)
  await at.get('/give/cricket-covers')
  // The count is written after the visitor has gone, so it is given a moment.
  for (let i = 0; i < 50 && await total('give:cricket-covers') < 2; i++) await new Promise(r => setTimeout(r, 20))
  assert.equal(await total('give'), 1)
  assert.equal(await total('give:cricket-covers'), 2)
  // A day, a name from the code and a number: that is all there is.
  assert.deepEqual(Object.keys(await at.db.one('select * from counts limit 1')).sort(), ['day', 'name', 'total'])
  // Only a fund that is being raised for, and never a name from outside.
  for (const to of ['/give/football-box-goals', '/give/evil', '/give/https:%2F%2Felsewhere.example', '/give/%3Cscript%3E']) assert.equal((await at.get(to)).status, 404, to)
  // A machine is sent on like anyone else, and not counted.
  assert.equal((await at.get('/give', { headers: { 'user-agent': 'WhatsApp/2.0' } })).status, 302)
  await new Promise(r => setTimeout(r, 60))
  assert.equal(await total('give'), 1)
  assert.equal((await at.db.one('select count(*) as n from counts')).n, 2)
  // No page's button goes anywhere but by this address.
  for (const p of OPEN) assert.ok(!linksIn(await at.page(p.path)).some(to => /justgiving/i.test(to)), p.path)
})

test('if the database goes away the last copy is shown, and giving still works', async (t) => {
  const at = await corner(t)
  let clock = 0
  const s = await startSite({ t, at, now: () => clock })
  assert.equal((await s.get('/health')).status, 200)
  assert.equal((await s.get('/')).status, 200)
  await at.db.close()
  clock += KEPT_FOR_MS * 3
  const res = await s.get('/')
  assert.equal(res.status, 200)
  assert.match(wordsOf(await res.text()), /£29,000/)
  assert.equal((await s.get('/give')).status, 302)
  // Railway restarts a copy that says it is unwell, which would lose the
  // copy being shown. So it says it is well, and how the database is.
  const health = await s.get('/health')
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { ok: true, database: 'away' })
  assert.ok(s.logged.some(l => /last copy is being shown/.test(l)))
  assert.doesNotMatch(s.logged.join('\n'), /postgres:|psa:psa|127\.0\.0\.1/)
})

test('a new copy with no database says so, and never replaces one that works', async (t) => {
  const at = await corner(t)
  const s = await startSite({ t, at })
  await at.db.close()
  const health = await s.get('/health')
  assert.equal(health.status, 503)
  assert.deepEqual(await health.json(), { ok: false, database: 'away' })
  const res = await s.get('/about')
  assert.equal(res.status, 503)
  assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow')
  const page = await res.text()
  assert.match(wordsOf(page), /Back in a moment/)
  assert.ok(linksIn(page).includes('/give'))
  assert.equal((await s.get('/give')).status, 302)
})

test('a new copy whose database has not been brought up to date never takes over', async (t) => {
  const at = await corner(t)
  const s = await startSite({ t, at })
  await at.db.rows("delete from migrations where name = '001_start.sql'")
  const health = await s.get('/health')
  assert.equal(health.status, 503)
  assert.deepEqual(await health.json(), { ok: false, database: 'behind' })
})

test('a crowd arriving at once is one question to the database', async (t) => {
  const at = await corner(t)
  const s = await startSite({ t, at })
  let asked = 0
  const rows = at.db.rows
  at.db.rows = (...a) => { asked += 1; return rows(...a) }
  await Promise.all(Array.from({ length: 40 }, () => s.get('/')))
  assert.ok(asked <= 4, `asked ${asked} times`)
})

test('an address with nothing at it says so, and is kept out of search engines', async () => {
  for (const to of ['/nothing-here', '/about/more', '/admin', '/wp-login.php', '/.env', '/server/app.js']) {
    const res = await site.get(to)
    assert.equal(res.status, 404, to)
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow')
    assert.match(wordsOf(await res.text()), /There is nothing at this address/)
  }
  assert.equal((await site.get('/', { method: 'POST' })).status, 404)
})

test('an address that makes no sense gets a plain answer', async () => {
  const res = await site.get('/give/%E0%A4%A')
  assert.equal(res.status, 400)
  assert.match(wordsOf(await res.text()), /could not make sense of that/)
  assert.ok(!site.logged.some(l => /failed/.test(l)))
})

// fetch would unsqueeze what it is given, so this asks plainly.
const ask = (to, headers) => new Promise((resolve, reject) => {
  request(site.base + to, { headers }, (res) => {
    const parts = []
    res.on('data', d => parts.push(d)).on('end', () => resolve({ headers: res.headers, status: res.statusCode, body: Buffer.concat(parts) }))
  }).on('error', reject).end()
})

test('pages and the built files are sent squeezed to a browser that can read them', async () => {
  const plain = await ask('/', {})
  assert.equal(plain.headers['content-encoding'], undefined)
  for (const [header, way, open] of [['gzip, deflate, br, zstd', 'br', zlib.brotliDecompressSync], ['gzip', 'gzip', zlib.gunzipSync], ['br;q=0, gzip;q=0.5', 'gzip', zlib.gunzipSync]]) {
    const page = await ask('/', { 'accept-encoding': header })
    assert.equal(page.headers['content-encoding'], way)
    assert.equal(page.headers.vary, 'Accept-Encoding')
    assert.equal(open(page.body).toString(), plain.body.toString())
    assert.ok(page.body.length < plain.body.length / 2)
    const script = await ask('/assets/site-abc123.js', { 'accept-encoding': header })
    assert.equal(script.headers['content-encoding'], way)
    assert.equal(open(script.body).toString(), site.words['site-abc123.js'])
  }
  assert.equal((await ask('/', { 'accept-encoding': 'br;q=0, gzip;q=0' })).headers['content-encoding'], undefined)
})

test('only the files the site made are served, and a browser may keep them', async () => {
  const page = await site.page('/')
  const files = [...new Set([...page.matchAll(/"(\/(?:assets|brand)\/[^"]+)"/g)].map(m => m[1]))]
  assert.ok(files.length >= 5)
  for (const to of files) {
    const res = await site.get(to)
    assert.equal(res.status, 200, to)
    assert.equal(res.headers.get('cache-control'), 'public, max-age=31536000, immutable', to)
    assert.match(res.headers.get('content-security-policy'), /^default-src 'none'/)
  }
  assert.equal((await site.get('/favicon.ico')).headers.get('content-type'), 'image/png')
  for (const to of ['/assets/site-abc123.js.br', '/assets/manifest.json', '/assets/..%2F..%2Fpackage.json', '/assets/%2Fetc%2Fpasswd', '/brand/shield.webp', '/brand/..%2F..%2F.env.example', '/.vite/manifest.json']) assert.equal((await site.get(to)).status, 404, to)
})

test('a link that is shared has a picture and words of its own', async () => {
  for (const p of OPEN) {
    const page = await site.page(p.path)
    const picture = /property="og:image" content="https:\/\/example\.org(\/brand\/share\.[0-9a-f]{10}\.jpg)"/.exec(page)
    assert.ok(picture, p.path)
    assert.equal((await site.get(picture[1])).headers.get('content-type'), 'image/jpeg')
    assert.ok(page.includes(`<meta property="og:url" content="https://example.org${p.path}">`))
  }
})
