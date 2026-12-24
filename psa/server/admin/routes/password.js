// Someone's own password: choosing one, and changing it. Whoever has just
// come in by a link from their email may choose one there and then.
// Anyone else gives the one they have, or is sent another link, so that
// somebody who finds a phone signed in cannot make the way in their own.
//
// A password is never put in a page, not even one that is sent back with
// something to put right, so it is the one thing here that is typed again.

import { note } from '../log.js'
import { givePassword } from '../people.js'
import { TOO_MANY, whyNot } from '../passwords.js'
import { renderLinkSent, renderPassword } from '../../render/admin/password.js'
import { STALE } from './lists.js'

const BUSY = 'The site is busy just now, so your password has not been saved. Please wait a moment and try again.'

export function passwordRoutes(router, desk) {
  const show = async (req, res, more = {}, status = 200) => desk.show(req, res, renderPassword(desk.view(req), { has: await desk.people.hasPassword(req.who.id), hasMail: desk.hasMail, ...more }), status)

  router.get('/password', (req, res) => show(req, res))
  router.post('/password', async (req, res) => {
    const { who, body } = req
    if (!desk.ours(req)) return show(req, res, { said: STALE }, 403)
    const now = (await desk.people.keptOf(who.email))?.kept
    // The page they had open may be older than the hour a link is good for.
    if (!who.fresh && !now) return show(req, res)
    try {
      if (!who.fresh) {
        if (!desk.mayGuess(req)) return show(req, res, { said: 'There have been too many tries. Please wait an hour and try again.' }, 429)
        if (!await desk.passwords.isIt(body.old, now)) return show(req, res, { wrong: { old: 'That is not the password you have now. Please type it again.' } }, 422)
        desk.guessed(req)
      }
      const why = whyNot(body.password, who)
      if (why) return show(req, res, { wrong: { password: why } }, 422)
      const kept = await desk.passwords.keep(body.password)
      const done = await desk.change(async (q) => {
        const out = await givePassword(q, who, kept)
        if (out) await note(q, who, out.had ? 'changed their own password' : 'chose a password', { owners: true })
        return out
      })
      desk.go(res, done ? '/admin?done=password' : '/admin')
      if (done?.had) await desk.sendChanged(who)
    } catch (err) {
      if (err.code !== TOO_MANY) throw err
      await show(req, res, { said: BUSY }, 503)
    }
  })

  router.post('/password/link', desk.button(async (req, res) => {
    if (!desk.hasMail) return show(req, res)
    if (!desk.mayHaveLink(req)) return show(req, res, { said: 'You have been sent several links in the last hour. Please open the latest of them, or wait an hour and ask again.' }, 429)
    if (!await desk.sendLink(req.who)) return show(req, res, { said: 'The email could not be sent. Please try again in a few minutes.' }, 502)
    await desk.show(req, res, renderLinkSent(desk.view(req)))
  }))
}
