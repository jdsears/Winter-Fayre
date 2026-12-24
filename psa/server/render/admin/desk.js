// The first screen of the admin, the log, and a plain screen for when
// there is only something to say.

import { html } from '../../html.js'
import { dayAndMonth, fullDay, momentOf, partOfDay } from '../../days.js'
import { pounds, priceOf, progressOf } from '../../figures.js'
import { LISTS, OWNERS_ONLY } from '../../admin/lists.js'
import { FIRST_OWNER } from '../../admin/people.js'
import { dusk } from '../pictures.js'
import { doneBox, screen, way, ways } from './frame.js'
import { initials } from './menu.js'
import { SMALL_CARD } from '../cards.js'
import { events, group, lines, news, paving, photo, pound, shop, speech, trophy } from './icons.js'

const changesIn = (view, changes, cls = 'log') => html`<ul class="${cls}">${changes.map(c => html`
    <li>${initials(c.who)}<span class="log-did"><strong>${c.who}</strong> ${c.did}</span> <span class="log-when">${momentOf(c.at, view.now)}</span></li>`)}
  </ul>`

// What there is to look after, each with how it stands. On a phone, where
// the menu is out of sight, an owner's last tile opens it.
const TILES = [['news', news], ['events', events], ['photos', photo, 'Photographs'], ['awards', trophy], ['quotes', speech], ['committee', group], ['projects', pound], ['supporters', shop], ['slabs', paving, 'The terrace']]
const tiles = (standing, owner) => html`<ul class="tiles-desk">${TILES.filter(([key]) => owner || !OWNERS_ONLY.has(key)).map(([key, icon, name = LISTS.get(key).name]) => html`
    <li><a class="tile-to" href="/admin/${key}"><span class="tile-icon">${icon}</span><span class="tile-name">${name}</span> <span class="tile-words">${standing[key]}</span></a></li>`)}${owner && html`
    <li class="tile-rest"><a class="tile-to" href="#menu" data-side-open><span class="tile-icon">${lines}</span><span class="tile-name">Everything else</span> <span class="tile-words">Totals, words, people</span></a></li>`}
  </ul>`

// The way most things are changed, with a glimpse of the pages.
const FANNED = ['support', 'pavilion', 'home']
const toPages = ({ assets: { cards } }) => html`<a class="tile-to tile-pages" href="/admin/site"><span class="tile-name">Edit the pages</span> <span class="tile-words">See each page as visitors do, and press the pencil beside whatever you would like to change.</span><span class="tile-fan">${FANNED.map(key => html`<img src="${cards.small[key]}" width="${SMALL_CARD.width}" height="${SMALL_CARD.height}" alt="" decoding="async">`)}</span></a>`

// The first few things the site is waiting for, and the rest folded away.
const AT_ONCE = 4
const ring = html`<span class="todo"></span>`
const wanting = (m) => (m.to ? way({ ...m, shows: ring }) : html`
    <li class="entry entry-plain">${ring}<span class="entry-words"><span class="entry-name">${m.name}</span> <span class="entry-note">${m.words}</span></span></li>`)

const card = ({ id, title, does = null, body }) => html`<section class="desk-card" aria-labelledby="${id}">
    <div class="card-head"><h2 class="card-title" id="${id}">${title}</h2>${does}</div>
    ${body}
  </section>`

// Each fund, how far it has come, and the day that was true.
const bar = (share) => html`<svg class="share-bar" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="4" transform="scale(${(share / 100).toFixed(4)} 1)"/></svg>`
const fund = (p) => {
  const is = progressOf(p)
  return html`
    <li class="fund-line"><p class="fund-line-name">${p.name} <span class="fund-line-sum">${is ? html`<strong>${pounds(p.raised)}</strong>${p.unit ? `, at ${priceOf(p)}` : ` of ${priceOf(p)}`}` : priceOf(p)}</span></p>
      ${is && is.share !== null && bar(is.share)}<p class="fund-line-day">${is ? `True on ${dayAndMonth(p.raisedOn)}` : 'No total yet, so no bar is shown'}</p></li>`
}

// How often Donate was pressed, a column to a day. It is drawn from the
// numbers in the table under it, so nothing is said by the picture alone.
const WIDE = 10
const HIGH = 72
function column({ n, day }, i, most, today) {
  const high = n ? Math.max(5, Math.round((n / most) * (HIGH - 4))) : 0
  const x = i * (WIDE + 2)
  return html`<g class="day"><title>${day === today ? 'Today so far' : dayAndMonth(day)}: ${n}</title><rect class="day-all" x="${x - 1}" width="${WIDE + 2}" height="${HIGH}"/>${high > 0 && html`<path class="day-column" d="M${x} ${HIGH}v${3 - high}q0-3 3-3h${WIDE - 6}q3 0 3 3v${high - 3}z"/>`}</g>`
}
function giftsIn({ days, before }) {
  const all = days.reduce((sum, d) => sum + d.n, 0)
  const top = days.reduce((a, d) => (d.n > a.n ? d : a))
  const today = days.at(-1).day
  const wide = days.length * (WIDE + 2) - 2
  if (!all) return html`<p>${before ? 'Nobody has pressed it in the last four weeks.' : 'It has not been pressed yet, or not since this site began to count.'}</p>`
  return html`<p class="figure"><strong>${all.toLocaleString('en-GB')}</strong> in the last four weeks</p>
    <figure class="days" data-days>
      <svg viewBox="0 0 ${wide} ${HIGH + 1}" role="img" aria-label="A column for each day. The numbers are in the table under it."><path class="days-floor" d="M0 ${HIGH + 0.5}h${wide}"/>${days.map((d, i) => column(d, i, top.n, today))}</svg>
      <figcaption><span>${dayAndMonth(days[0].day)}</span> <strong data-day></strong> <span>Today</span></figcaption>
    </figure>
    <p class="fund-line-day">The most in a day was ${top.n}, ${top.day === today ? 'today' : `on ${dayAndMonth(top.day)}`}.${before > 0 && ` There were ${before.toLocaleString('en-GB')} in the four weeks before.`} JustGiving says how many went on to give.</p>
    <details class="earlier"><summary>Day by day</summary>
      <table class="found-table"><thead><tr><th scope="col">Day</th><th scope="col">Times</th></tr></thead><tbody>${days.filter(d => d.n).toReversed().map(d => html`
        <tr><td>${fullDay(d.day)}</td><td>${d.n}</td></tr>`)}
      </tbody></table>
    </details>`
}

//   standing   a few words on each thing (../../admin/standing.js)
//   funds      what is being raised for, and gifts, how often Donate was
//              pressed: both for owners
export function renderDesk(view, { missing, changes, standing, funds, gifts, owner, done = null }) {
  const { name } = view.who
  const more = missing.slice(AT_ONCE)
  const hello = `Good ${partOfDay(view.now)}`
  return screen(view, {
    title: name === FIRST_OWNER ? hello : `${hello}, ${name.split(' ')[0]}`,
    tab: 'Home',
    about: html`<p>Whatever you change here is on the site at once.</p>`,
    does: html`<a class="btn btn-gold" href="/admin/news/new">Add a news story</a>${owner ? html`<a class="btn btn-line" href="/admin/totals">Update a total</a>` : html`<a class="btn btn-line" href="/admin/events/new">Add an event</a>`}`,
    over: dusk(view, 'fields', { cls: 'hello-picture', alt: '' }),
    body: html`${doneBox(done)}
<div class="desk-two">
<div class="desk-most">
<section class="desk-part-of" aria-labelledby="look-after">
  <h2 class="desk-under" id="look-after">What would you like to change?</h2>
  ${toPages(view)}
  ${tiles(standing, owner)}
</section>
${missing.length > 0 && html`<section class="desk-part-of" aria-labelledby="missing">
  <h2 class="desk-under" id="missing">What the site is waiting for</h2>
  ${ways(missing.slice(0, AT_ONCE).map(wanting))}
  ${more.length > 0 && html`<details class="earlier"><summary>${more.length} more</summary>${ways(more.map(wanting))}</details>`}
</section>`}
${changes.length > 0 && card({ id: 'last', title: 'Changed last', does: owner && html`<a class="more" href="/admin/log">The whole log</a>`, body: changesIn(view, changes, 'log log-short') })}
</div>
<div class="desk-rest">
${owner && funds.length > 0 && card({ id: 'funds', title: 'Raising for now', does: html`<a class="more" href="/admin/totals">Update</a>`, body: html`<ul class="fund-lines">${funds.map(fund)}
    </ul>` })}
${owner && card({ id: 'gifts', title: 'Presses of the Donate button', body: giftsIn(gifts) })}
${card({ id: 'help', title: 'How to look after the site', body: html`<p>One page on everything here: adding a story, whose names may be shown, and what to do when someone asks for a photograph to come down.</p>
    <p><a class="btn btn-outline btn-small" href="/admin/guide">Read the guide</a></p>` })}
</div>
</div>`,
  })
}

export const renderLog = (view, { changes, before }) => screen(view, {
  title: 'The log',
  back: ['/admin', 'Home'],
  about: html`<p>Who changed what and when, for the last twelve months. It says which parts were changed, and not what they said.</p>`,
  body: html`${changes.length ? html`<div class="desk-card">${changesIn(view, changes)}</div>` : html`<p class="desk-empty">${before ? 'There is nothing earlier.' : 'Nothing has been changed yet.'}</p>`}
${changes.length === 50 && html`<p><a class="more" href="/admin/log?before=${changes.at(-1).id}">Earlier</a></p>`}`,
})

export const renderPlain = (view, { title, words, back }) => screen(view, { title, back, body: html`<div class="desk-card"><p>${words}</p></div>` })
