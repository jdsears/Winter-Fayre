// What the pages are made from, read from the database.
//
// A copy is kept for a few seconds, so a rush of visitors is one
// question to the database and not hundreds, and is thrown away the
// moment anything is changed in the admin (forget). If the database
// cannot be reached, the last copy goes on being shown. With none to
// show, whoever asked is told, and says so to the visitor.
//
// Only what may be seen is read: nothing hidden, no draft, and nothing
// about a page that is itself hidden. A page cannot show by mistake what
// it is never given.

import { PAGES, pageByKey } from './pages.js'
import { TEXTS } from './texts.js'
import { dayOf } from './days.js'

export const KEPT_FOR_MS = 10 * 1000

const LISTS = {
  pages: 'select key, published from pages',
  texts: 'select key, value from texts',
  projects: 'select id, slug, name, place, summary, details, button, facts, status, amount_pence as amount, amount_unit as unit, raised_pence as raised, raised_on as "raisedOn" from projects where published order by position, id',
  sports: 'select id, name, team_count as "teamCount", honours, teams, alumni_words as "alumniWords" from sports where published order by position, id',
  alumni: 'select sport_id as "sportId", name, note from alumni where published order by position, id',
  awards: 'select year, award, category, detail, winner from awards where published order by position, id',
  quotes: 'select speaker, name, words from quotes where published order by position, id',
  events: 'select name, happens, on_day as "onDay", words, label, link, leads_to as "leadsTo" from events where published order by position, id',
  // Only a business the College has approved, and never what is noted about it.
  supporters: 'select name, link from supporters where approved and published order by position, id',
  // A name is read only with a slab that has been paid for.
  slabs: "select row_number as row, column_number as column, paid as gold, case when paid then shown_name else '' end as name from slabs order by row_number, column_number",
  stories: 'select slug, title, label, summary, body, leads_to as "leadsTo", published_at as "at" from stories where published_at <= now() order by published_at desc, id',
}

const linesOf = (text) => text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)

// built   the pages that have been written (server/render/index.js)
export function createContent({ db, built, now = () => Date.now(), log = console }) {
  let kept = null
  let at = -Infinity
  let asking = null

  async function read() {
    const names = Object.keys(LISTS)
    const answers = await Promise.all(names.map(name => db.rows(LISTS[name])))
    const got = Object.fromEntries(names.map((name, i) => [name, answers[i]]))
    const published = new Map(got.pages.map(p => [p.key, p.published]))
    const written = new Map(got.texts.map(t => [t.key, t.value]))
    // A page is open when it is built and published, and only then.
    const isOpen = (key) => built.has(key) && published.get(key) === true
    // The address of a page that is open, or null: a link is drawn only
    // when there is somewhere to go.
    const to = (key) => (isOpen(key) ? pageByKey(key).path : null)

    // What is about a page that is hidden goes with it.
    const stays = ({ leadsTo }) => !leadsTo || leadsTo === 'give' || isOpen(leadsTo)
    const today = dayOf(now())
    const events = got.events.filter(e => stays(e) && (!e.onDay || e.onDay >= today))
    // A story leads to its own page, or to the page it is about, or to
    // where a gift is made.
    const stories = got.stories.filter(stays)
      .map(s => ({ ...s, path: s.body ? `/news/${s.slug}` : s.leadsTo === 'give' ? '/give' : to(s.leadsTo) }))
    const storyPages = isOpen('news') ? stories.filter(s => s.body) : []
    const byStatus = (status) => got.projects.filter(p => p.status === status)
    // Something that can still be given to, by the name in its address.
    const fund = (slug) => got.projects.find(p => p.slug === slug && p.status !== 'funded') || null

    return {
      isOpen,
      to,
      open: PAGES.filter(p => isOpen(p.key)),
      // One of the passages in texts.js, as it stands.
      text(key) {
        if (!TEXTS[key]) throw new Error(`There is no passage called ${key} (server/texts.js)`)
        return written.get(key) ?? TEXTS[key].words
      },
      // Whether an address on this site has a page a visitor may see.
      isAt(address) {
        const path = address.split(/[?#]/)[0].replace(/(.)\/$/, '$1')
        if (path === '/give' || (path.startsWith('/give/') && fund(path.slice(6)))) return true
        const page = PAGES.find(p => p.path === path)
        return page ? isOpen(page.key) : storyPages.some(s => s.path === path)
      },
      fund,
      funded: byStatus('funded'),
      raising: byStatus('raising'),
      wish: byStatus('wish'),
      sports: got.sports.map(s => ({ ...s, teams: linesOf(s.teams), alumni: got.alumni.filter(a => a.sportId === s.id) })),
      awards: got.awards,
      quotes: got.quotes,
      supporters: got.supporters,
      slabs: got.slabs,
      events,
      stories,
      // Those with a page of their own.
      storyPages,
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
