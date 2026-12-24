// The pavilion's terrace: whose each slab is, and which have been paid
// for. A slab turns gold on the site only when an owner says that it is
// paid for, and until then nothing of it is shown.

import { readAll, showAll, isSame } from '../fields.js'
import { note } from '../log.js'
import { supposing } from '../entries.js'
import { asItWouldBe } from '../looking.js'
import { idOf } from '../index.js'
import { carried } from '../../render/admin/boxes.js'
import { renderSlabs, renderSlab } from '../../render/admin/slabs.js'
import { STALE, THEIRS } from './lists.js'

// As many as the grid, and the terrace in 3D, can show.
export const MOST = { rows: 20, across: 20 }
const SLABS = 'select s.id, s.row_number as row, s.column_number as column, s.level_id as "levelId", l.name as level, s.shown_name as name, s.paid, s.changed_at::text as seen from slabs s left join slab_levels l on l.id = s.level_id'
const SIZE = [
  { id: 'rows', kind: 'number', label: 'How many rows', from: 1, to: MOST.rows, ask: 'Please say how many rows.' },
  { id: 'across', kind: 'number', label: 'How many slabs in each', from: 1, to: MOST.across, ask: 'Please say how many slabs.' },
]
const fieldsOf = async (db) => [
  { id: 'name', label: 'Name to show', help: 'As the buyer would like it. A pupil is shown by their first name and initial only.', most: 80 },
  { id: 'levelId', kind: 'choice', label: 'Kind of slab', options: [{ value: '', label: 'Not said' }, ...(await db.rows('select id, name from slab_levels order by position, id')).map(l => ({ value: l.id, label: l.name }))] },
  { id: 'paid', kind: 'tick', label: 'It has been paid for. Show it in gold' },
]
const saved = (s) => `Saved. Row ${s.row}, slab ${s.column} ${s.paid ? 'is gold now.' : s.name || s.levelId ? 'stays stone until it is paid for.' : 'is free for someone else.'}`
const sizeOf = (slabs) => ({ rows: Math.max(0, ...slabs.map(s => s.row)), across: Math.max(0, ...slabs.map(s => s.column)) })

export function slabRoutes(router, desk) {
  const { db } = desk
  const show = async (req, res, more = {}, status = 200) => {
    const slabs = await db.rows(`${SLABS} order by s.row_number, s.column_number`)
    const size = sizeOf(slabs)
    await desk.show(req, res, renderSlabs(desk.view(req), { slabs, fields: SIZE, form: { typed: showAll(SIZE, size), errors: {} }, said: null, done: null, ...more }), status)
  }

  // One slab, by its place on the terrace.
  const at = async ({ row, column }, q = db, lock = '') => {
    const place = [idOf(row), idOf(column)]
    const slab = place.every(n => n && n <= 1000) && await q.one(`${SLABS} where s.row_number = $1 and s.column_number = $2${lock}`, place)
    return slab && { ...slab, levelId: slab.levelId ?? '' }
  }

  // What there is to say of one of them, or of how many there are, for
  // their own screen and for the page they are on (site.js).
  desk.saidOf.slabs = async (req, done, entry) => {
    const [row, column] = String(entry || '').split('-')
    const slab = done === 'saved' && await at({ row, column })
    return slab ? saved(slab) : done === 'size' ? 'The terrace has its new size.' : null
  }
  const finish = (req, res, done, slab = null) => {
    const entry = slab && `${slab.row}-${slab.column}`
    return desk.finish(req, res, { at: 'slabs', done, entry, marks: ['edit-slabs'], otherwise: `/admin/slabs?done=${done}${entry ? `&entry=${entry}` : ''}#said` })
  }

  router.get('/slabs', async (req, res) => show(req, res, { done: await desk.saidOf.slabs(req, req.query.done, req.query.entry) }))

  router.post('/slabs', async (req, res) => {
    const { typed, values, errors } = readAll(SIZE, req.body)
    const again = (said, status = 422) => show(req, res, { form: { typed, errors }, said }, status)
    if (!desk.ours(req)) return again(STALE, 403)
    if (Object.keys(errors).length) return again('This has not been changed yet. Please look at what is marked below.')
    const { rows, across } = values
    const stays = await desk.change(async (q) => {
      await q.rows('lock table slabs in share row exclusive mode')
      const slabs = await q.rows(SLABS)
      const was = sizeOf(slabs)
      const going = slabs.filter(s => s.row > rows || s.column > across)
      const taken = going.find(s => s.paid || s.name || s.levelId)
      if (taken) return taken
      if (going.length) await q.rows('delete from slabs where row_number > $1 or column_number > $2', [rows, across])
      await q.rows('insert into slabs (row_number, column_number) select r, c from generate_series(1, $1::int) r, generate_series(1, $2::int) c on conflict do nothing', [rows, across])
      if (was.rows !== rows || was.across !== across) await note(q, req.who, `made the terrace ${rows} rows of ${across}`, { owners: true })
      return null
    })
    if (stays) return again(`Row ${stays.row}, slab ${stays.column} would go, and it is someone's. Give them another slab first.`, 409)
    return finish(req, res, 'size')
  })

  const showOne = (req, res, slab, fields, form, status) => desk.show(req, res, renderSlab(desk.view(req), { slab, fields, form }), status)
  const gone = (req, res) => desk.gone(req, res, ['/admin/slabs', 'The terrace'])

  router.get('/slabs/:row/:column', async (req, res) => {
    const slab = await at(req.params)
    if (!slab) return gone(req, res)
    const fields = await fieldsOf(db)
    await showOne(req, res, slab, fields, { typed: showAll(fields, slab), errors: {}, seen: slab.seen }, 200)
  })

  async function put(q, req, values, seen) {
    const now = await at(req.params, q, ' for update of s')
    if (!now) return false
    const changed = ['name', 'levelId', 'paid'].filter(k => !isSame(now[k], values[k]))
    if (!changed.length) return true
    if (now.seen !== seen) return false
    await q.rows('update slabs set shown_name = $2, level_id = $3, paid = $4, changed_at = now() where id = $1', [now.id, values.name, values.levelId || null, values.paid])
    const did = [changed.includes('name') && 'its name', changed.includes('levelId') && 'its kind', changed.includes('paid') && (values.paid ? 'paid for' : 'not paid for')].filter(Boolean).join(', ')
    await note(q, req.who, `changed row ${now.row}, slab ${now.column} of the terrace: ${did}`, { owners: true })
    return true
  }

  async function take(req, res, looking) {
    const slab = await at(req.params)
    if (!slab) return gone(req, res)
    const fields = await fieldsOf(db)
    const { typed, values, errors } = readAll(fields, req.body)
    const form = { typed, errors, seen: String(req.body.seen || '') }
    const again = (said = null, status = 422) => showOne(req, res, slab, fields, { ...form, said }, status)
    if (!desk.ours(req)) return again(STALE, 403)
    if (req.body.do === 'edit') return again(null, 200)
    if (Object.keys(errors).length) return again()
    if (looking) {
      const site = await supposing(db, async q => (await put(q, req, { ...values, paid: true }, form.seen)) && desk.content.readWith(q))
      if (site) return desk.show(req, res, asItWouldBe(desk.view(req), { live: Boolean(req.body.live), site, page: 'pavilion', action: `/admin/slabs/${slab.row}/${slab.column}`, fields: carried(fields, typed), seen: form.seen, quiet: !values.paid }))
    } else if (await desk.change(q => put(q, req, values, form.seen))) return finish(req, res, 'saved', slab)
    form.seen = slab.seen
    return again(THEIRS, 409)
  }
  router.post('/slabs/:row/:column', (req, res) => take(req, res, false))
  router.post('/slabs/:row/:column/look', (req, res) => take(req, res, true))
}
