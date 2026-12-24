// What must hold in the admin when things go amiss: an address written
// some other way, a form that arrives twice or is cut short, a page that
// has been open for an hour, someone taken off the list half way through
// what they were doing, an older page whose button is pressed again, and
// a stranger who knows somebody's address.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startAdmin, holds, linkIn, withFile, OWNER, EDITOR } from './support/admin.js'
import { boxesOf } from './support/forms.js'
import { standInBucket } from './support/bucket.js'
import { aFilm, aPhoto, fillWithPhotographs } from './support/photos.js'
import { fillWithInvented, INVENTED } from './support/invented.js'
import { wordsOf } from './support/site.js'
import { LISTS } from '../server/admin/lists.js'
import { createContent } from '../server/content.js'

const [ADA, BERTIE, CLEMENTINE] = INVENTED
const THIRD = { name: 'Barnaby Thistle', email: 'barnaby@example.org', role: 'owner' }

// A form with a file in it as the bytes a browser sends, and what it says
// that they are.
async function sentAs(form) {
  const whole = new Response(form)
  return { type: whole.headers.get('content-type'), bytes: Buffer.from(await whole.arrayBuffer()) }
}
const sending = (type, body, headers = {}) => ({ method: 'POST', headers: { 'sec-fetch-site': 'same-origin', 'content-type': type, ...headers }, body, duplex: 'half' })

test("what is an owner's is an owner's however its address is written", async (t) => {
  const site = await startAdmin({ t })
  await fillWithInvented(site.db)
  const [owner, editor] = [await site.signIn(OWNER), await site.signIn(EDITOR)]
  const { id: person } = await site.db.one("select id from admins where role = 'owner'")
  const coded = (word, which) => [...word].map((c, i) => (which(i) ? `%${c.charCodeAt(0).toString(16)}` : c)).join('')
  const ways = [word => word, word => word.toUpperCase(), word => coded(word, i => i === 0), word => coded(word, i => i === 2).toUpperCase(), word => coded(word, () => true), word => `/${word}`, word => `//${coded(word, i => i === 1)}`]
  const paths = [
    'totals', 'totals/look', 'words', 'words/sport', 'words/sport/look', 'pages', 'slabs', 'slabs/1/1', 'slabs/1/1/look', 'people', 'people/new', `people/${person}`, `people/${person}/remove`, 'log',
    ...[...LISTS].filter(([, l]) => l.owners).flatMap(([k]) => [k, `${k}/new`, `${k}/1`, `${k}/1/look`, `${k}/1/delete`, `${k}/order`, `${k}/move`, `${k}/1/photo`, `${k}/1/photo/new`, `${k}/1/photo/look`, `${k}/1/photo/off`]),
  ]
  const token = await editor.token()
  const typed = { token, do: 'save', name: 'x', words: 'x', page: 'news', rows: '1', across: '1', paid: 'yes', id: '1', email: 'x@example.org', role: 'owner', seen: '' }
  const before = await holds(site.db)
  for (const path of paths) {
    const [first, ...rest] = path.split('/')
    for (const way of ways) {
      const at = ['/admin', way(first), ...rest].join('/')
      for (const res of [await editor.get(at), await editor.post(at, typed)]) {
        assert.equal(res.status, 403, at)
        assert.match(wordsOf(await res.text()), /That is for owners/, at)
      }
    }
  }
  assert.deepEqual(await holds(site.db), before)
  // Some of these do lead somewhere, and lead an owner there: capitals to
  // any screen, and a letter written another way to any list.
  for (const [names, which] of [[['totals', 'slabs', 'people', 'log'], [0, 1]], [[...LISTS].filter(([, l]) => l.owners).map(([k]) => k), [0, 2, 4]]]) {
    for (const name of names) for (const i of which) assert.equal((await owner.get(`/admin/${ways[i](name)}`)).status, 200, ways[i](name))
  }
  // An address that is no address at all is nobody's.
  for (const at of ['/admin/%', '/admin/%zz', '/admin/%E0%A4%A']) for (const who of [owner, editor]) assert.ok([400, 404].includes((await who.get(at)).status), at)
})

test('a number far beyond anything in an address is nothing, and so is a form with nothing in it', async (t) => {
  const site = await startAdmin({ t, bucket: standInBucket().bucket })
  const owner = await site.signIn(OWNER)
  const before = await holds(site.db)
  for (const n of ['2147483648', '999999999999999', '9'.repeat(40), '0', '-1', '1e3', '1.5']) {
    const paths = [...[...LISTS.keys()].flatMap(k => [`${k}/${n}`, `${k}/${n}/delete`, `${k}/${n}/photo`]), `slabs/${n}/1`, `slabs/1/${n}`, `slabs/${n}/${n}`, `people/${n}`, `people/${n}/remove`, `photos/${n}`, `photos/${n}/film`, `photos/${n}/delete`, `awards/year/${n}`]
    for (const path of paths) {
      assert.equal((await owner.get(`/admin/${path}`)).status, 404, path)
      assert.equal((await owner.post(`/admin/${path}`, { token: await owner.token() })).status, 404, path)
    }
    assert.equal((await owner.get(`/admin/log?before=${n}`)).status, 200)
    for (const list of ['news', 'people', 'photos']) assert.equal((await owner.get(`/admin/${list}?done=saved&entry=${n}`)).status, 200)
  }
  for (const path of ['sign-in', 'enter', 'totals', 'totals/look', 'words/sport', 'pages', 'slabs', 'slabs/1/1', 'people/new', 'people/1', 'awards/move', 'awards/import', 'awards/import/add', 'awards/year/2026', 'photos/new', 'places/home-sport', 'places/home-sport/new', ...[...LISTS.keys()].flatMap(k => [`${k}/new`, `${k}/new/look`, `${k}/move`])]) {
    for (const who of [site, owner]) {
      const res = await who.get(`/admin/${path}`, { method: 'POST', headers: { 'sec-fetch-site': 'same-origin' } })
      assert.ok(res.status >= 400 && res.status < 500, `${path}: ${res.status}`)
    }
  }
  assert.deepEqual(await holds(site.db), before)
})

test('a form that is cut short on its way is refused, and the site goes on', async (t) => {
  const bucket = standInBucket()
  const site = await startAdmin({ t, bucket: bucket.bucket })
  const editor = await site.signIn(EDITOR)
  const token = await editor.token()
  const { type, bytes } = await sentAs(withFile({ token, words: 'A field.', agreed: 'yes' }, 'a.jpg', await aPhoto(), 'image/jpeg'))
  const before = await holds(site.db)
  const { id } = await site.db.one("insert into photographs (name, words, width, height, widths, agreed_by) values ('inventedinventedinvented', 'A field.', 480, 360, '{480}', 'Someone') returning id")
  const held = await holds(site.db)
  assert.notDeepEqual(held, before)
  for (const to of ['/admin/photos/new', '/admin/places/home-sport/new', '/admin/awards/import', `/admin/photos/${id}/film`]) {
    // In what goes before the file, in the file, and just before the end.
    for (const at of [60, 200, bytes.length >> 1, bytes.length - 20]) {
      const res = await editor.get(to, sending(type, bytes.subarray(0, at)))
      assert.equal(res.status, 400, `${to}, ${at} of ${bytes.length}`)
      await res.text()
    }
    // And when whoever was sending it has gone, half way through.
    const gone = new AbortController()
    const half = new ReadableStream({ start(c) { c.enqueue(bytes.subarray(0, bytes.length >> 1)); setTimeout(() => gone.abort(), 20) } })
    await assert.rejects(editor.get(to, { ...sending(type, half), signal: gone.signal }))
  }
  assert.equal((await site.get('/health')).status, 200)
  assert.deepEqual(await holds(site.db), held)
  assert.equal(bucket.held.size, 0)
  // The same, all of it, is taken.
  assert.equal((await editor.get('/admin/photos/new', sending(type, bytes))).status, 303)
})

// What each list must have in it, and what makes another of it.
const LEAST = {
  news: [{ title: 'A story', summary: 'In a sentence.' }, { title: 'Another' }],
  events: [{ name: 'A quiz', happens: 'One day' }, { name: 'Another' }],
  quotes: [{ speaker: 'Parent', words: 'Well done.' }, { words: 'Well done again.' }],
  awards: [{ year: '2027', award: 'An award', winner: ADA }, { category: 'A cup' }],
  committee: [{ name: 'Leocadia Quince' }, { name: 'Peregrine Quill' }],
  projects: [{ name: 'A project', amount: '100' }, { name: 'Another' }],
  supporters: [{ name: 'Quince & Daughters' }, { name: 'Quill & Sons' }],
  sports: [{ name: 'A sport' }, { name: 'Another' }],
  alumni: [{ name: 'Barnaby Thistle' }, { name: 'Leocadia Quince' }],
  levels: [{ name: 'A kind' }, { name: 'Another' }],
}

test('a form that is sent twice is taken once, and something typed afresh is not one of those', async (t) => {
  const bucket = standInBucket()
  const site = await startAdmin({ t, bucket: bucket.bucket })
  const owner = await site.signIn(OWNER)
  const count = async (table) => Number((await site.db.one(`select count(*) as n from ${table}`)).n)
  assert.deepEqual(Object.keys(LEAST).sort(), [...LISTS.keys()].sort())
  for (const [key, list] of LISTS) {
    const [typed, other] = LEAST[key]
    const at = `/admin/${key}/new`
    const boxes = { ...boxesOf(await owner.page(at)), ...typed, do: 'save' }
    const start = await count(list.table)
    // Pressed twice before the first is answered, and once more after.
    const [one, two] = await Promise.all([owner.post(at, boxes), owner.post(at, boxes)])
    const three = await owner.post(at, boxes)
    assert.deepEqual([one, two, three].map(r => r.status), [303, 303, 303], key)
    assert.equal(new Set([one, two, three].map(r => r.headers.get('location'))).size, 1, key)
    assert.equal(await count(list.table), start + 1, key)
    // From the same page, gone back to, with something else typed in it.
    const more = await owner.post(at, { ...boxes, ...other })
    assert.equal(more.status, 303, key)
    assert.notEqual(more.headers.get('location'), one.headers.get('location'), key)
    assert.equal(await count(list.table), start + 2, key)
  }
  // One that had something to put right may be sent as often as it takes.
  const at = '/admin/events/new'
  const boxes = { ...boxesOf(await owner.page(at)), name: 'A fair', do: 'save' }
  for (let i = 0; i < 3; i++) assert.equal((await owner.post(at, boxes)).status, 422)
  assert.equal((await owner.post(at, { ...boxes, happens: 'In June' })).status, 303)

  // Someone is invited once, and is not said to be on the list already.
  site.box.tried.length = 0
  const invite = { ...boxesOf(await owner.page('/admin/people/new')), name: THIRD.name, email: THIRD.email, role: 'editor', do: 'save' }
  const both = await Promise.all([owner.post('/admin/people/new', invite), owner.post('/admin/people/new', invite)])
  assert.ok(both.every(r => /done=invited/.test(r.headers.get('location'))))
  assert.deepEqual(site.box.tried.map(l => l.to), [[THIRD.email]])

  // And so with a file.
  const chosen = await aPhoto()
  const { once, token } = boxesOf(await owner.page('/admin/photos/new'))
  const send = (words, file = chosen) => owner.get('/admin/photos/new', { method: 'POST', headers: { 'sec-fetch-site': 'same-origin' }, body: withFile({ token, once, words, agreed: 'yes' }, 'a.jpg', file, 'image/jpeg') })
  const [first, second] = await Promise.all([send('A field.'), send('A field.')])
  assert.deepEqual([first.status, first.headers.get('location')], [303, second.headers.get('location')])
  assert.deepEqual([await count('photographs'), bucket.held.size], [1, 3])
  await send('A field.', await aPhoto({ sun: 0.2 }))
  assert.equal(await count('photographs'), 2)

  // Two presses of a button that moves something move it one place.
  const order = async () => (await site.db.rows('select id from events order by position, id')).map(r => r.id)
  const was = await order()
  const move = { ...boxesOf(await owner.page('/admin/events/order'), 'class="moves"'), id: String(was[3]), do: 'up' }
  await Promise.all([owner.post('/admin/events/move', move), owner.post('/admin/events/move', move)])
  assert.deepEqual(await order(), [was[0], was[1], was[3], was[2], ...was.slice(4)])
})

// The forms on a page, with what is in each.
const formsOn = (page) => page.split('<form').slice(1).map(f => ({ to: /action="([^"#]*)/.exec(f)?.[1], boxes: boxesOf(`<form${f}`, '<form') }))

test('a button on an older page does what it says, whatever has been done since', async (t) => {
  const bucket = standInBucket()
  const site = await startAdmin({ t, bucket: bucket.bucket })
  await fillWithInvented(site.db)
  await fillWithPhotographs({ db: site.db, bucket: bucket.bucket })
  const [owner, editor] = [await site.signIn(OWNER), await site.signIn(EDITOR)]
  const toldAt = async (who, res) => { assert.equal(res.status, 303); return wordsOf(await who.page(res.headers.get('location'))) }

  // A page is hidden, shown again from elsewhere, and hidden once more by
  // the button that hid it first. Pressed again at once, it is not shown.
  const hide = async () => ({ ...formsOn(await owner.page('/admin/site')).find(f => f.boxes?.page === 'events').boxes })
  const old = await hide()
  for (let i = 0; i < 2; i++) assert.match(await toldAt(owner, await owner.post('/admin/pages', { ...old, do: 'hide' })), /It is hidden now, and so is every link to it/)
  assert.equal((await site.get('/events')).status, 404)
  await owner.post('/admin/pages', { ...await hide(), do: 'show' })
  assert.equal((await site.get('/events')).status, 200)
  assert.match(await toldAt(owner, await owner.post('/admin/pages', { ...old, do: 'hide' })), /It is hidden now/)
  assert.equal((await site.get('/events')).status, 404)

  // A photograph is taken off, put back, and taken off again.
  const at = '/admin/places/alumni-then'
  const { id } = await site.db.one("select photograph_id as id from places where key = 'alumni-then'")
  const isOn = async () => (await site.db.one("select photograph_id as id from places where key = 'alumni-then'"))?.id === id
  const { boxes: off } = formsOn(await editor.page(at)).find(f => f.to === `${at}/off`)
  assert.match(await toldAt(editor, await editor.post(`${at}/off`, off)), /It has been taken off/)
  assert.equal(await isOn(), false)
  assert.equal((await editor.post(at, { token: off.token, seen: '', photo: String(id), do: 'save' })).status, 303)
  assert.equal(await isOn(), true)
  assert.match(await toldAt(editor, await editor.post(`${at}/off`, off)), /It has been taken off/)
  assert.equal(await isOn(), false)

  // Something saved is not saved over by somebody's slow second press.
  const { id: event } = await site.db.one('select id from events order by id limit 1')
  const typed = { ...boxesOf(await editor.page(`/admin/events/${event}`)), name: 'A quiet supper', do: 'save' }
  const first = await editor.post(`/admin/events/${event}`, typed)
  await owner.fill('/admin/people/new', { name: THIRD.name, email: THIRD.email, role: 'editor' })
  const second = await editor.post(`/admin/events/${event}`, typed)
  assert.deepEqual([second.status, second.headers.get('location')], [303, first.headers.get('location')])
  await owner.fill(`/admin/events/${event}`, { name: 'A loud supper' })
  assert.equal((await editor.post(`/admin/events/${event}`, typed)).status, 409)
  assert.equal((await site.db.one('select name from events where id = $1', [event])).name, 'A loud supper')
})

test('what is said to have been done is looked at first, and never said when it is no longer so', async (t) => {
  const bucket = standInBucket()
  const site = await startAdmin({ t, bucket: bucket.bucket })
  await fillWithInvented(site.db)
  const { match, coat } = await fillWithPhotographs({ db: site.db, bucket: bucket.bucket })
  const [owner, editor] = [await site.signIn(OWNER), await site.signIn(EDITOR)]
  // Something added, then deleted, and the form that added it sent again.
  const typed = { ...boxesOf(await editor.page('/admin/events/new')), name: 'Tea', happens: 'In June', do: 'save' }
  const { headers } = await editor.post('/admin/events/new', typed)
  assert.match(wordsOf(await editor.page(headers.get('location'))), /Added/)
  const { id: tea } = await site.db.one("select id from events where name = 'Tea'")
  await owner.post(`/admin/events/${tea}/delete`, { token: await owner.token() })
  const again = await editor.post('/admin/events/new', typed)
  assert.equal(again.status, 303)
  assert.match(wordsOf(await editor.page(again.headers.get('location'))), /That has been deleted since, so it is not on the site\./)
  assert.equal(await site.db.one("select id from events where name = 'Tea'"), null)

  // The addresses that say something, opened when it is not so.
  const { id: quote } = await site.db.one("select id from quotes where speaker = 'Parent'")
  const { id: bare } = await site.db.one('select id from quotes where photograph_id is null limit 1')
  await owner.fill('/admin/words/wish', { words: 'Something else.' })
  for (const [at, words] of [
    ['/admin/site?done=hidden&page=news', /It is hidden now/], ['/admin/site?done=shown&page=draw', /It is on show now/],
    [`/admin/quotes?done=photoOff&entry=${quote}`, /taken off/i], [`/admin/quotes?done=photo&entry=${bare}`, /photograph is|on the site now/i],
    ['/admin/photos?done=photoOff&entry=home-sport', /It has been taken off/], ['/admin/photos?done=photo&entry=alumni-now', /It is on the site now/],
    [`/admin/photos/${match}?done=filmOff`, /The film has been deleted/], [`/admin/photos/${coat}?done=film`, /The film is with it now/], [`/admin/photos/${coat}?done=added`, /not on the site until it is put somewhere/],
    ['/admin/words?done=back&entry=wish', /the words it began with again/], ['/admin/people?done=invited&entry=999', /on its way to them/],
  ]) {
    const res = await owner.get(at)
    assert.equal(res.status, 200, at)
    assert.doesNotMatch(wordsOf(await res.text()), words, at)
  }
  // And when it is.
  await site.db.rows("update pages set published = false where key = 'events'")
  site.app.forgetContent()
  for (const [at, words] of [
    ['/admin/site?done=hidden&page=events', /It is hidden now/], ['/admin/site?done=shown&page=news', /It is on show now/],
    ['/admin/photos?done=photo&entry=home-sport', /It is on the site now/], [`/admin/photos/${match}?done=film`, /The film is with it now/], [`/admin/photos/${coat}?done=filmOff`, /The film has been deleted/],
    ['/admin/words?done=saved&entry=wish', /Saved\. It is on the site now\./], ['/admin/people?done=removed&entry=999', /They have been taken off the list since\./],
  ]) assert.match(wordsOf(await owner.page(at)), words, at)
})

test('a stranger who asks for links cannot keep anyone from being sent their own', async (t) => {
  let clock = Date.now()
  const site = await startAdmin({ t, production: true, origin: 'https://sport.example.org', now: () => clock })
  const [owner, editor] = [await site.signIn(OWNER), await site.signIn(EDITOR)]
  clock += 25 * 60 * 60 * 1000
  site.box.tried.length = 0
  const ask = (from, email = OWNER.email, cookie = '') => site.post('/admin/sign-in', { email, do: 'link' }, { 'x-real-ip': from, cookie })
  // A letter goes once the answer has, so it is given a moment.
  const letters = async () => { await new Promise(resolve => { setTimeout(resolve, 80) }); return site.box.tried.length }
  const answers = []
  // Five from one home, for all the addresses that it has.
  for (let i = 1; i < 10; i++) answers.push(await (await ask(`2001:db8:1:1::${i}`)).text())
  assert.equal(await letters(), 5)
  answers.push(await (await ask('2001:db8:1:2::1')).text())
  assert.equal(await letters(), 6)
  // Nor do many of them together fill anyone's inbox, or use up the day's
  // emails.
  for (let i = 0; i < 30; i++) answers.push(await (await ask(`192.0.2.${i}`)).text())
  assert.equal(await letters(), 10)
  for (let i = 0; i < 9; i++) answers.push(await (await ask(`198.51.100.${i}`, EDITOR.email)).text())
  assert.equal(await letters(), 19)
  assert.equal(new Set(answers).size, 1, 'and nobody is told any of this')
  await site.db.rows("insert into admins (name, email, role) values ('Barnaby Thistle', 'barnaby@example.org', 'editor')")
  for (let i = 0; i < 3; i++) await ask(`203.0.113.${i}`, THIRD.email)
  assert.equal(await letters(), 20)
  assert.equal(site.logged.filter(l => /20 links to sign in have been sent in a day/.test(l)).length, 1)

  // All the while, anyone who has signed in before is sent theirs, even
  // where the stranger has used up all the tries of the same connection.
  while ((await ask('203.0.113.77', 'nobody@example.org')).status === 200);
  assert.equal((await ask('203.0.113.77', EDITOR.email)).status, 429)
  for (const [i, who, own] of [[1, OWNER, owner], [2, EDITOR, editor]]) {
    assert.equal(await (await ask('203.0.113.77', who.email, own.known)).text(), answers[0])
    assert.equal(await letters(), 20 + i)
    const res = await site.post('/admin/enter', { link: linkIn(site.box.tried.at(-1)) }, { 'x-real-ip': '203.0.113.77', cookie: own.known })
    assert.equal(res.status, 303)
  }
  // One browser's mark is no good for another person, and nobody can make
  // one up. It does not say whose it is, nor how to sign in.
  const [mark, seal] = owner.known.split('=')[1].split('.')
  assert.ok(!Buffer.from(mark, 'base64url').toString('latin1').includes(OWNER.email.split('@')[0]))
  for (const cookie of [owner.known, `__Host-psa_known=${mark}`, `__Host-psa_known=${mark}.${mark}`, `__Host-psa_known=${seal}.${seal}`, '__Host-psa_known=x.y', '__Host-psa_known=.']) await ask('198.51.100.200', EDITOR.email, cookie)
  assert.equal(await letters(), 22)
  assert.match(wordsOf(await (await site.get('/admin', { headers: { cookie: owner.known } })).text()), /Send me a link/)
  // It is limited too, by itself.
  for (let i = 0; i < 9; i++) await ask('198.51.100.201', OWNER.email, owner.known)
  assert.equal(await letters(), 26)
  // An invitation is an owner's to send.
  await owner.fill('/admin/people/new', { name: 'Clementine Thistle', email: 'clementine@example.org', role: 'editor' })
  assert.equal(await letters(), 27)
  // And a day later all is as it was.
  clock += 24 * 60 * 60 * 1000
  await ask('192.0.2.1')
  assert.equal(await letters(), 28)
})

test('what was being read while something was changed is not kept', async () => {
  let open = true
  let hold = null
  const db = { async rows(text) { const rows = /from pages/.test(text) ? [{ key: 'news', published: open }] : []; await hold; return rows } }
  const content = createContent({ db, built: new Set(['news']) })
  let go
  hold = new Promise(resolve => { go = resolve })
  const early = content.get()
  open = false
  hold = null
  content.forget()
  const late = content.get()
  go()
  assert.equal((await late).isOpen('news'), false)
  await early
  assert.equal((await content.get()).isOpen('news'), false)
})

test('someone who is taken off the list while a file of theirs is on its way adds nothing', async (t) => {
  const bucket = standInBucket()
  const site = await startAdmin({ t, bucket: bucket.bucket, people: [OWNER, EDITOR, THIRD] })
  const owner = await site.signIn(OWNER)
  const { id: project } = await site.db.one('select id from projects order by id limit 1')
  const chosen = await aPhoto()
  const winners = `year,award,category,detail,winner\n2026,An award,,,${ADA}`
  async function halfway(who, to, form, meanwhile) {
    const { type, bytes } = await sentAs(form)
    const body = new ReadableStream({
      async start(c) {
        c.enqueue(bytes.subarray(0, bytes.length >> 1))
        await new Promise(resolve => { setTimeout(resolve, 60) })
        await meanwhile()
        c.enqueue(bytes.subarray(bytes.length >> 1))
        c.close()
      },
    })
    return who.get(to, sending(type, body))
  }
  const idOf = async ({ email }) => (await site.db.one('select id from admins where email = $1', [email])).id

  // No longer an owner, half way through what only an owner may do.
  const third = await site.signIn(THIRD)
  const token = await third.token()
  const photo = () => withFile({ token, words: 'A field.', agreed: 'yes' }, 'a.jpg', chosen, 'image/jpeg')
  const at = `/admin/projects/${project}/photo/new`
  const res = await halfway(third, at, photo(), async () => { await owner.fill(`/admin/people/${await idOf(THIRD)}`, { role: 'editor' }) })
  assert.equal(res.status, 403)
  assert.match(wordsOf(await res.text()), /That is for owners/)
  // And no longer anyone, half way through what anyone may.
  const editor = await site.signIn(EDITOR)
  const mine = await editor.token()
  const gone = await halfway(editor, '/admin/photos/new', withFile({ token: mine, words: 'A field.', agreed: 'yes' }, 'a.jpg', chosen, 'image/jpeg'), async () => { await owner.fill(`/admin/people/${await idOf(EDITOR)}/remove`) })
  assert.equal(gone.status, 403)
  assert.match(wordsOf(await gone.text()), /You are not signed in any more, so that has not been done/)
  assert.equal((await site.db.rows('select * from photographs')).length, 0)
  assert.equal(bucket.held.size, 0)
  // Nor are they shown what is in a file of winners, which has names in it.
  const list = await halfway(third, '/admin/awards/import', withFile({ token }, 'a.csv', winners), async () => { await owner.fill(`/admin/people/${await idOf(THIRD)}/remove`) })
  assert.equal(list.status, 403)
  assert.doesNotMatch(await list.text(), /An award/)
})

test('someone who was signed out as they saved finds all that they typed when they have signed in again', async (t) => {
  let clock = Date.now()
  const site = await startAdmin({ t, bucket: standInBucket().bucket, now: () => clock })
  await fillWithInvented(site.db)
  let owner = await site.signIn(OWNER)
  await owner.get('/admin/photos/new', { method: 'POST', headers: { 'sec-fetch-site': 'same-origin' }, body: withFile({ token: await owner.token(), words: 'A field.', agreed: 'yes' }, 'a.jpg', await aPhoto(), 'image/jpeg') })
  const { id: person } = await site.db.one("select id from admins where role = 'editor'")
  const { id: story } = await site.db.one('select id from stories order by id limit 1')
  const words = 'Tea & "scones" <b>for</b> all, it\'s said:\n\nfirst one, then another. £5'
  for (const [at, typed, { to = at, press = 'save', then = press, end = 303 } = {}] of [
    ['/admin/news/new', { title: words.slice(0, 20), summary: 'Something', body: words }],
    ['/admin/news/new', { title: 'Another', summary: 'Something', body: words }, { to: '/admin/news/new/look', press: 'look', then: 'save' }],
    [`/admin/news/${story}`, { body: words }],
    ['/admin/projects/new', { 'name': 'A project', 'amount': '12.50', 'facts-figure-1': '<b>9</b>', 'facts-words-1': 'something' }],
    ['/admin/words/wish', { words }],
    ['/admin/words/member-types', { 'types-5-name': 'Tea & "scones"', 'types-5-who': words, 'types-5-has': 'One\nTwo' }],
    ['/admin/slabs/1/1', { name: 'The "Quinces" & co' }],
    ['/admin/people/new', { name: 'Barnaby Thistle', email: 'barnaby@example.org', role: 'editor' }],
    [`/admin/people/${person}`, { name: 'Peregrine Quill & co' }],
    ['/admin/photos/1', { words: 'A field, "at" dusk & <b>empty</b>.' }],
  ]) {
    const { token, once, ...boxes } = { ...boxesOf(await owner.page(at)), ...typed, do: press }
    assert.ok(token && once && Object.keys(typed).every(name => name in boxes), at)
    await site.db.rows('delete from sessions')
    const before = await holds(site.db)
    const turned = await owner.post(to, { token, once, ...boxes })
    assert.equal(turned.status, 403, at)
    // By way of an address with a slip in it, and one that was not theirs.
    let page = await turned.text()
    assert.match(wordsOf(page), /You are not signed in any more, so that has not been saved yet\. Nothing you typed is lost/)
    for (const [email, status, next] of [['nobody', 422, null], ['nobody@example.org', 200, 'another']]) {
      const res = await site.post('/admin/sign-in', { ...boxesOf(page), email, do: 'link' })
      assert.equal(res.status, status)
      page = await res.text()
      if (next) page = await (await site.post('/admin/sign-in', { ...boxesOf(page, '<form method="post" action="/admin/sign-in">'), do: next })).text()
    }
    page = await (await site.post('/admin/sign-in', { ...boxesOf(page), email: OWNER.email, do: 'link' })).text()
    assert.match(wordsOf(page), /Keep this page open, because what you typed is in it/)
    // Pressed too soon, it is still there.
    const [, back] = /<form class="form" method="post" action="([^"#]+)#said">/.exec(page)
    assert.equal(back, to)
    const held = boxesOf(page)
    assert.deepEqual(held, Object.fromEntries(Object.entries(boxes).filter(([, v]) => !Array.isArray(v) || v.length).map(([k, v]) => [k, Array.isArray(v) ? v.at(-1) : v])), at)
    assert.equal((await site.post(back, held)).status, 403)
    assert.deepEqual(await holds(site.db), before, at)
    // And from there to its own form, with nothing done until they say.
    owner = await site.signIn(OWNER)
    const res = await owner.post(back, held)
    assert.equal(res.status, 403)
    const form = await res.text()
    assert.match(wordsOf(form), /Nothing you typed is lost: please press Save once more/)
    const now = boxesOf(form)
    for (const [name, value] of Object.entries(typed)) assert.equal(now[name], value, `${at}: ${name}`)
    const { signed_in_at: _, ...still } = await holds(site.db)
    assert.deepEqual({ ...still, admins: '' }, { ...before, admins: '' })
    assert.equal((await owner.post(at, { ...now, do: then })).status, end, at)
    assert.notDeepEqual(await holds(site.db), before)
    // Only so many links are sent in a day.
    clock += 24 * 60 * 60 * 1000
  }
  // Nothing of it is in the log, but what was done in the end.
  assert.ok((await site.db.rows('select did from audit_log')).every(({ did }) => !/scones|barnaby@/.test(did)))
})

test('what someone typed is only ever carried back to a form of this site, and only for them', async (t) => {
  const site = await startAdmin({ t })
  const typed = { title: 'Scones', summary: 'x', do: 'save' }
  const packed = JSON.stringify({ to: '/admin/news/new', boxes: typed })
  // Sent by another site, there is nothing of it in the answer.
  for (const headers of [{ 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' }]) {
    for (const [to, boxes] of [['/admin/news/new', typed], ['/admin/sign-in', { email: OWNER.email, do: 'link', carried: packed }]]) {
      const res = await site.post(to, boxes, headers)
      assert.equal(res.status, 403)
      assert.doesNotMatch(await res.text(), /Scones|name="carried"/)
    }
  }
  // Nor is anything but a form of the admin's gone back to.
  for (const wrong of ['', 'x', 'null', '[]', '{}', '"/admin/news/new"', JSON.stringify({ to: '/admin/news/new' }), JSON.stringify({ to: '/admin/news/new', boxes: null }), ...['https://example.org/admin/news', '//example.org/admin/news', '/admin', '/admin/', '/give', '/admin/../give', '/admin/news/..', '/admin/news?x=1', '/admin/"><b>', ['/admin/news'], 7].map(to => JSON.stringify({ to, boxes: typed }))]) {
    const res = await site.post('/admin/sign-in', { email: OWNER.email, do: 'link', carried: wrong })
    const page = await res.text()
    assert.ok(res.status === 200 || res.status === 429, wrong)
    assert.doesNotMatch(page, /what I typed|name="carried"/, wrong)
  }
  // What is in it is words, whatever they are.
  const odd = await startAdmin({ t })
  const page = await (await odd.post('/admin/sign-in', { email: OWNER.email, do: 'link', carried: JSON.stringify({ to: '/admin/news/new', boxes: { '"><b>x': '"><script>', 'list': ['a', 'b'] } }) })).text()
  assert.doesNotMatch(page, /<b>x|<script>/)
  assert.match(page, /name="list" value="a"><input type="hidden" name="list" value="b"/)
  // More than anyone types is not carried, and is not said to be.
  const long = await site.post('/admin/news/new', { ...typed, body: 'x'.repeat(250000) })
  assert.equal(long.status, 403)
  assert.match(wordsOf(await long.text()), /so that has not been done\. Please sign in, and then do it again/)
  // Someone who is out already is not told that they cannot sign out.
  assert.equal((await site.post('/admin/sign-out', { token: 'x' })).headers.get('location'), '/admin')
})

test('an older page of who may sign in does not give back what was taken away', async (t) => {
  const site = await startAdmin({ t, people: [OWNER, EDITOR, THIRD] })
  const [owner, third] = [await site.signIn(OWNER), await site.signIn(THIRD)]
  await site.db.rows("update admins set role = 'owner' where email = $1", [EDITOR.email])
  const { id } = await site.db.one('select id from admins where email = $1', [EDITOR.email])
  const now = () => site.db.one('select name, role from admins where id = $1', [id])
  const at = `/admin/people/${id}`
  const old = boxesOf(await owner.page(at))
  await third.fill(at, { role: 'editor' })
  const res = await owner.post(at, { ...old, name: 'Peregrine Quill-Thistle', do: 'save' })
  assert.equal(res.status, 409)
  const page = await res.text()
  assert.match(wordsOf(page), /Someone else has changed this while you had it open, so yours has not been saved\. It is still below\./)
  assert.deepEqual(await now(), { name: EDITOR.name, role: 'editor' })
  assert.equal(boxesOf(page).name, 'Peregrine Quill-Thistle')
  // Something wrong with it as well does not make an older page a newer one.
  const wrong = await owner.post(at, { ...old, name: ' ', do: 'save' })
  assert.equal(wrong.status, 422)
  assert.equal((await owner.post(at, { ...boxesOf(await wrong.text()), name: 'Another', do: 'save' })).status, 409)
  // Having been told, they may.
  assert.equal((await owner.post(at, { ...boxesOf(page), role: 'editor', do: 'save' })).status, 303)
  assert.deepEqual(await now(), { name: 'Peregrine Quill-Thistle', role: 'editor' })
  // Signing in is not a change.
  const open = boxesOf(await owner.page(at))
  await site.signIn(EDITOR)
  assert.equal((await owner.post(at, { ...open, name: EDITOR.name, do: 'save' })).status, 303)
})

test("an older page of a year of winners changes only what was changed on it, and nobody else's", async (t) => {
  const site = await startAdmin({ t })
  await fillWithInvented(site.db)
  const [owner, editor] = [await site.signIn(OWNER), await site.signIn(EDITOR)]
  const at = '/admin/awards/year/2027'
  const old = boxesOf(await editor.page(at))
  const box = (category, name = 'winner') => Object.keys(old).find(k => k.startsWith('key-') && JSON.parse(old[k])[1] === category).replace('key', name)
  const [trophy, cup, other] = [box('The Long-Invented Trophy'), box('The Newly Invented Cup'), box('The Now and Then Cup')]
  const now = async () => Object.fromEntries((await site.db.rows('select category, winner from awards where year = 2027 order by category')).map(r => [r.category, r.winner]))
  await owner.fill(at, { [trophy]: ADA, [cup]: BERTIE })
  // Whose boxes were empty on the page that has been open since before.
  assert.equal((await editor.post(at, { ...old, [other]: CLEMENTINE })).status, 303)
  assert.deepEqual(await now(), { 'The Long-Invented Trophy': ADA, 'The Newly Invented Cup': BERTIE, 'The Now and Then Cup': CLEMENTINE })

  // The same box in both. Neither takes the other's place unseen, and
  // nothing else on the page is saved until that is settled.
  const mine = boxesOf(await editor.page(at))
  await owner.fill(at, { [trophy]: CLEMENTINE, [cup]: '' })
  const res = await editor.post(at, { ...mine, [trophy]: BERTIE, [cup]: ADA, [other]: BERTIE })
  assert.equal(res.status, 409)
  const page = await res.text()
  const said = wordsOf(page)
  assert.ok(said.includes('Someone else has changed some of these while you had this open, so yours have not been saved.'))
  assert.ok(said.includes(`Someone else has put ${CLEMENTINE} here.`) && said.includes('Someone else has taken the winner out here.'))
  assert.deepEqual(await now(), { 'The Long-Invented Trophy': CLEMENTINE, 'The Now and Then Cup': CLEMENTINE })
  assert.deepEqual([trophy, cup, other].map(b => boxesOf(page)[b]), [BERTIE, ADA, BERTIE])
  assert.equal((await editor.post(at, boxesOf(page))).status, 303)
  assert.deepEqual(await now(), { 'The Long-Invented Trophy': BERTIE, 'The Newly Invented Cup': ADA, 'The Now and Then Cup': BERTIE })
  // Two who typed the same thing agree.
  const both = boxesOf(await editor.page(at))
  await owner.fill(at, { [trophy]: ADA })
  assert.equal((await editor.post(at, { ...both, [trophy]: ADA })).status, 303)
})

test('a film for a photograph that has been deleted meanwhile is kept nowhere', async (t) => {
  const bucket = standInBucket()
  const site = await startAdmin({ t, bucket: bucket.bucket })
  const editor = await site.signIn(EDITOR)
  const token = await editor.token()
  const send = (to, file, name, type) => editor.get(to, { method: 'POST', headers: { 'sec-fetch-site': 'same-origin' }, body: withFile({ token, words: 'A field.', agreed: 'yes' }, name, file, type) })
  const id = /photos\/(\d+)/.exec((await send('/admin/photos/new', await aPhoto(), 'a.jpg', 'image/jpeg')).headers.get('location'))[1]
  const { put } = bucket.bucket
  bucket.bucket.put = async (...file) => { await put(...file); await editor.post(`/admin/photos/${id}/delete`, { token }) }
  const res = await send(`/admin/photos/${id}/film`, aFilm().bytes, 'a.mp4', 'video/mp4')
  assert.equal(res.status, 303)
  assert.equal((await editor.get(res.headers.get('location'))).status, 404)
  await site.db.rows("update loose_files set clear_after = clear_after - interval '61 minutes'")
  assert.equal(await site.app.media.sweep(), 0)
  assert.equal(bucket.held.size, 0)
})
