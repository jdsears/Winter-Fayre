// What a row of a list starts with, so that it can be known at a glance:
// its photograph, the site's own drawing of it, its day, somebody's first
// letters, or a small drawing of the kind of thing it is.

import { html } from '../../html.js'
import { shortDay } from '../../days.js'
import { sportIcon } from '../art.js'
import { pictureFor, picturesOf } from '../pictures.js'
import { events, news, paving, pound, speech, trophy } from './icons.js'

// A photograph as small as it is kept, with nothing said of it (says) if
// whatever stands beside it does that.
export const smallShot = (photo, cls = 'shot-small', says = '') => html`<span class="${cls}">${photo && html`<img src="/media/${photo.name}-${photo.widths[0]}.webp" width="${photo.width}" height="${photo.height}" alt="${says}" loading="lazy" decoding="async">`}</span>`

// And one of the site's own pictures, by the name of its file.
export function smallDrawing({ assets }, name) {
  const [file] = assets.pictures.get(name) || []
  return file ? html`<span class="shot-small"><img src="${file.src}" width="${file.width}" height="${file.height}" alt="" loading="lazy" decoding="async"></span>` : null
}

const drawn = (icon, cls = 'mark') => html`<span class="${cls}">${icon}</span>`
const wide = (icon) => drawn(icon, 'mark mark-wide')
export const letters = (name) => html`<span class="mark mark-letters" aria-hidden="true">${name.replace(/^the\s+/i, '').split(/\s+/).filter(n => /^[\p{L}\p{N}]/u.test(n)).slice(0, 2).map(n => [...n][0]).join('').toUpperCase()}</span>`
function day({ onDay }) {
  if (!onDay) return drawn(events)
  const [date, month] = shortDay(onDay).split(' ')
  return html`<span class="mark mark-day" aria-hidden="true"><span>${date}</span><span class="mark-month">${month}</span></span>`
}

// By the first part of each list's address.
const WITH = {
  news: (row, view) => smallDrawing(view, pictureFor(row)) || wide(news),
  events: day,
  quotes: () => wide(speech),
  awards: () => drawn(trophy),
  committee: row => letters(row.name),
  projects: (row, view) => smallDrawing(view, picturesOf(row)[0]) || wide(pound),
  supporters: row => letters(row.name),
  sports: row => (sportIcon(row.name, 26) ? drawn(sportIcon(row.name, 26), 'mark mark-sport') : letters(row.name)),
  alumni: row => letters(row.name),
  levels: () => drawn(paving),
}
//   photos   every photograph, by its number
export function markOf(view, key, row, photos) {
  const photo = row.photoId && photos.get(row.photoId)
  if (photo) return smallShot(photo, key === 'committee' ? 'shot-small shot-face' : 'shot-small')
  return WITH[key](row, view)
}
