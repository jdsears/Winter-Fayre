// What the pages are made from, read from the database.
//
// A copy is kept for a few seconds, so a rush of visitors is one
// question to the database and not hundreds, and is thrown away the
// moment anything is changed in the admin (forget). If the database
// cannot be reached, the last copy goes on being shown. With none to
// show, whoever asked is told, and says so to the visitor.

import { PAGES, pageByKey } from './pages.js'

export const KEPT_FOR_MS = 10 * 1000

// A project as the pages use it.
const project = (r) => ({
  id: r.id, slug: r.slug, name: r.name, place: r.place, summary: r.summary, status: r.status,
  amount: r.amount_pence, unit: r.amount_unit, raised: r.raised_pence, raisedOn: r.raised_on,
})

// built   the pages that have been written (server/render/index.js)
export function createContent({ db, built, now = () => Date.now(), log = console }) {
  let kept = null
  let at = -Infinity
  let asking = null

  async function read() {
    const [pages, texts, projects] = await Promise.all([
      db.rows('select key, published from pages'),
      db.rows('select key, value from texts'),
      db.rows('select id, slug, name, place, summary, status, amount_pence, amount_unit, raised_pence, raised_on from projects order by position, id'),
    ])
    const published = new Map(pages.map(p => [p.key, p.published]))
    const words = new Map(texts.map(t => [t.key, t.value]))
    const all = projects.map(project)
    // A page is open when it is built and published, and only then.
    const isOpen = (key) => built.has(key) && published.get(key) === true
    return {
      isOpen,
      // The address of a page that is open, or null: a link is drawn only
      // when there is somewhere to go.
      to: (key) => (isOpen(key) ? pageByKey(key).path : null),
      open: PAGES.filter(p => isOpen(p.key)),
      text: (key, otherwise) => words.get(key) ?? otherwise,
      funded: all.filter(p => p.status === 'funded'),
      raising: all.filter(p => p.status === 'raising'),
      wish: all.filter(p => p.status === 'wish'),
      projects: all,
    }
  }

  return {
    async get() {
      if (kept && now() - at < KEPT_FOR_MS) return kept
      // Everyone who asks at the same moment waits for the one answer.
      asking ||= read().then((fresh) => { kept = fresh; at = now(); return fresh }).finally(() => { asking = null })
      try {
        return await asking
      } catch (err) {
        if (!kept) throw err
        log.warn?.(`The database could not be read, so the last copy is being shown: ${err.code || err.name}`)
        // Ask again in a few seconds, and not for every visitor.
        at = now() - KEPT_FOR_MS + 3000
        return kept
      }
    },
    forget() { at = -Infinity },
  }
}
