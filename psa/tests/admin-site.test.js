// Changing the site on its own pages: each page as visitors have it, with
// a pencil beside whatever can be changed, and the way there and back.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startAdmin, holds, withFile, OWNER, EDITOR } from './support/admin.js'
import { boxesOf } from './support/forms.js'
import { fillWithInvented, STORY } from './support/invented.js'
import { aPhoto, fillWithPhotographs } from './support/photos.js'
import { standInBucket } from './support/bucket.js'
import { wordsOf } from './support/site.js'
import { busyFor } from './support/work.js'
import { OWNERS_ONLY } from '../server/admin/lists.js'
import { fromOf, withFrom } from '../server/admin/from.js'
import { createContent } from '../server/content.js'
import { FORMS } from '../server/forms.js'
import { PAGES } from '../server/pages.js'
import { PLACES } from '../server/places.js'
import { RENDER } from '../server/render/index.js'
import { PARTS } from '../server/texts.js'

// The admin with something in every list, and photographs, and every page
// that can be edited, with a story's own.
async function full(t, options = {}) {
  const { bucket } = standInBucket()
  const site = await startAdmin({ t, bucket, ...options })
  await fillWithInvented(site.db)
  await fillWithPhotographs({ db: site.db, bucket })
  site.app.forgetContent()
  const { open, storyPages } = await createContent({ db: site.db, built: new Set(RENDER.keys()), now: Date.now, log: console }).get()
  return { site, pages: [...open.map(p => [p.key, p.path]), ...storyPages.map(s => [`news/${s.slug}`, s.path])] }
}
const plain = (s) => s.replaceAll('&amp;', '&')
// The invented whole name.
const WHOLE = 'Ottoline Penhaligon'
// Every pencil on a page: its address, and its mark if it has one.
const pencilsOn = (page) => [...page.matchAll(/<a class="pencil(?: pencil-on)?" href="([^"]+)"(?: id="([^"]+)")? data-pencil>/g)].map(([, to, mark]) => ({ to: plain(to), mark: mark || null }))
// What it opens, which may be found by way of another address.
async function opened(who, to) {
  let res = await who.get(to)
  if (res.status === 303) res = await who.get(res.headers.get('location'))
  assert.equal(res.status, 200, to)
  return res.text()
}
const mainOf = (page) => page.slice(page.indexOf('<main'), page.indexOf('</main>'))
const noPencils = (page) => mainOf(page).replace(/<section class="band band-none"[\s\S]*?<\/section>/g, '').replace(/<p class="pencils">[\s\S]*?<\/p>/g, '').replace(/<a class="pencil[\s\S]*?<\/a>/g, '')

test('a page that is being edited is the page that visitors have, but for its pencils', async (t) => {
  const { site, pages } = await full(t)
  const owner = await site.signIn(OWNER)
  assert.ok(pages.length > 12)
  for (const [key, path] of pages) {
    const [editing, visitors] = await Promise.all([owner.page(`/admin/site/${key}`), site.page(path)])
    assert.match(editing, /<body[^>]* data-editing/, key)
    assert.doesNotMatch(visitors, /class="pencil|data-editing|bar-foot|\/admin/, key)
    // The same words in the same order, and the same pictures.
    assert.equal(wordsOf(noPencils(editing)), wordsOf(mainOf(visitors)), key)
    const pictures = page => [...mainOf(page).matchAll(/<img\b[^>]* src="([^"]+)"/g)].map(m => m[1])
    assert.deepEqual(pictures(editing), pictures(visitors), key)
    // Its links to other pages lead to the same ones here, and to a gift
    // as ever; and its form, if it has one, cannot be sent.
    const inside = [...noPencils(editing).matchAll(/ href="(\/[^"]*)"/g)].map(m => m[1])
    for (const to of inside) assert.match(to, /^\/(admin\/site\/|give|media\/|assets\/)/, `${key} ${to}`)
    if (FORMS[key]) assert.match(mainOf(editing), /<div class="form" inert>/, key)
    assert.doesNotMatch(mainOf(editing), /<form\b[^>]* method="post"/, key)
  }
})

test('every pencil has a mark of its own, and leads to a form that leads back to it', async (t) => {
  const { site, pages } = await full(t)
  const owner = await site.signIn(OWNER)
  const seen = new Map()
  for (const [key] of pages) {
    const page = await owner.page(`/admin/site/${key}`)
    const pencils = pencilsOn(page)
    const marks = pencils.map(p => p.mark).filter(Boolean)
    assert.equal(new Set(marks).size, marks.length, `a mark twice on ${key}`)
    for (const { mark } of pencils) if (mark) assert.equal(page.split(` id="${mark}"`).length, 2, `${key} ${mark}`)
    // Two that lead to the same place are the same thing, twice on a page.
    for (const to of pencils.filter(p => !p.mark).map(p => p.to)) assert.ok(pencils.some(p => p.mark && p.to === to), `${key} ${to}`)
    for (const { to } of pencils) {
      assert.equal(new URL(to, site.base).searchParams.get('from'), key, to)
      seen.set(to.split('?')[0], to)
    }
    assert.equal(pencils.length > 0, key !== 'privacy', key)
  }
  // Every part of a page that can be changed has one somewhere.
  for (const part of Object.keys(PARTS)) if (part !== 'member-form') assert.ok(seen.has(`/admin/words/${part}`) || part === 'news-instagram' || part === 'home-instagram', part)
  for (const [address, to] of seen) {
    const from = new URL(to, site.base).searchParams.get('from')
    const screen = await opened(owner, to)
    // What is on the screen leads back to the page, and says which that is.
    assert.match(screen, new RegExp(`<a class="desk-back" href="/admin/site/${from}`), address)
    for (const [form] of screen.slice(screen.indexOf('<main')).matchAll(/<form\b[\s\S]*?<\/form>/g)) if (/method="post"/.test(form)) assert.match(form, new RegExp(`name="from" value="${from}"|action="[^"]*from=`), address)
  }
})

test("an editor is shown no pencil that is an owner's, and every one they have opens", async (t) => {
  const { site, pages } = await full(t)
  const editor = await site.signIn(EDITOR)
  let some = 0
  for (const [key] of pages) {
    const page = await editor.page(`/admin/site/${key}`)
    for (const { to } of pencilsOn(page)) {
      some += 1
      const [, first] = /^\/admin\/([^/?]+)/.exec(to)
      assert.ok(!OWNERS_ONLY.has(first), `${key} ${to}`)
      await opened(editor, to)
    }
    if (!pencilsOn(page).length) assert.match(wordsOf(page), /There is nothing here for an editor to change/, key)
  }
  assert.ok(some > 10)
  // The gate is where it always was, whatever address it is tried at.
  assert.equal((await editor.get('/admin/words/home-top?from=home')).status, 403)
  // And nobody else has any of it.
  assert.equal((await site.get('/admin/site/home')).headers.get('location')?.split('?')[0], '/admin')
})

test('something that is changed from a page leads back to it, where it is, and says so', async (t) => {
  const { site } = await full(t)
  const owner = await site.signIn(OWNER)
  // Some words.
  const words = await owner.fill('/admin/words/home-funded?from=home', { title: 'What there is to show for it' }, { to: '/admin/words/home-funded' })
  assert.equal(words.to, '/admin/site/home?at=words&done=saved&entry=home-funded#edit-words-home-funded')
  const back = await owner.page(words.to)
  assert.match(wordsOf(back), /Saved\. It is on the site now\./)
  assert.match(back, / id="edit-words-home-funded"/)
  assert.match(wordsOf(await site.page('/')), /What there is to show for it/)
  // Something new: a project is on the page it was added from, and what is
  // said of it is said there.
  const added = await owner.fill('/admin/projects/new?from=home', { name: 'Tea for the scorers', amount: '40', status: 'funded' }, { to: '/admin/projects/new' })
  const { id } = await site.db.one("select id from projects where name = 'Tea for the scorers'")
  assert.equal(added.to, `/admin/site/home?at=projects&done=added&entry=${id}#edit-projects-${id}`)
  assert.match(wordsOf(await owner.page(added.to)), /Added\. It is on the site now\./)
  // One that is then deleted leads back to where one like it is added.
  const gone = await owner.post(`/admin/projects/${id}/delete`, boxesOf(await owner.page(`/admin/projects/${id}/delete?from=home`), '<form class="form desk-form'))
  assert.equal(gone.headers.get('location'), '/admin/site/home?at=projects&done=deleted#edit-projects')
  assert.match(wordsOf(await owner.page(gone.headers.get('location'))), /Deleted\. It is gone from the site and from here\./)
  // A list that is put in order is still on its way to the page.
  const { id: one } = await site.db.one('select id from events order by position, id limit 1')
  const order = await owner.page('/admin/events/order?from=events')
  const moved = await owner.post('/admin/events/move', { ...boxesOf(order.slice(order.indexOf('<main')), '<form'), id: one, do: 'down' })
  assert.equal(moved.headers.get('location'), `/admin/events/order?from=events#e${one}`)
  // What is no longer so is not said again.
  assert.doesNotMatch(wordsOf(await owner.page(added.to)), /It is on the site now/)
})

test('a photograph for a place goes from its page to its file, to how it looks, and back', async (t) => {
  const { site } = await full(t)
  const owner = await site.signIn(OWNER)
  const place = 'story-welcome'
  assert.equal(PLACES[place].page, 'story')
  const at = `/admin/places/${place}`
  const choose = await owner.page(`${at}?from=story`)
  const form = boxesOf(choose, '<form class="form desk-form')
  assert.equal(form.from, 'story')
  const sent = await owner.get(`${at}/new?from=story`, { method: 'POST', body: withFile({ ...form, words: 'Someone by the touchline.', agreed: '1' }, 'IMG_1.jpeg', await aPhoto(), 'image/jpeg'), headers: { 'sec-fetch-site': 'same-origin' } })
  assert.equal(sent.status, 303)
  const put = sent.headers.get('location')
  assert.match(put, /^\/admin\/places\/story-welcome\?photo=\d+&from=story$/)
  const asked = boxesOf(await owner.page(put), '<form class="form desk-form')
  assert.equal(asked.from, 'story')
  const looked = await (await owner.post(`${at}/look`, { ...asked, live: '1' })).text()
  assert.match(looked, /data-editing/)
  assert.match(looked, /alt="Someone by the touchline\."/)
  assert.doesNotMatch(await site.page('/our-sporting-story'), /Someone by the touchline/)
  const saved = await owner.post(at, { ...asked, do: 'save' })
  assert.equal(saved.headers.get('location'), `/admin/site/story?at=places&done=photo&entry=${place}#edit-places-${place}`)
  assert.match(wordsOf(await owner.page(saved.headers.get('location'))), /It is on the site now\./)
  assert.match(await site.page('/our-sporting-story'), /alt="Someone by the touchline\."/)
})

test('how a change would look is the page itself while it is typed, and changes nothing', async (t) => {
  const { site } = await full(t)
  const owner = await site.signIn(OWNER)
  const before = await holds(site.db)
  const boxes = { ...boxesOf(await owner.page('/admin/words/home-funded?from=home')), title: 'Scones <b>for</b> all' }
  const ask = async more => (await owner.post('/admin/words/home-funded/look', { ...boxes, do: 'look', ...more })).text()
  // For the script, that is the page as it is being edited, pencils and all.
  const live = await ask({ live: '1' })
  assert.match(live, /<body[^>]* data-editing/)
  assert.match(live, /Scones &lt;b&gt;for&lt;\/b&gt; all/)
  assert.ok(pencilsOn(live).some(p => p.mark === 'edit-words-home-funded'))
  assert.doesNotMatch(live, /bar-foot/)
  // For a browser with no script it has a bar at its foot, to save it with
  // or go back, which knows where it came from.
  const looked = await ask({})
  assert.match(wordsOf(looked), /Not saved yet\. This is how it will look\./)
  assert.equal(pencilsOn(looked).length, 0)
  assert.equal(boxesOf(looked, '<form class="bar-in"').from, 'home')
  assert.deepEqual(await holds(site.db), before)
  assert.doesNotMatch(await site.page('/'), /Scones/)
  const saved = await owner.post('/admin/words/home-funded', { ...boxesOf(looked, '<form class="bar-in"'), do: 'save' })
  assert.match(saved.headers.get('location'), /^\/admin\/site\/home\?at=words&done=saved&entry=home-funded#/)
})

test('a line that may be long is in a box that shows all of it, and is one line once it is kept', async (t) => {
  const { site } = await full(t)
  const owner = await site.signIn(OWNER)
  const page = await owner.page('/admin/words/about-top')
  assert.match(page, /<textarea class="one-line" rows="1" data-line id="box-words" name="words" required maxlength="800"/)
  assert.match(page, /<input id="box-over" name="over" maxlength="60"/)
  assert.equal((await owner.post('/admin/words/about-top', { ...boxesOf(page), words: ' Marmalade,\r\nand more\n\nof it. ', do: 'save' })).status, 303)
  assert.equal((await site.db.one("select value from texts where key = 'about-top.words'")).value, 'Marmalade, and more of it.')
  assert.match(await site.page('/about'), /number 273057\. Marmalade, and more of it\.<\/p>/)
})

test('what is only being shown while it is typed is asked nothing, and is when it is saved', async (t) => {
  const { site } = await full(t)
  const owner = await site.signIn(OWNER)
  // A name that seems to be whole.
  const { id } = await site.db.one('select id from quotes order by id limit 1')
  const quote = { ...boxesOf(await owner.page(`/admin/quotes/${id}?from=story`)), name: WHOLE }
  const look = async (address, boxes, more) => { const res = await owner.post(address, { ...boxes, do: 'look', ...more }); return [res.status, await res.text()] }
  const [shown, live] = await look(`/admin/quotes/${id}/look`, quote, { live: '1' })
  assert.equal(shown, 200)
  assert.match(live, new RegExp(`data-editing[\\s\\S]*${WHOLE}`))
  for (const [status, page] of [await look(`/admin/quotes/${id}/look`, quote, {}), await look(`/admin/quotes/${id}`, quote, { do: 'save', live: '1' })]) {
    assert.equal(status, 422)
    assert.match(page, /name="sure"/)
  }
  // Words that are somebody's own.
  const welcome = { ...boxesOf(await owner.page('/admin/words/welcome?from=story')) }
  const [id2] = Object.entries(welcome).find(([, v]) => v.length > 200)
  welcome[id2] = `${welcome[id2]}\n\nAnd something they have not agreed to.`
  const [seen, theirs] = await look('/admin/words/welcome/look', welcome, { live: '1' })
  assert.equal(seen, 200)
  assert.match(theirs, /data-editing[\s\S]*And something they have not agreed to/)
  for (const [status, page] of [await look('/admin/words/welcome/look', welcome, {}), await look('/admin/words/welcome', welcome, { do: 'save', live: '1' })]) {
    assert.equal(status, 422)
    assert.match(page, /Please tick the box to say that these words are agreed/)
  }
  assert.doesNotMatch(await site.page('/our-sporting-story'), /have not agreed to/)
})

test('a story is edited on its own page, and goes on being when its address changes', async (t) => {
  const { site } = await full(t)
  const editor = await site.signIn(EDITOR)
  const { id } = await site.db.one('select id from stories where slug = $1', [STORY.slug])
  await site.db.rows('update stories set published_at = null where id = $1', [id])
  site.app.forgetContent()
  const live = (await editor.post(`/admin/news/${id}/look`, { ...boxesOf(await editor.page(`/admin/news/${id}?from=news`)), do: 'look', live: '1', body: 'It did happen.\n\n## After all' })).text()
  assert.match(await live, /data-editing/)
  // One with no page of its own is not to be found at one.
  assert.equal((await editor.get('/admin/site/news/no-such-story')).status, 404)
  assert.equal((await editor.get(`/admin/site/news/${STORY.slug}`)).status, 404)
  await site.db.rows("update stories set published_at = now() - interval '1 day' where id = $1", [id])
  site.app.forgetContent()
  const own = `/admin/site/news/${STORY.slug}`
  assert.ok(pencilsOn(await editor.page(own)).some(p => p.mark === `edit-news-${id}`))
  // Its words are taken away, and so is its page: back to the list of them.
  const emptied = await editor.fill(`/admin/news/${id}?from=news/${STORY.slug}`, { body: '' }, { to: `/admin/news/${id}` })
  assert.equal(emptied.to, `/admin/site/news?at=news&done=saved&entry=${id}#edit-news-${id}`)
})

test('someone signed in is told that they are, on every page, and is led to where it is edited', async (t) => {
  const { site, pages } = await full(t)
  const [owner, editor] = [await site.signIn(OWNER), await site.signIn(EDITOR)]
  for (const [key, path] of pages) {
    const page = await owner.page(path)
    assert.match(wordsOf(page), /You are signed in\. Visitors do not have this bar\./, key)
    assert.equal(page.includes(`href="/admin/site/${key}"`), key !== 'privacy', key)
    assert.equal((await owner.get(path)).headers.get('cache-control'), 'private, no-store', key)
  }
  // A page that is hidden is edited all the same, and says that it is.
  await site.db.rows("update pages set published = false where key = 'events'")
  site.app.forgetContent()
  assert.equal((await site.get('/events')).status, 404)
  for (const who of [owner, editor]) assert.match(wordsOf(await who.page('/admin/site/events')), /Visitors cannot see this page: it is hidden\./)
  assert.match(await owner.page('/events'), /href="\/admin\/site\/events"/)
  // A page that has not been written is not one to edit, nor is anything
  // that is no page at all.
  for (const nothing of ['constructor', 'nothing', 'news%2f', '..%2fabout']) assert.equal((await owner.get(`/admin/site/${nothing}`)).status, 404, nothing)
})

test('a gift that is pressed by someone who looks after the site is not counted as one', async (t) => {
  const { site } = await full(t)
  const owner = await site.signIn(OWNER)
  const total = async () => (await site.db.one("select coalesce(sum(total), 0)::int as n from counts where name like 'give%'")).n
  const was = await total()
  assert.equal((await owner.get('/give')).status, 302)
  await new Promise(resolve => { setTimeout(resolve, 60) })
  assert.equal(await total(), was)
  assert.equal((await site.get('/give')).status, 302)
  for (let i = 0; i < 100 && await total() === was; i++) await new Promise(resolve => { setTimeout(resolve, 10) })
  assert.equal(await total(), was + 1)
})

test('where someone came from is one of the pages, by its name, and never an address', () => {
  assert.equal(fromOf('home').at, '/admin/site/home')
  assert.equal(fromOf('news/a-story').at, '/admin/site/news/a-story')
  for (const not of ['', null, undefined, 'https://example.org', '//example.org', '/about', 'home/../../x', 'constructor', '__proto__', 'news/', 'news/A Story', 'news/..', `news/${'a'.repeat(121)}`, ['home', 'x'], { key: 'home' }]) assert.equal(fromOf(not), null, String(not))
  assert.equal(withFrom(null, '/admin/news#e1'), '/admin/news#e1')
  assert.equal(withFrom(fromOf('home'), '/admin/news#e1'), '/admin/news?from=home#e1')
  assert.equal(withFrom(fromOf('news/a-story'), '/admin/news?x=1'), '/admin/news?x=1&from=news%2Fa-story')
  // However long what is sent is.
  assert.ok(busyFor(() => fromOf(`news/${'a-'.repeat(200000)}`)) < 50)
})

test('no box of the words is called what the form around it uses for itself', () => {
  const taken = new Set(['token', 'once', 'seen', 'do', 'agreed', 'sure', 'from', 'live', 'photo', 'focus'])
  for (const [part, { texts, page }] of Object.entries(PARTS)) {
    assert.ok(PAGES.some(p => p.key === page), part)
    for (const id of Object.keys(texts)) assert.ok(!taken.has(id) && /^[a-z][a-z-]*$/.test(id), `${part}.${id}`)
  }
})
