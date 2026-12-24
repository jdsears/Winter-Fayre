// The first screen of the admin, the log, and a plain screen for when
// there is only something to say.

import { html } from '../../html.js'
import { momentOf } from '../../days.js'
import { LISTS } from '../../admin/lists.js'
import { FIRST_OWNER } from '../../admin/people.js'
import { screen, way, ways } from './frame.js'

// What there is besides the lists, and what each is for.
const MORE = [
  { to: '/admin/words', name: 'Words and key figures', words: 'The passages and numbers that are not in a list' },
  { to: '/admin/slabs', name: 'The terrace', words: 'Whose each slab is, and which are paid for' },
  { to: '/admin/pages', name: 'Pages', words: 'Which are on show and which are hidden' },
  { to: '/admin/people', name: 'People', words: 'Who may sign in' },
  { to: '/admin/log', name: 'The log', words: 'Who changed what, for the last twelve months' },
]
const PHOTOS = { to: '/admin/photos', name: 'Photographs', words: 'Adding one, and where each of them is' }
const listsFor = (owners) => [...LISTS].filter(([, list]) => Boolean(list.owners) === owners).map(([key, list]) => ({ to: `/admin/${key}`, name: list.name, words: list.what }))

const changesIn = (view, changes) => html`<ul class="log">${changes.map(c => html`
    <li><span class="log-did"><strong>${c.who}</strong> ${c.did}</span> <span class="log-when">${momentOf(c.at, view.now)}</span></li>`)}
  </ul>`

// The first few things the site is waiting for, and the rest folded away.
const AT_ONCE = 3
const wanting = (m) => (m.to ? way(m) : html`
    <li class="entry entry-plain"><span class="entry-words"><span class="entry-name">${m.name}</span> <span class="entry-note">${m.words}</span></span></li>`)

export function renderDesk(view, { missing, changes, owner }) {
  const { name } = view.who
  const more = missing.slice(AT_ONCE)
  return screen(view, {
    title: name === FIRST_OWNER ? 'Hello' : `Hello, ${name.split(' ')[0]}`,
    tab: 'Start',
    first: html`<p class="soft desk-about">Whatever you change here is on the site at once.</p>
    <p class="buttons">${owner && html`<a class="btn btn-gold" href="/admin/totals">Update a total</a>`}<a class="btn ${owner ? 'btn-line' : 'btn-gold'}" href="/admin/news/new">Add a news story</a></p>
    <p><a class="more more-gold" href="/admin/guide">How to look after the site</a></p>`,
    body: html`${missing.length > 0 && html`<section class="desk-part-of" aria-labelledby="missing">
  <h2 class="desk-under" id="missing">What the site is waiting for</h2>
  ${ways(missing.slice(0, AT_ONCE).map(wanting))}
  ${more.length > 0 && html`<details class="earlier"><summary>${more.length} more</summary>${ways(more.map(wanting))}</details>`}
</section>`}
<section class="desk-part-of" aria-labelledby="look-after">
  <h2 class="desk-under" id="look-after">${owner ? 'News, people and awards' : 'What you can change'}</h2>
  ${ways([...listsFor(false), PHOTOS].map(way))}
</section>
${owner && html`<section class="desk-part-of" aria-labelledby="owners">
  <h2 class="desk-under" id="owners">For owners</h2>
  ${ways([...listsFor(true), ...MORE].map(way))}
</section>`}
${changes.length > 0 && html`<section class="desk-part-of" aria-labelledby="last">
  <h2 class="desk-under" id="last">Changed last</h2>
  ${changesIn(view, changes)}
  ${owner && html`<p><a class="more" href="/admin/log">The whole log</a></p>`}
</section>`}`,
  })
}

export const renderLog = (view, { changes, before }) => screen(view, {
  title: 'The log',
  back: ['/admin', 'Admin'],
  first: html`<p class="soft desk-about">Who changed what and when, for the last twelve months. It says which parts were changed, and not what they said.</p>`,
  body: html`${changes.length ? changesIn(view, changes) : html`<p class="desk-empty">${before ? 'There is nothing earlier.' : 'Nothing has been changed yet.'}</p>`}
${changes.length === 50 && html`<p><a class="more" href="/admin/log?before=${changes.at(-1).id}">Earlier</a></p>`}`,
})

export const renderPlain = (view, { title, words, back }) => screen(view, { title, back, body: html`<p>${words}</p>` })
