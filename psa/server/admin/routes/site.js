// The site's own pages, to be changed where they stand.
//
//   /admin/site                every page, with a picture of each, and for
//                              owners whether it is on show
//   /admin/site/<page>         one of them as visitors have it, with a pencil
//                              beside whatever can be changed on it
//   /admin/site/news/<story>   and a story's own page
//
// They are for everyone who is signed in, and each is shown only the
// pencils for what they may change (../../render/admin/pencils.js).

import { PAGES, GROUPS, pageByKey } from '../../pages.js'
import { idOf } from '../index.js'
import { LISTS, OWNERS_ONLY } from '../lists.js'
import { fromOf } from '../from.js'
import { drawEditing } from '../editing.js'
import { note } from '../log.js'
import { editBar } from '../../render/admin/bar.js'
import { renderSite } from '../../render/admin/site.js'

// There is always somewhere to arrive, and the site always says what it
// does with anything about a visitor.
const ALWAYS = ['home', 'privacy']

export function siteRoutes(router, desk) {
  const { content } = desk

  router.get('/site', async (req, res) => {
    const { isOpen } = await content.get()
    const all = PAGES.map(p => ({ ...p, group: GROUPS.find(g => g.key === p.group)?.label || 'At the foot of every page', shown: isOpen(p.key), written: content.isWritten(p.key), always: ALWAYS.includes(p.key) }))
    // Said only while it is so: a page may have been changed back since.
    const page = pageByKey(String(req.query.page || ''))
    const is = page && (isOpen(page.key) ? 'shown' : 'hidden')
    const done = is === req.query.done && { shown: 'It is on show now.', hidden: 'It is hidden now, and so is every link to it.' }[is]
    await desk.show(req, res, renderSite(desk.view(req), { groups: [...Map.groupBy(all, p => p.group)], done: done ? { key: page.key, words: done } : null }))
  })

  // What there is to say of what was done from a page, by whichever of the
  // routes did it.
  async function whatWasDone(req) {
    const [at, done, entry] = [req.query.at, req.query.done, req.query.entry].map(v => (typeof v === 'string' ? v : ''))
    if (!done || (OWNERS_ONLY.has(at) && req.who.role !== 'owner')) return null
    if (LISTS.has(at)) return desk.saidOf.list(req, done, idOf(entry), at)
    return at !== 'list' && Object.hasOwn(desk.saidOf, at) ? desk.saidOf[at](req, done, entry) : null
  }

  async function show(req, res, next, key) {
    const from = fromOf(key)
    if (!from || !content.isWritten(from.page)) return next()
    const site = await content.get()
    const view = { ...desk.view(req), from }
    const said = await whatWasDone(req)
    const drawn = drawEditing(view, { site, from, bar: edit => editBar(view, { from, path: from.story ? `/news/${from.story}` : pageByKey(from.page).path, shown: site.isOpen(from.page), many: edit.many, said }) })
    if (!drawn) return desk.gone(req, res, ['/admin/site/news', pageByKey('news').label])
    await desk.show(req, res, drawn.page)
  }
  router.get('/site/news/:story', (req, res, next) => show(req, res, next, `news/${req.params.story}`))
  router.get('/site/:page', (req, res, next) => show(req, res, next, req.params.page))

  // Which pages are on show is an owner's to say, so it has an address of
  // its own behind the gate (../index.js). A page that is hidden leaves the
  // menu, the foot of every page, the sitemap and every link to it at once
  // (../../content.js).
  router.get('/pages', (req, res) => desk.go(res, '/admin/site'))
  router.post('/pages', desk.button(async (req, res, next) => {
    const page = pageByKey(String(req.body.page || ''))
    if (!page || ALWAYS.includes(page.key) || !content.isWritten(page.key)) return next()
    const show = req.body.do === 'show'
    await desk.change(async (q) => {
      const changed = await q.one('update pages set published = $2, changed_at = now() where key = $1 and published <> $2 returning key', [page.key, show])
      if (changed) await note(q, req.who, `${show ? 'showed' : 'hid'} the page ${page.label}`, { owners: true })
    })
    desk.go(res, `/admin/site?done=${show ? 'shown' : 'hidden'}&page=${page.key}#p-${page.key}`)
  }))
}
