// The forms (server/forms.js and server/render/form.js): what is sent
// reaches the PSA once and stays nowhere else, and a visitor is always
// told the truth about it.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FORMS, TRAP, emailOf, formOf, readForm } from '../server/forms.js'
import { createMail } from '../server/mail.js'
import { PAGES } from '../server/pages.js'
import { createLimit, lineOf } from '../server/security.js'
import { TEXTS } from '../server/texts.js'
import { startSite, wordsOf } from './support/site.js'
import { TYPED, boxesOf, sendForm, standInMail } from './support/forms.js'
import { busyFor } from './support/work.js'

const TO = ['psa@example.org']
const MINUTE = 60 * 1000
const PLACES = Object.keys(TYPED)

// A clock that is moved by hand, so that no test has to wait.
let clock = Date.parse('2027-02-01T10:00:00Z')
const now = () => clock
const from = (n) => ({ 'x-real-ip': `192.0.2.${n}` })

const box = standInMail()
const site = await startSite({ production: true, origin: 'https://psa.example.org', secret: 'an invented secret', mail: box.mail, formsTo: TO, now })

// Opens a page, waits as long as anyone typing would, and sends its form.
async function fillIn(to, typed = {}, { at = site, headers = from(1), wait = 20_000 } = {}) {
  const boxes = { ...boxesOf(await at.page(to)), ...TYPED[to], ...typed }
  clock += wait
  return { boxes, ...await sendForm(at, to, boxes, headers) }
}
const said = (page) => wordsOf(page.match(/<p class="form-said"[\s\S]*?<\/p>/)?.[0] || '')
const isThanked = (page) => /class="form form-sent"/.test(page)

// A site with nothing in any list, and every page hidden.
const BARE = { raising: [], wish: [], text: key => TEXTS[key].words, to: () => null }

test('each form belongs to a page, and asks for a name and an address to reply to', () => {
  assert.deepEqual(PLACES.map(p => PAGES.find(q => q.path === p).key).sort(), Object.keys(FORMS).sort(), 'the tests fill in every one')
  for (const page of Object.keys(FORMS)) {
    const form = formOf(page, BARE)
    assert.ok(PAGES.some(p => p.key === page), page)
    const ids = form.fields.map(f => f.id)
    assert.equal(new Set(ids).size, ids.length, page)
    assert.ok(!ids.includes(TRAP) && !ids.includes('stamp'), page)
    for (const id of ['name', 'email']) assert.ok(form.fields.find(f => f.id === id).ask, `${page} ${id}`)
    for (const f of form.fields) {
      assert.match(f.id, /^[a-z]+$/)
      if (['choice', 'ticks'].includes(f.kind)) assert.ok(f.options.length && new Set(f.options).size === f.options.length, `${page} ${f.id}`)
      else assert.ok(f.most <= 5000, `${page} ${f.id}`)
    }
    if (form.heads) assert.ok(form.fields.find(f => f.id === form.heads).ask, `${page} is headed by something that is always given`)
    for (const what of ['name', 'at', 'button', 'thanks']) assert.ok(form[what], `${page} ${what}`)
  }
})

test('there are forms only where the site can send an email, and the privacy page says so', async (t) => {
  for (const to of PLACES) {
    const page = await site.page(to)
    const { at, use = 'We use this only to reply to you' } = FORMS[PAGES.find(p => p.path === to).key]
    assert.match(page, new RegExp(`<form class="form" method="post" action="${to}#${at}-said">`))
    assert.match(page, new RegExp(`<h2 class="rise" id="${at}">`))
    assert.match(use, /^We use this only to (reply|write) to you/, to)
    assert.ok(wordsOf(page).includes(use), to)
    assert.match(page, /<a href="\/privacy">Privacy<\/a><\/p>\s*<\/form>/)
  }
  assert.match(wordsOf(await site.page('/privacy')), /goes to the PSA as an email.*keeps no copy.*carried by Resend/)

  for (const options of [{}, { mail: box.mail }, { formsTo: TO }]) {
    const without = await startSite({ t, ...options })
    for (const to of PLACES) {
      const page = await without.page(to)
      assert.doesNotMatch(page, /<form/, to)
      assert.match(page, /The PSA on the College website/, to)
      assert.equal((await sendForm(without, to, TYPED[to])).status, 404, to)
    }
    // Those who look after the site are still sent links to sign in.
    const privacy = await without.page('/privacy')
    assert.doesNotMatch(privacy, /Sending us a message/)
    assert.equal(/Resend/.test(privacy), Boolean(options.mail))
  }
})

test('what someone sends reaches the PSA as one plain email, and they are thanked', async () => {
  box.sent.length = 0
  const { page, res } = await fillIn('/about')
  assert.equal(res.status, 200)
  assert.ok(isThanked(page))
  assert.match(wordsOf(page), /Thank you Your message is on its way to the PSA, and a committee member will reply\./)
  assert.equal(boxesOf(page), null)
  assert.equal(box.sent.length, 1)
  const [{ id, ...email }] = box.sent
  assert.match(id, /^[\w-]{43}$/)
  assert.deepEqual(email, {
    to: TO,
    replyTo: 'ottoline@example.org',
    subject: 'Contact the PSA: Ottoline Penhaligon',
    text: "Contact the PSA, from the PSA's sport website\n\nName: Ottoline Penhaligon\nEmail: ottoline@example.org\n\nMessage:\nI'd like to help with the \"marmalade\" stall.\n\nWho should I ask?\n\nSent from https://psa.example.org/about\nReply to this email and it goes to the address above.\n",
  })

  const other = await fillIn('/old-wymondhamians')
  assert.ok(isThanked(other.page))
  assert.equal(box.sent[1].subject, 'Old Wymondhamians: Peregrine Quill')
  assert.equal(box.sent[1].text, "Old Wymondhamians, from the PSA's sport website\n\nName: Peregrine Quill\nEmail: peregrine.quill@example.org\nYears at the College, or as a parent: 1971 to 1978\nI would like to: Share a memory or photograph\n\nSent from https://psa.example.org/old-wymondhamians\nReply to this email and it goes to the address above.\n")
  await fillIn('/old-wymondhamians', { years: ' ' })
  assert.match(box.sent[2].text, /or as a parent: Nothing typed\n/)
})

test('each other form says in its email what its page asked', async () => {
  const lines = async (to, typed) => {
    box.sent.length = 0
    assert.ok(isThanked((await fillIn(to, typed)).page), to)
    return [box.sent[0].subject, ...box.sent[0].text.split('\n\n')[1].split('\n')]
  }
  assert.deepEqual(await lines('/events'), ['Volunteering: Ottoline Penhaligon', 'Name: Ottoline Penhaligon', 'Email: ottoline@example.org', 'I could help with: Sports Day, Introductions'])
  assert.deepEqual(await lines('/become-a-member'), ['Supporter subscriptions: Peregrine Quill', 'Full name: Peregrine Quill', 'Email: peregrine.quill@example.org', 'The subscription for me: Alumni', 'My connection to the College: Old Wymondhamian'])
  // The PSA thinks of a business by its own name.
  assert.deepEqual(await lines('/business-supporters'), ["Business supporters: Quince & Daughters' Umbrellas", "Business name: Quince & Daughters' Umbrellas", 'Website address for your listing: quince.example.org', 'Contact name: Leocadia Quince', 'Email: leocadia@example.org', 'Your gift is for: Cricket covers'])
  assert.deepEqual(await lines('/pave-the-pavilion'), ['Pave the Pavilion: Leocadia Quince', 'Name: Leocadia Quince', 'Email: leocadia@example.org', 'My slab would be for: A team or a House'])
})

test('what a visitor is told once it has gone is for the PSA to say, and only then is it said', async (t) => {
  const at = await startSite({ t, production: true, origin: 'https://psa.example.org', secret: 'an invented secret', mail: box.mail, formsTo: TO, now })
  await at.db.together(async (q) => { for (const key of Object.keys(FORMS)) await q.rows('insert into texts (key, value) values ($1, $2)', [`${key}-form.thanks`, `Marmalade for ${key}, & "more".`]) })
  at.app.forgetContent()
  for (const [i, to] of PLACES.entries()) {
    const { key } = PAGES.find(p => p.path === to)
    const told = `Marmalade for ${key}, & "more".`
    assert.ok(!wordsOf(await at.page(to)).includes('Marmalade'), to)
    const slip = await fillIn(to, { email: 'ottoline' }, { at, headers: from(40 + i) })
    assert.ok(!wordsOf(slip.page).includes('Marmalade'), to)
    const { page } = await fillIn(to, {}, { at, headers: from(40 + i) })
    assert.ok(isThanked(page) && wordsOf(page).includes(`Thank you ${told}`), to)
  }
})

test('of what is ticked, only what there was to tick is read, and nothing need be', async () => {
  box.sent.length = 0
  assert.ok(isThanked((await fillIn('/events', { help: [] })).page))
  assert.match(box.sent[0].text, /I could help with: Nothing ticked\n/)
  assert.ok(isThanked((await fillIn('/events', { help: 'Sports Day' })).page))
  assert.match(box.sent[1].text, /I could help with: Sports Day\n/)
  const planted = '<b>Something else</b>'
  assert.ok(isThanked((await fillIn('/events', { help: [planted, 'Sports Day', 'Sports Day'] })).page))
  assert.match(box.sent[2].text, /I could help with: Sports Day\n/)
  // What was ticked is still ticked when something else needs putting right.
  const { status, page } = await fillIn('/events', { email: 'ottoline', help: ['Photography and stories', planted] })
  assert.equal(status, 422)
  assert.deepEqual(boxesOf(page).help, ['Photography and stories'])
  assert.ok(!page.includes('Something else'))
})

test('a business may choose what its gift is for from what there is to give to', async (t) => {
  const own = await startSite({ t, mail: box.mail, formsTo: TO, now })
  const choices = async () => [...(await own.page('/business-supporters')).match(/<select[\s\S]*?<\/select>/)[0].matchAll(/<option value="([^"]*)"/g)].map(m => m[1])
  assert.deepEqual(await choices(), ['Sport as a whole', 'Cricket covers', 'Sports Awards Evening', 'Sports Day', 'Colours Legacy Fund', 'Flagship matchday facilities', 'Pave the Pavilion'])
  await own.db.rows("update projects set status = 'funded' where slug = 'cricket-covers'")
  await own.db.rows("delete from projects where status = 'wish'")
  await own.db.rows("update pages set published = false where key = 'pavilion'")
  own.app.forgetContent()
  assert.deepEqual(await choices(), ['Sport as a whole', 'Sports Awards Evening', 'Sports Day', 'Colours Legacy Fund'])
  // And something that has gone since the page was drawn has to be chosen again.
  const { status, page } = await fillIn('/business-supporters', {}, { at: own })
  assert.equal(status, 422)
  assert.match(page, /id="your-gift-towards-wrong">Please choose one of these\./)
})

test('nothing from a form is kept in the database or the log, whether or not it went', async (t) => {
  // The real sender, asking a Resend that repeats what it was given.
  const logged = []
  let answer = 200
  const resend = async (to, { body }) => new Response(JSON.stringify({ name: 'validation_error', message: `Refused: ${body}` }), { status: answer })
  const mail = createMail({ key: 're_invented', from: 'PSA <psa@example.org>', ask: resend, pause: 1, log: { error: (...w) => logged.push(w.join(' ')) } })
  const own = await startSite({ t, mail, formsTo: TO, now })
  // Whole phrases: four figures alone can turn up in the time of day.
  const planted = ['Ottoline', 'ottoline@example.org', 'marmalade', 'Peregrine', '1971 to 1978', 'a sporting alumnus', 'Slippery', 'Leocadia', 'quince', 'Introductions to businesses', 'A team or a House', 're_invented', '127.0.0.1']
  for (answer of [200, 422, 500]) {
    for (const to of PLACES) {
      const { page } = await fillIn(to, to === '/about' ? {} : { wish: 'Tell you about a sporting alumnus' }, { at: own })
      assert.equal(isThanked(page), answer === 200)
    }
  }
  await fillIn('/about', { name: 'Slippery', email: 'Slippery' }, { at: own })
  await sendForm(own, '/about', { ...TYPED['/about'], message: 'Slippery '.repeat(10_000) })

  const tables = await own.db.rows("select table_name as name from information_schema.tables where table_schema = current_schema() and table_type = 'BASE TABLE'")
  assert.ok(tables.length > 8)
  const everything = (await Promise.all(tables.map(({ name }) => own.db.rows(`select row_to_json(r)::text as row from "${name}" r`)))).flat().map(r => r.row).join('\n')
  assert.ok(everything.length > 10_000)
  for (const p of planted) {
    assert.ok(!everything.includes(p), `${p} is in the database`)
    assert.ok(![...own.logged, ...logged].join('\n').includes(p), `${p} is in the log`)
  }
  assert.deepEqual(logged, [422, 500].flatMap(status => PLACES.map(() => `An email could not be sent: ${status} validation_error`)))
  assert.deepEqual(own.logged, [])
})

test('nobody is thanked for a message that was not sent, and what they typed is still there', async () => {
  for (const to of PLACES) {
    box.works = false
    const first = await fillIn(to)
    assert.equal(first.status, 503)
    assert.ok(!isThanked(first.page))
    assert.doesNotMatch(first.page, /Thank you<\/h3>/)
    assert.match(said(first.page), /^This has not been sent, because the site could not send its email just now\. Nothing you typed is lost: please try again in a minute\..*the College website has other ways/)
    assert.deepEqual({ ...boxesOf(first.page) }, first.boxes)
    // The very same form, once the email works again.
    box.works = true
    const second = await sendForm(site, to, boxesOf(first.page), from(1))
    assert.equal(second.status, 200)
    assert.ok(isThanked(second.page))
    // Known to Resend as the same email, in case the first did arrive.
    const [a, b] = box.tried.slice(-2)
    assert.deepEqual(a, b)
  }
})

test('what was typed comes back to the letter, and never as markup', async () => {
  box.sent.length = 0
  const nasty = '"><script>alert(1)</script><b x=\'&amp;'
  const typed = { name: nasty, email: `x${nasty}`, message: `</textarea>${nasty}\n  It's "just so",   he said: <i>no</i> & yes` }
  const { status, page } = await fillIn('/about', typed)
  assert.equal(status, 422)
  assert.doesNotMatch(page, /<script>alert|<b x|<i>no/)
  const back = boxesOf(page)
  assert.deepEqual({ name: back.name, email: back.email, message: back.message }, typed)

  const other = await fillIn('/old-wymondhamians', { years: nasty, wish: nasty })
  assert.equal(other.status, 422)
  assert.doesNotMatch(other.page, /<script>alert|<b x/)
  assert.equal(boxesOf(other.page).years, nasty)
  assert.match(other.page, /id="involved-wish-wrong">Please choose one of these\./)
  assert.equal(box.sent.length, 0)
})

test('a slip is named beside its box, and is never sent or counted', async () => {
  box.sent.length = 0
  const slips = [
    ['/about', { name: '' }, 'name', 'Please give your name.'],
    ['/about', { name: ' \u200b\t ' }, 'name', 'Please give your name.'],
    ['/about', { name: 'O'.repeat(101) }, 'name', 'Please keep this to 100 letters or fewer.'],
    ['/about', { email: '' }, 'email', 'Please give your email address, so that the PSA can reply.'],
    ['/about', { email: 'ottoline' }, 'email', 'That does not look like an email address. It should be like name@example.org.'],
    ['/about', { message: '\n\n' }, 'message', 'Please write your message.'],
    ['/about', { message: 'O'.repeat(5001) }, 'message', 'Please keep this to 5,000 letters or fewer.'],
    ['/old-wymondhamians', { years: 'O'.repeat(101) }, 'years', 'Please keep this to 100 letters or fewer.'],
    ['/old-wymondhamians', { wish: '' }, 'wish', 'Please choose one of these.'],
    ['/business-supporters', { business: '' }, 'business', 'Please give the name of your business.'],
    ['/business-supporters', { web: 'O'.repeat(301) }, 'web', 'Please keep this to 300 letters or fewer.'],
  ]
  for (const [to, typed, field, words] of [...slips, ...slips, ...slips]) {
    const { status, page } = await fillIn(to, typed, { headers: from(2), wait: 5000 })
    assert.equal(status, 422, words)
    assert.match(said(page), /^This has not been sent yet\. Please look at what is marked below/)
    const { at } = FORMS[PAGES.find(p => p.path === to).key]
    assert.match(page, new RegExp(`<p class="field-wrong" id="${at}-${field}-wrong">${words.replace(/\./g, '\\.')}</p>`))
    assert.match(page, new RegExp(` name="${field}"[^>]* aria-invalid="true" aria-describedby="${at}-${field}-wrong"`))
    assert.equal(page.match(/aria-invalid/g).length, 1)
  }
  assert.equal(box.sent.length, 0)
  // Thirty three slips in a row, and the first one put right still goes.
  assert.ok(isThanked((await fillIn('/about', {}, { headers: from(2) })).page))
})

test('an address to reply to is one address', () => {
  const read = (email) => readForm(FORMS.about, { ...TYPED['/about'], email }).errors.email
  for (const good of ['a@example.org', ' first.last+psa@mail.example.co.uk ', "o'neil@example.org", 'A_B-1@EXAMPLE.ORG', '1@a-b.example', `${'a'.repeat(60)}@example.org`]) assert.equal(read(good), undefined, good)
  for (const bad of ['a', '@example.org', 'a@example', 'a@b.c', 'a@example..org', 'a..b@example.org', '.a@example.org', 'a.@example.org', 'a@-b.org', 'a@example.org.', 'a b@example.org', 'a@example.org b@example.org', 'a@example.org,b@example.org', 'a@example.org;b@example.org', 'Ada <a@example.org>', 'a@b@example.org', 'a@192.0.2.1', '"a b"@example.org', 'mailto:a@example.org', 'a@exam\nple.org', 'é@example.org']) assert.ok(read(bad), bad)
  // However long and awkward, it is answered at once.
  const busy = busyFor(() => { for (const long of [`${'a.'.repeat(30_000)}@`, `a@${'a-'.repeat(30_000)}`, `a@${'a.'.repeat(120)}`]) assert.ok(read(long)) })
  assert.ok(busy < 1000, `${busy} ms`)
})

test('an email\'s subject is one line, whatever was typed as a name', () => {
  const { values } = readForm(FORMS.about, { ...TYPED['/about'], name: 'Ottoline\r\nBcc: everyone@example.org\n\u2028Penhaligon\u202e' })
  const { subject, text } = emailOf(FORMS.about, values, 'https://psa.example.org/about')
  assert.equal(subject, 'Contact the PSA: Ottoline Bcc: everyone@example.org Penhaligon')
  assert.match(text, /^Name: Ottoline Bcc: everyone@example\.org Penhaligon$/m)
  // Each line someone put in their message is still there.
  assert.equal(readForm(FORMS.about, { message: ' one\r\n\r\ntwo\rthree\u2028four\u0000 ' }).values.message, 'one\n\ntwo\nthree\nfour')
  // Only words are read: not a list, and not something that was not asked.
  assert.deepEqual(readForm(FORMS.about, { name: ['a', 'b'], email: { a: 1 }, other: 'x' }).values, { name: '', email: '', message: '' })
  assert.deepEqual(readForm(FORMS.about, undefined).values, { name: '', email: '', message: '' })
})

test('what a machine would do is not sent, and a person only has to press again', async () => {
  const good = boxesOf(await site.page('/about'))
  const [at, salt, mark] = good.stamp.split('.')
  const other = boxesOf(await site.page('/old-wymondhamians')).stamp
  const ahead = boxesOf(await site.page('/about')).stamp
  const cases = {
    'sent within three seconds': { wait: 2000 },
    'something in the box nobody can see': { [TRAP]: 'x' },
    'no stamp': { stamp: '' },
    'a stamp that is not one': { stamp: 'x.y.z' },
    'a stamp with its time changed': { stamp: `${(parseInt(at, 36) - 1).toString(36)}.${salt}.${mark}` },
    'a stamp with its mark changed': { stamp: `${at}.${salt}.${mark.slice(0, -4)}AAAA` },
    'a stamp for another form': { stamp: other },
    'a stamp from yesterday': { stamp: good.stamp, wait: 25 * 60 * MINUTE },
  }
  let n = 10
  for (const [what, { wait = 5000, ...typed }] of Object.entries(cases)) {
    box.tried.length = 0
    const headers = from(++n)
    const first = await fillIn('/about', typed, { headers, wait })
    assert.equal(first.status, 422, what)
    assert.ok(!isThanked(first.page), what)
    assert.equal(box.tried.length, 0, what)
    assert.equal(said(first.page), 'This has not been sent yet. Nothing you typed is lost: please press Send message once more.', what)
    const back = boxesOf(first.page)
    for (const id of ['name', 'email', 'message']) assert.equal(back[id], TYPED['/about'][id], what)
    assert.equal(back[TRAP], '', what)
    // A page left open for a day needs no more waiting. One that came
    // from nowhere does.
    clock += what === 'a stamp from yesterday' ? 0 : 3500
    assert.ok(isThanked((await sendForm(site, '/about', back, headers)).page), what)
    assert.equal(box.sent.at(-1).replyTo, TYPED['/about'].email)
  }
  // A stamp from a clock that is ahead of this one's.
  clock -= 60 * MINUTE
  assert.equal((await sendForm(site, '/about', { ...TYPED['/about'], stamp: ahead }, from(9))).status, 422)
  clock += 60 * MINUTE
})

test('a stamp cannot be made without the site\'s own secret, set or not', async (t) => {
  for (const secret of ['', 'another invented secret']) {
    const own = await startSite({ t, secret, mail: box.mail, formsTo: TO, now })
    const theirs = boxesOf(await own.page('/about'))
    clock += 5000
    assert.equal((await sendForm(site, '/about', { ...TYPED['/about'], stamp: theirs.stamp }, from(3))).status, 422)
    assert.equal((await sendForm(own, '/about', { ...TYPED['/about'], stamp: theirs.stamp })).status, 200)
  }
})

test('another site cannot send a form in a visitor\'s name', async () => {
  box.tried.length = 0
  const boxes = { ...boxesOf(await site.page('/about')), ...TYPED['/about'] }
  clock += 5000
  for (const headers of [{ 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' }, { 'sec-fetch-site': '', 'origin': 'https://elsewhere.example' }, { 'sec-fetch-site': '' }]) {
    const { status, page } = await sendForm(site, '/about', boxes, { ...from(4), ...headers })
    assert.equal(status, 403)
    assert.equal(said(page), 'Please fill in the form here.')
    assert.doesNotMatch(page, /Ottoline|marmalade/)
  }
  assert.equal(box.tried.length, 0)
})

test('pressing twice sends one email, and both presses are thanked', async () => {
  box.sent.length = 0
  const boxes = { ...boxesOf(await site.page('/about')), ...TYPED['/about'] }
  clock += 5000
  const both = await Promise.all([1, 2, 3].map(() => sendForm(site, '/about', boxes, from(5))))
  for (const { page } of both) assert.ok(isThanked(page))
  // A refresh of the page an hour later, or going back and pressing again.
  clock += 60 * MINUTE
  assert.ok(isThanked((await sendForm(site, '/about', boxes, from(5))).page))
  assert.equal(box.sent.length, 1)
  // Something else to say is another email.
  assert.ok(isThanked((await sendForm(site, '/about', { ...boxes, message: 'One more thing.' }, from(5))).page))
  assert.equal(box.sent.length, 2)
  assert.notEqual(box.sent[0].id, box.sent[1].id)
})

test('there is a limit to how many are sent, for one connection and for everyone', async (t) => {
  const own = await startSite({ t, production: true, mail: box.mail, formsTo: TO, now })
  let boxes
  const open = async () => { boxes = { ...boxesOf(await own.page('/about')), ...TYPED['/about'] }; clock += 5000 }
  await open()
  let count = 0
  // From one home after another, each with more addresses than it can use.
  const send = (n) => { count += 1; return sendForm(own, '/about', { ...boxes, message: `Message ${count}` }, { 'x-real-ip': `2001:db8:0:${n}::${count}` }) }
  box.sent.length = 0
  for (let i = 0; i < 20; i++) assert.equal((await send(1)).status, 200)
  const over = await send(1)
  assert.equal(over.status, 429)
  assert.ok(!isThanked(over.page))
  assert.match(said(over.page), /^This has not been sent, because the site has had a lot of messages\. Nothing you typed is lost: please try again later\./)
  assert.equal(boxesOf(over.page).message, 'Message 21')
  assert.equal(box.sent.length, 20)
  // Someone else's still goes, and this one's does ten minutes later.
  assert.equal((await send(2)).status, 200)
  clock += 10 * MINUTE
  boxes = { ...boxesOf(over.page), message: undefined }
  assert.equal((await send(1)).status, 200)

  // Forty from one connection in a day, of which twenty one have gone. One
  // that was turned away is not among them.
  clock += 10 * MINUTE
  for (let i = 0; i < 19; i++) assert.equal((await send(1)).status, 200, `${i}`)
  clock += 60 * MINUTE
  assert.equal((await send(1)).status, 429)
  assert.equal((await send(2)).status, 200)

  // Seventy from everyone in a day, of which forty two have gone. The
  // rest of what may be sent in one is for whoever looks after the site.
  for (let i = 0; i < 28; i++) assert.equal((await send(10 + (i % 3))).status, 200, `${i}`)
  assert.equal(own.logged.filter(l => /The forms have sent 70 messages in a day/.test(l)).length, 0)
  for (let i = 0; i < 3; i++) assert.equal((await send(20 + i)).status, 429)
  assert.equal(own.logged.filter(l => /The forms have sent 70 messages in a day/.test(l)).length, 1, 'which is said once, and not of whom')
  assert.equal(box.sent.length, 70)
  clock += 24 * 60 * MINUTE
  await open()
  assert.equal((await send(20)).status, 200)
})

test('a line has many addresses, and is one line by any of them', () => {
  for (const [address, line] of [
    ['192.0.2.7', '192.0.2.7'], ['::ffff:192.0.2.7', '192.0.2.7'], ['::ffff:c000:207', '192.0.2.7'], ['0:0:0:0:0:FFFF:C000:0207', '192.0.2.7'], ['64:ff9b::192.0.2.7', '192.0.2.7'],
    ['2001:db8:1:1::1', '2001:db8:1:1'], ['2001:0DB8:0001:0001:ffff:1:2:3', '2001:db8:1:1'], ['2001:db8:1:1:1:1:1:1', '2001:db8:1:1'], ['2001:db8:1:2::1', '2001:db8:1:2'], ['2001:db8::1', '2001:db8:0:0'],
    ['fe80::1%eth0', 'fe80:0:0:0'], ['::1', '0:0:0:0'], ['unknown', 'unknown'],
  ]) assert.equal(lineOf(address), line, address)
})

test('a limit is so many in any stretch of its length, whenever that is taken to begin', () => {
  let at = 0
  let full = 0
  const limit = createLimit({ tries: 3, within: 1000, now: () => at, full: () => { full += 1 } })
  const takes = (...times) => times.map((time) => { at = time; return limit.take('a') })
  assert.deepEqual(takes(0, 990, 995), [true, true, true])
  // The first has gone by a thousand. The other two have not.
  assert.deepEqual(takes(999, 1000, 1001, 1989, 1990, 1994, 1995), [false, true, false, false, true, false, true])
  assert.equal(full, 1, 'said once in each while')
  assert.deepEqual(takes(2000, 2001, 5000), [true, false, true])
  assert.equal(full, 2)
  limit.clear('a')
  assert.deepEqual(takes(5001, 5002, 5003, 5004), [true, true, true, false])
})

test('an address is held in memory for as long as the limit needs it, and then forgotten', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const limit = createLimit({ tries: 2, within: 1000 })
  assert.deepEqual([limit.take('a'), limit.take('a'), limit.take('a')], [true, true, false])
  t.mock.timers.tick(600)
  limit.take('b')
  assert.equal(limit.size, 2)
  t.mock.timers.tick(400)
  assert.equal(limit.size, 1)
  assert.ok(limit.take('a'))
  t.mock.timers.tick(600)
  assert.equal(limit.size, 1)
  t.mock.timers.tick(400)
  assert.equal(limit.size, 0)
  // A flood of new ones is refused and not kept.
  const small = createLimit({ tries: 1, within: 1000, most: 3 })
  assert.deepEqual(['a', 'b', 'c', 'd'].map(k => small.take(k)), [true, true, true, false])
  t.mock.timers.tick(1000)
  assert.equal(small.size, 0)
  assert.ok(small.take('d'))
})

test('an answer to a form is kept nowhere, and its title says what became of it', async () => {
  const answers = {
    'Sent: About the PSA': await fillIn('/about', {}, { headers: from(6) }),
    'Not sent: About the PSA': await fillIn('/about', { name: '' }, { headers: from(6) }),
  }
  for (const [title, { res, page }] of Object.entries(answers)) {
    assert.equal(res.headers.get('cache-control'), 'private, no-store')
    assert.match(res.headers.get('x-robots-tag'), /noindex/)
    assert.match(page, new RegExp(`<title>${title} \\|`))
    // It is at the place the form was sent to, which a browser goes to.
    assert.match(page, /<p class="form-said" id="contact-said" role="alert" tabindex="-1">|<div class="form form-sent" id="contact-said" role="status" tabindex="-1">/)
  }
  const { headers } = await site.get('/about')
  assert.equal(headers.get('cache-control'), 'no-cache')
  assert.equal(headers.get('x-robots-tag'), null)
  assert.equal(headers.get('set-cookie'), null)
})

test('a hidden page takes no form, and neither does the site behind its lock', async (t) => {
  box.tried.length = 0
  const own = await startSite({ t, mail: box.mail, formsTo: TO, now })
  const boxes = { ...boxesOf(await own.page('/about')), ...TYPED['/about'] }
  await own.db.rows("update pages set published = false where key = 'about'")
  own.app.forgetContent()
  clock += 5000
  const { status, page } = await sendForm(own, '/about', boxes)
  assert.equal(status, 404)
  assert.doesNotMatch(page, /Ottoline/)
  const locked = await startSite({ t, previewPassword: 'an invented password', mail: box.mail, formsTo: TO, now })
  const behind = await sendForm(locked, '/about', boxes)
  assert.equal(behind.status, 403)
  assert.doesNotMatch(behind.page, /Ottoline/)
  assert.equal(box.tried.length, 0)
})

test('a form too large to be one is refused', async () => {
  const { status, page } = await sendForm(site, '/about', { ...TYPED['/about'], message: 'x'.repeat(70_000) }, from(7))
  assert.equal(status, 413)
  assert.match(wordsOf(page), /The site could not make sense of that/)
  // The longest message anyone may send is well inside it.
  const { status: longest } = await fillIn('/about', { message: '\u6587'.repeat(5000) }, { headers: from(7) })
  assert.equal(longest, 200)
  assert.deepEqual(site.logged, [])
})
