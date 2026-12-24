// The pencils on a page that is being edited (../../admin/editing.js).
//
// Each leads to the form for what it is beside, and that form leads back
// to it: so each has a mark of its own, once on a page, and says in its
// address which page it is on. An editor is shown none that is an owner's.
//
// A page asks for them only while there are some (view.edit), as in
//   ${view.edit?.row(view.edit.words('sport'), view.edit.add('projects'))}
// so on a visitor's page nothing is drawn, and nothing is worked out.

import { html } from '../../html.js'
import { PARTS } from '../../texts.js'
import { LISTS, OWNERS_ONLY } from '../../admin/lists.js'
import { withFrom } from '../../admin/from.js'
import { aOr } from './lists.js'
import { lines, pencil, photo, plus } from './icons.js'

export function pencilsFor({ owner, photos, from }) {
  const marks = new Set()
  const marked = (mark) => { const first = !marks.has(mark); marks.add(mark); return first && html` id="${mark}"` }
  const may = (address) => owner || !OWNERS_ONLY.has(address.split('/')[0])
  const to = (address) => withFrom(from, `/admin/${address}`)

  // One with words on it, and a round one for the corner of a card. What
  // it is about is said to whoever cannot see what it is beside.
  const pill = (mark, address, icon, words, about = null) => may(address) && html`<a class="pencil" href="${to(address)}"${marked(mark)} data-pencil>${icon}<span>${words}${about && html`<span class="unseen">: ${about}</span>`}</span></a>`
  const round = (mark, address, about) => may(address) && html`<a class="pencil pencil-on" href="${to(address)}"${marked(mark)} data-pencil>${pencil}<span class="unseen">Change ${about}</span></a>`

  const pencils = {
    // Whether a mark is on the page, and how many there are.
    has: mark => marks.has(mark),
    get many() { return marks.size },

    // Those of a part of the page, along the top of it.
    row(...some) {
      const there = some.filter(Boolean)
      return there.length > 0 && html`<p class="pencils">${there}</p>`
    },
    // The words of a part of the page, in a row, or on a card of its own.
    words: part => pill(`edit-words-${part}`, `words/${part}`, pencil, PARTS[part].pencil || 'Words', PARTS[part].label),
    part: part => round(`edit-words-${part}`, `words/${part}`, PARTS[part].label),
    // An entry of a list, on its card. Another, and all of them.
    entry: (key, row) => round(`edit-${key}-${row.id}`, `${key}/${row.id}`, LISTS.get(key).title(row)),
    add: key => pill(`edit-${key}`, `${key}/new`, plus, `Add ${aOr(LISTS.get(key).one)}`),
    all: key => pill(`edit-all-${key}`, key, lines, 'The whole list', LISTS.get(key).name),
    // The photograph in a place, and the one beside an entry.
    photo: place => photos && pill(`edit-places-${place}`, `places/${place}`, photo, 'Photograph'),
    photoOf: (key, row) => photos && pill(`edit-photo-${key}-${row.id}`, `${key}/${row.id}/photo`, photo, 'Photograph'),
    // A story, on its own page.
    story: row => pill(`edit-news-${row.id}`, `news/${row.id}`, pencil, 'Change this story'),
    // Any other screen.
    way: (address, words) => pill(`edit-${address.replaceAll('/', '-')}`, address, pencil, words),
    // Where a part of the page would be, if there were anything in it.
    none: key => may(key) && html`<section class="band band-none" aria-label="${LISTS.get(key).name}">
  <div class="wrap"><p><strong>${LISTS.get(key).name}.</strong> There is nothing to show here yet, so visitors do not see this part of the page.</p>${pencils.row(pencils.add(key), pencils.all(key))}</div>
</section>`,
  }
  return pencils
}
