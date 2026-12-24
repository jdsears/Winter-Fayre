// Signing in to the admin by invitation, with a link that works once, and
// without ever saying who has been invited. Passwords have a file of their
// own (admin-password.test.js).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startAdmin, keyIn, linkIn, OWNER, EDITOR, greets } from './support/admin.js'
import { corner, wordsOf } from './support/site.js'
import { createPeople, firstOwner, newKey, KEY_LIKE } from '../server/admin/people.js'
import { migrate } from '../server/migrate.js'

const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE

test('the answer is the same whether or not an address is known, and only a known one is written to', async (t) => {
  const site = await startAdmin({ t })
  const answers = []
  for (const email of [OWNER.email, 'nobody@example.org', `  ${EDITOR.email.toUpperCase()} `]) {
    const res = await site.post('/admin/sign-in', { email, do: 'link' })
    answers.push([res.status, await res.text()])
  }
  assert.equal(answers[0][0], 200)
  assert.deepEqual(answers[1], answers[0])
  assert.deepEqual(answers[2], answers[0])
  await site.letterTo(OWNER.email)
  await site.letterTo(EDITOR.email)
  assert.deepEqual(site.box.tried.map(l => l.to).sort(), [[OWNER.email], [EDITOR.email]])
  const letter = await site.letterTo(OWNER.email)
  assert.match(letter.text, /^Hello Leocadia Quince,/)
  assert.match(keyIn(letter), KEY_LIKE)
  assert.doesNotMatch(letter.subject + letter.text, /[\u2013\u2014!]/)
  // Neither an address nor a key is ever written down.
  for (const words of [OWNER.email, EDITOR.email, 'nobody@', keyIn(letter)]) assert.ok(!site.logged.join('\n').includes(words))
})

test('opening the link does not use it up, and pressing Sign in does', async (t) => {
  const site = await startAdmin({ t })
  await site.post('/admin/sign-in', { email: OWNER.email, do: 'link' })
  const link = linkIn(await site.letterTo(OWNER.email))
  // What follows the # is not sent, so whatever opens it asks for this.
  for (let i = 0; i < 4; i++) assert.match(await site.page('/admin/enter'), /data-enter/)
  const first = await site.post('/admin/enter', { link })
  assert.equal(first.status, 303)
  assert.equal(first.headers.get('location'), '/admin/password')
  const [cookie, known, ...others] = first.headers.getSetCookie()
  assert.match(cookie, /^psa_admin=[a-z2-9]{32}; Path=\/; Max-Age=604800; HttpOnly; SameSite=Lax$/)
  assert.match(known, /^psa_known=[\w-]{43}\.[\w-]{43}; Path=\/; Max-Age=15552000; HttpOnly; SameSite=Lax$/)
  assert.deepEqual(others, [])
  const again = await site.post('/admin/enter', { link })
  assert.equal(again.status, 422)
  assert.equal(again.headers.get('set-cookie'), null)
  assert.match(wordsOf(await again.text()), /That link has been used, or has run out/)
  assert.match(wordsOf(await site.browser(cookie.split(';')[0]).page('/admin')), greets('Leocadia'))
})

test('a link lasts fifteen minutes, a session seven days, and neither is kept as it is', async (t) => {
  let clock = Date.now()
  const site = await startAdmin({ t, now: () => clock })
  await site.post('/admin/sign-in', { email: OWNER.email, do: 'link' })
  const late = keyIn(await site.letterTo(OWNER.email))
  clock += 15 * MINUTE
  assert.equal((await site.post('/admin/enter', { link: late })).status, 422)

  const owner = await site.signIn(OWNER)
  const key = owner.cookie.split('=')[1]
  const kept = JSON.stringify([await site.db.rows('select * from sessions'), await site.db.rows('select * from login_links'), await site.db.rows('select * from admins')])
  assert.ok(!kept.includes(key))
  clock += 7 * DAY - MINUTE
  assert.match(await owner.page('/admin'), greets('Leocadia'))
  clock += MINUTE
  assert.match(await owner.page('/admin'), /Send me a link/)
})

test('the privacy page says what is kept about the people who sign in', async (t) => {
  const site = await startAdmin({ t })
  const words = wordsOf(await site.page('/privacy'))
  assert.match(words, /each one's name, email address and when they last signed in/)
  assert.match(words, /two cookies on their phone or computer\. One keeps them signed in, for seven days or until they sign out\. The other lasts for six months, .* It does not say who they are\./)
  assert.match(words, /which email addresses were tried, and from which internet addresses, for a day at most\. That is never written down\./)
  assert.match(words, /Each chooses a password\. What is kept of it is not the password itself, and cannot be turned back into it\./)
  assert.match(words, /who changed what, and when, is kept for twelve months/)
  // What it says is kept is what there is.
  const columns = (await site.db.rows("select column_name as name from information_schema.columns where table_schema = current_schema() and table_name = 'admins' order by ordinal_position")).map(c => c.name)
  assert.deepEqual(columns, ['id', 'email', 'name', 'role', 'invited_at', 'signed_in_at', 'changed_at'])
  assert.deepEqual((await site.db.rows("select column_name as name from information_schema.columns where table_schema = current_schema() and table_name = 'passwords' order by ordinal_position")).map(c => c.name), ['admin_id', 'kept', 'set_at'])
})

test('a key pasted with its address, or by itself, does as well, and two presses let one in', async (t) => {
  const site = await startAdmin({ t })
  const people = createPeople({ db: site.db })
  const { id } = await people.byEmail(OWNER.email)
  for (const paste of [k => k, k => `  https://example.org/admin/enter#${k}\n`]) {
    assert.equal((await site.post('/admin/enter', { link: paste(await people.linkFor(id)) })).status, 303)
  }
  const key = await people.linkFor(id)
  const both = await Promise.all([site.post('/admin/enter', { link: key }), site.post('/admin/enter', { link: key })])
  assert.deepEqual(both.map(r => r.status).sort(), [303, 422])
  // Signing in with one link puts an end to any other that was sent.
  const [one, other] = [await people.linkFor(id), await people.linkFor(id)]
  assert.equal((await site.post('/admin/enter', { link: one })).status, 303)
  assert.equal((await site.post('/admin/enter', { link: other })).status, 422)
  for (const link of ['', 'x', "' or 1=1", newKey(), 'a'.repeat(5000)]) assert.notEqual((await site.post('/admin/enter', { link })).status, 303)
})

test('signing out, or being taken off the list, ends a session at once', async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  const phone = await site.signIn(OWNER)
  const out = await phone.post('/admin/sign-out', { token: await phone.token() })
  assert.equal(out.status, 303)
  assert.match(out.headers.get('set-cookie'), /^psa_admin=; Path=\/; Max-Age=0;/)
  assert.match(await phone.page('/admin'), /Send me a link/)
  assert.match(await owner.page('/admin'), greets('Leocadia'))

  const editor = await site.signIn(EDITOR)
  const { id } = await site.db.one('select id from admins where email = $1', [EDITOR.email])
  assert.equal((await owner.fill(`/admin/people/${id}/remove`)).to, '/admin/people?done=removed#said')
  assert.match(await editor.page('/admin'), /Send me a link/)
  assert.equal(Number((await site.db.one('select count(*) as n from sessions where admin_id = $1', [id])).n), 0)
})

test('a role that is changed is changed at once', async (t) => {
  const site = await startAdmin({ t })
  const [owner, editor] = [await site.signIn(OWNER), await site.signIn(EDITOR)]
  assert.equal((await editor.get('/admin/slabs')).status, 403)
  const { id } = await site.db.one('select id from admins where email = $1', [EDITOR.email])
  await owner.fill(`/admin/people/${id}`, { role: 'owner' })
  assert.equal((await editor.get('/admin/slabs')).status, 200)
  await owner.fill(`/admin/people/${id}`, { role: 'editor' })
  assert.equal((await editor.get('/admin/slabs')).status, 403)
})

test('there are only so many tries', async (t) => {
  let clock = Date.now()
  const site = await startAdmin({ t, now: () => clock })
  // Five links in an hour to one address. The sixth answer reads the same.
  const answers = []
  for (let i = 0; i < 6; i++) answers.push(await (await site.post('/admin/sign-in', { email: OWNER.email, do: 'link' })).text())
  assert.equal(new Set(answers).size, 1)
  await new Promise(resolve => { setTimeout(resolve, 60) })
  assert.equal(site.box.tried.length, 5)
  // Thirty tries of any kind in ten minutes from one connection, so that a
  // committee can all sign in at a meeting.
  for (let i = 0; i < 24; i++) assert.equal((await site.post('/admin/enter', { link: newKey() })).status, 422)
  assert.equal((await site.post('/admin/enter', { link: newKey() })).status, 429)
  assert.equal((await site.post('/admin/sign-in', { email: OWNER.email, do: 'link' })).status, 429)
  clock += 10 * MINUTE
  assert.equal((await site.post('/admin/enter', { link: newKey() })).status, 422)
})

test('another site cannot sign anyone in, or out', async (t) => {
  const site = await startAdmin({ t })
  const owner = await site.signIn(OWNER)
  const people = createPeople({ db: site.db })
  const key = await people.linkFor((await people.byEmail(EDITOR.email)).id)
  for (const headers of [{ 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' }, { 'sec-fetch-site': '', 'origin': 'https://elsewhere.example.org' }]) {
    const res = await site.post('/admin/enter', { link: key }, headers)
    assert.equal(res.status, 403)
    assert.equal(res.headers.get('set-cookie'), null)
    assert.equal((await site.post('/admin/sign-in', { email: OWNER.email, do: 'link' }, headers)).status, 403)
    assert.equal((await owner.post('/admin/sign-out', { token: await owner.token() }, headers)).status, 403)
  }
  assert.match(await owner.page('/admin'), greets('Leocadia'))
  assert.equal((await site.post('/admin/enter', { link: key })).status, 303)
})

test('on Railway the cookie is for HTTPS and this address alone', async (t) => {
  const site = await startAdmin({ t, production: true, origin: 'https://sport.example.org' })
  await site.post('/admin/sign-in', { email: OWNER.email, do: 'link' })
  const letter = await site.letterTo(OWNER.email)
  assert.match(linkIn(letter), /^https:\/\/sport\.example\.org\/admin\/enter#/)
  const res = await site.post('/admin/enter', { link: linkIn(letter) })
  const [cookie, known, ...others] = res.headers.getSetCookie()
  assert.match(cookie, /^__Host-psa_admin=[a-z2-9]{32}; Path=\/; Max-Age=604800; HttpOnly; SameSite=Lax; Secure$/)
  assert.match(known, /^__Host-psa_known=[\w-]{43}\.[\w-]{43}; Path=\/; Max-Age=15552000; HttpOnly; SameSite=Lax; Secure$/)
  assert.deepEqual(others, [])
})

test('with no email it says so, and with one that fails it says the same as ever', async (t) => {
  const none = await startAdmin({ t, mail: null })
  assert.match(wordsOf(await none.page('/admin')), /The site has no email yet, so it cannot send a link/)
  assert.equal((await none.post('/admin/sign-in', { email: OWNER.email, do: 'link' })).status, 200)
  assert.equal((await none.db.rows('select * from login_links')).length, 0)

  const site = await startAdmin({ t })
  const said = await (await site.post('/admin/sign-in', { email: 'nobody@example.org', do: 'link' })).text()
  site.box.works = false
  assert.equal(await (await site.post('/admin/sign-in', { email: OWNER.email, do: 'link' })).text(), said)
})

test('someone signed in sees the site while it is locked, and a hidden page with a word about it', async (t) => {
  const site = await startAdmin({ t, previewPassword: 'eight letters' })
  assert.equal((await site.get('/')).status, 403)
  // The admin has a lock of its own.
  assert.equal((await site.get('/admin')).status, 200)
  const editor = await site.signIn(EDITOR)
  assert.equal((await editor.get('/')).status, 200)
  await site.db.rows("update pages set published = false where key = 'news'")
  site.app.forgetContent()
  const res = await editor.get('/news')
  assert.equal(res.status, 200)
  assert.match(res.headers.get('cache-control'), /no-store/)
  assert.match(res.headers.get('x-robots-tag'), /noindex/)
  const page = await res.text()
  assert.match(wordsOf(page), /This page is hidden\. You can see it because you are signed in\./)
  assert.doesNotMatch(page, /href="\/news"/)
  assert.equal((await site.get('/news')).status, 403)
  assert.equal((await editor.get('/monthly-draw')).status, 404)
})

test('the first owner comes from the settings, once', async (t) => {
  const { db } = await corner(t)
  await migrate(db)
  for (const wrong of [undefined, '', 'nobody', 'a@b']) assert.equal(await firstOwner(db, wrong), null)
  assert.ok(await firstOwner(db, ' First@Example.org '))
  assert.equal(await firstOwner(db, 'second@example.org'), null)
  assert.deepEqual((await createPeople({ db }).all()).map(p => [p.email, p.role]), [['first@example.org', 'owner']])
  // If every owner were lost, the setting would let one back in.
  await db.rows("update admins set role = 'editor'")
  assert.ok(await firstOwner(db, 'first@example.org'))
  assert.deepEqual((await createPeople({ db }).all()).map(p => [p.email, p.role]), [['first@example.org', 'owner']])
})
