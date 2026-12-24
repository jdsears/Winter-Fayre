// What the pages are made from, read from the database.
//
// A copy is kept for a few seconds, so a rush of visitors is one
// question to the database and not hundreds, and is thrown away the
// moment anything is changed in the admin (forget), along with anything
// that was being read at that moment: what has been taken down is never
// shown again. If the database cannot be reached, the last copy goes on
// being shown. With none to show, whoever asked is told, and says so to
// the visitor.
//
// Only what may be seen is read: nothing hidden, no draft, and nothing
// about a page that is itself hidden. A page cannot show by mistake what
// it is never given.

import { PAGES, pageByKey } from './pages.js'
import { PLACES } from './places.js'
import { PHOTO } from './media/index.js'
import { PARTS, TEXTS, givenAs } from './texts.js'
import { dayOf } from './days.js'
import { linesOf, partsOf } from '../shared/prose.js'

export const KEPT_FOR_MS = 10 * 1000

const LISTS = {
  pages: 'select key, published from pages',
  texts: 'select key, value from texts',
  projects: 'select id, slug, name, place, summary, details, button, facts, status, amount_pence as amount, amount_unit as unit, raised_pence as raised, raised_on as "raisedOn", photograph_id as "photographId" from projects where published order by position, id',
  sports: 'select id, name, team_count as "teamCount", honours, teams, alumni_words as "alumniWords" from sports where published order by position, id',
  alumni: 'select id, sport_id as "sportId", name, note from alumni where published order by position, id',
  awards: 'select id, year, award, category, detail, winner from awards where published order by position, id',
  quotes: 'select id, speaker, name, words, photograph_id as "photographId" from quotes where published order by position, id',
  committee: 'select id, name, role, photograph_id as "photographId" from committee where published order by position, id',
  events: 'select id, name, happens, on_day as "onDay", words, label, link, leads_to as "leadsTo" from events where published order by position, id',
  // Only a business the College has approved, and never what is noted about it.
  supporters: 'select id, name, link from supporters where approved and published order by position, id',
  // A name is read only with a slab that has been paid for.
  slabs: "select row_number as row, column_number as column, paid as gold, case when paid then shown_name else '' end as name from slabs order by row_number, column_number",
  // A kind of slab is shown once the PSA has agreed what it costs.
  levels: 'select id, name, recognition, price_pence as price from slab_levels where published and price_pence is not null order by position, id',
  stories: 'select id, slug, title, label, summary, body, leads_to as "leadsTo", published_at as "at", photograph_id as "photographId" from stories where published_at <= $1 order by published_at desc, id',
  photographs: `select ${PHOTO} from photographs`,
  places: 'select key, photograph_id as "photographId" from places',
}

// Those that ask what is out by now are told what time it is, by the same
// clock as says when a story was published.
const TOLD = { stories: now => [new Date(now)] }

// The photographs between the paragraphs of a story, by their numbers.
export const photosIn = (body) => partsOf(body).filter(p => p.kind === 'photo').map(p => p.id)

// The page that shows the picture of a project. The home page shows those
// that have been funded, and the first of those being raised for and of
// those wished for. The rest are each on one other.
const pageOf = (project, i, all) => (project.status === 'funded' || all.find(p => p.status === project.status) === project ? 'home' : project.status === 'raising' ? 'story' : 'projects')

// built   the pages that have been written (server/render/index.js)
export function createContent({ db, built, now = () => Date.now(), log = console }) {
  let kept = null
  let at = -Infinity
  let asking = null

  // q   where it is read from. Inside a change that is being tried out
  //     (admin/entries.js) that is one connection, which is asked one thing
  //     at a time.
  async function read(q = db) {
    const got = {}
    const ask = async (name) => { got[name] = await q.rows(LISTS[name], TOLD[name]?.(now())) }
    if (q === db) await Promise.all(Object.keys(LISTS).map(ask))
    else for (const name of Object.keys(LISTS)) await ask(name)
    const published = new Map(got.pages.map(p => [p.key, p.published]))
    const written = new Map(got.texts.map(t => [t.key, t.value]))
    // A page is open when it is built and published, and only then.
    const isOpen = (key) => built.has(key) && published.get(key) === true
    // The address of a page that is open, or null: a link is drawn only
    // when there is somewhere to go.
    const to = (key) => (isOpen(key) ? pageByKey(key).path : null)

    // A photograph is a visitor's to have only while it is on a page they may
    // see (media/index.js), so each is marked as it is given out. So is a
    // film, which plays in fewer places than its photograph is shown in.
    const photographs = new Map(got.photographs.map(p => [p.id, p]))
    const seen = new Map()
    const films = []
    const photoOf = (id, page) => {
      const photo = photographs.get(id) || null
      if (photo && isOpen(page)) seen.set(id, photo)
      return photo
    }
    const withPhoto = (page) => ({ photographId, ...rest }) => ({ ...rest, photo: photoOf(photographId, page) })
    const places = new Map(got.places.filter(p => PLACES[p.key]).map(p => [p.key, photoOf(p.photographId, PLACES[p.key].page)]))
    for (const [key, photo] of places) if (PLACES[key].film && photo?.film && isOpen(PLACES[key].page)) films.push(photo.film)

    // What is about a page that is hidden goes with it.
    const stays = ({ leadsTo }) => !leadsTo || leadsTo === 'give' || isOpen(leadsTo)
    const today = dayOf(now())
    const events = got.events.filter(e => stays(e) && (!e.onDay || e.onDay >= today))
    // A story leads to its own page, or to the page it is about, or to
    // where a gift is made.
    const stories = got.stories.filter(stays).map(withPhoto('news'))
      .map(s => ({ ...s, path: s.body ? `/news/${s.slug}` : s.leadsTo === 'give' ? '/give' : to(s.leadsTo) }))
    const storyPages = isOpen('news') ? stories.filter(s => s.body) : []
    for (const s of storyPages) for (const id of photosIn(s.body)) photoOf(id, 'news')
    const projects = got.projects.map((p, i, all) => withPhoto(pageOf(p, i, all))(p))
    const byStatus = (status) => projects.filter(p => p.status === status)
    // Something that can still be given to, by the name in its address.
    const fund = (slug) => projects.find(p => p.slug === slug && p.status !== 'funded') || null

    // One of the texts of the pages, as it stands (texts.js).
    const text = (key) => {
      if (!TEXTS[key]) throw new Error(`There is no text called ${key} (server/texts.js)`)
      return written.has(key) ? givenAs(TEXTS[key], written.get(key)) : TEXTS[key].words
    }

    return {
      isOpen,
      to,
      open: PAGES.filter(p => isOpen(p.key)),
      // A link that someone has typed, as it is drawn (words.js).
      linkTo: address => address,
      text,
      // Those of one part of a page: part('home-top')('title').
      part(name) {
        if (!PARTS[name]) throw new Error(`There is no part called ${name} (server/texts.js)`)
        return id => text(`${name}.${id}`)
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
      quotes: got.quotes.map(withPhoto('story')),
      committee: got.committee.map(withPhoto('about')),
      supporters: got.supporters,
      slabs: got.slabs,
      levels: got.levels,
      events,
      stories,
      // Those with a page of their own.
      storyPages,
      // The photograph in one of the places on the pages, or the site's
      // own that is there without one, or null. And one that is between
      // the paragraphs of a story, by its number.
      photoAt(key) {
        if (!PLACES[key]) throw new Error(`There is no place called ${key} (server/places.js)`)
        return places.get(key) || PLACES[key].own || null
      },
      photo: id => photographs.get(id) || null,
      // All of those that a visitor may see, the names of the films, and
      // whether there is any photograph to see, the site's own with them.
      photographs: [...seen.values()],
      films,
      hasPhotographs: seen.size > 0 || Object.entries(PLACES).some(([key, p]) => p.own && !places.get(key) && isOpen(p.page)),
    }
  }

  return {
    async get() {
      if (kept && now() - at < KEPT_FOR_MS) return kept
      // Everyone who asks at the same moment waits for the one answer. It is
      // kept only if nothing has been changed since it was asked for.
      if (!asking) {
        const mine = read().then((fresh) => {
          if (asking === mine) { kept = fresh; at = now() }
          return fresh
        }).finally(() => { if (asking === mine) asking = null })
        asking = mine
      }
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
    forget() { kept = null; asking = null },
    // For the admin: the site as it would be, and which pages there are
    // to show at all.
    readWith: read,
    isWritten: key => built.has(key),
  }
}
