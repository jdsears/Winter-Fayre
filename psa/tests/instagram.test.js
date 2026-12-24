// The PE Department's posts from Instagram (server/instagram.js): what is
// fetched and from where, what is shown of it, and that a post which has
// been taken down goes. Behold is a stand-in (support/behold.js).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { createInstagram, isFeed, readFeed, wordsOf } from '../server/instagram.js'
import { mayName } from '../server/naming.js'
import { INSTAGRAM } from '../server/site.js'
import { FEED, SIX, aPost, standInBehold } from './support/behold.js'
import { HIDDEN, aPhoto } from './support/photos.js'
import { startSite } from './support/site.js'

const HOUR = 60 * 60 * 1000
// The posts as the site has them, with a clock that can be moved on.
function having(posts) {
  const behold = standInBehold(posts)
  const said = []
  const at = { now: Date.parse('2026-12-20T12:00:00Z') }
  const instagram = createInstagram({ feed: FEED, ask: behold.ask, now: () => at.now, log: { error: (...w) => said.push(w.join(' ')) } })
  return { behold, instagram, at, said }
}

test('six are shown in the order they come, each leading to itself on Instagram', async () => {
  const { instagram, behold } = having([...SIX, aPost({ id: 7 }), aPost({ id: 8 })])
  assert.deepEqual(instagram.posts(), [], 'none before they have been fetched')
  assert.equal(await instagram.refresh(), true)
  assert.deepEqual(instagram.posts().map(p => p.link), SIX.map(p => p.permalink))
  assert.deepEqual(instagram.posts().map(p => p.film), [false, true, false, false, false, false])
  // The list, and the one picture of each that is shown.
  assert.deepEqual(behold.asked, [FEED, ...SIX.map(p => p.sizes.large.mediaUrl)])
})

test('nothing is fetched from anywhere but Behold, and nobody is sent anywhere but Instagram', async () => {
  const elsewhere = ['https://pictures.example.org/a.jpg', 'http://behold.pictures/a.jpg', 'https://behold.pictures.example.org/a.jpg', 'https://notbehold.pictures/a.jpg', 'https://someone@behold.pictures/a.jpg', 'https://behold.pictures:8443/a.jpg', 'https://behold.pictures/', 'data:image/png;base64,AAAA', 'file:///etc/passwd', 'https://127.0.0.1/a.jpg', 42, null]
  const sized = (mediaUrl) => ({ sizes: { large: { mediaUrl, width: 1000, height: 1000 } } })
  const links = ['https://www.example.org/p/1/', 'http://www.instagram.com/p/1/', 'javascript:alert(1)', 'https://instagram.com.example.org/p/1/', 'https://www.instagram.com', '', undefined]
  const { instagram, behold } = having([...elsewhere.map((at, i) => aPost({ id: 20 + i, ...sized(at) })), ...links.map((permalink, i) => aPost({ id: 40 + i, permalink })), null, {}, { sizes: 'large' }, ...SIX.slice(0, 2)])
  assert.equal(await instagram.refresh(), true)
  assert.deepEqual(instagram.posts().map(p => p.link), SIX.slice(0, 2).map(p => p.permalink))
  assert.deepEqual(behold.asked, [FEED, ...SIX.slice(0, 2).map(p => p.sizes.large.mediaUrl)])
  // It follows nobody anywhere else, gives up in the end, and says
  // nothing of whose site this is.
  assert.equal(behold.how.redirect, 'error')
  assert.ok(behold.how.signal instanceof AbortSignal)
  assert.deepEqual(behold.how.headers, { 'Accept': 'image/*', 'User-Agent': 'website/1.0' })
  for (const good of ['https://cdn2.behold.pictures/a/b.jpg', 'https://behold.pictures/a/b.jpg?class=x']) assert.equal(readFeed({ posts: [aPost(sized(good))] })[0].picture, good)
  // And where there is no large one, the next that there is.
  const { large, ...rest } = aPost().sizes
  assert.equal(readFeed({ posts: [aPost({ sizes: rest })] })[0].picture, rest.medium.mediaUrl)
})

test('the address of the list is one of Behold\'s, or it is not used', () => {
  for (const good of [FEED, 'https://feeds.behold.so/zFgp2Jbbk23Ovf1ZUOhq']) assert.ok(isFeed(good), good)
  for (const bad of ['', 'feeds.behold.so/AnInventedFeed00000', 'http://feeds.behold.so/AnInventedFeed00000', 'https://feeds.behold.so/', 'https://feeds.behold.so/a/b', `${FEED}?x=1`, `${FEED}/`, 'https://feeds.behold.so.example.org/AnInventedFeed00000', 'https://example.org/feeds.behold.so/AnInventedFeed00000']) assert.ok(!isFeed(bad), bad)
})

test('a picture is made square and small, with nothing left in it but the picture', async () => {
  const tall = await aPhoto({ width: 1200, height: 1600, turned: true })
  assert.ok(tall.includes(HIDDEN[0]))
  const { instagram, behold } = having(SIX.slice(0, 2))
  behold.says.set(SIX[0].sizes.large.mediaUrl, () => new Response(tall))
  const site = await startSite({ instagram })
  await instagram.refresh()
  for (const { name, side } of instagram.posts()) {
    const res = await site.get(`/instagram/${name}.webp`)
    assert.deepEqual([res.status, res.headers.get('content-type'), res.headers.get('cache-control'), res.headers.get('x-robots-tag')], [200, 'image/webp', 'private, max-age=3600', 'noindex'])
    const bytes = Buffer.from(await res.arrayBuffer())
    const { format, width, height, exif, xmp, icc } = await sharp(bytes).metadata()
    assert.deepEqual([format, width, height, side, exif, xmp, icc], ['webp', 480, 480, 480, undefined, undefined, undefined])
    for (const hidden of HIDDEN) assert.ok(!bytes.includes(hidden))
    assert.ok(bytes.length < 60 * 1024, `${bytes.length} bytes`)
  }
  for (const nothing of ['/instagram/000000000000000000000000.webp', '/instagram/a.webp', '/instagram/..%2f..%2fpackage.json', `/instagram/${instagram.posts()[0].name}`]) assert.equal((await site.get(nothing)).status, 404, nothing)
})

test('one that has been taken down goes at the next list, and its picture with it', async () => {
  const { instagram, behold } = having()
  const site = await startSite({ instagram })
  await instagram.refresh()
  const [gone, , stays] = instagram.posts()
  assert.equal((await site.get(`/instagram/${gone.name}.webp`)).status, 200)
  behold.asked.length = 0
  behold.posts = [...SIX.slice(1), aPost({ id: 9, caption: 'A new one.' })]
  await instagram.refresh()
  assert.ok(!instagram.posts().some(p => p.link === gone.link))
  assert.equal((await site.get(`/instagram/${gone.name}.webp`)).status, 404)
  assert.equal((await site.get(`/instagram/${stays.name}.webp`)).status, 200)
  assert.doesNotMatch(await site.page('/'), new RegExp(gone.name))
  // Only what is new is fetched.
  assert.deepEqual(behold.asked, [FEED, 'https://behold.pictures/an-invented-account/post-9.jpg?class=large'])
  // One hidden at Behold is as good as taken down, and so are all of them.
  behold.posts = behold.posts.map((p, i) => ({ ...p, visibility: i < 2 ? 'hidden' : 'visible' }))
  await instagram.refresh()
  assert.equal(instagram.posts().length, 4)
  behold.posts = []
  assert.equal(await instagram.refresh(), true)
  assert.deepEqual(instagram.posts(), [])
  assert.equal((await site.get(`/instagram/${stays.name}.webp`)).status, 404)
})

test('if the list cannot be had the last one stays, but not for ever', async () => {
  const { instagram, behold, at, said } = having()
  await instagram.refresh()
  const had = instagram.posts()
  const faults = {
    away: () => { behold.works = false },
    'not found': () => { behold.works = true; behold.says.set(FEED, () => new Response('{}', { status: 404 })) },
    'not a list': () => behold.says.set(FEED, () => Response.json([aPost()])),
    'not even that': () => behold.says.set(FEED, () => new Response('<!doctype html>')),
    'too long': () => behold.says.set(FEED, () => new Response(`{"posts":[],"biography":"${'x'.repeat(1024 * 1024)}"}`)),
    'somebody else\'s': () => behold.says.set(FEED, () => Response.json({ username: 'somebody.else', posts: SIX })),
  }
  for (const [name, happens] of Object.entries(faults)) {
    happens()
    at.now += HOUR
    assert.equal(await instagram.refresh(), false, name)
    assert.deepEqual(instagram.posts(), had, name)
  }
  // It is said once, by its kind and without the address.
  assert.deepEqual(said, ['The Instagram posts could not be fetched: ECONNREFUSED'])
  at.now += 3 * 24 * HOUR
  assert.deepEqual(instagram.posts(), [])
  behold.says.clear()
  await instagram.refresh()
  assert.deepEqual(instagram.posts(), had)
  behold.works = false
  await instagram.refresh()
  assert.equal(said.length, 2, 'and again only once it has been back')
})

test('a post whose picture will not come is left out, and so is an odd one', async () => {
  const { instagram, behold } = having()
  const at = (n) => SIX[n].sizes.large.mediaUrl
  behold.says.set(at(0), () => new Response('', { status: 500 }))
  await instagram.refresh()
  assert.deepEqual(instagram.posts().map(p => p.link), SIX.slice(1, 5).map(p => p.permalink))
  // Not a picture, a picture of something else's kind, and one too large.
  behold.says.set(at(1), () => new Response('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'))
  behold.says.set(at(2), () => new Response(Buffer.alloc(6 * 1024 * 1024 + 1, 0xff)))
  const again = createInstagram({ feed: FEED, ask: behold.ask })
  await again.refresh()
  assert.deepEqual(again.posts().map(p => p.link), SIX.slice(3, 5).map(p => p.permalink))
  // When one does come it is shown, and those that are here already are
  // shown whether or not Behold would give them again.
  behold.says.clear()
  behold.says.set(at(5), () => new Response('', { status: 500 }))
  behold.says.set(at(3), () => new Response('', { status: 500 }))
  await again.refresh()
  assert.deepEqual(again.posts().map(p => p.link), SIX.slice(0, 4).map(p => p.permalink))
})

test('a post is said to be what its caption says, but for anybody\'s whole name', () => {
  const said = (...words) => wordsOf({ said: words, film: false, day: '2026-12-12' })
  assert.equal(said('New tables, new season.'), 'New tables, new season.')
  assert.equal(said('\u{1f3d0}\u{1f3fd} Up  and\n\nrunning \u{1f1ec}\u{1f1e7} ! #psa #Sport2026 @wymondham_college_pe_dept'), 'Up and running!')
  assert.equal(said('What a morning for our U14 netballers, who won all four of their matches at the district tournament. Thank you to every parent who came.'), 'What a morning for our U14 netballers, who won all four of their matches at the district tournament. Thank you to every\u2026')
  assert.equal(said('', 'Ready for tea'), 'Ready for tea')
  assert.equal(said(null, undefined, 7, '\u{1f3c6}', '#psa'), 'A post from 12 December 2026')
  // What it shows comes first, unless that names somebody.
  assert.equal(said('Runners in the mist', 'Cross country'), 'Runners in the mist')
  assert.equal(said('Ottoline Penhaligon in the mist', 'Cross country in the mud'), 'Cross country in the mud')
  assert.equal(said('Ottoline Penhaligon in the mist'), 'A post from 12 December 2026')
  assert.equal(wordsOf({ said: ['New tables'], film: true, day: null }), 'A film: New tables')
  assert.equal(wordsOf({ said: [''], film: true, day: null }), 'A film from the PE Department')
  for (const name of ['Player of the match: Ottoline Penhaligon!', 'Well done Peregrine Quill-Penhaligon', 'Congratulations to Zo\u00eb O\u2019Quince.', '(Ada Quince)', 'Mr Quince and the U12s',
    'Tries from O Penhaligon and B Quill', 'O. Penhaligon scored twice', 'O.Penhaligon scored twice', 'Penhaligon, Ottoline', 'Ottoline-Penhaligon', 'Scorers:Penhaligon,Quill', 'Ottoline \u2013 Penhaligon', 'Ada J Penhaligon and Bertie Z', 'Ottoline Day scored', 'Ada Norfolk won', 'April Quince wins',
    'Well done to ottoline penhaligon on her call up', 'goals by o penhaligon tonight', 'Congratulations Ottoline, Peregrine and Leocadia']) assert.ok(mayName(name), name)
  for (const none of ['Wymondham College won', 'U14 Netball v Norwich School', 'Well done Ada Q and Bertie Z.', 'Saturday\u2019s Fixtures. Good luck everyone', '1st XI Cricket', 'Congratulations to Ottoline and Peregrine', 'WHAT A RESULT', 'Well done Ada Q, Bertie Z and Dorian V',
    'Well done to both teams', 'Huge thanks to all the parents', 'Off to Norwich for the county finals', 'From start to finish, what a match', 'Sports Day is here', 'Our Year 7s on the AstroTurf']) assert.ok(!mayName(none), none)
})

test('the pages have them where they have a list of them, and read as well without', async () => {
  const { instagram, behold } = having()
  const [site, bare, locked] = [await startSite({ instagram }), await startSite(), await startSite({ instagram, previewPassword: 'an invented password' })]
  const band = (page, id) => page.slice(page.indexOf(`aria-labelledby="${id}"`)).split('</section>')[0]
  for (const [path, id] of [['/', 'fixtures'], ['/news', 'players']]) {
    const before = band(await site.page(path), id)
    assert.match(before, new RegExp(INSTAGRAM.url))
    assert.doesNotMatch(before, /<ul|<img/, 'nothing yet, and no gap where they will be')
    assert.equal(before, band(await bare.page(path), id))
  }
  await instagram.refresh()
  for (const [path, id] of [['/', 'fixtures'], ['/news', 'players']]) {
    const page = await site.page(path)
    const shown = band(page, id)
    assert.equal(shown.match(/<img\b/g).length, 6)
    for (const { name, link } of instagram.posts()) assert.match(shown, new RegExp(`<a class="post" href="${link}" rel="noopener"><img src="/instagram/${name}\\.webp" width="480" height="480" alt="[^"]+" loading="lazy" decoding="async">`))
    // Whatever was typed there is words here and nothing more, no name is
    // whole, and nothing is asked of any other site.
    assert.match(shown, /alt="Saturday.s fixtures &lt;b&gt;are up&lt;\/b&gt; &amp; &quot;ready&quot;"/)
    assert.match(shown, /alt="A post from 8 December 2026"/)
    assert.doesNotMatch(page, /Featherstonehaugh|<b>|cdninstagram|behold/)
    assert.equal(shown.match(/post-film/g).length, 1)
    for (const [, src] of page.matchAll(/\bsrc(?:set)?="([^"]+)"/g)) assert.match(src, /^\/[a-z]/)
  }
  // The lock shows none of it, and gives none of the pictures.
  assert.doesNotMatch(await (await locked.get('/')).text(), /class="post"/)
  assert.equal((await locked.get(`/instagram/${instagram.posts()[0].name}.webp`)).status, 403)
  behold.posts = []
  await instagram.refresh()
  assert.doesNotMatch(band(await site.page('/'), 'fixtures'), /<ul|<img/)
})

test('the privacy page speaks of them only where there is a list of them', async () => {
  const [site, bare] = [await startSite({ instagram: having().instagram }), await startSite()]
  assert.match(await site.page('/privacy'), /<h2>The posts from Instagram<\/h2>/)
  assert.doesNotMatch(await bare.page('/privacy'), /The posts from Instagram|Behold/)
})

test('they are fetched as the site starts and every hour after, and sooner while there are none', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { instagram, behold } = having()
  const lists = () => behold.asked.filter(a => a === FEED).length
  // As long as it takes for what has been asked for to come.
  const settled = async () => { for (let i = 0; i < 400; i++) await new Promise(resolve => { setImmediate(resolve) }) }
  const passes = async (minutes) => { t.mock.timers.tick(minutes * 60 * 1000); await settled() }
  behold.works = false
  const stop = instagram.keepFresh()
  await settled()
  assert.equal(lists(), 1)
  for (const [minutes, asked] of [[1, 2], [4, 2], [1, 3], [19, 3], [1, 4], [59, 4], [1, 5]]) {
    await passes(minutes)
    assert.equal(lists(), asked, `${minutes} more minutes`)
  }
  behold.works = true
  await passes(60)
  assert.equal(lists(), 6)
  while (!instagram.posts().length) await new Promise(resolve => { setImmediate(resolve) })
  await settled()
  await passes(59)
  assert.equal(lists(), 6)
  await passes(1)
  assert.equal(lists(), 7)
  await settled()
  stop()
  await passes(24 * 60)
  assert.equal(lists(), 7)
})
