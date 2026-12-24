// What the award winners have besides a list: a year of them at once, the
// order of the trophies, and loading them from a file (../awards.js).

import { idOf } from '../index.js'
import { looksWhole } from '../names.js'
import { moveIn, putIn, readWinners, trophies, weigh, yearsOf } from '../awards.js'
import { note } from '../log.js'
import { readUpload } from '../upload.js'
import { tidy } from '../../forms.js'
import { dayOf } from '../../days.js'
import { renderYear, renderTrophies, renderImport, renderFound } from '../../render/admin/awards.js'
import { STALE } from './lists.js'

const MOST_BYTES = 300 * 1000
const winners = (n) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'winner' : 'winners'}`

export function awardRoutes(router, desk) {
  const { db, now } = desk

  // A year at once: every trophy there is, with a box for who won it.
  const yearIn = (req) => { const year = idOf(req.params.year); return year >= 1950 && year <= 2100 ? year : null }
  router.get('/awards/year', async (req, res) => {
    // The one after the latest, as long as it has come.
    const [latest = 0] = await yearsOf(db)
    const today = Number(dayOf(now()).slice(0, 4))
    desk.go(res, `/admin/awards/year/${Math.max(Math.min(latest + 1, today), latest && latest < today ? latest + 1 : today)}`)
  })
  router.get('/awards/year/:year', async (req, res, next) => {
    const year = yearIn(req)
    if (!year) return next()
    const list = await trophies(db, year)
    await desk.show(req, res, renderYear(desk.view(req), { year, years: await yearsOf(db), list, form: { errors: {} }, done: req.query.done === 'saved' && await desk.saved('awards', 'Saved. They are on the site now.') }))
  })
  router.post('/awards/year/:year', async (req, res, next) => {
    const year = yearIn(req)
    if (!year) return next()
    const there = await trophies(db, year)
    const list = there.map((t) => { const at = Object.keys(req.body || {}).find(k => /^key-\d+$/.test(k) && req.body[k] === t.key); return at ? { ...t, was: t.winner, winner: tidy(req.body[at.replace('key', 'winner')]) } : null }).filter(Boolean)
    const errors = {}
    for (const t of list) if (t.winner.length > 120) errors[t.key] = 'Please keep this to 120 letters or fewer.'
    const whole = req.body.sure ? [] : list.filter(t => t.winner !== t.was && looksWhole(t.winner)).map(t => t.key)
    const again = async (said, status = 422) => desk.show(req, res, renderYear(desk.view(req), { year, years: await yearsOf(db), list, form: { errors, whole, said }, done: null }), status)
    if (!desk.ours(req)) return again(STALE, 403)
    if (Object.keys(errors).length || whole.length) return again('This has not been saved yet. Please look at what is marked below.')
    const of = ({ award, category, detail, winner }) => ({ year, award, category, detail, winner })
    await desk.change(q => putIn(q, list.filter(t => t.winner).map(of), { who: req.who, did: n => `changed ${winners(n)} of ${year} in Award winners`, drop: list.filter(t => !t.winner && t.was).map(of) }))
    desk.go(res, `/admin/awards/year/${year}?done=saved#said`)
  })

  // The order the page has them in.
  router.get('/awards/order', async (req, res) => desk.show(req, res, renderTrophies(desk.view(req), { groups: [...Map.groupBy(await trophies(db, 0), t => t.award)] })))
  router.post('/awards/move', desk.button(async (req, res) => {
    const [award, key] = [String(req.body.award || ''), String(req.body.key || '')]
    await desk.change(async (q) => {
      const moved = await moveIn(q, award ? { award } : { key }, req.body.do === 'up')
      if (moved) await note(q, req.who, `moved ${moved} ${req.body.do === 'up' ? 'up' : 'down'} in Award winners`)
    })
    const at = (await trophies(db, 0)).findIndex(t => (award ? t.award === award : t.key === key))
    desk.go(res, `/admin/awards/order#${award ? 'a' : 't'}${at}`)
  }))

  // From a file: chosen, looked at, and only then added. The file is kept
  // nowhere. What was in it goes to the next page and comes back from it.
  router.get('/awards/import', (req, res) => desk.show(req, res, renderImport(desk.view(req))))
  router.post('/awards/import', async (req, res) => {
    const again = (wrong, status = 422) => desk.show(req, res, renderImport(desk.view(req), { wrong }), status)
    const { fields, file, tooLarge } = await readUpload(req, { most: MOST_BYTES })
    req.body = fields
    if (!desk.ours(req)) return again(['That page had been open since before you signed in. Please choose the file again.'], 403)
    if (tooLarge) return again(['That file is far larger than a list of winners. Please check that it is the right one.'])
    if (!file?.bytes.length) return again(['Please choose the file first.'])
    const text = file.bytes.toString('utf8')
    if (/\uFFFD|\0/.test(text)) return again(['That does not look like a CSV file. In a spreadsheet, save it as CSV UTF-8 and choose that.'])
    const found = readWinners(text)
    if (found.wrong.length) return again(found.wrong)
    await desk.show(req, res, renderFound(desk.view(req), { ...found, text, weighed: await weigh(db, found.winners) }))
  })
  router.post('/awards/import/add', desk.button(async (req, res) => {
    const { winners: list, wrong } = readWinners(req.body.text)
    if (wrong.length) return desk.show(req, res, renderImport(desk.view(req), { wrong }), 422)
    await desk.change(q => putIn(q, list, { who: req.who, did: n => `loaded ${winners(n)} from a file into Award winners` }))
    desk.go(res, '/admin/awards?done=loaded#said')
  }))
}
