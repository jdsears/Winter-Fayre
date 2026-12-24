// The screens of the admin that are not lists: the totals, the passages,
// the pages, the terrace, the people, a year of awards, the awards file,
// the log and what is missing.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startAdmin, holds, withFile, OWNER, EDITOR } from './support/admin.js'
import { boxesOf } from './support/forms.js'
import { fillWithInvented, INVENTED, AWARDS, YEARS } from './support/invented.js'
import { wordsOf } from './support/site.js'
import { TEXTS } from '../server/texts.js'
import { readCsv, readWinners } from '../server/admin/awards.js'
import { looksWhole, wholeNamesIn } from '../server/admin/names.js'
import { LISTS } from '../server/admin/lists.js'
import { LINK_LASTS_MS, SESSION_LASTS_MS } from '../server/admin/people.js'
import { awardsOf } from '../server/awards.js'

const [ADA, BERTIE, CLEMENTINE] = INVENTED

test('the totals are changed together, each with the day it was true, and are on the site at once', async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  const { id: covers } = await site.db.one("select id from projects where slug = 'cricket-covers'")
  const { id: day } = await site.db.one("select id from projects where slug = 'sports-day'")
  assert.doesNotMatch(await site.page('/our-sporting-story'), /raised by/)

  // A sum with no day, and a day with no sum, are asked about.
  const half = await owner.fill('/admin/totals', { [`raised-${covers}`]: '400', [`on-${day}`]: '2027-01-12' })
  assert.equal(half.status, 422)
  assert.ok(half.page.includes(`id="wrong-on-${covers}"`) && half.page.includes(`id="wrong-raised-${day}"`))
  assert.equal(boxesOf(half.page)[`raised-${covers}`], '400')

  const done = await owner.fill('/admin/totals', { [`raised-${covers}`]: '£1,250.50', [`on-${covers}`]: '2027-01-12' })
  assert.equal(done.to, '/admin/totals?done=saved#said')
  assert.match(wordsOf(await owner.page(done.to)), /Saved\. The totals are on the site now\./)
  assert.match(wordsOf(await site.page('/our-sporting-story')), /£1,250\.50 raised by 12 January/)
  // The log says it was done, once, and to which.
  assert.deepEqual((await site.db.rows('select did from audit_log')).map(l => l.did), ['brought the total for Cricket covers up to date'])

  // Someone else having changed one of them is said, and theirs is kept.
  const mine = boxesOf(await owner.page('/admin/totals'))
  await owner.fill('/admin/totals', { [`raised-${covers}`]: '1300' })
  const clash = await owner.post('/admin/totals', { ...mine, [`raised-${covers}`]: '1400' })
  assert.equal(clash.status, 409)
  assert.equal((await site.db.one('select raised_pence as p from projects where id = $1', [covers])).p, 130000)
  // Emptied, it goes.
  await owner.fill('/admin/totals', { [`raised-${covers}`]: '', [`on-${covers}`]: '' })
  assert.doesNotMatch(await site.page('/our-sporting-story'), /raised by/)
})

test('a passage is changed, looked at first, and put back', async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  const list = wordsOf(await owner.page('/admin/words'))
  for (const { label } of Object.values(TEXTS)) assert.ok(list.includes(label), label)

  const at = '/admin/words/wish.name'
  const looked = await owner.fill(at, { words: 'Grand <b>plans</b>' }, { press: 'look', to: `${at}/look` })
  assert.match(looked.page, /Grand &lt;b&gt;plans&lt;\/b&gt;/)
  assert.match(wordsOf(await site.page('/future-projects')), /Flagship matchday facilities/)
  const saved = await owner.post(at, { ...boxesOf(looked.page, '<form class="bar-in"'), do: 'save' })
  assert.equal(saved.headers.get('location'), '/admin/words?done=saved&entry=wish.name#e-wish-name')
  assert.match(await site.page('/future-projects'), /Grand &lt;b&gt;plans&lt;\/b&gt;/)
  assert.equal((await owner.fill(at, { words: '  ' })).status, 422)
  await owner.fill(at, {}, { press: 'back' })
  assert.match(wordsOf(await site.page('/future-projects')), /Flagship matchday facilities/)
  assert.equal((await site.db.rows('select * from texts')).length, 0)
  assert.deepEqual((await site.db.rows('select did from audit_log order by id')).map(l => l.did), ['changed the wish list, its name', 'put back the wish list, its name'])
  assert.equal((await owner.get('/admin/words/constructor')).status, 404)
})

test('a passage, or a year of winners, is not said to be on the site while its page is hidden', async (t) => {
  const site = await startAdmin({ t })
  await fillWithInvented(site.db)
  const owner = await site.signIn(OWNER)
  const token = await owner.token()
  await owner.post('/admin/pages', { token, page: 'story', do: 'hide' })
  await owner.post('/admin/pages', { token, page: 'awards', do: 'hide' })
  const passage = Object.keys(TEXTS).find(key => TEXTS[key].page === 'story' && !TEXTS[key].agreed)
  assert.match(wordsOf(await owner.page((await owner.fill(`/admin/words/${passage}`, { words: 'An invented one' })).to)), /Saved\. The page Our Sporting Story is hidden, so it is not on the site\./)
  const { year } = await site.db.one('select max(year) as year from awards')
  assert.match(wordsOf(await owner.page((await owner.fill(`/admin/awards/year/${year}`)).to)), /Saved\. The page Honours and awards is hidden, so it is not on the site\./)
  await owner.post('/admin/pages', { token, page: 'awards', do: 'show' })
  assert.match(wordsOf(await owner.page((await owner.fill(`/admin/awards/year/${year}`)).to)), /Saved\. They are on the site now\./)
  // Nor one of them that is hidden by itself.
  await site.db.rows("update awards set published = false where year = $1 and category = 'The Long-Invented Trophy'", [year])
  site.app.forgetContent()
  assert.match(wordsOf(await owner.page((await owner.fill(`/admin/awards/year/${year}`)).to)), /Saved\. They are on the site now, but for any marked below as hidden\. .*The Long-Invented Trophy, [^(]* \(hidden from the site\)/)
  assert.match(wordsOf(await owner.page('/admin/awards?done=loaded')), /The winners from the file are on the site now, but for any marked below as hidden\./)
  assert.doesNotMatch(wordsOf(await owner.page(`/admin/awards/year/${year - 1}?done=saved`)), /hidden/)
})

test("the Director of Sport's welcome changes only with a tick to say that they agreed", async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  const at = '/admin/words/welcome.saying'
  const asked = await owner.fill(at, { words: 'Something they never said.' })
  assert.equal(asked.status, 422)
  assert.match(wordsOf(asked.page), /Please tick the box to say that these words are agreed/)
  assert.equal((await owner.fill(at, { words: 'Something they never said.' }, { press: 'look', to: `${at}/look` })).status, 422)
  assert.equal((await site.db.rows('select * from texts')).length, 0)
  assert.equal((await owner.fill(at, { words: 'Something they did say.', agreed: 'yes' })).status, 303)
  assert.match(wordsOf(await site.page('/our-sporting-story')), /Something they did say\./)
})

test('a page is hidden and shown, with every link to it, and some always stay', async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  const token = await owner.token()
  const press = (page, what) => owner.post('/admin/pages', { token, page, do: what })
  assert.match(await site.page('/'), /href="\/news"/)
  assert.equal((await press('news', 'hide')).status, 303)
  assert.equal((await site.get('/news')).status, 404)
  assert.doesNotMatch(await site.page('/'), /href="\/news"/)
  assert.doesNotMatch(await site.page('/sitemap.xml'), /\/news/)
  assert.match(wordsOf(await owner.page('/admin/pages?done=hidden&page=news')), /It is hidden now, and so is every link to it\./)
  await press('news', 'show')
  assert.equal((await site.get('/news')).status, 200)
  // Nothing hides these, and nothing shows a page that is not written.
  for (const [page, what] of [['home', 'hide'], ['privacy', 'hide'], ['draw', 'show'], ['nothing', 'show'], ['', 'hide']]) assert.equal((await press(page, what)).status, 404, page)
  assert.equal((await site.get('/')).status, 200)
  assert.equal((await site.get('/monthly-draw')).status, 404)
  assert.deepEqual((await site.db.rows('select did from audit_log order by id')).map(l => l.did), ['hid the page News and thank you', 'showed the page News and thank you'])
})

test('a slab turns gold only when it is marked as paid for', async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  const { id: level } = await site.db.one("select id from slab_levels where name = 'Family slab'")
  const at = '/admin/slabs/2/4'
  const kept = await owner.fill(at, { name: 'The Quince family', levelId: String(level) })
  assert.match(wordsOf(await owner.page(kept.to)), /Saved\. Row 2, slab 4 stays stone until it is paid for\./)
  assert.doesNotMatch(await site.page('/pave-the-pavilion'), /Quince/)
  assert.match(wordsOf(await owner.page('/admin/slabs')), /The Quince family Row 2, slab 4, Family slab Not paid for yet/)
  const looked = await owner.fill(at, {}, { press: 'look', to: `${at}/look` })
  assert.match(wordsOf(looked.page), /1 of 60 slabs gold.*This is how it would look\. It is set to stay hidden for now\./)
  assert.doesNotMatch(await site.page('/pave-the-pavilion'), /Quince/)
  const paid = await owner.fill(at, { paid: 'yes' })
  assert.match(wordsOf(await owner.page(paid.to)), /Saved\. Row 2, slab 4 is gold now\./)
  assert.match(wordsOf(await site.page('/pave-the-pavilion')), /1 of 60 slabs gold.*The Quince family/)
  // The log says which slab, and not whose.
  assert.deepEqual((await site.db.rows('select did from audit_log order by id')).map(l => l.did), ['changed row 2, slab 4 of the terrace: its name, its kind', 'changed row 2, slab 4 of the terrace: paid for'])
  for (const path of ['7/1', '1/11', '0/1', 'x/1', '-1/1']) assert.equal((await owner.get(`/admin/slabs/${path}`)).status, 404, path)
})

test("the terrace can be made larger or smaller, but nobody's slab is taken away", async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  const many = async () => Number((await site.db.one('select count(*) as n from slabs')).n)
  await owner.fill('/admin/slabs', { rows: '8', across: '12' }, { which: '<form class="form desk-form"' })
  assert.equal(await many(), 96)
  assert.match(wordsOf(await site.page('/pave-the-pavilion')), /96 slabs, waiting for gold/)
  await owner.fill('/admin/slabs/8/12', { name: 'The Quince family' })
  const refused = await owner.fill('/admin/slabs', { rows: '6', across: '10' })
  assert.equal(refused.status, 409)
  assert.match(wordsOf(refused.page), /Row 8, slab 12 would go, and it is someone's/)
  assert.equal(await many(), 96)
  await owner.fill('/admin/slabs/8/12', { name: '' })
  assert.equal((await owner.fill('/admin/slabs', { rows: '6', across: '10' })).status, 303)
  assert.equal(await many(), 60)
  for (const wrong of ['0', '21', '-1', 'ten', '']) assert.equal((await owner.fill('/admin/slabs', { rows: wrong })).status, 422, wrong)
})

test('people are invited, changed and taken off, and there is always an owner', async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  site.box.tried.length = 0
  const added = await owner.fill('/admin/people/new', { name: 'Ottoline Penhaligon', email: ' Ottoline@Example.org ', role: 'editor' })
  assert.match(added.to, /^\/admin\/people\?done=invited&entry=(\d+)#e\1$/)
  const letter = await site.letterTo('ottoline@example.org')
  assert.match(letter.text, /^Hello Ottoline Penhaligon,\n\nLeocadia Quince has asked you to help look after the PSA sport website\./)
  // The link in it lets them in.
  const res = await site.post('/admin/enter', { link: /#(\S+)/.exec(letter.text)[1] })
  assert.match(wordsOf(await site.browser(site.cookieOf(res)).page('/admin')), /Hello, Ottoline/)
  // Nobody is on the list twice, however the address is typed.
  const twice = await owner.fill('/admin/people/new', { name: 'Another', email: 'OTTOLINE@example.org', role: 'owner' })
  assert.match(wordsOf(twice.page), /Someone with that address is on the list already/)
  assert.equal((await owner.fill('/admin/people/new', { name: 'Another', email: 'not an address', role: 'owner' })).status, 422)
  assert.equal((await owner.fill('/admin/people/new', { name: 'Another', email: 'a@example.org', role: 'king' })).status, 422)

  const { id: me } = await site.db.one('select id from admins where email = $1', [OWNER.email])
  const demoted = await owner.fill(`/admin/people/${me}`, { role: 'editor' })
  assert.equal(demoted.status, 409)
  assert.match(wordsOf(demoted.page), /There would be no owner left/)
  assert.equal((await owner.fill(`/admin/people/${me}/remove`)).status, 409)
  // With two, each may take the other off, but not both at once.
  const { id: other } = await site.db.one('select id from admins where email = $1', [EDITOR.email])
  await owner.fill(`/admin/people/${other}`, { role: 'owner' })
  const second = await site.signIn(EDITOR)
  const [a, b] = await Promise.all([owner.fill(`/admin/people/${other}/remove`), second.fill(`/admin/people/${me}/remove`)].map(p => p.catch(() => ({ status: 'gone' }))))
  assert.equal([a, b].filter(r => r.to?.startsWith('/admin/people?done=removed')).length, 1)
  assert.equal(Number((await site.db.one("select count(*) as n from admins where role = 'owner'")).n), 1)
  // An address is never in the log.
  assert.ok((await site.db.rows('select did from audit_log')).every(l => !l.did.includes('@')))
})

test('an invitation that cannot be sent says so', async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  site.box.works = false
  const added = await owner.fill('/admin/people/new', { name: 'Ottoline Penhaligon', email: 'ottoline@example.org', role: 'editor' })
  assert.match(wordsOf(await owner.page(added.to)), /Added, but the email could not be sent/)
})

const csv = (rows) => ['year,award,category,detail,winner', ...rows.map(r => r.map(v => (/[",\n]/.test(v) ? `"${String(v).replaceAll('"', '""')}"` : v)).join(','))].join('\r\n')
const ALL = AWARDS.flatMap(([award, category, detail, winners]) => winners.map((w, i) => w && [YEARS[i], award, category, detail, w]).filter(Boolean))

test('winners are loaded from a file, once what is in it has been seen', async (t) => {
  const site = await startAdmin({ t })
  const editor = await site.signIn(EDITOR)
  const token = await editor.token()
  const send = async (text, name = 'awards.csv', fields = { token }) => {
    const res = await editor.get('/admin/awards/import', { method: 'POST', headers: { 'sec-fetch-site': 'same-origin' }, body: withFile(fields, name, text) })
    return { status: res.status, page: await res.text() }
  }
  const seen = await send(`\uFEFF${csv(ALL)}`)
  assert.equal(seen.status, 200)
  assert.match(wordsOf(seen.page), new RegExp(`Winners for 2023, 2024, 2025 and 2026\\. ${ALL.length} to add`))
  assert.equal((await site.db.rows('select * from awards')).length, 0)
  const added = await editor.post('/admin/awards/import/add', boxesOf(seen.page, '<form method="post" action="/admin/awards/import/add"'))
  assert.equal(added.headers.get('location'), '/admin/awards?done=loaded#said')
  assert.equal((await site.db.rows('select * from awards')).length, ALL.length)
  assert.match(wordsOf(await site.page('/honours-and-awards')), /The Long-Invented Trophy/)
  assert.deepEqual((await site.db.rows('select did from audit_log')).map(l => l.did), [`loaded ${ALL.length} winners from a file into Award winners`])

  // The same again adds nothing, and a winner put right takes the old one's place.
  assert.match(wordsOf((await send(csv(ALL))).page), new RegExp(`${ALL.length} on the site already and the same There is nothing to add`))
  const fixed = await send(csv([[...ALL[0].slice(0, 4), CLEMENTINE], [2027, 'Players of the Year', 'A new cup, "the Quince"', '', BERTIE]]))
  assert.match(wordsOf(fixed.page), /1 to add 1 on the site already with another winner/)
  await editor.post('/admin/awards/import/add', boxesOf(fixed.page, '<form method="post" action="/admin/awards/import/add"'))
  assert.equal((await site.db.rows('select * from awards')).length, ALL.length + 1)
  assert.equal((await site.db.one("select winner from awards where category = 'A new cup, \"the Quince\"'")).winner, BERTIE)

  // What is not such a file is said to be so, and adds nothing.
  const before = await holds(site.db)
  for (const [text, said] of [
    ['', /Please choose the file first/],
    ['year,award\n2026,x', /It has no category and no detail and no winner/],
    ['year,award,category,detail,winner\n', /There are no winners in it/],
    [csv([['26', 'a', 'b', '', ADA]]), /Row 2 has no year/],
    [csv([[2026, 'a', 'b', '', '']]), /Row 2 has no winner/],
    [csv([[2026, 'a', 'b', '', ADA], [2026, 'a', 'b', '', BERTIE]]), /Row 3 is a second winner of the same award in 2026/],
    [Buffer.from([0x50, 0x4b, 3, 4, 0, 0, 0xff, 0xfe]), /That does not look like a CSV file/],
    ['x'.repeat(301 * 1000), /far larger than a list of winners/],
  ]) {
    const res = await send(text)
    assert.equal(res.status, 422)
    assert.match(wordsOf(res.page), said)
  }
  assert.equal((await send(csv(ALL), 'awards.csv', { token: 'x' })).status, 403)
  assert.equal((await send(csv(ALL), null)).status, 422)
  assert.deepEqual(await holds(site.db), before)
  const broken = await editor.get('/admin/awards/import', { method: 'POST', headers: { 'sec-fetch-site': 'same-origin', 'content-type': 'multipart/form-data; boundary=x' }, body: '--x\r\nContent-Dis' })
  assert.ok(broken.status >= 400 && broken.status < 500)
})

test('a file whose names look whole says which, and markup in one is only words', async (t) => {
  const site = await startAdmin({ t })
  const editor = await site.signIn(EDITOR)
  const res = await editor.get('/admin/awards/import', { method: 'POST', headers: { 'sec-fetch-site': 'same-origin' }, body: withFile({ token: await editor.token() }, 'a.csv', csv([[2026, '<b>An award</b>', '"><script>x</script>', '', 'Ottoline Penhaligon'], [2026, 'An award', 'b', '', ADA]])) })
  const page = await res.text()
  assert.match(wordsOf(page), /One of these looks like a whole surname\. .* Ottoline Penhaligon/)
  assert.doesNotMatch(page, /<b>An award|<script>x/)
})

test('a year of winners is filled in at once', async (t) => {
  const site = await startAdmin({ t })
  await fillWithInvented(site.db)
  const editor = await site.signIn(EDITOR)
  // The next one, once there is one to come.
  assert.match((await editor.get('/admin/awards/year')).headers.get('location'), /^\/admin\/awards\/year\/20\d\d$/)
  const at = '/admin/awards/year/2027'
  const boxes = boxesOf(await editor.page(at))
  const places = Object.keys(boxes).filter(k => k.startsWith('key-'))
  assert.equal(places.length, AWARDS.length)
  const place = (category, name = 'winner') => places.find(k => JSON.parse(boxes[k])[1] === category).replace('key', name)
  const [trophy, cup] = [place('The Long-Invented Trophy'), place('The Newly Invented Cup')]
  const saved = await editor.fill(at, { [trophy]: ADA, [cup]: 'U16 Netball' })
  assert.equal(saved.to, `${at}?done=saved#said`)
  assert.equal((await site.db.rows('select * from awards where year = 2027')).length, 2)
  assert.match(await site.page('/honours-and-awards'), /<th role="columnheader" scope="col">2027<\/th>/)
  // Emptied, that one goes, and nothing else does.
  const all = (await site.db.rows('select * from awards')).length
  await editor.fill(at, { [cup]: '' })
  assert.equal((await site.db.rows('select * from awards')).length, all - 1)
  // A whole surname is asked about, and what was typed is still there.
  const asked = await editor.fill(at, { [cup]: 'Ottoline Penhaligon' })
  assert.equal(asked.status, 422)
  assert.equal(boxesOf(asked.page)[cup], 'Ottoline Penhaligon')
  assert.equal((await editor.post(at, { ...boxesOf(asked.page), sure: 'yes' })).status, 303)
  // One that is far too long is not cut short, and the rest wait with it.
  const long = await editor.fill(at, { [cup]: 'x'.repeat(121), [trophy]: BERTIE })
  assert.equal(long.status, 422)
  assert.match(wordsOf(long.page), /Please keep this to 120 letters or fewer\./)
  assert.equal(boxesOf(long.page)[trophy], BERTIE)
  assert.equal((await site.db.one("select winner from awards where year = 2027 and category = 'The Long-Invented Trophy'")).winner, ADA)
  // If somebody has moved or renamed a trophy since the page was opened,
  // what was typed beside it is not lost.
  const old = boxesOf(await editor.page(at))
  await site.db.rows("update awards set category = 'The Trophy' where category = 'The Long-Invented Trophy'")
  assert.equal((await editor.post(at, { ...old, [trophy]: CLEMENTINE })).status, 409)
  assert.equal((await editor.post(at, { ...old, [trophy]: CLEMENTINE, [place('The Long-Invented Trophy', 'was')]: '' })).status, 303)
  assert.deepEqual((await site.db.rows("select category, winner from awards where year = 2027 and category like '%Trophy' order by category")).map(r => [r.category, r.winner]), [['The Long-Invented Trophy', CLEMENTINE], ['The Trophy', ADA]])
  // What is not a trophy at all is nothing.
  const were = await holds(site.db)
  for (const key of ['nothing', '[]', '["","x",""]', '["x","y"]', '[1,2,3]', JSON.stringify(['x'.repeat(121), '', ''])]) await editor.post(at, { 'token': await editor.token(), 'key-0': key, 'was-0': '', 'winner-0': ADA })
  assert.deepEqual(await holds(site.db), were)
  for (const year of ['1949', '2101', 'x']) assert.equal((await editor.get(`/admin/awards/year/${year}`)).status, 404)
})

test('a trophy, or a whole award, is moved with all its years', async (t) => {
  const site = await startAdmin({ t })
  await fillWithInvented(site.db)
  const editor = await site.signIn(EDITOR)
  const order = async () => { const all = awardsOf(await site.db.rows('select year, award, category, detail, winner from awards order by position, id')); return [...all.values()].map(a => [a.name, a.rows.map(r => r.category)]) }
  const start = await order()
  const press = async (boxes) => editor.post('/admin/awards/move', { token: await editor.token(), ...boxes })
  const moved = await press({ key: JSON.stringify(['Players of the Year', 'The Now and Then Cup', "Boys' player of the year"]), do: 'up' })
  assert.match(moved.headers.get('location'), /^\/admin\/awards\/order#t\d+$/)
  const players = (await order()).find(([name]) => name === 'Players of the Year')[1]
  assert.deepEqual(players, ['The Long-Invented Trophy', 'The Now and Then Cup', 'The Newly Invented Cup'])
  await press({ award: 'Team of the Year', do: 'up' })
  assert.deepEqual((await order()).map(([name]) => name), ['Sports Personality of the Year', 'Team of the Year', 'Players of the Year', 'Community Spirit'])
  await press({ award: 'Team of the Year', do: 'down' })
  await press({ key: JSON.stringify(['Players of the Year', 'The Now and Then Cup', "Boys' player of the year"]), do: 'down' })
  assert.deepEqual(await order(), start)
  // At an end, or of something that is not there, nothing moves.
  for (const boxes of [{ award: start[0][0], do: 'up' }, { award: 'Nothing', do: 'up' }, { key: 'nothing', do: 'down' }, { do: 'up' }]) await press(boxes)
  assert.deepEqual(await order(), start)
})

test('the log keeps to what someone may see, and to twelve months', async (t) => {
  const site = await startAdmin({ t })
  const [owner, editor] = [await site.signIn(OWNER), await site.signIn(EDITOR)]
  await site.db.rows("insert into audit_log (at, who, did) values (now() - interval '13 months', 'Someone', 'did something long ago')")
  await owner.fill('/admin/supporters/new', { name: 'Quince & Daughters' })
  await owner.fill('/admin/events/new', { name: 'A quiz', happens: 'One day' })
  const log = wordsOf(await owner.page('/admin/log'))
  assert.match(log, /Leocadia Quince added an event to Events today at \d\d:\d\d Leocadia Quince added Quince & Daughters to Business supporters/)
  assert.doesNotMatch(log, /long ago/)
  const theirs = wordsOf(await editor.page('/admin'))
  assert.match(theirs, /added an event to Events/)
  assert.doesNotMatch(theirs, /Daughters/)
  // Fifty at a time.
  await site.db.rows("insert into audit_log (who, did) select 'Someone', 'did number ' || n from generate_series(1, 60) n")
  const first = await owner.page('/admin/log')
  assert.match(first, /did number 60</)
  assert.doesNotMatch(first, /did number 10</)
  assert.match(await owner.page(/href="(\/admin\/log\?before=\d+)"/.exec(first)[1]), /did number 10</)
})

test('the guide is there for anyone signed in, and calls things what the screens call them', async (t) => {
  const site = await startAdmin({ t, origin: 'https://psa.example.org' })
  assert.equal((await site.get('/admin/guide')).headers.get('location'), '/admin')
  const [owner, editor] = [await site.signIn(OWNER), await site.signIn(EDITOR)]
  assert.match(await editor.page('/admin'), /<a class="more more-gold" href="\/admin\/guide">/)
  const [guide, theirs] = (await Promise.all([editor, owner].map(who => who.page('/admin/guide')))).map(page => page.slice(page.indexOf('<main'), page.indexOf('</main>')))
  assert.equal(guide, theirs)
  const { id } = await site.db.one("insert into photographs (name, words, width, height, widths, agreed_by) values ('inventedinventedinvented', 'A scoreboard.', 480, 360, '{480}', 'Someone') returning id")
  const { id: story } = await site.db.one("update stories set published_at = now() - interval '1 day', body = 'A story with a page of its own.' where id = (select min(id) from stories) returning id")
  const screens = [await site.page('/admin/enter')]
  for (const to of ['', '/news/new', `/news/${story}`, '/awards', `/photos/${id}`, '/people', '/supporters/new']) screens.push(await owner.page(`/admin${to}`))
  const said = screens.map(wordsOf).join(' ')
  const names = [...guide.matchAll(/<b>([^<]+)<\/b>/g)].map(m => wordsOf(m[1]))
  assert.ok(names.length > 15)
  for (const name of names) assert.ok(said.includes(name), name)
  // What it says of how long things last.
  assert.match(wordsOf(guide), /Go to psa\.example\.org\/admin and type .* once and for fifteen minutes.* signed in for seven days/)
  assert.deepEqual([LINK_LASTS_MS / 60000, SESSION_LASTS_MS / 86400000], [15, 7])
})

test('the first screen says what the site is waiting for, and stops when it has it', async (t) => {
  const site = await startAdmin({ t })
  const [owner, editor] = [await site.signIn(OWNER), await site.signIn(EDITOR)]
  const waiting = wordsOf(await owner.page('/admin'))
  for (const name of ['A total for the appeal', 'Award winners', 'The committee', 'Quotes', 'Prices for the slabs', 'Hidden pages']) assert.ok(waiting.includes(name), name)
  assert.doesNotMatch(wordsOf(await editor.page('/admin')), /A total for the appeal|Prices for the slabs|Hidden pages/)
  await fillWithInvented(site.db)
  await site.db.rows("insert into events (name, on_day) values ('Long over', '2020-01-01')")
  await site.db.rows("update projects set raised_on = '2020-01-01' where slug = 'cricket-covers'")
  const later = wordsOf(await owner.page('/admin'))
  assert.doesNotMatch(later, /A total for the appeal|Load them from a file|Nobody is listed yet|From a captain|Prices for the slabs/)
  assert.match(later, /A newer total Cricket covers was last brought up to date on 1 January/)
  assert.match(later, /Events that have gone by 1 has left the site/)
  assert.match(later, /Businesses to approve 1 is waiting for the College to say yes/)
})

test('the committee and the prices of the slabs are on the site once they are there', async (t) => {
  const site = await startAdmin({ t })
  assert.doesNotMatch(await site.page('/about'), /id="committee"/)
  assert.doesNotMatch(await site.page('/pave-the-pavilion'), /id="levels"/)
  const owner = await site.signIn(OWNER)
  await owner.fill('/admin/committee/new', { name: 'Leocadia Quince', role: 'Chair' })
  assert.match(wordsOf(await site.page('/about')), /Who runs the PSA Leocadia Quince Chair/)
  const { id } = await site.db.one("select id from slab_levels where name = 'Family slab'")
  await owner.fill(`/admin/levels/${id}`, { price: '50' })
  assert.match(wordsOf(await site.page('/pave-the-pavilion')), /Choose your mark .* Family slab Family name on website and plaque £50/)
  assert.doesNotMatch(await site.page('/pave-the-pavilion'), /Business slab/)
})

test('a CSV file is read as spreadsheets write them', () => {
  assert.deepEqual(readCsv('a,b\r\n"x, ""y""","two\nlines"\n\n , \n'), [['a', 'b'], ['x, "y"', 'two\nlines']])
  // In any order, with other columns beside them.
  const { winners, wrong } = readWinners('Winner,Year,Note,Award,Detail,Category\nAda Q.,2026,n,An award,,A cup')
  assert.deepEqual([winners, wrong], [[{ year: 2026, award: 'An award', category: 'A cup', detail: '', winner: ADA }], []])
})

test('a whole surname is told from a first name and initial', () => {
  // This one is put together here so that no test looks for a pupil in it.
  const twoPart = ['Mary-Jane', "O'Q."].join(' ')
  for (const fine of [...INVENTED, twoPart, 'Ada Q', 'Ada', 'Ada Q. and Bertie Z.', 'Ada, Bertie and Dorian', 'Ada & Bertie', 'Ada Q. (Captain)', 'U16 Netball', "Year 7 Girls' Football", 'Girls 1st VII', '1st XI', 'Rugby team', 'Fry House', 'Netball: Ada, Bertie & Dorian (U16)', 'The U14 Hockey Squad', '']) assert.equal(looksWhole(fine), false, fine)
  for (const whole of ['Ottoline Penhaligon', 'Ada Q. and Ottoline Penhaligon', 'Ottoline Pen', 'Mary-Jane Penhaligon-Quill', 'Ottoline van Quill', 'Penhaligon, Ottoline', 'ottoline penhaligon', 'OTTOLINE PENHALIGON', 'Rugby: Ottoline Penhaligon', 'Ottoline Penhaligon (Captain)', 'Ada Q., Ottoline Penhaligon', 'Ottoline Penhaligon - U16', 'Ada Q.\nOttoline Penhaligon']) assert.equal(looksWhole(whole), true, whole)
})

test("somebody's whole name is found in what is written, and the names of places and things are not taken for one", () => {
  for (const [text, names] of [
    ['Ottoline Penhaligon scores twice', ['Ottoline Penhaligon']],
    ["Well done to Ottoline Penhaligon, Bertie Quill's sister, and Ada Q.", ['Ottoline Penhaligon', 'Bertie Quill']],
    ['Winner: Ottoline Hall', ['Ottoline Hall']],
    ['(Ottoline Penhaligon)\nand Mary-Jane Penhaligon-Quill', ['Ottoline Penhaligon', 'Mary-Jane Penhaligon-Quill']],
    ['Ada Q. and Bertie Z. played for the U16s.', []],
    ['Mrs Penhaligon and Dr Ottoline Quill opened it.', []],
    ['Winter Fayre raises more. Bury St Edmunds away, then the Sports Hall.', []],
    ['Ada. Bertie, Clementine! Dorian', []],
    ['', []], [null, []],
  ]) assert.deepEqual(wholeNamesIn(text), names, text)
})

test('a name in a story, an event or a quote is asked about, and nothing the site starts with is', async (t) => {
  const site = await startAdmin({ t })
  const editor = await site.signIn(EDITOR)
  // Every story and event that is there to begin with can be saved again
  // from its form, and written afresh, with no question asked.
  for (const [key, table] of [['news', 'stories'], ['events', 'events']]) {
    const rows = await site.db.rows(`select * from ${table}`)
    assert.ok(rows.length > 2)
    for (const row of rows) assert.deepEqual(LISTS.get(key).caution(row), {}, row.title || row.name)
  }
  const story = { title: 'A fine day', summary: 'All about it.', body: 'It was sunny.' }
  for (const [key, typed, box] of [
    ['news', { ...story, title: 'Ottoline Penhaligon has a fine day' }, 'title'], ['news', { ...story, summary: 'With Ottoline Penhaligon.' }, 'summary'], ['news', { ...story, body: 'It was sunny.\n\nOttoline Penhaligon was there.' }, 'body'],
    ['events', { name: 'Tea with Ottoline Penhaligon', happens: 'In June' }, 'name'], ['events', { name: 'Tea', words: 'Ottoline Penhaligon pours.', happens: 'In June' }, 'words'],
    ['quotes', { speaker: '1st Team captain', words: 'Ottoline Penhaligon was the best of us.' }, 'words'],
  ]) {
    const at = `/admin/${key}/new`
    const asked = await editor.fill(at, typed)
    assert.equal(asked.status, 422, box)
    assert.match(wordsOf(asked.page), /Please look again at what is marked below\..*Is this somebody's whole name: Ottoline Penhaligon\? A pupil is shown by their first name and initial only\./)
    assert.ok(asked.page.includes(`id="wrong-${box}"`), box)
    assert.equal((await editor.fill(at, typed, { press: 'look', to: `${at}/look` })).status, 422, 'nor is it looked at first without being asked')
    const saved = await editor.post(at, { ...boxesOf(asked.page), sure: 'yes', do: 'save' })
    assert.equal(saved.status, 303, box)
    // One that has been said to be right is not asked about again, but
    // another beside it is.
    const own = saved.headers.get('location').replace(/\?.*entry=(\d+)#.*$/, '/$1')
    assert.equal((await editor.fill(own, { label: 'Fun', speaker: '1st Team captain' })).status, 303, box)
    assert.equal((await editor.fill(own, { [box]: `${typed[box]} So was Barnaby Thistle.` })).status, 422, box)
  }
})
