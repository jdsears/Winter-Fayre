// The lists of the admin: who may change them, that nothing is changed
// without being asked for properly, and that what is typed is words and
// never anything else.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startAdmin, holds, OWNER, EDITOR } from './support/admin.js'
import { boxesOf } from './support/forms.js'
import { fillWithInvented, INVENTED } from './support/invented.js'
import { wordsOf } from './support/site.js'
import { LISTS } from '../server/admin/lists.js'
import { PARTS } from '../server/texts.js'
import { pageByKey } from '../server/pages.js'

const [ADA, BERTIE] = INVENTED
const OWNERS = [...LISTS].filter(([, l]) => l.owners).map(([key]) => key)
const EVERYONES = [...LISTS].filter(([, l]) => !l.owners).map(([key]) => key)
const OWNERS_SCREENS = ['totals', 'words', 'words/welcome.words', 'pages', 'slabs', 'slabs/1/1', 'people', 'people/new', 'log']
const PHOTO_SCREENS = ['photos', 'photos/new', 'photos/1', 'photos/1/film', 'photos/1/film/off', 'photos/1/delete', ...['places/home-sport', 'news/1/photo'].flatMap(at => [at, `${at}/new`, `${at}/look`, `${at}/off`])]

// Something for every box a list has. One that is asked only of some
// entries is left out: it is not in every form.
const PLANTED = '<b>planted</b> "quoted" & <img src=x onerror=alert(1)>'
function filled(list, words = PLANTED) {
  const out = {}
  for (const f of list.fields.filter(x => !x.when)) {
    if (f.kind === 'tick') out[f.id] = 'yes'
    else if (f.kind === 'money') out[f.id] = '1,234.50'
    else if (f.kind === 'number') out[f.id] = String(Math.min(f.to, 2031))
    else if (f.kind === 'day') out[f.id] = f.id === 'day' ? '' : '2098-05-04'
    else if (f.kind === 'link') out[f.id] = 'shop.example.org/a?b=<b>&c="d"'
    else if (f.kind === 'facts') Object.assign(out, { [`${f.id}-figure-1`]: '<b>9</b>', [`${f.id}-words-1`]: words })
    else if (f.kind !== 'choice') out[f.id] = words.slice(0, f.most)
  }
  return out
}

test('the editor\'s lists and the owner\'s are the ones John set', () => {
  assert.deepEqual(EVERYONES.sort(), ['awards', 'committee', 'events', 'news', 'quotes'])
  assert.deepEqual(OWNERS.sort(), ['alumni', 'levels', 'projects', 'sports', 'supporters'])
})

test('without being signed in there is nothing but the way in', async (t) => {
  const site = await startAdmin({ t })
  const before = await holds(site.db)
  const paths = [...LISTS.keys(), ...LISTS.keys().map(k => `${k}/new`), 'awards/import', 'awards/year/2026', ...OWNERS_SCREENS, ...PHOTO_SCREENS, 'nothing']
  for (const path of paths) {
    const res = await site.get(`/admin/${path}`)
    assert.equal(res.status, 303, path)
    assert.equal(res.headers.get('location'), '/admin')
    const sent = await site.post(`/admin/${path}`, { title: 'x', name: 'x', do: 'save' })
    assert.equal(sent.status, 403, path)
    assert.match(wordsOf(await sent.text()), /You are not signed in any more, so that has not been saved yet/)
  }
  assert.deepEqual(await holds(site.db), before)
})

test('an editor cannot reach what is an owner\'s, by typing its address or by sending a form', async (t) => {
  const site = await startAdmin({ t })
  const editor = await site.signIn(EDITOR)
  const token = await editor.token()
  const { id: person } = await site.db.one('select id from admins where role = $1', ['owner'])
  const paths = [
    ...OWNERS_SCREENS, `people/${person}`, `people/${person}/remove`, 'words/welcome.words/look', 'slabs/1/1/look',
    ...OWNERS.flatMap(k => [k, `${k}/new`, `${k}/1`, `${k}/1/delete`, `${k}/order`, `${k}/move`, `${k}/1/look`, `${k}/1/photo`]),
  ]
  const before = await holds(site.db)
  for (const path of paths) {
    const res = await editor.get(`/admin/${path}`)
    if (!/look$|move$/.test(path)) assert.equal(res.status, 403, path)
    assert.doesNotMatch(await res.text(), /<form class="form/, path)
    const sent = await editor.post(`/admin/${path}`, { token, 'do': 'save', 'name': 'x', 'title': 'x', 'words': 'x', 'page': 'news', 'rows': '1', 'across': '1', 'paid': 'yes', 'id': '1', 'email': 'x@example.org', 'role': 'owner', 'seen': '' })
    assert.equal(sent.status, 403, path)
  }
  assert.deepEqual(await holds(site.db), before)
  // Nor is there a way to one on any screen of theirs.
  const start = await editor.page('/admin')
  for (const key of [...OWNERS, 'totals', 'words', 'pages', 'slabs', 'people', 'log']) assert.ok(!start.includes(`href="/admin/${key}"`), key)
  for (const key of EVERYONES) assert.ok(start.includes(`href="/admin/${key}"`), key)
})

test('no form changes anything without the token its page gave it', async (t) => {
  const site = await startAdmin({ t })
  await fillWithInvented(site.db)
  const owner = await site.signIn(OWNER)
  const other = await site.signIn(OWNER)
  const wrong = [undefined, '', 'x', await other.token()]
  const ids = {}
  for (const [key, list] of LISTS) ids[key] = (await site.db.one(`select id from ${list.table} order by id limit 1`))?.id
  const forms = [
    ...[...LISTS.keys()].flatMap(k => [[`/admin/${k}/new`], [`/admin/${k}/${ids[k]}`], [`/admin/${k}/${ids[k]}/delete`]]),
    ...['quotes', 'events', 'projects'].map(k => [`/admin/${k}/order`, `/admin/${k}/move`, 'class="moves"']),
    ['/admin/awards/order', '/admin/awards/move', 'class="moves"'], ['/admin/awards/year/2027'], ['/admin/totals'], ['/admin/words/sport'],
    ['/admin/site', '/admin/pages', '<form method="post" action="/admin/pages"'], ['/admin/slabs'], ['/admin/slabs/1/1'],
    ['/admin/people/new'], ['/admin/people/1'], ['/admin/people/1/remove'],
  ]
  const before = await holds(site.db)
  for (const [at, to = at, which] of forms) {
    const boxes = boxesOf(await owner.page(at), which)
    assert.ok(boxes?.token, at)
    const typed = Object.fromEntries(Object.entries(boxes).map(([k, v]) => [k, v || 'Something']))
    for (const token of wrong) {
      const { token: own, ...rest } = typed
      const res = await owner.post(to, { ...rest, do: 'save', ...(token !== undefined && { token }) })
      assert.equal(res.status, 403, `${to} with ${token}`)
      assert.ok(own)
    }
    // Nor with the right one, from anywhere else.
    assert.equal((await owner.post(to, { ...typed, do: 'save' }, { 'sec-fetch-site': 'cross-site' })).status, 403, to)
  }
  assert.deepEqual(await holds(site.db), before)
  // A form that was typed in before signing in again keeps what was typed.
  const res = await owner.post('/admin/quotes/new', { ...boxesOf(await owner.page('/admin/quotes/new')), token: wrong[3], speaker: 'Parent', words: 'I typed this for a long time.', do: 'save' })
  const page = await res.text()
  assert.match(wordsOf(page), /Nothing you typed is lost: please press Save once more/)
  assert.equal(boxesOf(page).words, 'I typed this for a long time.')
  assert.equal((await owner.post('/admin/quotes/new', { ...boxesOf(page), do: 'save' })).status, 303)
})

test('every screen is kept from search engines, from other sites and from the browser\'s own store', async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  for (const path of ['', 'enter', 'news', 'news/new', 'slabs', 'log', 'nothing', 'news/99999', 'words/nothing']) {
    const res = await owner.get(`/admin/${path}`)
    assert.match(res.headers.get('cache-control'), /no-store/, path)
    assert.match(res.headers.get('x-robots-tag'), /noindex/, path)
    assert.equal(res.headers.get('referrer-policy'), 'same-origin', path)
    assert.match(res.headers.get('content-security-policy'), /default-src 'none'.*form-action 'self'.*frame-ancestors 'none'/, path)
  }
  assert.match(await site.page('/robots.txt'), /Disallow: \/admin/)
  for (const path of ['/', '/news', '/about', '/sitemap.xml']) assert.doesNotMatch(await site.page(path), /\/admin/)
})

// Added, seen, changed, hidden and deleted, with markup in every box of it.
for (const [key, list] of LISTS) {
  test(`${list.name}: add, look, change, hide and delete, and whatever is typed is only ever words`, async (t) => {
    const site = await startAdmin({ t })
    await fillWithInvented(site.db)
    const owner = await site.signIn(OWNER)
    const count = async () => Number((await site.db.one(`select count(*) as n from ${list.table}`)).n)
    const clean = (page, where) => {
      assert.doesNotMatch(page, /<b>(?:planted|9)|<img src=x|onerror=alert\(1\)>(?!&)/, where)
    }
    const start = await count()

    // Looking first makes nothing.
    const looked = await owner.fill(`/admin/${key}/new`, { ...filled(list), sure: 'yes' }, { press: 'look', to: `/admin/${key}/new/look` })
    assert.equal(looked.status, 200)
    assert.equal(await count(), start)
    assert.match(wordsOf(looked.page), /Not saved yet\. This is how it will look\./)
    assert.match(looked.page, /<title>Not saved yet: /)
    clean(looked.page, 'the look')
    assert.match(wordsOf(looked.page), /planted/)

    // From there it is saved as it was typed.
    const bar = boxesOf(looked.page, '<form class="bar-in"')
    const saved = await owner.post(`/admin/${key}/new`, { ...bar, do: 'save' })
    assert.equal(saved.status, 303)
    const to = saved.headers.get('location')
    const id = Number(/entry=(\d+)#e\1$/.exec(to)[1])
    assert.equal(await count(), start + 1)
    const shown = await owner.page(to)
    clean(shown, 'the list')
    assert.match(wordsOf(shown), /Added\. It is on the site now\./)

    // Its form has every box to the letter.
    const form = await owner.page(`/admin/${key}/${id}`)
    clean(form, 'the form')
    const boxes = boxesOf(form)
    for (const [name, value] of Object.entries(filled(list))) {
      const f = list.fields.find(x => x.id === name)
      if (f?.kind === 'tick') assert.deepEqual(boxes[name], ['yes'], name)
      else if (f?.kind === 'link') assert.equal(boxes[name], 'https://shop.example.org/a?b=%3Cb%3E&c=%22d%22', name)
      else if (name !== 'day') assert.equal(boxes[name], value, name)
    }
    // And no public page has any of it as markup.
    for (const path of ['/', '/our-sporting-story', '/honours-and-awards', '/psa-support', '/future-projects', '/pave-the-pavilion', '/events', '/business-supporters', '/old-wymondhamians', '/news', '/about']) clean(await site.page(path), path)

    // Looking again at a change, and going back from it, saves nothing.
    const first = list.fields.find(f => (!f.kind || f.kind === 'words') && f.ask) || list.fields[0]
    const change = await owner.fill(`/admin/${key}/${id}`, { [first.id]: 'Something else', sure: 'yes' }, { press: 'look', to: `/admin/${key}/${id}/look` })
    const back = await owner.post(`/admin/${key}/${id}`, { ...boxesOf(change.page, '<form class="bar-in"'), do: 'edit' })
    assert.equal(back.status, 200)
    assert.equal(boxesOf(await back.text())[first.id], 'Something else')
    assert.equal(boxesOf(await owner.page(`/admin/${key}/${id}`))[first.id], boxes[first.id])

    // Changed, and then hidden.
    assert.match((await owner.fill(`/admin/${key}/${id}`, { [first.id]: 'Something else', sure: 'yes' })).to, /done=saved/)
    const hidden = await owner.fill(`/admin/${key}/${id}`, { published: [], sure: 'yes' })
    assert.match(wordsOf(await owner.page(hidden.to)), /Saved\. It is not on the site: (?:hidden|draft)\./)
    for (const path of ['/news', '/events', '/our-sporting-story', '/honours-and-awards', '/about', '/future-projects', '/business-supporters', '/old-wymondhamians', '/pave-the-pavilion']) assert.doesNotMatch(await site.page(path), /Something else/)

    // Deleting asks first.
    const asked = await owner.get(`/admin/${key}/${id}/delete`)
    assert.match(wordsOf(await asked.text()), /cannot be brought back/)
    assert.equal(await count(), start + 1)
    assert.equal((await owner.fill(`/admin/${key}/${id}/delete`)).to, `/admin/${key}?done=deleted#said`)
    assert.equal(await count(), start)
    assert.equal((await owner.get(`/admin/${key}/${id}`)).status, 404)
    assert.equal((await owner.get(`/admin/${key}/${id}/delete`)).status, 404)

    // The log says that it was done, and by whom, and nothing of what was in it
    // where that may be someone's name.
    const log = await site.db.rows('select who, did, owners from audit_log order by id')
    assert.deepEqual(log.map(l => l.did.split(' ')[0]), ['added', 'changed', 'changed', 'deleted'])
    assert.ok(log.every(l => l.who === OWNER.name && l.owners === Boolean(list.owners)))
    if (list.logged) assert.ok(log.every(l => !l.did.includes(['quotes', 'awards'].includes(key) ? 'someone' : PLANTED.slice(0, 80)) || key === 'committee'))
  })
}

test('what has to be there is asked for, and nothing typed is lost', async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  for (const [key, list] of LISTS) {
    const { status, page } = await owner.fill(`/admin/${key}/new`, { ...filled(list, 'Kept'), ...Object.fromEntries(list.fields.filter(f => f.ask).map(f => [f.id, '  '])) })
    assert.equal(status, 422, key)
    assert.match(wordsOf(page), /This has not been saved yet\. Please look at what is marked below\./)
    for (const f of list.fields.filter(x => x.ask)) assert.ok(page.includes(`id="wrong-${f.id}"`), `${key} ${f.id}`)
    const kept = boxesOf(page)
    for (const f of list.fields.filter(x => !x.ask && (!x.kind || x.kind === 'words'))) assert.equal(kept[f.id], 'Kept', `${key} ${f.id}`)
  }
  assert.equal((await site.db.rows('select * from audit_log')).length, 0)
})

test('sums, days, numbers and addresses that cannot be read are said to be so', async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  const wrong = async (key, boxes, field) => {
    const { status, page } = await owner.fill(`/admin/${key}/new`, { ...filled(LISTS.get(key), 'Words'), sure: 'yes', ...boxes })
    assert.equal(status, 422, JSON.stringify(boxes))
    assert.ok(page.includes(`id="wrong-${field}"`), JSON.stringify(boxes))
  }
  for (const amount of ['lots', '-5', '1e9', '12.345', '£', '99999999999999']) await wrong('projects', { amount }, 'amount')
  for (const raisedOn of ['2027-02-30', '12 January', '1999-01-01', '2027-1-2']) await wrong('projects', { raisedOn }, 'raisedOn')
  await wrong('projects', { raised: '' }, 'raised')
  await wrong('projects', { raisedOn: '' }, 'raisedOn')
  await wrong('projects', { status: 'done' }, 'status')
  await wrong('projects', { 'facts-figure-2': '9' }, 'facts')
  await wrong('projects', { summary: 'x'.repeat(241) }, 'summary')
  for (const year of ['26', '3000', '2026.5']) await wrong('awards', { year }, 'year')
  for (const link of ['http://shop.example.org', 'javascript:alert(1)', 'mailto:x@example.org', 'data:text/html,x', 'https://a:b@example.org', 'shop', 'https://']) await wrong('supporters', { link }, 'link')
  await wrong('events', { happens: '', onDay: '' }, 'happens')
  await wrong('alumni', { sportId: '9999' }, 'sportId')
  // A sport, and a winner of one award in one year, are there only once.
  assert.match(wordsOf((await owner.fill('/admin/sports/new', { name: 'Rugby' })).page), /That sport is in the list already/)
})

test('two people do not write over each other unseen', async (t) => {
  const site = await startAdmin({ t })
  const [owner, editor] = [await site.signIn(OWNER), await site.signIn(EDITOR)]
  const { id } = await site.db.one("select id from stories where slug = 'safer-rugby-pitches' or title ilike '%rugby%' limit 1")
  const at = `/admin/news/${id}`
  const mine = boxesOf(await owner.page(at))
  await editor.fill(at, { title: 'What the editor wrote' })
  const res = await owner.post(at, { ...mine, title: 'What the owner wrote', do: 'save' })
  assert.equal(res.status, 409)
  const page = await res.text()
  assert.match(wordsOf(page), /Someone else has changed this while you had it open/)
  assert.equal(boxesOf(page).title, 'What the owner wrote')
  assert.equal((await site.db.one('select title from stories where id = $1', [id])).title, 'What the editor wrote')
  // Having been told, they may.
  assert.equal((await owner.post(at, { ...boxesOf(page), do: 'save' })).status, 303)
  assert.equal((await site.db.one('select title from stories where id = $1', [id])).title, 'What the owner wrote')
  // One that has gone in the meantime is said to have gone.
  const old = boxesOf(await owner.page(at))
  await editor.fill(`${at}/delete`)
  assert.equal((await owner.post(at, { ...old, do: 'save' })).status, 404)
})

test('a name that looks like a whole surname is asked about, and may be saved all the same', async (t) => {
  const site = await startAdmin({ t })
  const editor = await site.signIn(EDITOR)
  const winner = { year: '2027', award: 'Players of the Year', category: 'The Long-Invented Trophy', winner: 'Ottoline Penhaligon' }
  const asked = await editor.fill('/admin/awards/new', winner)
  assert.equal(asked.status, 422)
  assert.match(wordsOf(asked.page), /This looks like a whole surname\. Pupils are shown by their first name and initial only\./)
  assert.match(asked.page, /name="sure"/)
  // Nor may it be looked at first without being asked.
  assert.equal((await editor.fill('/admin/awards/new', winner, { press: 'look', to: '/admin/awards/new/look' })).status, 422)
  for (const [i, fine] of [ADA, 'U16 Netball', "Year 7 Girls' Football"].entries()) assert.equal((await editor.fill('/admin/awards/new', { ...winner, detail: `Number ${i}`, winner: fine })).status, 303)
  assert.equal((await editor.fill('/admin/awards/new', { ...winner, sure: 'yes' })).status, 303)

  const quote = { speaker: '1st Team captain', name: 'Ottoline Penhaligon', words: 'We won.' }
  assert.equal((await editor.fill('/admin/quotes/new', quote)).status, 422)
  assert.equal((await editor.fill('/admin/quotes/new', { ...quote, name: BERTIE })).status, 303)
  // A parent, or an Old Wymondhamian, may be named in full.
  for (const speaker of ['Parent', 'Old Wymondhamian, 1998']) assert.equal((await editor.fill('/admin/quotes/new', { ...quote, speaker })).status, 303)
  // And the log has none of their names in it.
  const log = (await site.db.rows('select did from audit_log')).map(l => l.did).join('\n')
  for (const name of ['Penhaligon', 'Ottoline', ADA, BERTIE]) assert.ok(!log.includes(name), name)
})

test('a story is a draft, waits for its day, or is out, and once it is out its address stays', async (t) => {
  let clock = Date.parse('2027-01-10T12:00:00Z')
  const site = await startAdmin({ t, now: () => clock })
  await site.db.rows("update stories set published_at = '2027-01-05T09:00:00Z'")
  const editor = await site.signIn(EDITOR)
  const story = { title: "A cup of tea: how it's made", label: 'Made up', summary: 'In a sentence.', body: 'First this.\n\n## Then that\n\nAnd [the PSA](/about).' }
  const added = await editor.fill('/admin/news/new', { ...story, published: [] })
  const id = /entry=(\d+)/.exec(added.to)[1]
  const slug = async () => (await site.db.one('select slug from stories where id = $1', [id])).slug
  assert.match(wordsOf(await editor.page(added.to)), /Added\. It is not on the site: draft\./)
  assert.equal((await site.get('/news/a-cup-of-tea-how-its-made')).status, 404)

  // How it will look is on the page it will have.
  const looked = await editor.fill(`/admin/news/${id}`, {}, { press: 'look', to: `/admin/news/${id}/look` })
  assert.match(looked.page, /<h2>Then that<\/h2>/)
  assert.match(looked.page, /<a href="\/about">the PSA<\/a>/)
  assert.match(wordsOf(looked.page), /This is how it would look\. It is set to stay hidden for now\./)
  assert.equal((await site.get('/news/a-cup-of-tea-how-its-made')).status, 404)

  // Nobody has the address of a draft yet, so it keeps up with the headline,
  // but not with a headline that only says more.
  await editor.fill(`/admin/news/${id}`, { title: 'A pot of tea' })
  assert.equal(await slug(), 'a-pot-of-tea')
  await editor.fill(`/admin/news/${id}`, { title: 'A pot of tea, and how it is made' })
  assert.equal(await slug(), 'a-pot-of-tea')
  await editor.fill(`/admin/news/${id}`, { title: story.title })
  assert.equal(await slug(), 'a-cup-of-tea-how-its-made')

  // It goes out at the address it has then, and stays there.
  const out = await editor.fill(`/admin/news/${id}`, { published: 'yes' })
  assert.match(wordsOf(await editor.page(out.to)), /Saved\. It is on the site now\./)
  await editor.fill(`/admin/news/${id}`, { title: 'Another name' })
  assert.equal((await site.get('/news/a-cup-of-tea-how-its-made')).status, 200)
  assert.match(wordsOf(await site.page('/news')), /Another name/)
  // Saving it again leaves it where it was in the order.
  const before = await site.db.one('select published_at from stories where id = $1', [id])
  clock += 60 * 60 * 1000
  await editor.fill(`/admin/news/${id}`, { summary: 'In another.' })
  assert.deepEqual(await site.db.one('select published_at from stories where id = $1', [id]), before)

  // With a day to come it waits for it.
  const waits = await editor.fill(`/admin/news/${id}`, { day: '2099-07-01' })
  assert.match(wordsOf(await editor.page(waits.to)), /Saved\. It is not on the site: waiting for its day\./)
  assert.equal((await site.get('/news/a-cup-of-tea-how-its-made')).status, 404)
  assert.equal((await site.db.one('select published_at from stories where id = $1', [id])).published_at.toISOString(), '2099-06-30T23:00:00.000Z')

  // Two with the same name have addresses of their own, though they were
  // added at the same moment, and each keeps its own.
  const two = await Promise.all([1, 2].map(n => editor.fill('/admin/news/new', { ...story, label: `Number ${n}`, published: [] })))
  const theirs = await Promise.all(two.map(async ({ to }) => site.db.one('select id, slug from stories where id = $1', [/entry=(\d+)/.exec(to)[1]])))
  assert.deepEqual(theirs.map(r => r.slug).sort(), ['a-cup-of-tea-how-its-made-2', 'a-cup-of-tea-how-its-made-3'])
  await editor.fill(`/admin/news/${theirs[0].id}`, { summary: 'In a third.' })
  assert.equal((await site.db.one('select slug from stories where id = $1', [theirs[0].id])).slug, theirs[0].slug)
})

test("somebody's name comes out of a story's address as well as its headline", async (t) => {
  const site = await startAdmin({ t })
  const editor = await site.signIn(EDITOR)
  const story = { title: 'Ottoline Penhaligon runs a mile', summary: 'In a sentence.', body: 'All of it.', sure: 'yes' }
  const find = async (to) => { const id = /entry=(\d+)/.exec(to)[1]; return { at: `/admin/news/${id}`, slug: async () => (await site.db.one('select slug from stories where id = $1', [id])).slug } }
  const statuses = async () => Promise.all(['ottoline-penhaligon-runs-a-mile', 'ada-q-runs-a-mile'].map(async s => (await site.get(`/news/${s}`)).status))

  // While it is a draft, there is nothing more to do.
  const draft = await find((await editor.fill('/admin/news/new', { ...story, published: [] })).to)
  assert.equal(await draft.slug(), 'ottoline-penhaligon-runs-a-mile')
  assert.equal(boxesOf(await editor.page(draft.at)).anew, undefined)
  await editor.fill(draft.at, { title: `${ADA} runs a mile` })
  assert.equal(await draft.slug(), 'ada-q-runs-a-mile')
  await editor.fill(`${draft.at}/delete`)

  // Once it has been out, others may have its address. So it stays, and the
  // form says what it is and offers another.
  const out = await find((await editor.fill('/admin/news/new', story)).to)
  await editor.fill(out.at, { title: `${ADA} runs a mile` })
  assert.deepEqual(await statuses(), [200, 404])
  assert.match(wordsOf(await editor.page(out.at)), /Its page is at \/news\/ottoline-penhaligon-runs-a-mile and stays there when the headline changes.*Links to the old one stop working\. Give it a new address, from the headline/)
  const looked = await editor.fill(out.at, { anew: 'yes' }, { press: 'look', to: `${out.at}/look` })
  assert.deepEqual([looked.status, await statuses()], [200, [200, 404]], 'looking changes nothing')
  await editor.post(out.at, { ...boxesOf(looked.page, '<form class="bar-in"'), do: 'save' })
  assert.deepEqual(await statuses(), [404, 200])
  // That was something to be done, and is not done again.
  assert.deepEqual(boxesOf(await editor.page(out.at)).anew, [])
  await editor.fill(out.at, { title: `${ADA} runs two miles` })
  assert.equal(await out.slug(), 'ada-q-runs-a-mile')
  const log = (await site.db.rows('select did from audit_log order by id')).map(l => l.did)
  assert.match(log.at(-2), /^changed the story of \d+ \w+ \d{4} in News: its address$/)
  assert.doesNotMatch(log.join('\n'), /Ottoline|Penhaligon/i)
})

test('nothing is said to be on the site while its page, or what it leads to, is hidden', async (t) => {
  const site = await startAdmin({ t })
  await fillWithInvented(site.db)
  const owner = await site.signIn(OWNER)
  const token = await owner.token()
  const press = (page, what) => owner.post('/admin/pages', { token, page, do: what })
  const said = async ({ to }) => wordsOf(await owner.page(to))

  // The event is about a page that is not open.
  const event = await owner.fill('/admin/events/new', { name: 'An invented evening', happens: 'Spring term', leadsTo: 'draw' })
  assert.match(await said(event), /An invented evening Spring term Its page is hidden Added\. It is not on the site: its page is hidden\./)
  assert.doesNotMatch(await site.page('/events'), /An invented evening/)
  assert.match(await said(await owner.fill(event.to.split('#')[0].replace(/\?.*entry=/, '/'), { leadsTo: '' })), /Saved\. It is on the site now\./)
  assert.match(await site.page('/events'), /An invented evening/)

  // The page that a whole list is on.
  await press('events', 'hide')
  assert.match(wordsOf(await owner.page('/admin/events')), /The page Events and volunteering is hidden, and so is everything here\./)
  assert.match(await said(await owner.fill('/admin/events/new', { name: 'Another', happens: 'Autumn term' })), /Added\. It is not on the site: the page Events and volunteering is hidden\./)
  await press('events', 'show')
  assert.doesNotMatch(wordsOf(await owner.page('/admin/events')), /is hidden/)

  // And the sport that someone is listed under.
  const { id, sport } = await site.db.one('select a.id, a.sport_id as sport from alumni a order by a.id limit 1')
  await owner.fill(`/admin/sports/${sport}`, { published: [] })
  assert.match(wordsOf(await owner.page('/admin/alumni')), /Their sport is hidden/)
  assert.match(await said(await owner.fill(`/admin/alumni/${id}`, { note: 'Something new' })), /Saved\. It is not on the site: their sport is hidden\./)
  assert.doesNotMatch(await site.page('/old-wymondhamians'), /Something new/)
})

test('a list is put in order a place at a time, within its own part', async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  const order = async (table, where = '') => (await site.db.rows(`select name from ${table} ${where} order by position, id`)).map(r => r.name)
  const events = await order('events')
  const press = async (key, name, table, up) => {
    const { id } = await site.db.one(`select id from ${table} where name = $1`, [name])
    const res = await owner.post(`/admin/${key}/move`, { token: await owner.token(), id: String(id), do: up ? 'up' : 'down' })
    assert.equal(res.headers.get('location'), `/admin/${key}/order#e${id}`)
  }
  await press('events', events[2], 'events', true)
  assert.deepEqual(await order('events'), [events[0], events[2], events[1], ...events.slice(3)])
  await press('events', events[2], 'events', false)
  assert.deepEqual(await order('events'), events)
  // The ends stay where they are.
  await press('events', events[0], 'events', true)
  await press('events', events.at(-1), 'events', false)
  assert.deepEqual(await order('events'), events)

  const wish = await order('projects', "where status = 'wish'")
  await press('projects', wish[0], 'projects', true)
  assert.deepEqual(await order('projects', "where status = 'wish'"), wish)
  const raising = await order('projects', "where status = 'raising'")
  await press('projects', raising[1], 'projects', true)
  assert.deepEqual(await order('projects', "where status = 'raising'"), [raising[1], raising[0], ...raising.slice(2)])
  assert.deepEqual(await order('projects', "where status = 'wish'"), wish)
  // The first is the main appeal, there and then.
  assert.match(wordsOf(await site.page('/future-projects')), new RegExp(`Now raising ${raising[1]}`))
})

test('what something else needs is not deleted, and says why', async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  const { id } = await site.db.one("select id from sports where name = 'Rugby'")
  const refused = await owner.fill(`/admin/sports/${id}/delete`)
  assert.equal(refused.status, 409)
  assert.match(wordsOf(refused.page), /There are alumni listed under it/)
  assert.ok(await site.db.one('select id from sports where id = $1', [id]))
  const { id: level } = await site.db.one("select id from slab_levels where name = 'Family slab'")
  await site.db.rows('update slabs set level_id = $1 where row_number = 1 and column_number = 1', [level])
  assert.match(wordsOf((await owner.fill(`/admin/levels/${level}/delete`)).page), /There are slabs of this kind/)
})

test('a business is listed only once the College has approved it, and what is noted of it is never shown', async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  const added = await owner.fill('/admin/supporters/new', { name: 'Quince & Daughters', link: 'quince.example.org', privateNote: 'Three hundred umbrellas', published: 'yes' })
  assert.match(wordsOf(await owner.page(added.to)), /Added\. It is not on the site: not approved yet\./)
  assert.doesNotMatch(await site.page('/business-supporters'), /Quince/)
  const id = /entry=(\d+)/.exec(added.to)[1]
  const looked = await owner.fill(`/admin/supporters/${id}`, {}, { press: 'look', to: `/admin/supporters/${id}/look` })
  assert.match(looked.page, /href="https:\/\/quince\.example\.org\/" rel="sponsored noopener"/)
  await owner.fill(`/admin/supporters/${id}`, { approved: 'yes' })
  const page = await site.page('/business-supporters')
  assert.match(page, /href="https:\/\/quince\.example\.org\/" rel="sponsored noopener"/)
  assert.doesNotMatch(page + looked.page.replace(/<form class="bar-in"[\s\S]*?<\/form>/, ''), /umbrellas/)
})

test('every part of a page has one to be looked at on, and every list one that is there', () => {
  for (const [key, { page }] of Object.entries(PARTS)) assert.ok(pageByKey(page), key)
  for (const [key, list] of LISTS) assert.ok(list.page && list.what && list.about && list.one, key)
})
