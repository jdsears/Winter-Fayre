// The lists the admin looks after, each written down once: what is asked
// about an entry, who may change it, and which page shows it. The screens
// (../render/admin/), the saving (entries.js) and the log are all made
// from this, so a new list is an entry here and a table in migrations/.
//
//   name      what the admin calls it, and one for an entry of it
//   what      what is in it, for the first screen
//   about     what it is for, and anything worth knowing first
//   owners    whether only an owner may change it
//   page      the page that shows it (../pages.js), or how to tell
//   only      the one page it is on, so that it is hidden when that is
//   at        and the part of that page it is in
//   see       the page to go and look at from the list, where that differs
//   table     where it is kept
//   order     how it is ordered there. Without one, an admin orders it
//   fields    what is asked (fields.js), and beside, whether it is one of
//             those that say when and whether it shows, which stand beside
//             the rest on a wide screen. One that is seldom wanted is
//             folded away under a name of its own (folded)
//   reads     anything else the screens need of an entry
//   title     what an entry is called, and note, what else is said of it
//   logged    what the log calls one, where its title is a person's name
//             or may have one in it: the log is kept for a year, and that
//             person may have asked to be taken off the site
//   group     which part of the list it is in, if it is in parts
//   state     why it is not on the site, in a word or two, or nothing
//   shown     what makes it show, for looking at it on its page first
//   more      other ways to change it, besides an entry at a time
//   photo     that an entry may have a photograph beside it (photographs.js):
//             help says what would suit it, and shape how it is cut
//   check     what is wrong with the answers taken together
//   caution   what is worth a second look before it is saved, given what
//             was there before
//   keep      what is written down, where that is not simply the answers. A
//             field that is not a column of the table says so (column: null)
//   slug      which answer an entry's address is made from
//   moves     whether that is to be made again. Without it, it never is
//   twice     what to say of one that is there already
//   needed    what to say of one that cannot be deleted

import { pounds, priceOf } from '../figures.js'
import { dayOf, fullDay, whenOf } from '../days.js'
import { PAGES, pageByKey } from '../pages.js'
import { ASK_AGAIN, looksWhole, newNamesIn } from './names.js'
import { fits } from './slugs.js'

const ON = { id: 'published', kind: 'tick', label: 'Show it on the site', starts: true, beside: true }
const shown = { published: true }
const hidden = (row) => (row.published ? '' : 'Hidden')

// The pages an entry may be about.
const pagesToChoose = (first) => [{ value: '', label: first }, ...PAGES.filter(p => p.group && p.key !== 'home').map(p => ({ value: p.key, label: p.label }))]

export const STATUS = [
  { value: 'raising', label: 'Raising for now' },
  { value: 'funded', label: 'Already funded' },
  { value: 'wish', label: 'On the wish list' },
]

// The first moment of a day in the UK.
export function startOf(day) {
  const [y, m, d] = day.split('-').map(Number)
  const midnight = Date.UTC(y, m - 1, d)
  const hour = 60 * 60 * 1000
  return new Date(dayOf(midnight - hour) === day ? midnight - hour : midnight)
}

// Whether visitors have a story's own page, or have had it: somebody may
// have a link to it.
const isOut = (story, now) => Boolean(story.body && story.publishedAt && story.publishedAt.getTime() <= now)

export const LISTS = new Map(Object.entries({
  news: {
    name: 'News', what: 'Stories, thanks and termly updates', one: 'news story', see: 'news', only: 'news', page: row => (row.body ? { story: row.slug } : 'news'), table: 'stories', order: 'published_at desc nulls first, id desc',
    about: 'The newest is first on the News page, and largest.',
    fields: [
      { id: 'title', label: 'Headline', help: 'Here and in the story, a pupil is named by their first name and initial only.', most: 160, ask: 'Please give the story a headline.' },
      { id: 'label', label: 'A few words over it', help: 'Such as Thank you, or Termly update.', most: 40 },
      { id: 'summary', kind: 'words', label: 'The story in a sentence or two', help: 'This is what the News page shows.', most: 400, ask: 'Please say in a sentence what the story is.' },
      { id: 'body', kind: 'paragraphs', label: 'The whole story', help: 'Each new line is a new paragraph. Start a line with ## to make it a heading. For a link, write [the words](https://www.example.org). For a photograph between two paragraphs, write [photo 12] on a line of its own, with the number it has under Photographs. If you leave this empty the story has no page of its own.', most: 20000 },
      { id: 'published', beside: true, kind: 'tick', column: null, label: 'Publish it', starts: true },
      { id: 'day', beside: true, kind: 'day', column: null, label: 'On which day', help: 'Leave this empty for today. With a day to come, it appears by itself when that day begins. A draft does not keep its day.' },
      { id: 'leadsTo', beside: true, kind: 'choice', label: 'If it has no page of its own, it leads to', help: 'If that page is hidden, the story is hidden with it.', options: () => [...pagesToChoose('Nowhere'), { value: 'give', label: 'The appeal on JustGiving' }], starts: '' },
      { id: 'anew', beside: true, folded: 'Its address', kind: 'tick', column: null, when: isOut, label: 'Give it a new address, from the headline', help: row => `Its page is at /news/${row.slug} and stays there when the headline changes, so that links to it go on working. Give it a new address if that one says something it should not, such as a surname. Links to the old one stop working.` },
    ],
    reads: { slug: 'slug', publishedAt: 'published_at', photoId: 'photograph_id' },
    photo: { help: 'It is over the story on the News page, and at the head of its own page.', shape: 'wide' },
    from: row => ({ ...row, published: Boolean(row.publishedAt), day: row.publishedAt && dayOf(row.publishedAt) }),
    slug: 'title',
    // Until a story is out nobody has its address, so that never says what
    // the headline no longer does. Afterwards it is changed only if asked.
    moves: (row, { title, body, anew }, now) => (isOut(row, now) ? anew : Boolean(body) && !fits(row.slug, title)),
    title: row => row.title,
    logged: row => (row.publishedAt ? `the story of ${fullDay(dayOf(row.publishedAt))}` : 'a story that is not out yet'),
    caution: newNamesIn('title', 'summary', 'body'),
    note: row => [row.label, row.publishedAt && fullDay(dayOf(row.publishedAt))].filter(Boolean).join(', '),
    state: (row, now) => (!row.publishedAt ? 'Draft' : row.publishedAt.getTime() > now ? 'Waiting for its day' : ''),
    shown: (values, now) => ({ published: true, day: values.day && startOf(values.day).getTime() > now ? null : values.day }),
    // A day that has not been touched keeps the moment it had, so that two
    // stories of the same day stay in their order.
    keep({ published, day, anew, ...rest }, before, now) {
      const was = before?.publishedAt || null
      const at = !published ? null : !day ? was || new Date(now) : was && dayOf(was) === day ? was : day === dayOf(now) ? new Date(now) : startOf(day)
      return { ...rest, published_at: at }
    },
  },

  events: {
    name: 'Events', what: 'The year ahead', one: 'event', page: 'events', only: 'events', at: 'year', table: 'events',
    about: 'The year ahead, on the Events page. One with a date leaves the site by itself once the day has gone by.',
    fields: [
      { id: 'name', label: 'What it is', most: 120, ask: 'Please say what the event is.' },
      { id: 'happens', label: 'When, in words', help: 'Such as Most Saturdays, or Spring term.', most: 60 },
      { id: 'onDay', kind: 'day', label: 'Or the day it is on', help: 'If you give both, the words are shown and the day says when it is over.' },
      { id: 'words', kind: 'words', label: 'About it', help: 'A pupil is named by their first name and initial only.', most: 400 },
      { id: 'label', label: 'A word or two beside it', help: 'Such as Tickets, or Volunteers welcome.', most: 40 },
      { id: 'link', kind: 'link', label: 'A web address for more, if there is one' },
      { id: 'leadsTo', kind: 'choice', label: 'Or a page of this site that it is about', help: 'If that page is hidden, the event is hidden with it.', options: () => pagesToChoose('None'), starts: '' },
      ON,
    ],
    title: row => row.name, note: whenOf, logged: row => (row.onDay ? `the event on ${fullDay(row.onDay)}` : 'an event'),
    caution: newNamesIn('name', 'words'),
    state: (row, now) => hidden(row) || (row.onDay && row.onDay < dayOf(now) ? 'Gone by' : ''),
    shown,
    check: ({ happens, onDay }) => (happens || onDay ? {} : { happens: 'Please say when it is, in words here or with a day below.' }),
  },

  quotes: {
    name: 'Quotes', what: 'What captains, parents and alumni say', one: 'quote', page: 'story', only: 'story', at: 'voices', table: 'quotes',
    about: 'What captains, parents and Old Wymondhamians say, on Our Sporting Story. Please have their agreement first.',
    fields: [
      { id: 'speaker', label: 'Who is speaking', help: 'Such as 1st Team captain, or Parent.', most: 80, ask: 'Please say who is speaking.' },
      { id: 'name', label: 'Their name', help: 'A pupil is shown by their first name and initial only.', most: 80 },
      { id: 'words', kind: 'words', label: 'What they said', help: 'Without speech marks. The site does those.', most: 600, ask: 'Please type what they said.' },
      { ...ON, starts: false },
    ],
    reads: { photoId: 'photograph_id' },
    photo: { help: 'It is over their words.', shape: 'wide' },
    title: row => [row.name, row.speaker].filter(Boolean).join(', '), note: row => row.words, logged: row => `the words of a ${row.speaker}`,
    state: hidden, shown,
    caution: (values, before) => ({ ...newNamesIn('words')(values, before), ...(looksWhole(values.name) && !/parent|carer|staff|alum|old wymondhamian|teacher|coach|sponsor|business/i.test(values.speaker) && { name: ASK_AGAIN }) }),
  },

  awards: {
    name: 'Award winners', what: 'The Sports Awards Evening, year by year', one: 'winner', page: 'awards', only: 'awards', at: row => (!row || row.award === 'Players of the Year' ? 'players' : row.award === 'Sports Personality of the Year' ? 'personality' : null), table: 'awards',
    about: 'The Sports Awards Evening, on Honours and awards. The latest three years stand side by side, and earlier ones are folded away below.',
    fields: [
      { id: 'year', kind: 'number', label: 'Year', from: 1950, to: 2100, ask: 'Please give the year.' },
      { id: 'award', label: 'Award', help: 'Such as Players of the Year. Winners with the same award here are in one table.', most: 120, ask: 'Please say which award it is.', suggests: true },
      { id: 'category', label: 'Trophy or year group', most: 120, suggests: true },
      { id: 'detail', label: 'What it is for', help: "Such as Girls' player of the year.", most: 120, suggests: true },
      { id: 'winner', label: 'Winner', help: 'A team, or a pupil by their first name and initial only.', most: 120, ask: 'Please say who won it.' },
      ON,
    ],
    title: row => row.winner, note: row => [row.award, row.category, row.detail].filter(Boolean).join(', '), logged: row => [row.year, row.award, row.category, row.detail].filter(Boolean).join(', '),
    more: [{ to: '/admin/awards/year', words: 'Fill in a year at once' }, { to: '/admin/awards/import', words: 'Load a file' }],
    group: row => String(row.year), groups: ({ rows }) => [...new Set(rows.map(r => r.year))].sort((a, b) => b - a).map(String),
    state: hidden, shown,
    twice: 'There is a winner for that award in that year already. Change that one instead.',
    caution: ({ winner }) => (looksWhole(winner) ? { winner: ASK_AGAIN } : {}),
  },

  committee: {
    name: 'Committee', what: 'Who is on it, and what they do', one: 'committee member', page: 'about', only: 'about', at: 'committee', table: 'committee',
    about: 'Who is on the PSA committee, on the About page. Please have their agreement first.',
    fields: [
      { id: 'name', label: 'Name', most: 80, ask: 'Please give their name.' },
      { id: 'role', label: 'What they do', help: 'Such as Chair, or Treasurer.', most: 80 },
      ON,
    ],
    reads: { photoId: 'photograph_id' },
    photo: { help: 'Their head and shoulders. Until somebody on the committee has one, the names are in a list.', shape: 'square' },
    title: row => row.name, note: row => row.role, logged: row => row.role || 'a committee member',
    state: hidden, shown,
  },

  projects: {
    name: 'Projects and funds', what: 'What is funded, raising and wished for', one: 'project', owners: true, see: 'projects', page: (row, site) => (row.status === 'funded' ? 'support' : row.status === 'raising' && site.raising[0]?.id !== row.id ? 'story' : 'projects'), at: row => ({ raising: 'now', wish: 'wish' })[row?.status || 'raising'], table: 'projects',
    about: 'What the PSA has funded, what it is raising for, and the wish list. Every total on the site is worked out from these. The first one you are raising for is the main appeal.',
    fields: [
      { id: 'name', label: 'Name', help: 'Short: the words below say the rest.', most: 80, ask: 'Please give it a name.' },
      { id: 'status', kind: 'choice', label: 'Where it stands', options: () => STATUS, starts: 'raising' },
      { id: 'amount', kind: 'money', column: 'amount_pence', label: 'What it costs', ask: 'Please say what it costs.' },
      { id: 'unit', column: 'amount_unit', label: 'If that is the price of one, one what', help: 'Such as a tie, which reads as £7 a tie. Leave it empty for a whole project.', most: 20 },
      { id: 'raised', kind: 'money', column: 'raised_pence', label: 'Raised so far' },
      { id: 'raisedOn', kind: 'day', label: 'On which day that was true', help: 'The site shows a bar only when it has both.' },
      { id: 'summary', kind: 'words', label: 'In a sentence', help: 'On its card.', most: 240 },
      { id: 'details', kind: 'paragraphs', label: 'In full', help: 'On the page about it. Each new line is a new paragraph. Without this, the sentence above is used.', most: 3000 },
      { id: 'place', label: 'Where it is for', help: 'On the wish list only. Such as Sports hall.', most: 40 },
      { id: 'button', label: 'Words on its button', help: 'Leave this empty for Give to, and its name.', most: 40 },
      { id: 'facts', kind: 'facts', label: 'Figures about it', help: 'For the main appeal only. Such as 80+ and matches played.' },
      ON,
    ],
    // The database gives the parts of a figure back in an order of its own.
    from: row => ({ ...row, facts: row.facts.map(({ figure, words }) => ({ figure, words })) }),
    reads: { slug: 'slug', photoId: 'photograph_id' },
    photo: { help: "It takes the place of the site's own drawing of it.", shape: 'wide' },
    slug: 'name', title: row => row.name, note: row => [priceOf(row), row.place].filter(Boolean).join(', '),
    group: row => STATUS.find(s => s.value === row.status).label, groups: STATUS.map(s => s.label),
    state: hidden, shown,
    check: ({ raised, raisedOn }) => ((raised === null) === (raisedOn === null) ? {} : raised === null ? { raised: 'Please say how much had been raised by that day, or take the day out.' } : { raisedOn: 'Please say on which day that was true.' }),
    keep: ({ facts, ...rest }) => ({ ...rest, facts: JSON.stringify(facts) }),
  },

  supporters: {
    name: 'Business supporters', what: 'Who is listed, and who is waiting', one: 'business', owners: true, page: 'business', only: 'business', at: 'supporters', table: 'supporters',
    about: 'Each gets its name and a link, and nothing else. It is listed only once the College has approved it.',
    fields: [
      { id: 'name', label: 'Name of the business', most: 120, ask: 'Please give the name of the business.' },
      { id: 'link', kind: 'link', label: 'Its web address' },
      { id: 'privateNote', kind: 'words', label: 'A note for the PSA', help: 'Such as what it gave and when. This is never on the site.', most: 1000 },
      { id: 'approved', beside: true, kind: 'tick', label: 'The College has approved it', starts: false },
      ON,
    ],
    title: row => row.name, note: row => row.link.replace(/^https:\/\/(www\.)?|\/$/g, ''),
    state: row => (row.approved ? hidden(row) : 'Not approved yet'),
    shown: { approved: true, published: true },
  },

  sports: {
    name: 'Sports and honours', what: 'Each sport, its teams and its success', one: 'sport', owners: true, page: 'awards', only: 'awards', at: 'sports', table: 'sports',
    about: 'Each sport, its teams and its recent success, on Honours and awards.',
    fields: [
      { id: 'name', label: 'Sport', most: 60, ask: 'Please say which sport.' },
      { id: 'teamCount', kind: 'number', label: 'How many teams', from: 1, to: 200 },
      { id: 'honours', kind: 'words', label: 'Recent success', most: 2000 },
      { id: 'teams', kind: 'lines', label: 'The teams', help: 'One to a line.', most: 1000 },
      { id: 'alumniWords', kind: 'words', label: 'What is said over its alumni', help: 'On the page for Old Wymondhamians.', most: 600 },
      ON,
    ],
    title: row => row.name, note: row => (row.teamCount ? `${row.teamCount} ${row.teamCount === 1 ? 'team' : 'teams'}` : ''),
    state: hidden, shown,
    twice: 'That sport is in the list already. Change that one instead.',
    needed: 'There are alumni listed under it. Move them to another sport, or delete them, first. Or hide it instead.',
  },

  alumni: {
    name: 'Sporting alumni', what: 'Those the College has listed', one: 'alumnus or alumna', owners: true, page: 'alumni', only: 'alumni', at: 'alumni', table: 'alumni',
    about: 'Adults listed by the College, on the page for Old Wymondhamians.',
    fields: [
      { id: 'name', label: 'Name', most: 100, ask: 'Please give their name.' },
      { id: 'note', kind: 'words', label: 'What they have done', most: 300 },
      { id: 'sportId', kind: 'choice', label: 'Sport', options: ({ sports }) => sports.map(s => ({ value: s.id, label: s.name })) },
      ON,
    ],
    reads: { sport: '(select s.name from sports s where s.id = alumni.sport_id)', withSport: '(select s.published from sports s where s.id = alumni.sport_id)' },
    title: row => row.name, note: row => row.note, logged: row => `someone in ${row.sport || 'the alumni'}`,
    group: row => row.sport, groups: ({ sports }) => sports.map(s => s.name),
    state: row => hidden(row) || (row.withSport ? '' : 'Their sport is hidden'), shown,
  },

  levels: {
    name: 'Kinds of slab', what: 'Names, prices and how buyers are thanked', one: 'kind of slab', owners: true, page: 'pavilion', only: 'pavilion', at: 'levels', table: 'slab_levels',
    about: 'What each kind of slab is called and how its buyer is thanked, on Pave the Pavilion. None is shown there until it has a price.',
    fields: [
      { id: 'name', label: 'Name', most: 80, ask: 'Please give it a name.' },
      { id: 'recognition', kind: 'words', label: 'How the buyer is thanked', most: 240 },
      { id: 'price', kind: 'money', column: 'price_pence', label: 'Price', help: 'Leave this empty until the PSA has agreed it.' },
      ON,
    ],
    title: row => row.name, note: row => [row.price && pounds(row.price), row.recognition].filter(Boolean).join(', '),
    state: row => hidden(row) || (row.price ? '' : 'No price yet'), shown,
    needed: 'There are slabs of this kind. Give them another first.',
  },
}))

// The first part of every address in the admin that is an owner's alone.
export const OWNERS_ONLY = new Set(['totals', 'words', 'pages', 'slabs', 'people', 'log', ...[...LISTS].filter(([, list]) => list.owners).map(([key]) => key)])

// Why an entry is not on the site, in a word or two, or nothing: for a
// reason of its own, or because what it leads to is hidden.
//   isOpen   whether visitors have a page (../content.js)
export const whyNot = (list, row, { now, isOpen }) => list.state(row, now) || (row.leadsTo && row.leadsTo !== 'give' && !isOpen(row.leadsTo) ? 'Its page is hidden' : '')
// The page a whole list is on, while that is hidden.
export const hiddenWith = (list, { isOpen }) => (list.only && !isOpen(list.only) ? pageByKey(list.only) : null)
