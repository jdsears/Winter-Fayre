// What each fund has raised, all on one screen: the one thing on the site
// that changes most often. JustGiving gives one total for its whole page,
// so how it divides between the funds is for an owner to say.

import { readAll, showField, isSame } from '../fields.js'
import { note } from '../log.js'
import { dayOf } from '../../days.js'
import { renderTotals } from '../../render/admin/totals.js'
import { STALE, THEIRS } from './lists.js'

const FUNDS = "select id, name, amount_pence as amount, amount_unit as unit, raised_pence as raised, raised_on as \"raisedOn\", changed_at::text as seen from projects where status = 'raising' order by position, id"
const fieldsOf = (p) => [
  { id: `raised-${p.id}`, kind: 'money', always: true, label: 'Raised so far' },
  { id: `on-${p.id}`, kind: 'day', always: true, label: 'True on' },
]

export function totalRoutes(router, desk) {
  const { db, now } = desk
  const show = (req, res, funds, form, status) => desk.show(req, res, renderTotals(desk.view(req), { funds: funds.map(p => ({ ...p, fields: fieldsOf(p) })), form, today: dayOf(now()) }), status)

  router.get('/totals', async (req, res) => {
    const funds = await db.rows(FUNDS)
    const typed = Object.fromEntries(funds.flatMap(p => { const [sum, day] = fieldsOf(p); return [[sum.id, showField(sum, p.raised)], [day.id, showField(day, p.raisedOn)]] }))
    await show(req, res, funds, { typed, errors: {}, said: req.query.done === 'saved' ? 'Saved. The totals are on the site now.' : null, done: req.query.done === 'saved' }, 200)
  })

  router.post('/totals', async (req, res) => {
    const funds = await db.rows(FUNDS)
    // Only those on the screen it was sent from, as they were there.
    const sent = funds.filter(p => Object.hasOwn(req.body || {}, `seen-${p.id}`))
    const { typed, values, errors } = readAll(sent.flatMap(fieldsOf), req.body)
    for (const p of sent) {
      const [sum, day] = [`raised-${p.id}`, `on-${p.id}`]
      if (errors[sum] || errors[day]) continue
      if (values[sum] !== null && values[day] === null) errors[day] = 'Please say on which day that was true.'
      if (values[sum] === null && values[day] !== null) errors[sum] = 'Please say how much had been raised by that day, or take the day out.'
    }
    const again = (said, status = 422) => show(req, res, sent, { typed, errors, said }, status)
    if (!desk.ours(req)) return again(STALE, 403)
    if (Object.keys(errors).length) return again('This has not been saved yet. Please look at what is marked below.')
    const clash = await desk.change(async (q) => {
      const fresh = new Map((await q.rows(`${FUNDS} for update`)).map(p => [p.id, p]))
      const changed = sent.filter(p => fresh.has(p.id)).filter(p => !isSame(fresh.get(p.id).raised, values[`raised-${p.id}`]) || !isSame(fresh.get(p.id).raisedOn, values[`on-${p.id}`]))
      if (changed.some(p => fresh.get(p.id).seen !== String(req.body[`seen-${p.id}`]))) return true
      for (const p of changed) {
        await q.rows('update projects set raised_pence = $2, raised_on = $3, changed_at = now() where id = $1', [p.id, values[`raised-${p.id}`], values[`on-${p.id}`]])
        await note(q, req.who, `brought the total for ${p.name} up to date`, { owners: true })
      }
      return false
    })
    if (clash) return again(THEIRS, 409)
    desk.go(res, '/admin/totals?done=saved#said')
  })
}
