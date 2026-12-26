// The photographs and film in the admin: that none is added without the
// College's consent behind it, that a visitor is given only what is on a
// page, and that one taken down is gone from everywhere.

import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { startAdmin, holds, withFile, OWNER, EDITOR } from './support/admin.js'
import { boxesOf } from './support/forms.js'
import { standInBucket } from './support/bucket.js'
import { aFilm, aPhoto, fillWithPhotographs } from './support/photos.js'
import { Away } from '../server/media/bucket.js'
import { createMedia } from '../server/media/index.js'
import { addPhoto, deletePhoto } from '../server/admin/photographs.js'
import { PAGES } from '../server/pages.js'
import { fillWithInvented } from './support/invented.js'
import { wordsOf } from './support/site.js'
import { PLACES } from '../server/places.js'
import { LISTS } from '../server/admin/lists.js'
import { MOST_PHOTO_BYTES } from '../server/media/photo.js'

const SHOWS = 'Two "hockey" teams & a <b>dog</b> on the AstroTurf.'
let chosen
before(async () => { chosen = await aPhoto() })

// The site with a storage, and people who can send it files.
async function start(t, { bucket = standInBucket(), ...options } = {}) {
  const site = await startAdmin({ t, bucket: bucket.bucket, ...options })
  async function signIn(who) {
    const own = await site.signIn(who)
    const token = await own.token()
    own.send = async (to, { file = chosen, name = 'IMG_0001.jpeg', type = 'image/jpeg', ...fields } = {}) => {
      const res = await own.get(to, { method: 'POST', headers: { 'sec-fetch-site': 'same-origin' }, body: withFile({ token, agreed: 'yes', ...fields }, file && name, file, type) })
      return { status: res.status, to: res.headers.get('location'), page: await res.text() }
    }
    own.press = (to, boxes = {}) => own.post(to, { token, ...boxes })
    // Adds one and gives its number.
    own.add = async (words = SHOWS) => Number(/^\/admin\/photos\/(\d+)\?/.exec((await own.send('/admin/photos/new', { words })).to)[1])
    // Puts it in a place, or beside an entry, as its form would.
    own.put = async (at, photo, boxes = {}) => own.press(at, { photo, seen: '', do: 'save', ...boxes })
    return own
  }
  const row = id => site.db.one('select * from photographs where id = $1', [id])
  const filesOf = p => p.widths.map(w => `${p.name}-${w}.webp`)
  const statusOf = async file => (await site.get(`/media/${file}`)).status
  const did = async () => (await site.db.rows('select did from audit_log order by id')).map(l => l.did)
  return Object.assign(site, { bucket, enter: signIn, row, filesOf, statusOf, did })
}

test('one is added with what it shows, and with who said that the consent covers it', async (t) => {
  const site = await start(t)
  const editor = await site.enter(EDITOR)
  assert.match(wordsOf(await editor.page('/admin/photos/new')), /Everyone shown must be covered by the College's photo consent/)
  const { status, to } = await editor.send('/admin/photos/new', { words: `  ${SHOWS} ` })
  assert.deepEqual([status, to], [303, '/admin/photos/1?done=added#said'])
  const p = await site.row(1)
  assert.deepEqual([p.words, p.width, p.height, p.widths, p.focus, p.agreed_by, p.film], [SHOWS, 1600, 1200, [480, 960, 1600], 'right', EDITOR.name, null])
  assert.ok(Math.abs(p.agreed_at - Date.now()) < 60 * 1000)
  // Its three files are in the storage and are claimed, and there is no
  // other: not the one that was sent, nor its name.
  assert.deepEqual([...site.bucket.held.keys()].sort(), site.filesOf(p).sort())
  assert.deepEqual(await site.db.rows('select * from loose_files'), [])
  for (const { bytes } of site.bucket.held.values()) assert.equal((await sharp(bytes).metadata()).exif, undefined)
  assert.deepEqual(await site.did(), ['added a photograph, and said that the consent covers everyone in it'])
  const page = await editor.page(to)
  assert.match(wordsOf(page), /It is here now, and is not on the site until it is put somewhere.*Peregrine Quill said on \d+ \w+ \d{4} that the College's photo consent covers everyone shown.*Nowhere yet, so no visitor can see it/)
  // What was typed is words wherever it is drawn.
  assert.doesNotMatch(page, /<b>dog/)
  assert.match(page, / alt="Two (?:&quot;|\u201c)hockey(?:&quot;|\u201d) teams &amp; a &lt;b&gt;dog&lt;\/b&gt; on the AstroTurf\."/)
})

test('none is added without the tick, its words, a photograph that will do, or being asked for properly', async (t) => {
  const site = await start(t)
  const editor = await site.enter(EDITOR)
  const nothing = await holds(site.db)
  const large = Buffer.alloc(MOST_PHOTO_BYTES + 1)
  chosen.copy(large)
  for (const [what, words] of [
    [{ agreed: '' }, /Please tick the box to say that the consent covers everyone shown\. Without it a photograph cannot be used\./],
    [{ words: '  ' }, /Please say what it shows\./],
    [{ file: null }, /Please choose it here\./],
    [{ file: Buffer.alloc(0) }, /Please choose it here\./],
    [{ file: Buffer.from('<script>alert(1)</script>') }, /That is not a photograph the site can use\./],
    [{ file: aFilm().bytes }, /That is not a photograph the site can use\./],
    [{ file: await aPhoto({ width: 300, height: 200 }) }, /That picture is too small to be shown well\./],
    [{ file: large }, /That is more than 15 MB\. Please save a smaller copy of it/],
  ]) {
    const said = await editor.send('/admin/photos/new', { words: SHOWS, ...what })
    assert.equal(said.status, 422, String(words))
    assert.match(wordsOf(said.page), words)
    assert.match(wordsOf(said.page), /This has not been added yet/)
    // What was typed is still there, and so is the tick.
    const boxes = boxesOf(said.page)
    assert.deepEqual([boxes.words, boxes.agreed], [what.words === undefined ? SHOWS : what.words.trim(), what.agreed === '' ? [] : ['yes']])
  }
  const old = await editor.send('/admin/photos/new', { words: SHOWS, token: 'another' })
  assert.equal(old.status, 403)
  assert.match(wordsOf(old.page), /open since before you signed in, so nothing has been added/)
  const other = await editor.get('/admin/photos/new', { method: 'POST', headers: { 'sec-fetch-site': 'cross-site' }, body: withFile({ words: SHOWS, agreed: 'yes', token: await editor.token() }, 'a.jpg', chosen) })
  assert.equal(other.status, 403)
  const nobody = await site.get('/admin/photos/new', { method: 'POST', headers: { 'sec-fetch-site': 'same-origin' }, body: withFile({ words: SHOWS, agreed: 'yes' }, 'a.jpg', chosen) })
  assert.equal(nobody.status, 403)
  assert.deepEqual(await holds(site.db), nothing)
  assert.equal(site.bucket.held.size, 0)
})

test('one is looked at where it is to go, put there, and taken off, and a visitor has it only while it is there', async (t) => {
  const site = await start(t)
  const editor = await site.enter(EDITOR)
  const id = await editor.add()
  const [small] = site.filesOf(await site.row(id))
  const visitor = () => site.page('/')
  assert.equal(await site.statusOf(small), 404)
  assert.equal((await editor.get(`/media/${small}`)).status, 200)

  const at = '/admin/places/home-sport'
  assert.ok((await editor.page(at)).includes(`href="${at}?photo=${id}"`), 'it can be chosen')
  const boxes = boxesOf(await editor.page(`${at}?photo=${id}`))
  assert.deepEqual([boxes.photo, boxes.seen, boxes.focus], [String(id), '', undefined], 'it is the shape of its place already')
  const looked = await editor.post(`${at}/look`, { ...boxes, do: 'look' })
  const seen = await looked.text()
  assert.ok(seen.includes(small) && seen.includes('This is how it will look.'))
  assert.doesNotMatch(await visitor(), /\/media\//)
  assert.equal(await site.statusOf(small), 404, 'looking puts nothing on the site')

  const saved = await editor.post(at, { ...boxesOf(seen, '<form class="bar-in"'), do: 'save' })
  assert.equal(saved.headers.get('location'), '/admin/photos?done=photo&entry=home-sport#p-home-sport')
  assert.match(wordsOf(await editor.page('/admin/photos?done=photo&entry=home-sport')), /beside the words about sport at the College It is on the site now\./)
  assert.ok((await visitor()).includes(small))
  assert.doesNotMatch(await visitor(), /pavilion-wide/, "the site's own picture has made way for it")
  const given = await site.get(`/media/${small}`)
  assert.deepEqual([given.status, given.headers.get('content-type'), given.headers.get('cache-control'), given.headers.get('x-robots-tag')], [200, 'image/webp', 'private, max-age=3600', 'noindex'])
  assert.deepEqual(Buffer.from(await given.arrayBuffer()), site.bucket.held.get(small).bytes)

  const off = await editor.press(`${at}/off`)
  assert.equal(off.headers.get('location'), '/admin/photos?done=photoOff&entry=home-sport#p-home-sport')
  assert.doesNotMatch(await visitor(), /\/media\//)
  assert.equal(await site.statusOf(small), 404)
  assert.equal((await editor.get(`/media/${small}`)).status, 200, 'it is still here to be used again')
  assert.deepEqual((await site.did()).slice(1), [`put a photograph on a page: ${PLACES['home-sport'].label}`, `took the photograph off a page: ${PLACES['home-sport'].label}`])
})

test('every place on a page shows its photograph, and closes up without one', async (t) => {
  const site = await start(t)
  const editor = await site.enter(EDITOR)
  const id = await editor.add()
  const { name } = await site.row(id)
  for (const [key, place] of Object.entries(PLACES)) {
    const at = { home: '/', story: '/our-sporting-story', events: '/events', pavilion: '/pave-the-pavilion', alumni: '/old-wymondhamians' }[place.page]
    // The site has a photograph of its own for some, until one is added.
    const ours = async () => place.own && (await site.page(at)).includes(`/pictures/${place.own.file}-480.`)
    assert.ok(!(await site.page(at)).includes(name), key)
    assert.notEqual(await ours(), false, key)
    const [, row] = new RegExp(`<li class="entry" id="p-${key}"([\\s\\S]*?)</li>`).exec(await editor.page('/admin/photos'))
    assert.ok(row.includes(place.without.replaceAll("'", '\u2019')) || row.includes(place.without), key)
    assert.equal(row.includes('None yet'), !place.own, key)
    if (place.own) assert.ok((await editor.page(`/admin/places/${key}`)).includes(`/pictures/${place.own.file}-480.`), key)
    assert.equal((await editor.put(`/admin/places/${key}`, id, { focus: 'middle' })).status, 303, key)
    const page = await site.page(at)
    assert.ok(page.includes(`/media/${name}-480.webp`), key)
    assert.match(page, / alt="Two [^"]+ on the AstroTurf\."/)
    assert.ok(!await ours(), `${key} has two`)
    // No phone is given one wider than 960.
    const [, phone] = new RegExp(`<source media="\\(max-width: 599px\\)" srcset="([^"]*${name}[^"]*)"`).exec(page)
    assert.deepEqual([...phone.matchAll(/ (\d+)w/g)].map(m => m[1]), ['480', '960'])
    await editor.press(`/admin/places/${key}/off`)
    assert.ok(!(await site.page(at)).includes('/media/'), key)
    assert.notEqual(await ours(), false, key)
  }
  assert.equal((await editor.get('/admin/places/nowhere')).status, 404)
  assert.equal((await editor.get('/admin/places/constructor')).status, 404)
})

test('which part stays in is asked where the edges are cut off, and kept', async (t) => {
  const site = await start(t)
  const editor = await site.enter(EDITOR)
  const id = await editor.add()
  const at = '/admin/places/story-welcome'
  const page = await editor.page(`${at}?photo=${id}`)
  assert.match(wordsOf(page), /Its sides are cut off here\. Which part must stay in\? Left Middle Right/)
  assert.equal(boxesOf(page).focus, 'right', 'as it was seen to be')
  assert.equal((await editor.put(at, id, { focus: 'top' })).status, 422)
  assert.equal((await editor.put(at, id, { focus: 'left' })).status, 303)
  assert.match(await site.page('/our-sporting-story'), /<picture class="photo photo-left /)
})

test('a story, a quote, someone on the committee and a project can each have one', async (t) => {
  const site = await start(t)
  await fillWithInvented(site.db)
  const [editor, owner] = [await site.enter(EDITOR), await site.enter(OWNER)]
  const with_ = [...LISTS].filter(([, l]) => l.photo).map(([key]) => key)
  assert.deepEqual(with_.sort(), ['committee', 'news', 'projects', 'quotes'])
  const entry = async (list) => {
    const { id } = await site.db.one({ news: "select id from stories where slug = 'an-invented-story'", quotes: "select id from quotes where speaker = 'Parent'", committee: "select id from committee where role = 'Chair'", projects: "select id from projects where slug = 'table-tennis-tables'" }[list])
    return `/admin/${list}/${id}`
  }
  const pages = { news: ['/news', '/news/an-invented-story'], quotes: ['/our-sporting-story'], committee: ['/about'], projects: ['/', '/psa-support'] }
  for (const list of with_) {
    const who = LISTS.get(list).owners ? owner : editor
    const at = `${await entry(list)}/photo`
    const id = await who.add()
    const { name } = await site.row(id)
    assert.match(wordsOf(await who.page(await entry(list))), /Its photograph/i, list)
    const looked = await who.press(`${at}/look`, { photo: id, seen: '', focus: 'middle' })
    assert.ok((await looked.text()).includes(name), `${list}: looked at`)
    assert.equal((await who.put(at, id, { focus: 'middle' })).status, 303, list)
    for (const page of pages[list]) assert.ok((await site.page(page)).includes(`/media/${name}-`), `${list}: ${page}`)
    assert.equal(await site.statusOf(`${name}-480.webp`), 200)
    await who.press(`${at}/off`)
    for (const page of pages[list]) assert.ok(!(await site.page(page)).includes(name), `${list}: ${page}, taken off`)
  }
  // Without a photograph the committee is a list of names, as it was.
  assert.doesNotMatch(await site.page('/about'), /class="faces/)
  // A project is an owner's.
  const at = `${await entry('projects')}/photo`
  const id = await editor.add()
  let was = await holds(site.db)
  for (const to of [at, `${at}/look`, `${at}/off`]) assert.equal((await editor.put(to, id)).status, 403, to)
  // Nor is an editor told what one is called before it is on the site.
  await owner.put(at, id, { focus: 'middle' })
  const { name } = await site.db.one("select name from projects where slug = 'table-tennis-tables'")
  const beside = async (who) => { for (const to of [`/admin/photos/${id}`, `/admin/photos/${id}/delete`]) for (const [words, is] of [[name, who !== 'draft'], ['Something that only an owner can see yet', who === 'draft']]) assert.equal(wordsOf(await editor.page(to)).includes(words), is, `${to}: ${words}`) }
  await beside('shown')
  await site.db.rows("update projects set published = false where slug = 'table-tennis-tables'")
  await beside('draft')
  for (const to of [`/admin/photos/${id}`, `/admin/photos/${id}/delete`]) assert.ok(wordsOf(await owner.page(to)).includes(name), to)
  await owner.press(`${at}/off`)
  await site.db.rows("update projects set published = true where slug = 'table-tennis-tables'")
  was = await holds(site.db)
  assert.equal((await editor.get(at)).status, 403)
  assert.equal((await editor.send(`${at}/new`, { words: SHOWS })).status, 403)
  assert.deepEqual(await holds(site.db), was)
})

test('one stands between two paragraphs of a story where its number is, on a line of its own', async (t) => {
  const site = await start(t)
  await fillWithInvented(site.db)
  const editor = await site.enter(EDITOR)
  const id = await editor.add()
  const { name } = await site.row(id)
  await site.db.rows("update stories set body = $1 where slug = 'an-invented-story'", [`Before it.\n\n[photo ${id}]\n\nAfter it, and not [photo ${id}] here.\n\n[photo 999]\n\n[photo ${id}`])
  site.app.forgetContent()
  const page = await site.page('/news/an-invented-story')
  assert.equal(page.split(`src="/media/${name}-480.webp"`).length - 1, 1)
  assert.match(wordsOf(page), /Before it\..*After it, and not \[photo 1\] here\./)
  assert.doesNotMatch(page, /photo 999/, 'one that is not here is nothing on the page')
  assert.equal(await site.statusOf(`${name}-480.webp`), 200)
  assert.match(wordsOf(await editor.page(`/admin/photos/${id}`)), /An invented story, with a title that is as long as they come, between its paragraphs/)
})

test('one that is only on something hidden is given to nobody but those signed in', async (t) => {
  const site = await start(t)
  await fillWithInvented(site.db)
  const editor = await site.enter(EDITOR)
  const add = async () => { const id = await editor.add(); return { id, file: site.filesOf(await site.row(id))[1] } }
  const [head, between, quote, place] = [await add(), await add(), await add(), await add()]
  const set = async (sql, ...values) => { await site.db.rows(sql, values); site.app.forgetContent() }
  await set("update stories set photograph_id = $1, body = $2, published_at = null where slug = 'an-invented-story'", head.id, `One.\n\n[photo ${between.id}]`)
  await set("update quotes set photograph_id = $1, published = false where speaker = 'Parent'", quote.id)
  await set("insert into places (key, photograph_id) values ('story-welcome', $1)", place.id)
  await set("update pages set published = false where key = 'story'")
  for (const { file } of [head, between, quote, place]) {
    assert.equal(await site.statusOf(file), 404)
    assert.equal((await editor.get(`/media/${file}`)).status, 200)
  }
  // The foot of a page speaks of photographs only once there is one to see,
  // whether it was added here or is the site's own.
  assert.match(wordsOf(await site.page('/')), /Apart from the photographs, the pictures of the College and its equipment are illustrations\./)
  await set("update pages set published = false where key in ('alumni', 'pavilion')")
  assert.match(wordsOf(await site.page('/')), /(?<!the photographs, )the pictures of the College and its equipment are illustrations\./i)
  await set("update pages set published = true where key = 'story'")
  assert.deepEqual([await site.statusOf(place.file), await site.statusOf(quote.file)], [200, 404])
  await set("update quotes set published = true")
  await set("update stories set published_at = now() - interval '1 minute' where slug = 'an-invented-story'")
  for (const { file } of [head, between, quote]) assert.equal(await site.statusOf(file), 200)
  // One that is to go up tomorrow is not to be had today.
  await set("update stories set published_at = now() + interval '1 day' where slug = 'an-invented-story'")
  assert.deepEqual([await site.statusOf(head.file), await site.statusOf(between.file)], [404, 404])
  assert.match(wordsOf(await site.page('/')), /Apart from the photographs, the pictures of the College and its equipment are illustrations\./)
})

test('the picture of a project is given only while a page that shows it can be opened', async (t) => {
  const site = await start(t)
  await fillWithInvented(site.db)
  const projects = await site.db.rows('select id, slug, status from projects where published order by status, position, id')
  assert.ok(['funded', 'raising', 'wish'].every(status => projects.filter(p => p.status === status).length > 1))
  for (const [i, p] of projects.entries()) {
    p.name = String.fromCharCode(97 + i).repeat(24)
    const { id } = await site.db.one("insert into photographs (name, words, width, height, widths, focus, agreed_by) values ($1, 'x', 1600, 1200, '{480,960,1600}', 'middle', 'Someone') returning id", [p.name])
    await site.db.rows('update projects set photograph_id = $2 where id = $1', [p.id, id])
    site.bucket.held.set(`${p.name}-480.webp`, { bytes: Buffer.from('x'), type: 'image/webp' })
  }
  const pages = ['projects', 'support', 'business', 'story']
  const gone = new Set()
  for (const hidden of [[], ...pages.map(p => [p]), ['projects', 'story'], pages]) {
    await site.db.rows("update pages set published = not (key = any($1)) where key = any($2)", [hidden, pages])
    site.app.forgetContent()
    const seen = (await Promise.all(PAGES.map(async (page) => { const res = await site.get(page.path); return res.status === 200 ? res.text() : '' }))).join('')
    for (const p of projects) {
      const shown = seen.includes(p.name)
      assert.equal(await site.statusOf(`${p.name}-480.webp`), shown ? 200 : 404, `${p.slug}, ${p.status}, with ${hidden.join(', ') || 'nothing'} hidden`)
      if (!shown) gone.add(p.status)
    }
  }
  assert.deepEqual([...gone].sort(), ['raising', 'wish'], 'some of them did go with their pages')
})

test('a photograph that is deleted is gone from every page, from its address and from the storage, at once', async (t) => {
  const site = await start(t)
  await fillWithInvented(site.db)
  const [editor, owner] = [await site.enter(EDITOR), await site.enter(OWNER)]
  const id = await editor.add()
  await editor.send(`/admin/photos/${id}/film`, { file: aFilm().bytes, name: 'IMG_0002.MOV', type: 'video/quicktime' })
  const p = await site.row(id)
  const files = [...site.filesOf(p), `${p.film}.mp4`]
  assert.deepEqual([...site.bucket.held.keys()].sort(), [...files].sort())
  await editor.put('/admin/places/home-sport', id)
  const { id: project } = await site.db.one("select id from projects where slug = 'table-tennis-tables'")
  await owner.put(`/admin/projects/${project}/photo`, id)
  const { id: story } = await site.db.one("select id from stories where slug = 'an-invented-story'")
  await editor.put(`/admin/news/${story}/photo`, id)
  for (const f of files) assert.equal(await site.statusOf(f), 200)

  // It is asked about first, and says where it is.
  const asked = wordsOf(await editor.page(`/admin/photos/${id}/delete`))
  assert.match(asked, /It is used in 3 places\. .*New table tennis tables.*It will leave the site at once, and every copy of it, with its film, will be deleted from the storage\. It cannot be brought back\./)
  // An editor may, though it is beside a project: consent that has been
  // taken back does not wait for an owner.
  const gone = await editor.press(`/admin/photos/${id}/delete`)
  assert.equal(gone.headers.get('location'), '/admin/photos?done=deleted#said')
  assert.match(wordsOf(await editor.page('/admin/photos?done=deleted')), /Deleted\. It is gone from the site, and its files are gone too\./)
  for (const page of ['/', '/psa-support', '/news', '/news/an-invented-story']) assert.doesNotMatch(await site.page(page), /\/media\//, page)
  for (const f of files) assert.deepEqual([await site.statusOf(f), (await editor.get(`/media/${f}`)).status], [404, 404])
  assert.equal(site.bucket.held.size, 0)
  for (const table of ['photographs', 'places', 'loose_files']) assert.deepEqual(await site.db.rows(`select * from ${table}`), [], table)
  assert.equal((await site.db.one('select photograph_id as p from projects where id = $1', [project])).p, null)
  // What had been beside it is still there, as it was before.
  assert.match(await site.page('/news/an-invented-story'), /An invented story/i)
  assert.equal((await site.did()).at(-1), 'deleted a photograph')
  // Pressing it again does no harm.
  assert.equal((await editor.press(`/admin/photos/${id}/delete`)).status, 404)
})

test('with the storage away, one is still gone from the site at once, and from the storage as soon as it is back', async (t) => {
  const site = await start(t)
  const editor = await site.enter(EDITOR)
  const id = await editor.add()
  const [small, ...rest] = site.filesOf(await site.row(id))
  await editor.put('/admin/places/home-sport', id)
  assert.equal(await site.statusOf(small), 200)
  site.bucket.works = false
  // One it has given lately it can give again, and another says so.
  assert.deepEqual([await site.statusOf(small), await site.statusOf(rest[0])], [200, 503])
  const gone = await editor.press(`/admin/photos/${id}/delete`)
  assert.equal(gone.headers.get('location'), '/admin/photos?done=going#said')
  assert.match(wordsOf(await editor.page('/admin/photos?done=going')), /It is gone from the site\. The storage did not answer, so its files will be deleted from there as soon as it does\./)
  assert.doesNotMatch(await site.page('/'), /\/media\//)
  for (const f of [small, ...rest]) assert.equal(await site.statusOf(f), 404)
  assert.equal(site.bucket.held.size, 3)
  // It is not asked for each of them, one after another, when it has not
  // answered for the first.
  site.bucket.asked.length = 0
  assert.equal(await site.app.media.sweep(), 3)
  assert.equal(site.bucket.asked.length, 1)
  site.bucket.works = true
  assert.equal(await site.app.media.sweep(), 0)
  assert.equal(site.bucket.held.size, 0)
  assert.deepEqual(await site.db.rows('select * from loose_files'), [])
  assert.doesNotMatch(site.logged.join('\n'), new RegExp(small.slice(0, 24)))
})

test('nobody who deletes one waits for long, or is told that they could not', async (t) => {
  const { db } = await start(t)
  // What each does when it is asked to delete a file, and how many of the
  // three are left there when it has been asked about them all.
  const refuses = (first) => { let n = 0; return async () => { if (n++ < first) throw new Away(403) } }
  for (const [what, remove, wait, gone, left] of [
    ['never answers', () => new Promise(() => {}), 50, false, 3],
    ['will not have one of them', refuses(1), 5000, false, 1],
    ['is there', refuses(0), 5000, true, 0],
  ]) {
    const { bucket } = standInBucket()
    const media = createMedia({ db, bucket: { ...bucket, remove }, log: {}, waits: wait })
    const id = await addPhoto({ media, change: db.together }, { bytes: chosen, words: SHOWS, who: { id: null, name: EDITOR.name } })
    const from = performance.now()
    assert.deepEqual(await deletePhoto({ media, change: db.together }, { id, who: { id: null, name: EDITOR.name } }), { gone }, what)
    assert.ok(performance.now() - from < 2000, what)
    assert.equal((await db.rows('select * from photographs')).length, 0, what)
    assert.equal((await db.rows('delete from loose_files returning name')).length, left, what)
  }
  // It has been deleted by then, whatever else goes wrong.
  const media = createMedia({ db: { rows: async () => { throw new Error('away') } }, bucket: standInBucket().bucket, log: {} })
  assert.equal(await media.clear(), false)
  // Where the storage has been taken away its files are still to go.
  await db.rows("insert into loose_files (name, clear_after) values ('a.mp4', now())")
  assert.equal(await createMedia({ db }).sweep(), 1)
})

test('one that could not be kept leaves nothing behind', async (t) => {
  const site = await start(t)
  const editor = await site.enter(EDITOR)
  // It stops answering part of the way through.
  const { put } = site.bucket.bucket
  site.bucket.bucket.put = async (...file) => { if (site.bucket.held.size === 2) site.bucket.works = false; return put(...file) }
  const said = await editor.send('/admin/photos/new', { words: SHOWS })
  assert.equal(said.status, 503)
  assert.match(wordsOf(said.page), /It could not be kept just now, because the storage did not answer, so nothing has been added\. Please try again in a minute\./)
  assert.equal(boxesOf(said.page).words, SHOWS)
  assert.deepEqual(await site.db.rows('select * from photographs'), [])
  assert.deepEqual(await site.did(), [])
  site.bucket.works = true
  // One that may still be on its way is left alone for an hour.
  assert.equal(await site.app.media.sweep(), 0)
  assert.equal(site.bucket.held.size, 2)
  await site.db.rows("update loose_files set clear_after = clear_after - interval '61 minutes'")
  assert.equal(await site.app.media.sweep(), 0)
  assert.equal(site.bucket.held.size, 0)
  assert.deepEqual(await site.db.rows('select * from loose_files'), [])
})

test('a film plays on the home page over its photograph, silently, and in parts as an iPhone asks for it', async (t) => {
  const site = await start(t)
  const editor = await site.enter(EDITOR)
  const id = await editor.add()
  const at = `/admin/photos/${id}/film`
  const film = { file: aFilm().bytes, name: 'IMG_0002.MOV', type: 'video/quicktime' }
  const unsaid = await editor.send(at, { ...film, agreed: '' })
  assert.equal(unsaid.status, 422)
  assert.match(wordsOf(unsaid.page), /Please tick the box to say that the consent covers everyone shown/)
  assert.match(wordsOf((await editor.send(at, { ...film, file: aFilm({ seconds: 42 }).bytes })).page), /That film is 42 seconds long\. Please make one of 30 or fewer\./)
  assert.equal(site.bucket.held.size, 3)
  const added = await editor.send(at, film)
  assert.deepEqual([added.status, added.to], [303, `/admin/photos/${id}?done=film#said`])
  const p = await site.row(id)
  assert.deepEqual([Number(p.film_seconds), p.film_agreed_by], [4, EDITOR.name])
  assert.match(wordsOf(await editor.page(`/admin/photos/${id}`)), /It has a film of 4 seconds\. Peregrine Quill said on/)

  await editor.put('/admin/places/home-sport', id)
  await editor.put('/admin/places/story-facilities', id, { focus: 'middle' })
  const [, video] = /(<video [^>]*><source [^>]*><\/video>)/.exec(await site.page('/'))
  for (const has of [' muted', ' loop', ' playsinline', ' preload="none"', ' controls', ` poster="/media/${p.name}-960.webp"`, ` src="/media/${p.film}.mp4"`, ' width="1600" height="1200"', ' aria-label="Two ']) assert.ok(video.includes(has), has)
  // Anywhere else it is the photograph.
  assert.doesNotMatch(await site.page('/our-sporting-story'), /<video/)

  const whole = site.bucket.held.get(`${p.film}.mp4`).bytes
  const ask = async (range, method = 'GET') => { const res = await site.get(`/media/${p.film}.mp4`, { method, headers: range ? { range } : {} }); return [res.status, res.headers.get('content-range'), res.headers.get('content-length'), Buffer.from(await res.arrayBuffer())] }
  assert.deepEqual(await ask(null), [200, null, String(whole.length), whole])
  assert.deepEqual(await ask('bytes=0-1'), [206, `bytes 0-1/${whole.length}`, '2', whole.subarray(0, 2)])
  assert.deepEqual(await ask('bytes=100-'), [206, `bytes 100-${whole.length - 1}/${whole.length}`, String(whole.length - 100), whole.subarray(100)])
  assert.deepEqual(await ask('bytes=-10'), [206, `bytes ${whole.length - 10}-${whole.length - 1}/${whole.length}`, '10', whole.subarray(-10)])
  const beyond = await site.get(`/media/${p.film}.mp4`, { headers: { range: `bytes=${whole.length}-` } })
  assert.deepEqual([beyond.status, beyond.headers.get('content-range'), beyond.headers.get('content-type'), beyond.headers.get('cache-control'), (await beyond.arrayBuffer()).byteLength], [416, `bytes */${whole.length}`, null, 'no-store', 0])
  assert.deepEqual((await ask('bytes=0-1,4-5'))[0], 200, 'one part at a time, or all of it')
  assert.deepEqual((await ask(null, 'HEAD')).slice(0, 3), [200, null, String(whole.length)])
  const head = await site.get(`/media/${p.film}.mp4`)
  assert.deepEqual([head.headers.get('content-type'), head.headers.get('accept-ranges')], ['video/mp4', 'bytes'])
  await head.body.cancel()

  // It plays there and nowhere else, so nowhere else is it given.
  await editor.press('/admin/places/home-sport/off')
  assert.deepEqual([await site.statusOf(site.filesOf(p)[0]), await site.statusOf(`${p.film}.mp4`), (await editor.get(`/media/${p.film}.mp4`)).status], [200, 404, 200])
  await editor.put('/admin/places/home-sport', id)
  assert.equal(await site.statusOf(`${p.film}.mp4`), 200)

  // Another takes its place, and the one that was there is gone.
  await editor.send(at, { ...film, file: aFilm({ seconds: 6 }).bytes })
  const now = await site.row(id)
  assert.notEqual(now.film, p.film)
  assert.deepEqual([...site.bucket.held.keys()].filter(f => f.endsWith('.mp4')), [`${now.film}.mp4`])
  assert.equal(await site.statusOf(`${p.film}.mp4`), 404)
  // And it can be taken away by itself.
  assert.equal((await editor.press(`${at}/off`)).headers.get('location'), `/admin/photos/${id}?done=filmOff#said`)
  assert.equal(await site.statusOf(`${now.film}.mp4`), 404)
  assert.equal(site.bucket.held.size, 3)
  assert.doesNotMatch(await site.page('/'), /<video/)
  assert.ok((await site.page('/')).includes(`/media/${p.name}-480.webp`))
  assert.deepEqual((await site.did()).filter(d => /film/.test(d)), ['added a film, and said that the consent covers everyone in it', 'added a film, and said that the consent covers everyone in it', 'deleted a film'])
})

test('no form of theirs changes anything without the token its page gave it', async (t) => {
  const site = await start(t)
  await fillWithInvented(site.db)
  const { match, coat } = await fillWithPhotographs({ db: site.db, bucket: site.bucket.bucket })
  const [owner, editor] = [await site.enter(OWNER), await site.enter(EDITOR)]
  const was = await holds(site.db)
  const kept = [...site.bucket.held.keys()]
  const { id: story } = await site.db.one("select id from stories where slug = 'an-invented-story'")
  const at = '/admin/places/home-sport'
  for (const [page, to = page, which] of [
    [`/admin/photos/${match}`], [`/admin/photos/${match}/delete`], [`/admin/photos/${match}`, `/admin/photos/${match}/film/off`],
    [`${at}?photo=${coat}`, at], [`${at}?photo=${coat}`, `${at}/look`], [at, `${at}/off`, `<form method="post" action="${at}/off"`],
    [`/admin/news/${story}/photo?photo=${coat}`, `/admin/news/${story}/photo`], [`/admin/news/${story}/photo`, `/admin/news/${story}/photo/off`],
  ]) {
    const { token, ...boxes } = boxesOf(await owner.page(page), which)
    assert.ok(token, page)
    for (const wrong of [undefined, '', 'x', await editor.token()]) assert.equal((await owner.post(to, { ...boxes, words: 'Changed', do: 'save', ...(wrong !== undefined && { token: wrong }) })).status, 403, `${to} with ${wrong}`)
    assert.equal((await owner.post(to, { ...boxes, token, words: 'Changed', do: 'save' }, { 'sec-fetch-site': 'cross-site' })).status, 403, to)
  }
  assert.deepEqual(await holds(site.db), was)
  assert.deepEqual([...site.bucket.held.keys()], kept)
  for (const page of ['photos', 'photos/new', `photos/${match}`, 'places/home-sport']) {
    const res = await owner.get(`/admin/${page}`)
    assert.deepEqual([res.status, /no-store/.test(res.headers.get('cache-control')), /noindex/.test(res.headers.get('x-robots-tag'))], [200, true, true], page)
  }
})

test('two people changing the same thing cannot do so unseen', async (t) => {
  const site = await start(t)
  const [editor, owner] = [await site.enter(EDITOR), await site.enter(OWNER)]
  const [mine, theirs] = [await editor.add('Mine'), await owner.add('Theirs')]
  const at = '/admin/places/home-sport'
  const open = boxesOf(await editor.page(`${at}?photo=${mine}`))
  await owner.put(at, theirs)
  const clash = await editor.post(at, { ...open, do: 'save' })
  assert.equal(clash.status, 409)
  const said = await clash.text()
  assert.match(wordsOf(said), /Someone else has put a different photograph there while you had this open/)
  assert.ok((await site.page('/')).includes((await site.row(theirs)).name))
  assert.equal((await editor.post(at, { ...boxesOf(said), do: 'save' })).status, 303)
  assert.ok((await site.page('/')).includes((await site.row(mine)).name))

  const words = boxesOf(await editor.page(`/admin/photos/${mine}`))
  await owner.fill(`/admin/photos/${mine}`, { words: 'What the owner says it shows' })
  const second = await editor.post(`/admin/photos/${mine}`, { ...words, words: 'What the editor says' })
  assert.equal(second.status, 409)
  assert.equal((await site.row(mine)).words, 'What the owner says it shows')
  assert.equal((await editor.fill(`/admin/photos/${mine}`, { words: ' ' })).status, 422)
  // The log never says what was said.
  assert.doesNotMatch((await site.did()).join('\n'), /Mine|Theirs|What the/)
})

test("somebody's whole name in what one shows is asked about, and may be right", async (t) => {
  const site = await start(t)
  const editor = await site.enter(EDITOR)
  const ASKS = /Is this somebody's whole name: Ottoline Penhaligon\? A pupil is shown by their first name and initial only\./
  // When it has just been added, with no need to choose the file again.
  const { to } = await editor.send('/admin/photos/new', { words: 'Ottoline Penhaligon with the cup.' })
  assert.match(wordsOf(await editor.page(to)), new RegExp(`It is here now, and is not on the site until it is put somewhere\\. ${ASKS.source}`))
  const at = '/admin/photos/1'
  assert.doesNotMatch(wordsOf(await editor.page(at)), ASKS, 'and only then')
  // Where it is about to be put on the site.
  const put = await editor.send('/admin/places/home-sport/new', { words: 'The cup, with Ottoline Penhaligon.' })
  const asked = await editor.page(put.to)
  assert.match(wordsOf(asked), ASKS)
  assert.match(asked, /<a href="\/admin\/photos\/2">Change what it says<\/a>/)
  assert.equal((await editor.put('/admin/places/home-sport', 2)).status, 303)
  // And when the words are changed, if it was not in them before.
  assert.equal((await editor.fill(at, { words: 'Ottoline Penhaligon, with the cup.' })).status, 303)
  const more = await editor.fill(at, { words: 'Ottoline Penhaligon and Barnaby Thistle, with the cup.' })
  assert.equal(more.status, 422)
  assert.match(wordsOf(more.page), /This has not been saved yet\. Please look again at what is marked below\. .*Is this somebody's whole name: Barnaby Thistle\?/)
  assert.equal(boxesOf(more.page).words, 'Ottoline Penhaligon and Barnaby Thistle, with the cup.')
  assert.equal((await editor.post(at, { ...boxesOf(more.page), sure: 'yes' })).status, 303)
  // Nobody is asked about anything else.
  for (const words of ['Two hockey teams shake hands on the AstroTurf.', 'The Cricket Pavilion at Wymondham College, from the Sports Hall.', 'Ada Q. with the Long-Invented Trophy.']) {
    const fine = await editor.send('/admin/photos/new', { words })
    assert.doesNotMatch(wordsOf(await editor.page(fine.to)), /whole name/, words)
  }
})

test('with nowhere to keep them, the admin says so and the site is whole', async (t) => {
  const site = await startAdmin({ t })
  await fillWithInvented(site.db)
  const [editor, owner] = [await site.signIn(EDITOR), await site.signIn(OWNER)]
  assert.match(wordsOf(await owner.page('/admin')), /storage/i)
  assert.doesNotMatch(wordsOf(await editor.page('/admin')), /storage/i)
  assert.match(wordsOf(await editor.page('/admin/photos')), /There is nowhere to keep photographs yet\. They can be added once an owner has set up the storage for them in Railway\./)
  assert.equal((await editor.get('/admin/photos/new')).status, 503)
  const sent = await editor.get('/admin/photos/new', { method: 'POST', headers: { 'sec-fetch-site': 'same-origin' }, body: withFile({ token: await editor.token(), words: SHOWS, agreed: 'yes' }, 'a.jpg', chosen) })
  assert.equal(sent.status, 503)
  for (const to of ['/media/abcdefghjkmnpqrstuvwxyz2-480.webp', '/media/', '/media/x', '/media/..%2f..%2fpackage.json']) assert.equal((await site.get(to)).status, 404, to)
  assert.doesNotMatch(await site.page('/privacy'), /Photographs and film/)
})

test('the privacy page says what is done with them', async (t) => {
  const site = await start(t)
  assert.match(wordsOf(await site.page('/privacy')), /Photographs and film .*under the College's photo consent.*keeps the name of whoever said so.*where and when a picture was taken, is taken out before it is kept.*It leaves every page at once, and every copy the site holds is deleted/)
})
