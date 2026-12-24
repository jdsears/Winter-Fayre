// Every page of the site, a picture of each and a way in to change it,
// with a switch for owners to hide it or show it.

import { html } from '../../html.js'
import { screen, standing, tokenIn } from './frame.js'
import { pages as pagesIcon } from './icons.js'
import { SMALL_CARD } from '../cards.js'

const shows = ({ assets: { cards } }, { key }) => (cards.small[key] ? html`<img src="${cards.small[key]}" width="${SMALL_CARD.width}" height="${SMALL_CARD.height}" alt="" loading="lazy" decoding="async">` : pagesIcon)
const swap = (view, p) => html`<form method="post" action="/admin/pages">${tokenIn(view)}<input type="hidden" name="page" value="${p.key}"><button class="btn btn-outline btn-small" name="do" value="${p.shown ? 'hide' : 'show'}">${p.shown ? 'Hide' : 'Show'}<span class="unseen"> ${p.label}</span></button></form>`

const open = (view, p) => {
  const inside = html`<span class="page-shows">${shows(view, p)}</span><span class="page-name">${p.label}</span>`
  return p.written ? html`<a class="page-to" href="/admin/site/${p.key}">${inside}</a>` : html`<span class="page-to">${inside}</span>`
}

export function renderSite(view, { groups, done }) {
  const owner = view.who.role === 'owner'
  return screen(view, {
    title: 'Pages',
    back: ['/admin', 'Home'],
    about: html`<p>Open a page to see it as visitors do, with a pencil beside whatever you can change.${owner && ' A hidden page leaves the menu, and every link to it goes too.'}</p>`,
    body: groups.map(([name, pages]) => html`<section class="desk-list" aria-label="${name}">
  <h2 class="desk-under">${name}</h2>
  <ul class="page-cards">${pages.map(p => html`
    <li class="page-card" id="p-${p.key}" tabindex="-1">
      ${open(view, p)}
      <div class="page-stands">${standing(!p.written ? 'Not written yet' : p.shown ? null : 'Hidden', true, p.always ? 'Always on show' : 'On show')}${owner && p.written && !p.always && swap(view, p)}</div>
      ${done?.key === p.key && html`<p class="entry-done" role="status">${done.words}</p>`}
    </li>`)}
  </ul>
</section>
`),
  })
}
