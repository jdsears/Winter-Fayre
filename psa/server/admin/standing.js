// How things stand, for the first screen: a few words on each thing there
// is to look after, how the funds are doing, and how often the Donate
// button has been pressed.

import { dayOf, dayAndMonth, daysAfter } from '../days.js'

const many = (n, one, more = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : more}`
const some = (...parts) => parts.filter(([n]) => n > 0).map(([n, ...words]) => (words.length > 1 ? many(n, ...words) : `${n.toLocaleString('en-GB')} ${words[0]}`)).join(', ')

const ASKS = {
  stories: 'select count(published_at)::int as out, (count(*) - count(published_at))::int as drafts from stories',
  events: 'select count(*)::int as n from events where published and (on_day is null or on_day >= $1)',
  next: 'select on_day as "onDay" from events where published and on_day >= $1 order by on_day, id limit 1',
  photographs: 'select count(*)::int as n from photographs',
  awards: 'select max(year)::int as year from awards where published',
  quotes: 'select count(*)::int as n from quotes where published',
  committee: 'select count(*)::int as n from committee where published',
  projects: "select count(*) filter (where status = 'raising')::int as raising, count(*) filter (where status = 'funded')::int as funded, count(*) filter (where status = 'wish')::int as wish from projects where published",
  supporters: 'select count(*) filter (where approved and published)::int as listed, count(*) filter (where not approved)::int as waiting from supporters',
  slabs: 'select count(*)::int as all, count(*) filter (where paid)::int as paid from slabs',
}
const OF_A_DAY = ['events', 'next']

// By the first part of each thing's address.
export async function howThingsStand(db, { now }) {
  const today = dayOf(now)
  const names = Object.keys(ASKS)
  const got = Object.fromEntries((await Promise.all(names.map(n => db.one(ASKS[n], OF_A_DAY.includes(n) ? [today] : [])))).map((row, i) => [names[i], row]))
  const { stories, events, next, photographs, awards, quotes, committee, projects, supporters, slabs } = got
  return {
    news: some([stories.out, 'story', 'stories'], [stories.drafts, 'draft', 'drafts']) || 'None yet',
    events: next ? `Next: ${dayAndMonth(next.onDay)}` : some([events.n, 'in the year ahead']) || 'None yet',
    photos: some([photographs.n, 'so far']) || 'None yet',
    awards: awards.year ? `The latest are from ${awards.year}` : 'None yet',
    quotes: some([quotes.n, 'so far']) || 'None yet',
    committee: some([committee.n, 'person', 'people']) || 'Nobody yet',
    projects: some([projects.raising, 'raising'], [projects.funded, 'funded'], [projects.wish, 'wished for']) || 'None yet',
    supporters: some([supporters.listed, 'listed'], [supporters.waiting, 'to approve']) || 'None yet',
    slabs: slabs.all ? `${slabs.paid} of ${slabs.all} slabs paid for` : 'None laid out yet',
  }
}

export const fundsNow = (db) => db.rows("select name, amount_pence as amount, amount_unit as unit, raised_pence as raised, raised_on as \"raisedOn\" from projects where published and status = 'raising' order by position, id")

// How many times the Donate button was pressed on each of the last four
// weeks' days, and in the four weeks before those. These are presses and
// not people, and JustGiving alone knows how many went on to give
// (../counts.js).
export const DAYS = 28
export async function gifts(db, { now }) {
  const today = dayOf(now)
  const first = daysAfter(today, 1 - DAYS)
  const rows = await db.rows("select day::text as day, sum(total)::int as n from counts where (name = 'give' or name like 'give:%') and day >= $1 and day <= $2 group by day", [daysAfter(first, -DAYS), today])
  const on = new Map(rows.map(r => [r.day, r.n]))
  const days = Array.from({ length: DAYS }, (_, i) => { const day = daysAfter(first, i); return { day, n: on.get(day) || 0 } })
  return { days, before: rows.filter(r => r.day < first).reduce((sum, r) => sum + r.n, 0) }
}
