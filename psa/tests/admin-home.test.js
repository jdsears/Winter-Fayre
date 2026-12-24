// The admin's first screen and what every screen shares: how things
// stand, how often the Donate button was pressed, the menu, and what a
// list says of each thing in it.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startAdmin, greets, OWNER, EDITOR } from './support/admin.js'
import { fillWithInvented } from './support/invented.js'
import { wordsOf } from './support/site.js'
import { LISTS, OWNERS_ONLY } from '../server/admin/lists.js'
import { daysAfter } from '../server/days.js'
import { DAYS, gifts } from '../server/admin/standing.js'

const now = () => Date.parse('2027-01-12T09:30:00Z')
const between = (page, from, to) => page.slice(page.indexOf(from), page.indexOf(to, page.indexOf(from)))
const menuOf = (page) => between(page, '<nav class="desk-side"', '</nav>')
const leadsTo = (words) => [...words.matchAll(/ href="(\/admin[^"#]*)"/g)].map(m => m[1])

test('the first screen greets whoever has signed in, and says how each thing stands', async (t) => {
  const site = await startAdmin({ t, now })
  const [owner, editor] = [await site.signIn(OWNER), await site.signIn(EDITOR)]
  // With nothing put in yet it says so, and the counts are the seeds' own.
  const first = wordsOf(await owner.page('/admin'))
  assert.match(first, /Good morning, Leocadia/)
  assert.match(first, /Photographs None yet Award winners None yet Quotes None yet Committee Nobody yet/)
  assert.match(first, /The terrace 0 of 60 slabs paid for/)
  assert.match(first, /It has not been pressed yet, or not since this site began to count\./)

  await fillWithInvented(site.db)
  await site.db.rows("insert into stories (slug, title, summary) values ('not-out', 'Not out', 'Not yet.'), ('nor-this', 'Nor this', 'Not yet.')")
  const { n } = await site.db.one('select count(*)::int as n from stories where published_at is not null')
  const words = wordsOf(await owner.page('/admin'))
  assert.ok(words.includes(`News ${n} stories, 2 drafts`), words)
  assert.match(words, /Events Next: 14 March/)
  assert.match(words, /Award winners The latest are from 2026 Quotes 3 so far Committee 3 people/)
  assert.match(words, /Business supporters 3 listed, 1 to approve The terrace 2 of 60 slabs paid for/)
  // How each fund is doing, and the day that was true.
  assert.match(words, /Raising for now Update Cricket covers £400 of £2,500 True on 12 January/)
  assert.match(words, /Colours Legacy Fund £70 , at £7 a tie True on 12 January/)
  assert.match(words, /Sports Day £500 No total yet, so no bar is shown/)

  // An editor has what is theirs, and nothing of the money.
  const theirs = wordsOf(await editor.page('/admin'))
  assert.match(theirs, greets('Peregrine'))
  assert.match(theirs, /News \d+ stories/)
  assert.doesNotMatch(theirs, /Raising for now|Presses of the Donate button|Projects and funds|Business supporters|The terrace|Everything else/)
})

test('how often Donate was pressed is counted by the day, and is for owners', async (t) => {
  const site = await startAdmin({ t, now })
  const today = '2027-01-12'
  const add = (day, name, total) => site.db.rows('insert into counts (day, name, total) values ($1, $2, $3)', [day, name, total])
  await add(today, 'give', 4)
  await add(today, 'give:cricket-covers', 3)
  await add('2027-01-05', 'give', 9)
  // The first of the four weeks, the last day before them, the first of
  // the four before that, and the day before all of it.
  await add(daysAfter(today, 1 - DAYS), 'give', 2)
  await add(daysAfter(today, -DAYS), 'give', 5)
  await add(daysAfter(today, 1 - 2 * DAYS), 'give', 1)
  await add(daysAfter(today, -2 * DAYS), 'give', 100)
  // What is not a press of it.
  await add(today, '/', 50)
  await add(today, 'giveaway', 50)
  const { days, before } = await gifts(site.db, { now: now() })
  assert.equal(days.length, 28)
  assert.deepEqual(days.filter(d => d.n), [{ day: '2026-12-16', n: 2 }, { day: '2027-01-05', n: 9 }, { day: today, n: 7 }])
  assert.equal(before, 6)

  const page = await (await site.signIn(OWNER)).page('/admin')
  const words = wordsOf(page)
  assert.match(words, /18 in the last four weeks/)
  assert.match(words, /The most in a day was 9, on 5 January\. There were 6 in the four weeks before\./)
  // The same numbers are in the table, the newest first, and a column is
  // drawn for each of those days and for no other.
  assert.match(words, /Day Times 12 January 2027 7 5 January 2027 9 16 December 2026 2/)
  assert.equal(page.match(/<g class="day">/g).length, 28)
  assert.equal(page.match(/class="day-column"/g).length, 3)
  assert.match(page, /<title>Today so far: 7<\/title>/)
})

test('the menu leads to everything that someone has, says where they are, and leaves out the rest', async (t) => {
  const site = await startAdmin({ t, now })
  const [owner, editor] = [await site.signIn(OWNER), await site.signIn(EDITOR)]
  const every = ['', '/photos', '/guide', '/password', ...[...LISTS.keys()].map(key => `/${key}`)]
  const [mine, theirs] = await Promise.all([owner, editor].map(async who => new Set(leadsTo(menuOf(await who.page('/admin'))))))
  assert.deepEqual([...mine].sort(), [...every, '/totals', '/slabs', '/pages', '/words', '/people', '/log'].map(to => `/admin${to}`).sort())
  assert.deepEqual([...theirs].sort(), every.filter(to => !OWNERS_ONLY.has(to.slice(1))).map(to => `/admin${to}`).sort())
  for (const [who, all] of [[owner, mine], [editor, theirs]]) {
    for (const to of all) {
      const res = await who.get(to)
      assert.equal(res.status, 200, to)
      const menu = menuOf(await res.text())
      // One of them is where they are, and its part of the menu is open.
      const marked = [...menu.matchAll(/<a [^>]*href="([^"]+)"[^>]* aria-current="page"/g)].map(m => m[1])
      assert.deepEqual(marked, [to], to)
      const opened = /<details class="side-group" open>([\s\S]*?)<\/details>/.exec(menu)
      if (opened) assert.ok(leadsTo(opened[1]).includes(to), to)
      assert.ok(opened || !/<details class="side-group">[\s\S]*?<\/details>/.exec(menu)?.[0].includes(`href="${to}"`), to)
    }
  }
  // Further in, it says which of them that is part of.
  assert.match(menuOf(await owner.page('/admin/sports/new')), /<details class="side-group" open>[\s\S]* href="\/admin\/sports" aria-current="true"/)
  assert.match(menuOf(await editor.page('/admin/places/home-sport')), / href="\/admin\/photos" aria-current="true"/)
})

test('a list says how each thing in it stands, and so does its form', async (t) => {
  const site = await startAdmin({ t, now })
  await fillWithInvented(site.db)
  const [draft, later] = (await site.db.rows("insert into stories (slug, title, summary, published_at) values ('a-draft', 'A draft', 'Not yet.', null), ('for-march', 'For March', 'Not yet.', '2027-03-01') returning id")).map(r => r.id)
  const { id: out } = await site.db.one("select id from stories where slug = 'an-invented-story'")
  const owner = await site.signIn(OWNER)
  const news = await owner.page('/admin/news')
  const rowOf = (id) => between(news, `id="e${id}"`, '</li>')
  assert.match(wordsOf(rowOf(out)), /On the site/)
  assert.match(wordsOf(rowOf(draft)), /Draft/)
  assert.match(wordsOf(rowOf(later)), /On 1 March|Waiting for its day/)
  for (const id of [draft, later]) assert.doesNotMatch(wordsOf(rowOf(id)), /On the site/)
  const barOf = async (to) => wordsOf(between(await owner.page(to), '<p class="save-words">', '</p>'))
  assert.match(await barOf(`/admin/news/${out}`), /On the site/)
  assert.match(await barOf(`/admin/news/${draft}`), /Draft/)
  assert.match(await barOf('/admin/news/new'), /Nothing is changed until you save it\./)
  // One whose page is hidden is not said to be on the site.
  await owner.post('/admin/pages', { page: 'news', do: 'hide', token: await owner.token(), once: '' })
  assert.match(await barOf(`/admin/news/${out}`), /Its page is hidden/)
  assert.doesNotMatch(wordsOf(await owner.page('/admin/news')), /On the site/)

  // Each starts with something to know it by, and only a long list has a
  // box to find one of them with.
  for (const [key, list] of LISTS) {
    const page = await owner.page(`/admin/${key}`)
    const rows = page.match(/<a class="entry-to[^"]*"/g) || []
    assert.ok(rows.length > 0 && rows.every(r => /entry-shows/.test(r)), list.name)
    assert.equal(/<label class="find" hidden data-find>/.test(page), rows.length > 8, list.name)
  }
})
