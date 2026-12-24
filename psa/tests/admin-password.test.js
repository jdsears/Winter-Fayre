// A password for each person who looks after the site: choosing one,
// signing in with it, changing it, and what happens to whoever guesses.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startAdmin, holds, linkIn, OWNER, EDITOR, greets } from './support/admin.js'
import { boxesOf } from './support/forms.js'
import { wordsOf } from './support/site.js'
import { createPasswords, whyNot, TOO_MANY } from '../server/admin/passwords.js'

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const GOOD = 'marmalade canoe lantern'
const OTHER = 'pebble trumpet orchard'
const QUICK = { N: 2 ** 10, r: 8, p: 1 }

const signIn = (site, email, password, headers = {}) => site.post('/admin/sign-in', { email, password }, headers)
// Someone who has come in by a link and chosen this one.
async function withPassword(site, who, password = GOOD) {
  const own = await site.signIn(who)
  assert.equal((await own.fill('/admin/password', { password })).to, '/admin?done=password')
  return own
}

test('what is kept of a password cannot be told from another\'s, and only the right one matches', async () => {
  const passwords = createPasswords({ cost: QUICK })
  const [one, two] = [await passwords.keep(GOOD), await passwords.keep(GOOD)]
  assert.notEqual(one, two)
  assert.match(one, /^scrypt\$1024\$8\$1\$[\w-]{22}\$[\w-]{43}$/)
  for (const kept of [one, two]) {
    assert.equal(await passwords.isIt(GOOD, kept), true)
    // As a phone may type it: with a space after, or its letters in parts.
    assert.equal(await passwords.isIt(`  ${GOOD} `, kept), true)
    for (const wrong of [GOOD.toUpperCase(), GOOD.slice(1), `${GOOD}s`, '', null, undefined, 'x'.repeat(100000)]) assert.equal(await passwords.isIt(wrong, kept), false)
  }
  const accents = await passwords.keep('caf\u00e9 na\u00efve ma\u00f1ana')
  assert.equal(await passwords.isIt('cafe\u0301 nai\u0308ve man\u0303ana', accents), true)
  // Nobody has none.
  for (const wrong of ['', GOOD, null]) for (const none of [null, undefined, '']) assert.equal(await passwords.isIt(wrong, none), false)
  // The site's own takes a good deal of memory and a moment.
  assert.match(await createPasswords().keep(GOOD), /^scrypt\$32768\$8\$3\$/)
})

test('only so many are worked out at once, and the rest wait or are turned away', async () => {
  const passwords = createPasswords({ cost: QUICK, waiting: 5 })
  const kept = await passwords.keep(GOOD)
  const all = await Promise.allSettled(Array.from({ length: 12 }, () => passwords.isIt(GOOD, kept)))
  assert.equal(all.filter(a => a.value === true).length, 7)
  assert.ok(all.filter(a => a.status === 'rejected').every(a => a.reason.code === TOO_MANY))
  assert.equal(await passwords.isIt(GOOD, kept), true)
})

test('a password that would be too easy to guess is not taken, and why is said plainly', () => {
  const who = { name: 'Leocadia Quince', email: 'leocadia@example.org' }
  assert.match(whyNot('', who), /Please type a password/)
  assert.match(whyNot('marmalade', who), /That is 9 letters long\. Please make it 12 or more\./)
  assert.match(whyNot('x'.repeat(201), who), /200 letters or fewer/)
  for (const easy of ['aaaaaaaaaaaa', 'abababababab', '123456789012', '20262026202620', 'Password1234', 'P@ssw0rd2026!', 'Football2026!!', 'Wymondham College', 'WymondhamPSA2026', 'qwertyuiop12', 'abcdefghijkl', 'zyxwvutsrqpon', 'Leocadia2026!', 'leocadia.quince', 'Quince Quince 1', 'cricketrugbynetball', 'correct horse battery staple', 'three random words']) assert.match(whyNot(easy, who) || '', /too easy to guess/, easy)
  for (const good of [GOOD, OTHER, 'lamp tree shoe', 'Leocadia marmalade', '\u03ba\u03cc\u03ba\u03ba\u03b9\u03bd\u03bf \u03c0\u03bf\u03b4\u03ae\u03bb\u03b1\u03c4\u03bf', 'hG7!kq2#vNx9']) assert.equal(whyNot(good, who), null, good)
  // Nobody is named after a rule about capitals and signs.
  for (const words of ['short', 'aaaaaaaaaaaa']) assert.doesNotMatch(whyNot(words, who), /capital|symbol|!|\u2013|\u2014/)
})

test('someone who comes by a link chooses a password, and signs in with it from then on', async (t) => {
  const site = await startAdmin({ t })
  const phone = await site.signIn(OWNER)
  assert.match(wordsOf(await phone.page('/admin')), /A password of your own So that you can sign in without waiting for an email/)
  const page = await phone.page('/admin/password')
  assert.match(page, /<h1[^>]*>Choose a password<\/h1>/)
  assert.match(page, /Do it later/)
  assert.doesNotMatch(page, /The password you have now/)
  // What remembers their passwords for them is told what each box is.
  assert.match(page, /value="leocadia@example\.org" autocomplete="username"/)
  assert.match(page, /autocomplete="new-password"/)

  for (const easy of ['', 'too short', 'Leocadia2026!']) {
    const again = await phone.fill('/admin/password', { password: easy })
    assert.equal(again.status, 422)
    assert.ok(!easy || !again.page.includes(easy), 'a password is never put in a page')
  }
  const done = await phone.fill('/admin/password', { password: GOOD })
  assert.equal(done.to, '/admin?done=password')
  const start = wordsOf(await phone.page(done.to))
  assert.match(start, /Your password is saved\. From now on, sign in with your email address and that\./)
  assert.doesNotMatch(start, /A password of your own/)

  const res = await signIn(site, ' Leocadia@Example.org', `${GOOD} `)
  assert.equal(res.status, 303)
  assert.equal(res.headers.get('location'), '/admin')
  const [cookie, known, ...others] = res.headers.getSetCookie()
  assert.match(cookie, /^psa_admin=[a-z2-9]{32}; Path=\/; Max-Age=604800; HttpOnly; SameSite=Lax$/)
  assert.match(known, /^psa_known=[\w-]{43}\.[\w-]{43}; Path=\/; Max-Age=15552000; HttpOnly; SameSite=Lax$/)
  assert.deepEqual(others, [])
  assert.match(wordsOf(await site.browser(cookie.split(';')[0]).page('/admin')), greets('Leocadia'))

  // It is written down nowhere, and the log says only that there is one.
  const everything = JSON.stringify([await site.db.rows('select * from passwords'), await site.db.rows('select * from sessions'), await site.db.rows('select * from audit_log'), site.logged, site.box.tried])
  for (const words of ['marmalade', 'too short', 'Leocadia2026']) assert.ok(!everything.includes(words), words)
  assert.deepEqual((await site.db.rows('select who, did, owners from audit_log')), [{ who: OWNER.name, did: 'chose a password', owners: true }])
  assert.doesNotMatch(await (await site.signIn(EDITOR)).page('/admin'), /chose a password/)
})

test('a wrong password, an address with none, and one that nobody has are all told the same', async (t) => {
  const site = await startAdmin({ t })
  await withPassword(site, OWNER)
  const before = await holds(site.db)
  const answers = []
  for (const [email, password] of [[OWNER.email, OTHER], [OWNER.email, ''], [EDITOR.email, GOOD], [EDITOR.email, ''], ['nobody@example.org', GOOD]]) {
    const res = await signIn(site, email, password)
    const page = await res.text()
    assert.equal(res.headers.get('set-cookie'), null)
    assert.ok(!page.includes(GOOD) && !page.includes(OTHER))
    answers.push([res.status, page.replaceAll(email, 'X')])
  }
  assert.equal(answers[0][0], 422)
  assert.match(wordsOf(answers[0][1]), /That email address and password do not go together/)
  for (const answer of answers) assert.deepEqual(answer, answers[0])
  // Their address is still in its box.
  assert.equal(boxesOf(await (await signIn(site, EDITOR.email, 'x')).text()).email, EDITOR.email)
  assert.deepEqual(await holds(site.db), before)
  // Something that is not an address is told so, and nothing is sent.
  site.box.tried.length = 0
  for (const email of ['', 'nobody', 'a@b']) assert.equal((await signIn(site, email, GOOD)).status, 422)
  assert.equal(site.box.tried.length, 0)
})

test('an address nobody has takes as long as one that somebody does', async (t) => {
  const site = await startAdmin({ t, passwords: createPasswords() })
  await withPassword(site, OWNER)
  // How long, at the least of several: whatever else this machine is doing
  // can only add to it.
  const least = async (email) => {
    const took = []
    for (let i = 0; i < 3; i++) { const from = performance.now(); await (await signIn(site, email, OTHER)).text(); took.push(performance.now() - from) }
    return Math.min(...took)
  }
  const [known, unknown] = [await least(OWNER.email), await least('nobody@example.org')]
  assert.ok(unknown > known * 0.5, `${Math.round(unknown)} ms is far less than ${Math.round(known)} ms`)
})

test('changing a password takes the one there is, or a link, and puts everyone else out', async (t) => {
  let clock = Date.now()
  const site = await startAdmin({ t, now: () => clock })
  const phone = await withPassword(site, OWNER)
  const laptop = site.browser(site.cookieOf(await signIn(site, OWNER.email, GOOD)))
  const editor = await site.signIn(EDITOR)
  site.box.tried.length = 0

  // The link they came by does for one, and is then no more use.
  const page = await phone.page('/admin/password')
  assert.match(page, /<h1[^>]*>Change your password<\/h1>/)
  assert.match(page, /autocomplete="current-password"/)
  for (const old of ['', OTHER, 'x'.repeat(5000)]) {
    const no = await phone.fill('/admin/password', { old, password: OTHER })
    assert.equal(no.status, 422)
    assert.match(wordsOf(no.page), /That is not the password you have now/)
  }
  assert.match(wordsOf(await laptop.page('/admin')), greets('Leocadia'))
  assert.equal((await phone.fill('/admin/password', { old: GOOD, password: 'Leocadia2026!' })).status, 422)
  assert.equal((await phone.fill('/admin/password', { old: GOOD, password: OTHER })).to, '/admin?done=password')
  // Signed in here still, and nowhere else. Nobody else is touched.
  assert.match(wordsOf(await phone.page('/admin')), greets('Leocadia'))
  assert.match(await laptop.page('/admin'), /Send me a link/)
  assert.match(wordsOf(await editor.page('/admin')), greets('Peregrine'))
  assert.equal((await signIn(site, OWNER.email, GOOD)).status, 422)
  assert.equal((await signIn(site, OWNER.email, OTHER)).status, 303)
  // They are written to, in case it was not them.
  const letter = await site.letterTo(OWNER.email)
  assert.match(letter.subject, /^Your password has been changed$/)
  assert.match(letter.text, /If it was not, go to \S+\/admin, type this email address and press Send me a link\./)
  assert.doesNotMatch(letter.subject + letter.text, /[\u2013\u2014!]|pebble/)
  assert.deepEqual((await site.db.rows('select did from audit_log order by id desc limit 1')), [{ did: 'changed their own password' }])

  // With a link, the one there is does not have to be given, for an hour.
  site.box.tried.length = 0
  const forgetful = await site.signIn(OWNER)
  assert.match(await forgetful.page('/admin/password'), /<h1[^>]*>Choose a new password<\/h1>/)
  clock += 61 * MINUTE
  assert.match(await forgetful.page('/admin/password'), /<h1[^>]*>Change your password<\/h1>/)
  assert.equal((await forgetful.fill('/admin/password', { password: GOOD })).status, 422)
  // Sent another from there, they may.
  site.box.tried.length = 0
  const sent = await forgetful.fill('/admin/password', {}, { to: '/admin/password/link', which: '<form method="post" action="/admin/password/link">' })
  assert.equal(sent.status, 200)
  assert.match(wordsOf(sent.page), /A link is on its way to leocadia@example\.org/)
  const enter = await site.post('/admin/enter', { link: linkIn(await site.letterTo(OWNER.email)) })
  assert.equal(enter.headers.get('location'), '/admin/password')
  assert.equal((await site.browser(site.cookieOf(enter)).fill('/admin/password', { password: GOOD })).to, '/admin?done=password')
  assert.equal((await signIn(site, OWNER.email, GOOD)).status, 303)
})

test('someone with none who has been signed in a while is sent a link first', async (t) => {
  let clock = Date.now()
  const site = await startAdmin({ t, now: () => clock })
  const editor = await site.signIn(EDITOR)
  clock += 2 * HOUR
  const page = await editor.page('/admin/password')
  assert.match(wordsOf(page), /To be sure that it is you, a link is sent to peregrine\.quill@example\.org first/)
  assert.doesNotMatch(page, /type="password"/)
  // Nor does sending the boxes by hand do it.
  assert.doesNotMatch((await editor.post('/admin/password', { token: await editor.token(), password: GOOD })).headers.get('location') || '', /./)
  assert.equal((await site.db.rows('select * from passwords')).length, 0)
  // Links from there are limited too.
  const press = () => editor.fill('/admin/password', {}, { to: '/admin/password/link', which: '<form method="post" action="/admin/password/link">' })
  const answers = []
  for (let i = 0; i < 6; i++) answers.push((await press()).status)
  assert.deepEqual(answers, [200, 200, 200, 200, 200, 429])
  site.box.works = false
  clock += 2 * HOUR
  const failed = await press()
  assert.equal(failed.status, 502)
  assert.match(wordsOf(failed.page), /The email could not be sent/)
})

test('guesses run out, for the guesser and not for whose it is', async (t) => {
  let clock = Date.now()
  const site = await startAdmin({ t, production: true, origin: 'https://sport.example.org', now: () => clock })
  const owner = await withPassword(site, OWNER)
  const from = (ip, cookie = '') => ({ 'x-real-ip': ip, cookie })
  const guess = async (ip, password = OTHER, cookie = '') => (await signIn(site, OWNER.email, password, from(ip, cookie))).status
  const answers = []
  for (let i = 0; i < 11; i++) answers.push(await guess('192.0.2.1'))
  assert.deepEqual(answers, [...Array(10).fill(422), 429])
  // The right one is no use to them now, and a link is still to be had.
  const told = await signIn(site, OWNER.email, GOOD, from('192.0.2.1'))
  assert.equal(told.status, 429)
  assert.match(wordsOf(await told.text()), /too many tries with that address\. Please wait an hour, or ask for a link instead/)
  // From anywhere else it is, and so it is from there in an hour.
  assert.equal(await guess('192.0.2.2', GOOD), 303)
  clock += HOUR
  assert.equal(await guess('192.0.2.1', GOOD), 303)
  // The right one takes back what went before it.
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 9; j++) assert.equal(await guess('192.0.2.3'), 422)
    assert.equal(await guess('192.0.2.3', GOOD), 303)
    clock += 11 * MINUTE
  }
  // Many of them together have fifty in a day. Whoever has signed in
  // there before is not one of them, and is still let in.
  clock += 25 * HOUR
  let let422 = 0
  for (let i = 0; i < 70; i++) if (await guess(`198.51.100.${i}`) === 422) let422 += 1
  assert.equal(let422, 50)
  assert.equal(await guess('203.0.113.9', GOOD), 429)
  assert.equal(await guess('203.0.113.9', GOOD, owner.known), 303)
  // And nothing anyone typed is in the log of the service.
  assert.doesNotMatch(site.logged.join('\n'), /pebble|marmalade|leocadia/i)
})

test('someone signed out as they saved signs in with a password and goes back to what they typed', async (t) => {
  const site = await startAdmin({ t })
  const owner = await withPassword(site, OWNER)
  const typed = { title: 'Tea & "scones" <b>for</b> all', summary: 'Something', body: 'One.\n\nTwo.' }
  const { token, once, ...boxes } = { ...boxesOf(await owner.page('/admin/news/new')), ...typed, do: 'save' }
  await site.db.rows('delete from sessions')
  const turned = await (await owner.post('/admin/news/new', { token, once, ...boxes })).text()
  assert.match(wordsOf(turned), /Nothing you typed is lost: sign in from here/)
  // A slip on the way does not lose it either.
  const slip = await site.post('/admin/sign-in', { ...boxesOf(turned), email: OWNER.email, password: OTHER })
  assert.equal(slip.status, 422)
  const res = await site.post('/admin/sign-in', { ...boxesOf(await slip.text()), password: GOOD })
  assert.equal(res.status, 200)
  const page = await res.text()
  assert.match(wordsOf(page), /You are signed in What you typed is still here, and has not been saved yet\. Go back to what I typed/)
  const again = site.browser(site.cookieOf(res))
  const form = await (await again.post('/admin/news/new', boxesOf(page))).text()
  assert.match(wordsOf(form), /Nothing you typed is lost: please press Save once more/)
  const now = boxesOf(form)
  for (const [name, value] of Object.entries(typed)) assert.equal(now[name], value)
  assert.equal((await again.post('/admin/news/new', { ...now, do: 'save' })).status, 303)
  // A password that was being changed is never carried anywhere.
  await site.db.rows('delete from sessions')
  const lost = await owner.post('/admin/password', { token, once, old: GOOD, password: OTHER })
  assert.equal(lost.status, 403)
  const words = await lost.text()
  assert.doesNotMatch(words, /marmalade|pebble|name="carried"/)
  assert.match(wordsOf(words), /so that has not been done\. Please sign in, and then do it again/)
})

test('another site cannot try a password, or change one', async (t) => {
  const site = await startAdmin({ t })
  const owner = await withPassword(site, OWNER)
  const before = await holds(site.db)
  for (const headers of [{ 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' }, { 'sec-fetch-site': '', 'origin': 'https://elsewhere.example.org' }]) {
    const res = await signIn(site, OWNER.email, GOOD, headers)
    assert.equal(res.status, 403)
    assert.equal(res.headers.get('set-cookie'), null)
    for (const to of ['/admin/password', '/admin/password/link']) assert.equal((await owner.post(to, { token: await owner.token('/admin/password'), old: GOOD, password: OTHER }, headers)).status, 403)
  }
  assert.equal((await owner.post('/admin/password', { token: 'x', old: GOOD, password: OTHER })).status, 403)
  assert.deepEqual(await holds(site.db), before)
})

test('with no email a password still lets someone in', async (t) => {
  const site = await startAdmin({ t, mail: null })
  const { createPeople } = await import('../server/admin/people.js')
  const people = createPeople({ db: site.db })
  const { id } = await people.byEmail(OWNER.email)
  const enter = await site.post('/admin/enter', { link: await people.linkFor(id) })
  const owner = site.browser(site.cookieOf(enter))
  assert.equal((await owner.fill('/admin/password', { password: GOOD })).to, '/admin?done=password')
  const page = await site.page('/admin')
  assert.match(wordsOf(page), /The site has no email yet, so it cannot send a link/)
  assert.doesNotMatch(page, /value="link"/)
  assert.equal((await signIn(site, OWNER.email, GOOD)).status, 303)
  // And the screen to change it does not offer what cannot be done.
  assert.doesNotMatch(await owner.page('/admin/password'), /action="\/admin\/password\/link"/)
})

test('taking someone off the list takes their password with them', async (t) => {
  const site = await startAdmin({ t })
  const [owner, editor] = [await withPassword(site, OWNER), await withPassword(site, EDITOR, OTHER)]
  const { id } = await site.db.one('select id from admins where email = $1', [EDITOR.email])
  await owner.fill(`/admin/people/${id}/remove`)
  assert.match(await editor.page('/admin'), /Send me a link/)
  assert.equal((await signIn(site, EDITOR.email, OTHER)).status, 422)
  assert.equal((await site.db.rows('select * from passwords')).length, 1)
})
