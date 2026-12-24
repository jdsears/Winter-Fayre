// What the site is waiting for: what no page can show until someone has
// given it, and what has gone out of date. The public pages leave such
// things out and close up, so this is the only place they are mentioned.
//
// Each has a name, a few words, and where to put it right (to). Those an
// owner alone can put right are shown to owners alone.

import { PLACES } from '../places.js'
import { dayOf, dayAndMonth, fullDay } from '../days.js'
import { inSentence } from '../figures.js'
import { FIRST_OWNER } from './people.js'

const DAY = 24 * 60 * 60 * 1000
// How long before a total, or the latest story, is worth a reminder.
const TOTAL_LASTS = 45
const STORY_LASTS = 120

const ASKS = {
  awards: 'select count(*) as n from awards where published',
  committee: 'select count(*) as n from committee where published',
  quotes: 'select count(*) as n from quotes where published',
  prices: 'select count(*) as n from slab_levels where published and price_pence is not null',
  waiting: 'select count(*) as n from supporters where not approved',
  hidden: 'select count(*) as n from pages where not published',
  places: 'select key from places',
  raising: "select name, raised_pence as raised, raised_on as \"raisedOn\" from projects where published and status = 'raising' order by position, id",
  events: 'select name, on_day as "onDay" from events where published',
  story: 'select max(published_at) as at from stories where published_at <= $1',
}

//   password   whether whoever is asking has one of their own
export async function whatIsMissing(db, { owner, who, password, now, locked, forms, photos, follows }) {
  const names = Object.keys(ASKS)
  const got = Object.fromEntries((await Promise.all(names.map(n => db.rows(ASKS[n], n === 'story' ? [new Date(now)] : [])))).map((rows, i) => [names[i], rows]))
  const none = (name) => Number(got[name][0].n) === 0
  const many = (n, one, more) => `${n} ${n === 1 ? one : more}`
  const today = dayOf(now)
  const out = []
  const say = (when, name, words, to = null, forOwners = false) => { if (when && (owner || !forOwners)) out.push({ name, words, to }) }

  say(!password, 'A password of your own', 'So that you can sign in without waiting for an email', '/admin/password')
  say(owner && who.name === FIRST_OWNER, 'Your own name', 'It is beside whatever you change, in the log', `/admin/people/${who.id}`, true)

  const [appeal] = got.raising
  const old = got.raising.filter(p => p.raisedOn && now - Date.parse(p.raisedOn) > TOTAL_LASTS * DAY)
  say(appeal && appeal.raised === null, 'A total for the appeal', `How much has been raised for ${appeal && inSentence(appeal.name)}, and by which day`, '/admin/totals', true)
  say(old.length > 0, 'A newer total', `${old[0]?.name} was last brought up to date on ${old[0] && dayAndMonth(old[0].raisedOn)}`, '/admin/totals', true)

  say(none('awards'), 'Award winners', 'Load them from a file, or add them one at a time', '/admin/awards')
  say(none('committee'), 'The committee', 'Nobody is listed yet, so the About page does not mention it', '/admin/committee')
  say(none('quotes'), 'Quotes', 'From a captain, a parent or an Old Wymondhamian', '/admin/quotes')

  const bare = Object.keys(PLACES).filter(key => !PLACES[key].own && !got.places.some(p => p.key === key)).length
  say(photos && bare > 0, 'Photographs', `${many(bare, 'place on the pages has', 'places on the pages have')} none yet`, '/admin/photos')

  const last = got.story[0].at
  say(last && now - last.getTime() > STORY_LASTS * DAY, 'A news story', `The last one was on ${last && fullDay(dayOf(last))}`, '/admin/news/new')
  const gone = got.events.filter(e => e.onDay && e.onDay < today)
  say(gone.length > 0, 'Events that have gone by', `${many(gone.length, 'has', 'have')} left the site and can be deleted, or given a new day`, '/admin/events')

  const waiting = Number(got.waiting[0].n)
  say(waiting > 0, 'Businesses to approve', `${many(waiting, 'is', 'are')} waiting for the College to say yes`, '/admin/supporters', true)
  say(none('prices'), 'Prices for the slabs', 'Until the PSA has agreed them, none is shown', '/admin/levels', true)
  const hidden = Number(got.hidden[0].n)
  say(hidden > 0, 'Hidden pages', `${many(hidden, 'page is', 'pages are')} not on show`, '/admin/site', true)
  say(!photos, 'Somewhere to keep photographs', 'None can be added until the storage for them is set up in Railway', null, true)
  say(!follows, 'The latest posts from Instagram', 'Until the feed of them is set up in Railway, the pages lead to Instagram and show none', null, true)
  say(!forms, "The site's email", 'Until it is set up in Railway no form is shown on the site', null, true)
  say(locked, 'The launch', 'Until then nobody sees the site without the password for it, which is set in Railway', null, true)
  return out
}
