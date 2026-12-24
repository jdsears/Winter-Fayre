// Which pages are on show. A page that is hidden leaves the menu, the
// foot of every page, the sitemap and every link to it at once
// (../../content.js).

import { PAGES, GROUPS, pageByKey } from '../../pages.js'
import { note } from '../log.js'
import { renderPages } from '../../render/admin/pages.js'

// There is always somewhere to arrive, and the site always says what it
// does with anything about a visitor.
const ALWAYS = ['home', 'privacy']

export function pageRoutes(router, desk) {
  const { db } = desk
  router.get('/pages', async (req, res) => {
    const shown = new Map((await db.rows('select key, published from pages')).map(p => [p.key, p.published]))
    const all = PAGES.map(p => ({ ...p, group: GROUPS.find(g => g.key === p.group)?.label || 'At the foot of every page', shown: shown.get(p.key) === true, written: desk.content.isWritten(p.key), always: ALWAYS.includes(p.key) }))
    // Said only while it is so: a page may have been changed back since.
    const page = pageByKey(String(req.query.page || ''))
    const is = page && (shown.get(page.key) === true ? 'shown' : 'hidden')
    const done = is === req.query.done && { shown: 'It is on show now.', hidden: 'It is hidden now, and so is every link to it.' }[is]
    await desk.show(req, res, renderPages(desk.view(req), { groups: [...Map.groupBy(all, p => p.group)], done: done ? { key: page.key, words: done } : null }))
  })
  router.post('/pages', desk.button(async (req, res, next) => {
    const page = pageByKey(String(req.body.page || ''))
    if (!page || ALWAYS.includes(page.key) || !desk.content.isWritten(page.key)) return next()
    const show = req.body.do === 'show'
    await desk.change(async (q) => {
      const changed = await q.one('update pages set published = $2, changed_at = now() where key = $1 and published <> $2 returning key', [page.key, show])
      if (changed) await note(q, req.who, `${show ? 'showed' : 'hid'} the page ${page.label}`, { owners: true })
    })
    desk.go(res, `/admin/pages?done=${show ? 'shown' : 'hidden'}&page=${page.key}#p-${page.key}`)
  }))
}
