// The admin's menu. It is down the side of a computer and stays there. On
// a phone it fills the screen when Menu is pressed, and the few things
// that are wanted most are along the foot of every screen.
//
// Menu is a link to where the menu is in the page, and the stylesheet
// shows it to whoever has followed one there, so it works with no script.

import { html } from '../../html.js'
import { LISTS, OWNERS_ONLY } from '../../admin/lists.js'
import { chevron, cross, home, pages, news, events, photo, trophy, speech, group, pound, paving, sliders, book, eye, lines } from './icons.js'

const list = (key) => [key, LISTS.get(key).name]
// What there is, in the order it is looked for: the first part of its
// address, what it is called and its drawing. Several of a kind are
// folded away under a name of their own.
const MENU = [
  ['', 'Home', home],
  ['site', 'Pages', pages],
  [...list('news'), news],
  [...list('events'), events],
  ['photos', 'Photographs', photo],
  { name: 'People and awards', icon: trophy, of: [[...list('awards'), trophy], [...list('quotes'), speech], [...list('committee'), group], list('sports'), list('alumni')] },
  { name: 'Money and projects', icon: pound, of: [['totals', 'Totals'], list('projects'), list('supporters')] },
  { name: 'Pave the Pavilion', icon: paving, of: [['slabs', 'The terrace'], list('levels')] },
  { name: 'Settings', icon: sliders, of: [['words', 'Words and key figures'], ['people', 'People'], ['log', 'The log']] },
  ['guide', 'The guide', book],
]
// Along the foot of a phone, where there is room for a short word each.
const TABS = [['', 'Home', home], ['site', 'Pages', pages], ['news', 'News', news], ['photos', 'Photos', photo]]

// Some addresses are part of something with another name.
const PART_OF = { places: 'photos' }
const firstOf = (at) => { const [, first = ''] = at.split('/'); return PART_OF[first] || first }
const current = (at, key) => firstOf(at) === key && html` aria-current="${at === `/${key}` ? 'page' : 'true'}"`

const link = (at, [key, name, icon], cls) => html`<li><a class="${cls}" href="/admin${key && `/${key}`}"${current(at, key)}>${icon}<span>${name}</span></a></li>`

// at   the address of the screen, after /admin
export function menu(view, { at, who, token }) {
  const owner = who.role === 'owner'
  const mine = MENU.flatMap((m) => {
    if (Array.isArray(m)) return [m]
    if (owner) return [m]
    return m.of.filter(([key]) => !OWNERS_ONLY.has(key))
  })
  return html`<nav class="desk-side" id="menu" aria-label="Menu" tabindex="-1" data-side>
  <div class="side-top">
    <a class="desk-home" href="/admin"><img class="desk-shield" src="${view.assets.brand.shield.src}" width="44" height="44" alt=""><span class="desk-name">The PSA sport website <span class="desk-part">Admin</span></span></a>
    <a class="side-close" href="#words" data-side-close>${cross}<span class="unseen">Close the menu</span></a>
  </div>
  <ul class="side-list">${mine.map(m => (Array.isArray(m) ? link(at, m, 'side-to') : html`
    <li><details class="side-group"${m.of.some(([key]) => key === firstOf(at)) && html` open`}><summary class="side-to">${m.icon}<span>${m.name}</span>${chevron}</summary>
      <ul>${m.of.map(([key, name]) => link(at, [key, name], 'side-in'))}</ul></details></li>`))}
  </ul>
  <div class="side-foot">
    <a class="side-to side-site" href="/">${eye}<span>See the site</span></a>
    <p class="side-who">${initials(who.name)}<span>${who.name}<span class="side-role">${owner ? 'Owner' : 'Editor'}</span></span></p>
    <div class="side-does"><a class="side-small" href="/admin/password"${current(at, 'password')}>Password</a><form method="post" action="/admin/sign-out">${token}<button class="side-small" type="submit">Sign out</button></form></div>
  </div>
</nav>`
}

export const tabs = (at) => html`<nav class="desk-tabs" aria-label="Wanted most" data-behind>
  <ul>${TABS.map(t => link(at, t, 'tab'))}<li><a class="tab" href="#menu" data-side-open>${lines}<span>Menu</span></a></li></ul>
</nav>`

// The first letters of someone's names, for a small round badge.
export const initials = (name) => html`<span class="initials" aria-hidden="true">${name.split(/\s+/).filter(Boolean).map(n => [...n][0]).filter((_, i, all) => i === 0 || i === all.length - 1).join('').toUpperCase()}</span>`
