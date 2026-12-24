// Events and volunteering: the year ahead, and a form for anyone with an
// hour to give.

import { html } from '../html.js'
import { whenOf } from '../days.js'
import { pageByKey } from '../pages.js'
import { COLLEGE_PSA_PAGE } from '../site.js'
import { formBand } from './form.js'
import { document, titled } from './layout.js'
import { pageTop } from './parts.js'
import { picture } from './pictures.js'

const ROLES = [
  ['Saturday refreshments', 'A morning on the touchline once or twice a term.'],
  ['Sports Day', 'Stalls, refreshments and helping the day run smoothly.'],
  ['PSA events and the shop', 'Including uniform and sports equipment.'],
  ['Photography and stories', 'Capturing the termly update for this site and Instagram.'],
  ['Introductions', 'Opening doors to local businesses and sponsors.'],
]

function year({ content }) {
  if (!content.events.length) return ''
  // Where there is more to read about one: an address of its own, or the
  // page of this site that it is about.
  const more = (e) => {
    if (e.link) return html`<p><a class="more" href="${e.link}" rel="noopener">Find out more<span class="unseen"> about ${e.name}</span></a></p>`
    const to = e.leadsTo && content.to(e.leadsTo)
    return to && html`<p><a class="more" href="${to}">${pageByKey(e.leadsTo).label}</a></p>`
  }
  return html`<section class="band band-cream" aria-labelledby="year">
  <div class="wrap stack">
    <h2 class="rise" id="year">The year ahead</h2>
    <ul class="sheet year rise">${content.events.map(e => html`
      <li class="event">
        <p class="event-when">${whenOf(e)}</p>
        <div class="event-words">
          <h3 class="event-name">${e.name}</h3>
          <p class="muted">${e.words}</p>
          ${more(e)}
        </div>
        ${e.label && html`<p class="pill pill-cream event-label">${e.label}</p>`}
      </li>`)}
    </ul>
  </div>
</section>`
}

export function renderEvents(view) {
  return document({
    view,
    title: titled('Events and volunteering'),
    description: 'The PSA\'s year of events around sport at Wymondham College, and how an hour of your time can help.',
    body: html`${pageTop({
      over: 'Events and volunteering',
      title: 'Where the community comes together',
      words: html`<p class="soft hero-text">PSA events already bring families, staff and players together. Come along, lend a hand, and help us welcome new members and supporters at every one.</p>`,
      beside: picture(view, view.content.photoAt('events-top') || 'refreshments', { cls: 'top-picture', sizes: '(min-width: 900px) 480px, 100vw', now: true }),
    })}
${year(view)}
${formBand(view, {
      title: 'An hour makes a difference',
      words: html`<p class="soft">Pick what suits you. A member of the PSA committee will be in touch before the next event that needs help.</p>
      <ul class="dots dots-roomy">${ROLES.map(([name, words]) => html`
        <li><strong>${name}.</strong> ${words}</li>`)}
      </ul>`,
      without: html`<ul class="dots dots-roomy">${ROLES.map(([name, words]) => html`
        <li><strong>${name}.</strong> ${words}</li>`)}
      </ul>
      <p><a class="more more-gold" href="${COLLEGE_PSA_PAGE}">The PSA on the College website</a></p>`,
    })}`,
  })
}
