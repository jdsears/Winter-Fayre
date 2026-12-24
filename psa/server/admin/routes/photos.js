// The screens of the photographs (../photographs.js).
//
//   /admin/photos                    every one, and the places on the pages
//   /admin/photos/new                adding one
//   /admin/photos/12                 one: what it shows, where it is, its film
//   /admin/photos/12/film, /delete
//   /admin/places/<place>            the photograph for a place on a page
//   /admin/<list>/12/photo           and for an entry of a list
//   .../new, .../look, .../off

import { idOf } from '../index.js'
import { withFrom } from '../from.js'
import { saidOfPlace } from '../said.js'
import { PLACES } from '../../places.js'
import { pageByKey } from '../../pages.js'
import { readAll, showAll } from '../fields.js'
import { asItWouldBe } from '../looking.js'
import { note } from '../log.js'
import { newNamesIn } from '../names.js'
import { supposing } from '../entries.js'
import { addFilm, addPhoto, deletePhoto, everyPhoto, everyPlace, findSpot, onePhoto, whereUsed } from '../photographs.js'
import { MOST_PHOTO_BYTES, Unusable } from '../../media/photo.js'
import { MOST_FILM_BYTES } from '../../media/film.js'
import { SHAPES } from '../../places.js'
import { Away } from '../../media/bucket.js'
import { carried } from '../../render/admin/boxes.js'
import { renderChoose, renderDeletePhoto, renderFilm, renderLibrary, renderPhoto, renderPut, renderUpload } from '../../render/admin/photos.js'
import { STALE, THEIRS } from './lists.js'

const WORDS = { id: 'words', kind: 'words', label: 'What it shows', help: 'For anyone who cannot see it. Such as: Two hockey teams shake hands on the AstroTurf. Name a pupil by their first name and initial only, or not at all.', most: 300, ask: 'Please say what it shows.' }
// Whether that seems to have somebody's whole name in it.
const naming = newNamesIn('words')
const AGREED = { id: 'agreed', kind: 'tick', label: "The College's photo consent covers everyone shown" }
// Which part of it is to stay in, where its place is another shape. Only
// two of its edges are ever cut off, so those are what is asked about. If
// it is the shape of its place already there is nothing to ask.
const PARTS = { across: [['left', 'Left'], ['middle', 'Middle'], ['right', 'Right']], down: [['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Foot']] }
function cutsOf({ width, height, focus }, shape) {
  const over = width / height / SHAPES[shape]
  if (over > 0.98 && over < 1.02) return []
  const options = PARTS[over > 1 ? 'across' : 'down'].map(([value, label]) => ({ value, label }))
  return [{ id: 'focus', kind: 'choice', spelled: true, label: `Its ${over > 1 ? 'sides are' : 'top and foot are'} cut off here. Which part must stay in?`, options, starts: options.some(o => o.value === focus) ? focus : 'middle' }]
}
const NOT_AGREED = 'Please tick the box to say that the consent covers everyone shown. Without it a photograph cannot be used.'

export function photoRoutes(router, desk) {
  const { db, now, media } = desk
  const libraryBack = ['/admin/photos', 'Photographs']

  // What each is beside, as whoever is asking may know it.
  const usedBy = (req) => whereUsed(db, { owner: req.who.role === 'owner' })

  // Nothing can be added before there is somewhere to keep it.
  const nowhere = (req, res) => desk.say(req, res, 503, { title: 'There is nowhere to keep them yet', words: 'Photographs can be added once an owner has set up the storage for them in Railway.', back: ['/admin', 'Home'] })

  // Reads a form with a file in it, and does something with the file. If
  // that will not do, the form comes back with what to do about it. The
  // file has to be chosen again: a browser will not do that by itself.
  async function take(req, res, { most, ask, large, again, work }) {
    const sent = await desk.upload(req, res, { most })
    if (!sent) return
    const { file, tooLarge } = sent
    const { typed, errors } = readAll(ask, req.body)
    const back = (said, status = 422, more = {}) => again({ typed, errors: { ...errors, ...more }, said }, status)
    if (!desk.ours(req)) return back('That page had been open since before you signed in, so nothing has been added. Please choose the file once more.', 403)
    if (tooLarge) return back(null, 422, { file: large })
    if (!file?.bytes.length) return back(null, 422, { file: 'Please choose it here.' })
    if (!typed.agreed) return back(null, 422, { agreed: NOT_AGREED, file: 'Please choose it once more.' })
    if (Object.keys(errors).length) return back(null, 422, { file: 'Please choose it once more.' })
    try {
      return await work(file.bytes, typed)
    } catch (err) {
      if (err instanceof Unusable) return back(null, 422, { file: err.message })
      if (err instanceof Away) return back('It could not be kept just now, because the storage did not answer, so nothing has been added. Please try again in a minute.', 503)
      throw err
    }
  }
  const takePhoto = (req, res, again, then) => (media.on ? take(req, res, {
    most: MOST_PHOTO_BYTES, ask: [WORDS, AGREED], again,
    large: 'That is more than 15 MB. Please save a smaller copy of it, about 4,000 pixels across, and choose that.',
    work: async (bytes, { words }) => then(await addPhoto(desk, { bytes, words, who: req.who }), words),
  }) : nowhere(req, res))
  const empty = { typed: { words: '', agreed: false }, errors: {} }

  // What there is to say of the photograph for a place on a page, for the
  // screen of them all and for the page itself (site.js).
  desk.saidOf.places = async (req, done, key) => {
    const spot = await findSpot(db, { place: key })
    if (!spot) return null
    const { page } = PLACES[key]
    return saidOfPlace(done, { photoId: spot.photoId, without: spot.without, closed: (await desk.content.get()).isOpen(page) ? null : pageByKey(page) })
  }

  router.get('/photos', async (req, res) => {
    const [photos, places, used] = await Promise.all([everyPhoto(db), everyPlace(db), usedBy(req)])
    const place = places.find(p => p.key === req.query.entry)
    const put = place && await desk.saidOf.places(req, req.query.done, place.key)
    const said = { deleted: 'Deleted. It is gone from the site, and its files are gone too.', going: 'Deleted. It is gone from the site. The storage did not answer, so its files will be deleted from there as soon as it does.' }[req.query.done]
    await desk.show(req, res, renderLibrary(desk.view(req), { photos, places, used, said: said || null, put: put ? { key: place.key, words: put } : null, keeps: media.on }))
  })

  const upload = (req, res, form, status) => desk.show(req, res, renderUpload(desk.view(req), { form, ask: [WORDS, AGREED], action: '/admin/photos/new', back: libraryBack }), status)
  router.get('/photos/new', (req, res) => (media.on ? upload(req, res, empty) : nowhere(req, res)))
  router.post('/photos/new', (req, res) => takePhoto(req, res, (form, status) => upload(req, res, form, status), (id, words) => desk.go(res, `/admin/photos/${id}?done=${naming({ words }).words ? 'asked' : 'added'}#said`)))

  // One of them. One that has just been added may have somebody's whole
  // name in its words. That is asked about here, where it can be put right,
  // and not before: a browser would want the file chosen all over again.
  async function show(req, res, photo, { form = null, said = null, status = 200 } = {}) {
    const used = (await usedBy(req)).get(photo.id) || []
    const added = [used.length ? 'It is here now.' : 'It is here now, and is not on the site until it is put somewhere.', naming(photo).words].filter(Boolean).join(' ')
    const done = { added, asked: added, saved: 'Saved.', film: photo.film && 'The film is with it now.', filmOff: !photo.film && 'The film has been deleted.' }[req.query.done]
    await desk.show(req, res, renderPhoto(desk.view(req), {
      photo, said, done, words: WORDS, used, places: await everyPlace(db),
      form: form || { typed: showAll([WORDS], photo), errors: {}, seen: photo.seen },
    }), status)
  }
  const withPhoto = (work) => async (req, res, next) => {
    const id = idOf(req.params.id)
    if (!id) return next()
    const photo = await onePhoto(db, id)
    return photo ? work(req, res, photo) : desk.gone(req, res, libraryBack)
  }
  router.get('/photos/:id', withPhoto(show))
  router.post('/photos/:id', withPhoto(async (req, res, photo) => {
    const { typed, values, errors } = readAll([WORDS], req.body)
    const form = { typed, errors, seen: String(req.body.seen || '') }
    if (!desk.ours(req)) return show(req, res, photo, { form, said: STALE, status: 403 })
    if (Object.keys(errors).length) return show(req, res, photo, { form, status: 422 })
    if (!req.body.sure) form.cautions = naming(values, photo)
    if (form.cautions?.words) return show(req, res, photo, { form, status: 422 })
    const kept = values.words === photo.words || await desk.change(async (q) => {
      const row = await q.one('update photographs set words = $2, changed_at = now() where id = $1 and changed_at::text = $3 returning id', [photo.id, values.words, form.seen])
      if (row) await note(q, req.who, 'changed what is said of a photograph')
      return row
    })
    if (!kept) return show(req, res, photo, { form: { ...form, seen: photo.seen }, said: THEIRS, status: 409 })
    return desk.go(res, `/admin/photos/${photo.id}?done=saved#said`)
  }))

  router.get('/photos/:id/delete', withPhoto(async (req, res, photo) => desk.show(req, res, renderDeletePhoto(desk.view(req), { photo, used: (await usedBy(req)).get(photo.id) || [] }))))
  router.post('/photos/:id/delete', desk.button(withPhoto(async (req, res, photo) => {
    const was = await deletePhoto(desk, { id: photo.id, who: req.who })
    return desk.go(res, `/admin/photos?done=${!was || was.gone ? 'deleted' : 'going'}#said`)
  })))

  const film = (req, res, photo, form = { typed: { agreed: false }, errors: {} }, status = 200) => desk.show(req, res, renderFilm(desk.view(req), { photo, form, agreed: AGREED }), status)
  router.get('/photos/:id/film', withPhoto((req, res, photo) => (media.on ? film(req, res, photo) : nowhere(req, res))))
  router.post('/photos/:id/film', withPhoto((req, res, photo) => (media.on ? take(req, res, {
    most: MOST_FILM_BYTES, ask: [AGREED], large: 'That is more than 60 MB. Please save a smaller copy of it, and choose that.',
    again: (form, status) => film(req, res, photo, form, status),
    work: async (bytes) => { await addFilm(desk, { id: photo.id, bytes, who: req.who }); return desk.go(res, `/admin/photos/${photo.id}?done=film#said`) },
  }) : nowhere(req, res))))
  router.post('/photos/:id/film/off', desk.button(withPhoto(async (req, res, photo) => {
    await deletePhoto(desk, { id: photo.id, who: req.who, filmOnly: true })
    return desk.go(res, `/admin/photos/${photo.id}?done=filmOff#said`)
  })))

  // The photograph for something: which one, how it would look, and off.
  function spotRoutes(base, where) {
    const withSpot = (work) => async (req, res, next) => {
      const spot = await findSpot(db, where(req))
      if (!spot) return next()
      return work(req, res, spot)
    }
    // With one chosen, it is asked whether to put it there. Without, there
    // is adding one, or choosing from those that are here.
    const choose = async (req, res, spot, form = empty, status = 200) => desk.show(req, res, renderChoose(desk.view(req), { spot, photos: await everyPhoto(db), form, ask: [WORDS, AGREED], keeps: media.on, cuts: photo => cutsOf(photo, spot.shape).length > 0 }), status)
    const put = (req, res, spot, photo, { typed, errors = {}, said = null, status = 200 }) => desk.show(req, res, renderPut(desk.view(req), { spot, photo, naming: naming(photo).words, asks: cutsOf(photo, spot.shape), form: { typed, errors, seen: spot.photoId || '' }, said }), status)

    router.get(base, withSpot(async (req, res, spot) => {
      const photo = idOf(req.query.photo) && await onePhoto(db, idOf(req.query.photo))
      return photo ? put(req, res, spot, photo, { typed: showAll(cutsOf(photo, spot.shape)) }) : choose(req, res, spot)
    }))
    router.post(`${base}/new`, withSpot((req, res, spot) => takePhoto(req, res, (form, status) => choose(req, res, spot, form, status), id => desk.go(res, withFrom(desk.view(req).from, `${spot.at}?photo=${id}`)))))

    async function save(req, res, spot, looking) {
      const photo = idOf(req.body.photo) && await onePhoto(db, idOf(req.body.photo))
      if (!photo) return desk.gone(req, res, [spot.at, spot.name])
      const asks = cutsOf(photo, spot.shape)
      const { typed, values, errors } = readAll(asks, req.body)
      const again = (said, status) => put(req, res, spot, photo, { typed, errors, said, status })
      if (!desk.ours(req)) return again(STALE, 403)
      if (req.body.do === 'edit') return again(null, 200)
      if (Object.keys(errors).length) return again(null, 422)
      if (String(req.body.seen || '') !== String(spot.photoId || '') && spot.photoId !== photo.id) return again('Someone else has put a different photograph there while you had this open. If you save yours now, it takes the place of theirs.', 409)
      const work = async (q) => {
        if (values.focus) await q.rows('update photographs set focus = $2, changed_at = now() where id = $1 and focus <> $2', [photo.id, values.focus])
        await spot.put(q, photo.id)
      }
      if (looking) {
        const site = await supposing(db, async (q) => { await work(q); await spot.reveal(q, now()); return desk.content.readWith(q) })
        return desk.show(req, res, asItWouldBe(desk.view(req), {
          site, page: spot.page(site), action: spot.at, seen: spot.photoId || '', quiet: spot.quiet(now()), live: Boolean(req.body.live),
          fields: carried([{ id: 'photo' }, ...asks], { photo: photo.id, ...typed }),
        }))
      }
      await desk.change(async (q) => {
        await work(q)
        if (spot.photoId !== photo.id) await note(q, req.who, spot.logged.on, { owners: spot.owners })
      })
      return desk.finish(req, res, spot.finished('photo'))
    }
    router.post(base, withSpot((req, res, spot) => save(req, res, spot, false)))
    router.post(`${base}/look`, withSpot((req, res, spot) => save(req, res, spot, true)))
    router.post(`${base}/off`, desk.button(withSpot(async (req, res, spot) => {
      await desk.change(async (q) => {
        await spot.put(q, null)
        if (spot.photoId) await note(q, req.who, spot.logged.off, { owners: spot.owners })
      })
      return desk.finish(req, res, spot.finished('photoOff'))
    })))
  }
  spotRoutes('/places/:place', req => ({ place: req.params.place }))
  spotRoutes('/:list/:id/photo', req => ({ ...req.list, id: idOf(req.params.id) }))
}
