// Who may sign in. Someone who is taken off the list is signed out at
// once, wherever they are (the database does that: 003_admin.sql).

import { readAll, showAll } from '../fields.js'
import { note } from '../log.js'
import { idOf } from '../index.js'
import { changePerson, removePerson, CHANGED, NO_OWNER, ROLES } from '../people.js'
import { renderPeople, renderPerson, renderRemove } from '../../render/admin/people.js'
import { STALE, THEIRS } from './lists.js'

const NAME = { id: 'name', label: 'Name', help: 'As it will read in the log.', most: 80, ask: 'Please give their name.' }
const ROLE = { id: 'role', kind: 'choice', spelled: true, label: 'What they may change', options: ROLES, starts: 'editor' }
const EMAIL = { id: 'email', kind: 'email', label: 'Email address', help: 'Where their links to sign in are sent.', most: 254, ask: 'Please give their email address.' }
const LAST = 'There would be no owner left. Make someone else an owner first.'

export function peopleRoutes(router, desk) {
  const { people } = desk
  const list = ['/admin/people', 'People']

  router.get('/people', async (req, res) => {
    const all = await people.all()
    const entry = idOf(req.query.entry)
    const there = all.some(p => p.id === entry)
    const done = entry && !there ? 'They have been taken off the list since.' : { saved: 'Saved.', removed: 'Taken off the list, and signed out.', invited: 'Added. An email with a link to sign in is on its way to them.', unsent: 'Added, but the email could not be sent. They can ask for a link themselves, from the page to sign in.' }[req.query.done]
    await desk.show(req, res, renderPeople(desk.view(req), { people: all, done, entry: there ? entry : null }))
  })

  router.get('/people/new', (req, res) => desk.show(req, res, renderPerson(desk.view(req), { fields: [NAME, EMAIL, ROLE], form: { typed: showAll([NAME, EMAIL, ROLE], null), errors: {}, seen: '' } })))
  router.post('/people/new', async (req, res) => {
    const fields = [NAME, EMAIL, ROLE]
    const { typed, values, errors } = readAll(fields, req.body)
    const again = (said, status = 422) => desk.show(req, res, renderPerson(desk.view(req), { fields, form: { typed, errors, seen: '' }, said }), status)
    if (!desk.ours(req)) return again(STALE, 403)
    if (Object.keys(errors).length) return again()
    const added = await desk.change(async (q) => {
      const who = await q.one('insert into admins (email, name, role) values ($1, $2, $3) on conflict (email) do nothing returning id, name, email', [values.email, values.name, values.role])
      if (who) await note(q, req.who, `invited ${who.name} as an ${values.role}`, { owners: true })
      return who
    })
    if (!added) { errors.email = 'Someone with that address is on the list already.'; return again() }
    const sent = await desk.sendLink(added, req.who)
    desk.go(res, `/admin/people?done=${sent ? 'invited' : 'unsent'}&entry=${added.id}#e${added.id}`)
  })

  const find = async (req) => { const id = idOf(req.params.person); return id && people.one(id) }
  router.get('/people/:person', async (req, res) => {
    const person = await find(req)
    if (!person) return desk.gone(req, res, list)
    await desk.show(req, res, renderPerson(desk.view(req), { person, fields: [NAME, ROLE], form: { typed: showAll([NAME, ROLE], person), errors: {}, seen: person.seen } }))
  })
  router.post('/people/:person', async (req, res) => {
    const person = await find(req)
    if (!person) return desk.gone(req, res, list)
    const { typed, values, errors } = readAll([NAME, ROLE], req.body)
    const form = { typed, errors, seen: String(req.body.seen || '') }
    const again = (said, status = 422) => desk.show(req, res, renderPerson(desk.view(req), { person, fields: [NAME, ROLE], form, said }), status)
    if (!desk.ours(req)) return again(STALE, 403)
    if (Object.keys(errors).length) return again()
    const done = await desk.change(async (q) => {
      const out = await changePerson(q, person.id, values, form.seen)
      if (out?.id && (values.name !== person.name || values.role !== person.role)) await note(q, req.who, person.id === req.who.id && values.role === person.role ? 'changed their own name' : `changed ${values.name} in People: ${[values.name !== person.name && 'their name', values.role !== person.role && `now an ${values.role}`].filter(Boolean).join(', ')}`, { owners: true })
      return out
    })
    if (done === NO_OWNER) return again(LAST, 409)
    if (done === CHANGED) { form.seen = person.seen; return again(THEIRS, 409) }
    if (!done) return desk.gone(req, res, list)
    desk.go(res, person.id === req.who.id && values.role !== 'owner' ? '/admin' : `/admin/people?done=saved&entry=${person.id}#e${person.id}`)
  })

  router.get('/people/:person/remove', async (req, res) => {
    const person = await find(req)
    if (!person) return desk.gone(req, res, list)
    await desk.show(req, res, renderRemove(desk.view(req), { person }))
  })
  router.post('/people/:person/remove', desk.button(async (req, res) => {
    const person = await find(req)
    if (!person) return desk.gone(req, res, list)
    const done = await desk.change(async (q) => {
      const out = await removePerson(q, person.id)
      if (out?.id) await note(q, req.who, person.id === req.who.id ? 'took themselves off the list of people' : `took ${person.name} off the list of people`, { owners: true })
      return out
    })
    if (done === NO_OWNER) return desk.show(req, res, renderRemove(desk.view(req), { person, said: LAST }), 409)
    desk.go(res, person.id === req.who.id ? '/admin' : '/admin/people?done=removed#said')
  }))
}
