// What is said of something that has just been done, on its own screen and
// on the page of the site it was done from.
//
// It is said by the name that what was done has in the address (done). An
// address may be opened again later, so what it is about is looked at each
// time, and nothing is said that is no longer so.

import { html } from '../html.js'
import { hiddenWith, whyNot } from './lists.js'
import { withFrom } from './from.js'

const lower = (text) => text && text[0].toLowerCase() + text.slice(1)

//   state   why it is not on the site, if it is not
//   some    whether anything else in the list is not
const ABOUT_ONE = { added: () => true, saved: () => true, photo: row => row.photoId, photoOff: row => !row.photoId }
const DONE = {
  added: state => (state ? `Added. It is not on the site: ${state}.` : 'Added. It is on the site now.'),
  saved: state => (state ? `Saved. It is not on the site: ${state}.` : 'Saved. It is on the site now.'),
  deleted: () => 'Deleted. It is gone from the site and from here.',
  photo: state => (state ? `Its photograph is with it now. It is not on the site: ${state}.` : 'Its photograph is on the site now.'),
  photoOff: () => 'Its photograph has been taken off.',
  loaded: (state, some) => (state ? `The winners from the file are here. They are not on the site: ${state}.` : `The winners from the file are on the site now${some ? ', but for any marked below as hidden' : ''}.`),
}

// Of an entry of a list, or of the list.
//   rows    all of them, as they are now, and entry, the number of the one
//           it is about, if it is about one
//   media   whether there is anywhere to keep a photograph
//   from    the page it was done from, if it was done from one
export function saidOfEntry({ key, list }, { rows, entry, done, isOpen, now, media, from = null }) {
  const why = row => whyNot(list, row, { now, isOpen })
  const row = rows.find(r => r.id === entry)
  const about = Object.hasOwn(ABOUT_ONE, done) && ABOUT_ONE[done]
  if (about && entry && !row) return 'That has been deleted since, so it is not on the site.'
  if (!Object.hasOwn(DONE, done) || (about && !(row && about(row)))) return null
  const closed = hiddenWith(list, { isOpen })
  const told = DONE[done]((row && lower(why(row))) || (closed && `the page ${closed.label} is hidden`), rows.some(why))
  // Something new can have a photograph once it is there to be beside.
  return done === 'added' && list.photo && media ? html`${told} <a href="${withFrom(from, `/admin/${key}/${row.id}/photo`)}">Add a photograph to it</a>` : told
}

// Of the words of a part of a page (../texts.js).
//   changed   whether they are now other than those it began with
//   closed    the page it is on, if that is hidden
//   shown     whether that part of the page is on it as things are
export function saidOfWords(done, { changed, closed, shown }) {
  if (done === 'back') return changed ? null : 'It has the words it began with again.'
  if (done !== 'saved') return null
  return closed ? `Saved. The page ${closed.label} is hidden, so it is not on the site.` : shown ? 'Saved. It is on the site now.' : 'Saved. This part of the page is not shown at the moment.'
}

// Of the photograph for a place on a page.
//   photoId   which is there now, if one is
//   without   what there is where it would be
export function saidOfPlace(done, { photoId, without, closed }) {
  if (done === 'photo' && photoId) return closed ? `Saved. The page ${closed.label} is hidden, so it is not on the site.` : 'It is on the site now.'
  return done === 'photoOff' && !photoId ? `It has been taken off. ${without}` : null
}
