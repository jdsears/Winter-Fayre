// The lock before launch (server/preview.js).

import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { safeNext, cookieIn, COOKIE } from '../server/preview.js'
import { PAGES } from '../server/pages.js'
import { corner, startSite, wordsOf } from './support/site.js'

const PASSWORD = 'an invented password'
let site
let clock = 1_000_000
before(async () => { site = await startSite({ previewPassword: PASSWORD, production: true, now: () => clock }) })

const from = (n) => ({ 'x-real-ip': `192.0.2.${n}`, 'sec-fetch-site': 'same-origin' })
const send = (password, { headers = from(1), next = '/', at = site } = {}) => at.get('/preview', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers }, body: new URLSearchParams({ password, next }).toString() })
const cookieOf = (res) => (res.headers.get('set-cookie') || '').split(';')[0]

test('every address asks for the password and gives nothing else away', async () => {
  for (const to of [...PAGES.map(p => p.path), '/nothing-here', '/give', '/give/cricket-covers', '/sitemap.xml', '/administrator']) {
    const res = await site.get(to)
    assert.equal(res.status, 403, to)
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow', to)
    assert.match(res.headers.get('cache-control'), /no-store/, to)
    const page = await res.text()
    assert.match(page, /type="password"/, to)
    assert.doesNotMatch(wordsOf(page), /£|JustGiving|Cricket/, to)
  }
})

// The admin has a way in of its own, by an emailed link (admin-signin.test.js).
test('the admin asks for its own way in, and gives nothing else away', async () => {
  for (const to of ['/admin', '/admin/enter']) {
    const res = await site.get(to)
    assert.equal(res.status, 200, to)
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow', to)
    assert.match(res.headers.get('cache-control'), /no-store/, to)
    assert.doesNotMatch(wordsOf(await res.text()), /£|JustGiving|Cricket/, to)
  }
  for (const to of ['/admin/news', '/admin/people', '/admin/anything']) assert.equal((await site.get(to)).headers.get('location'), '/admin', to)
})

test('search engines are turned away, and the health check stays open', async () => {
  const robots = await site.get('/robots.txt')
  assert.equal(robots.status, 200)
  assert.equal(await robots.text(), 'User-agent: *\nDisallow: /\n')
  const health = await site.get('/health')
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { ok: true, database: 'ok' })
})

test('the right password opens the site and remembers, on that device only', async () => {
  const res = await send(PASSWORD, { headers: from(2), next: '/about' })
  assert.equal(res.status, 303)
  assert.equal(res.headers.get('location'), '/about')
  const set = res.headers.get('set-cookie')
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', 'Max-Age=2592000']) assert.ok(set.includes(part), part)
  assert.doesNotMatch(set, /invented|password/i)
  const cookie = cookieOf(res)
  const page = await site.get('/', { headers: { cookie } })
  assert.equal(page.status, 200)
  assert.match(await page.text(), /Celebrating PSA support for sport/)
  // Still kept out of search engines, and never kept by anything between.
  assert.equal(page.headers.get('x-robots-tag'), 'noindex, nofollow')
  assert.match(page.headers.get('cache-control'), /no-store/)
  // Nothing after the first page sets another cookie.
  assert.equal(page.headers.get('set-cookie'), null)
})

test('the privacy page owns up to that cookie while the lock is on', async () => {
  const cookie = cookieOf(await send(PASSWORD, { headers: from(3) }))
  const words = wordsOf(await (await site.get('/privacy', { headers: { cookie } })).text())
  assert.match(words, /Before it opens/)
  assert.match(words, /remembers for 30 days/)
})

test('a wrong password, or a made up cookie, opens nothing', async () => {
  const res = await send('not this one', { headers: from(4) })
  assert.equal(res.status, 403)
  assert.equal(res.headers.get('set-cookie'), null)
  const page = await res.text()
  assert.match(wordsOf(page), /That is not the password/)
  assert.doesNotMatch(page, /not this one/)
  for (const cookie of [`${COOKIE}=`, `${COOKIE}=1`, `${COOKIE}=${'A'.repeat(43)}`, `other=1; ${COOKIE}=x`]) assert.equal((await site.get('/', { headers: { cookie } })).status, 403)
})

test('another site cannot send the form', async () => {
  for (const headers of [
    { ...from(5), 'sec-fetch-site': 'cross-site' },
    { ...from(5), 'sec-fetch-site': 'same-site' },
    { 'x-real-ip': '192.0.2.5', origin: 'https://elsewhere.example' },
    { 'x-real-ip': '192.0.2.5', origin: 'null' },
    { 'x-real-ip': '192.0.2.5' },
  ]) assert.equal((await send(PASSWORD, { headers })).status, 403)
  // An older browser, which names its own address and nothing more.
  assert.equal((await send(PASSWORD, { headers: { 'x-real-ip': '192.0.2.5', origin: site.base } })).status, 303)
})

test('tries run out for one connection, and not for its neighbour, and come back', async () => {
  for (let i = 0; i < 10; i++) assert.equal((await send('wrong', { headers: from(6) })).status, 403)
  const out = await send(PASSWORD, { headers: from(6) })
  assert.equal(out.status, 429)
  assert.match(wordsOf(await out.text()), /too many tries/)
  assert.equal((await send(PASSWORD, { headers: from(7) })).status, 303)
  clock += 10 * 60 * 1000
  assert.equal((await send(PASSWORD, { headers: from(6) })).status, 303)
  // One home has more addresses of the newer kind than could be tried, and
  // is one connection by all of them.
  const home = (n, i) => ({ 'x-real-ip': `2001:db8:0:${n}::${i}`, 'sec-fetch-site': 'same-origin' })
  for (let i = 1; i < 11; i++) assert.equal((await send('wrong', { headers: home(1, i) })).status, 403)
  assert.equal((await send(PASSWORD, { headers: home(1, 99) })).status, 429)
  assert.equal((await send(PASSWORD, { headers: home(2, 1) })).status, 303)
})

test('after the password a visitor goes to a page of this site and nowhere else', () => {
  assert.equal(safeNext('/about'), '/about')
  assert.equal(safeNext('/news/a-story'), '/news/a-story')
  for (const bad of ['https://elsewhere.example', '//elsewhere.example', '/\\elsewhere.example', 'javascript:alert(1)', '/a?b=c', '/a\r\nSet-Cookie: x=1', '', null, undefined, ['/about', '/x']]) assert.equal(safeNext(bad), '/', String(bad))
})

test('a new password shuts out anyone holding the old one, and so does a new secret', async (t) => {
  const cookie = cookieOf(await send(PASSWORD, { headers: from(8) }))
  for (const options of [{ previewPassword: 'another password' }, { previewPassword: PASSWORD, secret: 'mixed in' }]) {
    const other = await startSite({ t, ...options })
    assert.equal((await other.get('/', { headers: { cookie } })).status, 403)
  }
})

test('with no password there is no lock, no cookie and nothing to send one to', async (t) => {
  const open = await startSite({ t })
  const res = await open.get('/')
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('set-cookie'), null)
  assert.equal(res.headers.get('x-robots-tag'), null)
  assert.equal((await send(PASSWORD, { at: open })).status, 404)
  const words = wordsOf(await open.page('/privacy'))
  assert.doesNotMatch(words, /Before it opens|asks for a password/)
})

test('the lock holds when the database cannot be reached', async (t) => {
  const at = await corner(t)
  const shut = await startSite({ t, at, previewPassword: PASSWORD })
  await at.db.close()
  assert.equal((await shut.get('/')).status, 403)
  const cookie = cookieOf(await send(PASSWORD, { at: shut }))
  const res = await shut.get('/', { headers: { cookie } })
  assert.equal(res.status, 503)
  assert.match(wordsOf(await res.text()), /Back in a moment/)
})

test('nothing anyone typed is in the logs', () => {
  assert.doesNotMatch(site.logged.join('\n'), /invented|wrong|192\.0\.2/)
})

test('a cookie is found by its whole name', () => {
  assert.equal(cookieIn('a=1; psa_preview=yes; b=2', COOKIE), 'yes')
  assert.equal(cookieIn('not_psa_preview=yes', COOKIE), null)
  assert.equal(cookieIn(undefined, COOKIE), null)
})
