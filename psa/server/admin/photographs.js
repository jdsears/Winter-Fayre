// The photographs in the admin: adding one, what each is beside, putting
// one somewhere and taking it off again, and deleting it for good.
//
// A spot is anything that can have a photograph: an entry of a list that
// says so (lists.js), or a place on a page (../places.js). Both are used
// in the same way, so what is asked and shown is written once. What is to
// be said and where to go once that is done is in finished (index.js).

import { photosIn } from '../content.js'
import { PHOTO, fileOf, newName } from '../media/index.js'
import { readPhoto } from '../media/photo.js'
import { readFilm } from '../media/film.js'
import { PLACES } from '../places.js'
import { all, calls, one } from './entries.js'
import { LISTS } from './lists.js'
import { note } from './log.js'

const READ = `${PHOTO}, changed_at::text as seen, agreed_by as "agreedBy", agreed_at as "agreedAt", film_agreed_by as "filmAgreedBy", film_agreed_at as "filmAgreedAt"`
export const everyPhoto = (db) => db.rows(`select ${READ} from photographs order by id desc`)
export const onePhoto = (db, id) => db.one(`select ${READ} from photographs where id = $1`, [id])

// An entry of a list, as somewhere for a photograph.
export const entrySpot = (key, list, row) => ({
  at: `/admin/${key}/${row.id}/photo`,
  name: list.title(row),
  help: list.photo.help,
  shape: list.photo.shape,
  photoId: row.photoId,
  back: [`/admin/${key}/${row.id}`, list.title(row)],
  finished: did => ({ at: key, done: did, entry: row.id, marks: [`edit-photo-${key}-${row.id}`, `edit-${key}-${row.id}`, `edit-${key}`], otherwise: `/admin/${key}?done=${did}&entry=${row.id}#e${row.id}` }),
  logged: { on: `put a photograph beside ${calls(list, row)} in ${list.name}`, off: `took the photograph off ${calls(list, row)} in ${list.name}` },
  owners: Boolean(list.owners),
  put: (q, id) => q.rows(`update ${list.table} set photograph_id = $2 where id = $1`, [row.id, id]),
  // For looking at it first: the entry as it is when it shows.
  reveal: (q, now) => q.rows(list.table === 'stories' ? 'update stories set published_at = $2 where id = $1 and (published_at is null or published_at > $2)' : `update ${list.table} set published = true where id = $1`, list.table === 'stories' ? [row.id, new Date(now)] : [row.id]),
  quiet: now => Boolean(list.state(row, now)),
  // Until it is saved the row is as it was, which is all a page asks of it.
  page: site => (typeof list.page === 'function' ? list.page(row, site) : list.page),
  part: (typeof list.at === 'function' ? list.at(row) : list.at) || null,
})

// And a place on a page.
export const placeSpot = (key, photoId) => ({
  at: `/admin/places/${key}`,
  name: PLACES[key].label,
  help: PLACES[key].help,
  without: PLACES[key].without,
  own: PLACES[key].own,
  shape: PLACES[key].shape,
  photoId,
  back: ['/admin/photos', 'Photographs'],
  finished: did => ({ at: 'places', done: did, entry: key, marks: [`edit-places-${key}`], otherwise: `/admin/photos?done=${did}&entry=${key}#p-${key}` }),
  logged: { on: `put a photograph on a page: ${PLACES[key].label}`, off: `took the photograph off a page: ${PLACES[key].label}` },
  owners: false,
  put: (q, id) => (id ? q.rows('insert into places (key, photograph_id) values ($1, $2) on conflict (key) do update set photograph_id = $2, changed_at = now()', [key, id]) : q.rows('delete from places where key = $1', [key])),
  reveal: () => {},
  quiet: () => false,
  page: () => PLACES[key].page,
  part: PLACES[key].at,
})
export const everyPlace = async (db) => { const has = new Map((await db.rows('select key, photograph_id as id from places')).map(p => [p.key, p.id])); return Object.keys(PLACES).map(key => ({ key, ...placeSpot(key, has.get(key) || null) })) }

// The spot in an address, as it stands, or null.
export async function findSpot(db, { key, list, id, place }) {
  if (place) return Object.hasOwn(PLACES, place) ? placeSpot(place, (await db.one('select photograph_id as id from places where key = $1', [place]))?.id || null) : null
  const row = list?.photo && id && await one(db, list, id)
  return row ? entrySpot(key, list, row) : null
}

// What each photograph is beside: a map from its number to
// [{ name, to }], leading to where it can be changed. An editor is not
// led to what is an owner's, nor told what it is called before it is on
// the site.
export async function whereUsed(db, { owner }) {
  const used = new Map()
  const add = (id, spot) => used.set(id, [...(used.get(id) || []), spot])
  for (const [key, list] of LISTS) {
    if (!list.photo) continue
    for (const row of await all(db, list)) {
      const theirs = list.owners && !owner
      if (row.photoId) add(row.photoId, { name: theirs && !row.published ? 'Something that only an owner can see yet' : list.title(row), to: theirs ? null : `/admin/${key}/${row.id}/photo` })
      for (const id of photosIn(row.body || '')) add(id, { name: `${list.title(row)}, between its paragraphs`, to: `/admin/${key}/${row.id}` })
    }
  }
  for (const spot of await everyPlace(db)) if (spot.photoId) add(spot.photoId, { name: spot.name, to: spot.at })
  return used
}

// Adds one, and gives its number. The files are in the bucket before
// anything says that they are.
export async function addPhoto({ media, change }, { bytes, words, who }) {
  const photo = await readPhoto(bytes)
  const name = newName()
  const files = photo.files.map(f => ({ name: fileOf({ name }, f.width), bytes: f.bytes, type: 'image/webp' }))
  await media.bringIn(files)
  return change(async (q) => {
    const { id } = await q.one('insert into photographs (name, words, width, height, widths, focus, agreed_by) values ($1, $2, $3, $4, $5, $6, $7) returning id', [name, words, photo.width, photo.height, photo.files.map(f => f.width), photo.focus, who.name])
    await media.claim(q, files.map(f => f.name))
    await note(q, who, 'added a photograph, and said that the consent covers everyone in it')
    return id
  })
}

// Adds a film to a photograph, which is its still, in place of any it had.
export async function addFilm({ media, change }, { id, bytes, who }) {
  const film = readFilm(bytes)
  const name = newName()
  await media.bringIn([{ name: `${name}.mp4`, bytes: film.bytes, type: 'video/mp4' }])
  const was = await change(async (q) => {
    const photo = await q.one(`select ${PHOTO} from photographs where id = $1 for update`, [id])
    if (!photo) return null
    if (photo.film) await media.letGo(q, photo, { filmOnly: true })
    await q.rows('update photographs set film = $2, film_seconds = $3, film_agreed_by = $4, film_agreed_at = now(), changed_at = now() where id = $1', [id, name, film.seconds, who.name])
    await media.claim(q, [`${name}.mp4`])
    await note(q, who, 'added a film, and said that the consent covers everyone in it')
    return photo
  })
  if (was?.film) await media.clear()
  return Boolean(was)
}

// Deletes a photograph, or its film alone. It is off every page as soon
// as this is done. Says whether its files are gone from the bucket too,
// or are still to go.
export async function deletePhoto({ media, change }, { id, who, filmOnly = false }) {
  const was = await change(async (q) => {
    const photo = await q.one(`select ${PHOTO} from photographs where id = $1 for update`, [id])
    if (!photo || (filmOnly && !photo.film)) return null
    if (filmOnly) await q.rows('update photographs set film = null, film_seconds = null, film_agreed_by = null, film_agreed_at = null, changed_at = now() where id = $1', [id])
    else await q.rows('delete from photographs where id = $1', [id])
    await media.letGo(q, photo, { filmOnly })
    await note(q, who, filmOnly ? 'deleted a film' : 'deleted a photograph')
    return photo
  })
  return was && { gone: await media.clear() }
}
