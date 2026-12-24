// What the award winners have besides a list: a year of them at once, the
// order of the trophies, and loading them from a file (../awards.js).

import { idOf } from '../index.js'
import { withFrom } from '../from.js'
import { looksWhole } from '../names.js'
import { MOST_LETTERS, moveIn, putIn, readWinners, readYear, saveYear, trophies, weigh, yearsOf } from '../awards.js'
import { note } from '../log.js'
import { dayOf } from '../../days.js'
import { renderYear, renderTrophies, renderImport, renderFound } from '../../render/admin/awards.js'
import { STALE } from './lists.js'

const MOST_BYTES = 300 * 1000
const winners = (n) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'winner' : 'winners'}`

export function awardRoutes(router, desk) {
  const { db, now } = desk

  // A year at once: every trophy there is, with a box for who won it.
  const asYear = (text) => { const year = idOf(text); return year >= 1950 && year <= 2100 ? year : null }
  const yearIn = (req) => asYear(req.params.year)
  // What there is to say of a year that has been saved, for its own screen
  // and for the page the winners are on (site.js).
  desk.saidOf.year = async (req, done, entry) => {
    const year = asYear(entry)
    if (done !== 'saved' || !year) return null
    const some = (await trophies(db, year)).some(t => t.hidden)
    return desk.saved('awards', `Saved. They are on the site now${some ? ', but for any marked below as hidden' : ''}.`)
  }
  router.get('/awards/year', async (req, res) => {
    // The one after the latest, as long as it has come.
    const [latest = 0] = await yearsOf(db)
    const today = Number(dayOf(now()).slice(0, 4))
    desk.go(res, withFrom(desk.view(req).from, `/admin/awards/year/${Math.max(Math.min(latest + 1, today), latest && latest < today ? latest + 1 : today)}`))
  })
  router.get('/awards/year/:year', async (req, res, next) => {
    const year = yearIn(req)
    if (!year) return next()
    await desk.show(req, res, renderYear(desk.view(req), { year, years: await yearsOf(db), list: await trophies(db, year), form: { errors: {} }, done: await desk.saidOf.year(req, req.query.done, year) }))
  })
  router.post('/awards/year/:year', async (req, res, next) => {
    const year = yearIn(req)
    if (!year) return next()
    const sent = readYear(req.body)
    // The page again, with what was typed in it. Any trophy that has come
    // since is there too, and any that has gone is not lost.
    const again = async (said, status, { errors = {}, whole = [], show = t => t } = {}) => {
      const typed = new Map(sent.map(t => [t.key, t]))
      const there = await trophies(db, year)
      const list = [...there.map(t => ({ ...t, ...typed.get(t.key) })), ...sent.filter(t => !there.some(x => x.key === t.key))].map(show)
      return desk.show(req, res, renderYear(desk.view(req), { year, years: await yearsOf(db), list, form: { errors, whole, said }, done: null }), status)
    }
    if (!desk.ours(req)) return again(STALE, 403)
    const changed = sent.filter(t => t.winner !== t.was)
    const errors = Object.fromEntries(changed.filter(t => t.winner.length > MOST_LETTERS).map(t => [t.key, `Please keep this to ${MOST_LETTERS} letters or fewer.`]))
    const whole = req.body.sure ? [] : changed.filter(t => looksWhole(t.winner)).map(t => t.key)
    if (Object.keys(errors).length || whole.length) return again('This has not been saved yet. Please look at what is marked below.', 422, { errors, whole })
    const theirs = await desk.change(q => saveYear(q, sent, { year, who: req.who, did: n => `changed ${winners(n)} of ${year} in Award winners` }))
    if (!theirs) return desk.finish(req, res, { at: 'year', done: 'saved', entry: year, marks: ['edit-awards-year', 'edit-awards'], otherwise: `/admin/awards/year/${year}?done=saved#said` })
    // Each box says what is there now, so that saving again takes its place.
    // Those that were not touched are drawn as they are.
    const present = new Map((await trophies(db, year)).map(t => [t.key, t.winner]))
    return again('Someone else has changed some of these while you had this open, so yours have not been saved. They are marked below. If you save them now, yours take the place of theirs.', 409, {
      errors: Object.fromEntries([...theirs].map(([key, winner]) => [key, winner ? `Someone else has put ${winner} here.` : 'Someone else has taken the winner out here.'])),
      show: t => ({ ...t, was: present.get(t.key) || '', winner: changed.some(c => c.key === t.key) ? t.winner : present.get(t.key) || '' }),
    })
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
    desk.go(res, withFrom(desk.view(req).from, `/admin/awards/order#${award ? 'a' : 't'}${at}`))
  }))

  // From a file: chosen, looked at, and only then added. The file is kept
  // nowhere. What was in it goes to the next page and comes back from it.
  router.get('/awards/import', (req, res) => desk.show(req, res, renderImport(desk.view(req))))
  router.post('/awards/import', async (req, res) => {
    const again = (wrong, status = 422) => desk.show(req, res, renderImport(desk.view(req), { wrong }), status)
    const sent = await desk.upload(req, res, { most: MOST_BYTES })
    if (!sent) return
    const { file, tooLarge } = sent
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
    const text = String(req.body.text || '')
    const found = readWinners(text)
    if (found.wrong.length) return desk.show(req, res, renderImport(desk.view(req), { wrong: found.wrong }), 422)
    const weighed = await weigh(db, found.winners)
    if (weighed.whole.length && !req.body.sure) return desk.show(req, res, renderFound(desk.view(req), { ...found, text, weighed, said: 'Nothing has been added yet. If what is marked below is right as it is, please tick the box to say so.' }), 422)
    await desk.change(q => putIn(q, found.winners, { who: req.who, did: n => `loaded ${winners(n)} from a file into Award winners` }))
    return desk.finish(req, res, { at: 'awards', done: 'loaded', marks: ['edit-awards'], otherwise: '/admin/awards?done=loaded#said' })
  }))
}
