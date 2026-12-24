// The screens of every list (../lists.js): the list, its order, an entry,
// how it would look, and deleting it.
//
//   /admin/<list>
//   /admin/<list>/new, /admin/<list>/12    and what is sent from them
//   .../look                               the site's own page, as it would be
//   /admin/<list>/12/delete
//   /admin/<list>/order, /admin/<list>/move

import { LISTS, hiddenWith, whyNot } from '../lists.js'
import { all, one, calls, fieldsOf, move, remove, save, supposing, CHANGED, GONE } from '../entries.js'
import { readAll, showAll } from '../fields.js'
import { idOf } from '../index.js'
import { asItWouldBe } from '../looking.js'
import { everyPhoto, onePhoto } from '../photographs.js'
import { html } from '../../html.js'
import { renderList, renderOrder, renderEntry, renderDelete } from '../../render/admin/lists.js'
import { carried } from '../../render/admin/boxes.js'

export const STALE = 'This has not been saved yet, because the page had been open since before you signed in. Nothing you typed is lost: please press Save once more.'
export const THEIRS = 'Someone else has changed this while you had it open, so yours has not been saved. It is still below. If you save it now, it takes the place of theirs.'

// What is said of something just done, by the name it has in the address.
// An address may be opened again later, so what it is about is looked at
// each time, and nothing is said that is no longer so.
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

// A list in the parts it is shown in.
export async function partsOf(db, list, rows) {
  if (!list.group) return [{ name: null, rows }]
  const sports = rows.some(r => 'sport' in r) ? await db.rows('select name from sports order by position, id') : []
  const names = typeof list.groups === 'function' ? list.groups({ rows, sports }) : list.groups
  return names.map(name => ({ name, rows: rows.filter(r => list.group(r) === name) }))
}

export function listRoutes(router, desk) {
  const { db, now } = desk
  const photoOf = row => (row?.photoId ? onePhoto(db, row.photoId) : null)
  // How an entry stands, for the foot of its form: what keeps it off the
  // site, or nothing if it is on it, or null for one that is new.
  const standsAs = async (list, row) => {
    if (!row) return null
    const { isOpen } = await desk.content.get()
    return whyNot(list, row, { now: now(), isOpen }) || (hiddenWith(list, { isOpen }) ? 'Its page is hidden' : '')
  }

  // The list in the address, if there is one. Whether it is for owners has
  // been seen to already (../index.js).
  router.param('list', (req, res, next, key) => {
    const list = LISTS.get(key)
    if (!list) return next('route')
    req.list = { key, list }
    next()
  })

  router.get('/:list', async (req, res) => {
    const { key, list } = req.list
    const rows = await all(db, list)
    const entry = idOf(req.query.entry)
    const row = rows.find(r => r.id === entry)
    const { isOpen } = await desk.content.get()
    const why = r => whyNot(list, r, { now: now(), isOpen })
    const closed = hiddenWith(list, { isOpen })
    const done = String(req.query.done || '')
    const about = Object.hasOwn(ABOUT_ONE, done) && ABOUT_ONE[done]
    const told = about && entry && !row ? 'That has been deleted since, so it is not on the site.'
      : Object.hasOwn(DONE, done) && (!about || (row && about(row))) ? DONE[done]((row && lower(why(row))) || (closed && `the page ${closed.label} is hidden`), rows.some(why)) : null
    // Something new can have a photograph once it is there to be beside.
    const said = done === 'added' && row && list.photo && desk.media.on ? html`${told} <a href="/admin/${key}/${row.id}/photo">Add a photograph to it</a>` : told
    await desk.show(req, res, renderList(desk.view(req), { key, list, parts: await partsOf(db, list, rows), photos: new Map((list.photo ? await everyPhoto(db) : []).map(p => [p.id, p])), why, closed, said, entry: row ? entry : null }))
  })

  router.get('/:list/order', async (req, res, next) => {
    const { key, list } = req.list
    if (list.order) return next()
    const parts = await partsOf(db, list, await all(db, list))
    await desk.show(req, res, renderOrder(desk.view(req), { key, title: list.name, parts: parts.map(p => ({ name: p.name, rows: p.rows.map(r => ({ id: r.id, name: list.title(r), words: list.note(r) })) })) }))
  })
  router.post('/:list/move', desk.button(async (req, res, next) => {
    const { key, list } = req.list
    const id = idOf(req.body.id)
    if (!id || list.order) return next()
    await desk.change(q => move(q, list, { id, up: req.body.do === 'up', who: req.who }))
    desk.go(res, `/admin/${key}/order#e${id}`)
  }))

  // An entry's form, with what is in the database in it.
  router.get('/:list/:id', async (req, res, next) => {
    const { key, list } = req.list
    const id = req.params.id === 'new' ? null : idOf(req.params.id)
    if (!id && req.params.id !== 'new') return next()
    const row = id && await one(db, list, id)
    if (id && !row) return desk.gone(req, res, [`/admin/${key}`, list.name])
    const fields = await fieldsOf(db, list, row, now())
    await desk.show(req, res, renderEntry(desk.view(req), { key, list, id, name: row && list.title(row), photo: await photoOf(row), at: placeOf(list, row), stands: await standsAs(list, row), fields, form: { typed: showAll(fields, row), errors: {}, seen: row?.seen || '' } }))
  })

  // What is sent from it, to be saved or to be looked at first.
  async function take(req, res, next, looking) {
    const { key, list } = req.list
    const { id: named } = req.params
    const id = named === 'new' ? null : idOf(named)
    if (!id && named !== 'new') return next()
    const before = id && await one(db, list, id)
    if (id && !before) return desk.gone(req, res, [`/admin/${key}`, list.name])
    const fields = await fieldsOf(db, list, before, now())
    const { typed, values, errors } = readAll(fields, req.body)
    const form = { typed, errors, cautions: {}, seen: String(req.body.seen || '') }
    const [photo, stands] = await Promise.all([photoOf(before), standsAs(list, before)])
    const again = (said = null, status = 422) => desk.show(req, res, renderEntry(desk.view(req), { key, list, id, name: before && list.title(before), photo, at: placeOf(list, before), stands, fields, form, said }), status)
    if (!desk.ours(req)) return again(STALE, 403)
    if (req.body.do === 'edit') return again(null, 200)
    if (!Object.keys(errors).length && list.check) Object.assign(errors, list.check(values))
    if (Object.keys(errors).length) return again()
    if (!req.body.sure) form.cautions = list.caution?.(values, before) || {}
    if (Object.keys(form.cautions).length) return again()
    const about = { id, seen: form.seen, values, who: req.who, now: now() }
    try {
      if (looking) {
        const seen = await supposing(db, async (q) => {
          const row = await save(q, list, { ...about, values: { ...values, ...(typeof list.shown === 'function' ? list.shown(values, now()) : list.shown) } })
          return row === GONE || row === CHANGED ? { row } : { row, site: await desk.content.readWith(q) }
        })
        if (seen.site) {
          return desk.show(req, res, asItWouldBe(desk.view(req), {
            site: seen.site,
            page: typeof list.page === 'function' ? list.page(seen.row, seen.site) : list.page,
            action: `/admin/${key}/${named}`,
            fields: [carried(fields, typed), req.body.sure && carriedSure],
            seen: form.seen,
            quiet: list.shown && Object.entries(typeof list.shown === 'function' ? { published: true } : list.shown).some(([k, v]) => values[k] !== v),
          }))
        }
        if (seen.row === GONE) return desk.gone(req, res, [`/admin/${key}`, list.name])
      } else {
        const row = await desk.change(q => save(q, list, about))
        if (row === GONE) return desk.gone(req, res, [`/admin/${key}`, list.name])
        if (row !== CHANGED) return desk.go(res, `/admin/${key}?done=${id ? 'saved' : 'added'}&entry=${row.id}#e${row.id}`)
      }
    } catch (err) {
      // Two of something there may only be one of.
      if (err.code !== '23505' || !list.twice) throw err
      return again(list.twice)
    }
    form.seen = before.seen
    return again(THEIRS, 409)
  }
  router.post('/:list/:id', (req, res, next) => take(req, res, next, false))
  router.post('/:list/:id/look', (req, res, next) => take(req, res, next, true))

  router.get('/:list/:id/delete', async (req, res, next) => {
    const { key, list } = req.list
    const id = idOf(req.params.id)
    if (!id) return next()
    const row = await one(db, list, id)
    if (!row) return desk.gone(req, res, [`/admin/${key}`, list.name])
    await desk.show(req, res, renderDelete(desk.view(req), { key, list, id, name: list.title(row) }))
  })
  router.post('/:list/:id/delete', desk.button(async (req, res, next) => {
    const { key, list } = req.list
    const id = idOf(req.params.id)
    if (!id) return next()
    try {
      const row = await desk.change(q => remove(q, list, { id, who: req.who }))
      if (row === GONE) return desk.gone(req, res, [`/admin/${key}`, list.name])
    } catch (err) {
      // Something else still needs it.
      if (err.code !== '23503' && err.code !== '23001') throw err
      const row = await one(db, list, id)
      return desk.show(req, res, renderDelete(desk.view(req), { key, list, id, name: list.title(row), said: list.needed }), 409)
    }
    desk.go(res, `/admin/${key}?done=deleted#said`)
  }))
}

const placeOf = (list, row) => (typeof list.at === 'function' ? list.at(row) : list.at) || null
const lower = (text) => text && text[0].toLowerCase() + text.slice(1)
const carriedSure = carried([{ id: 'sure', kind: 'tick' }], { sure: true })
