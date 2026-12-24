// The same form sent twice. On a slow phone someone presses Save again
// before the first press has been answered, and the browser sends the
// whole of it once more. That is not a second entry, so nothing is done
// again: it is told what became of the first.
//
// Every page that is drawn gives its forms a number of their own (once).
// What is remembered is a fingerprint of that number and of everything
// sent with it, so something typed afresh is never taken for a second
// press. It is kept in memory, for a few minutes, and only of what was
// done: a form that came back with something to put right may be sent as
// often as it takes.

import crypto from 'node:crypto'

const KEPT_MS = 10 * 60 * 1000
const MOST_KEPT = 500

export const newOnce = () => crypto.randomBytes(12).toString('base64url')

export function createOnce({ now }) {
  // The oldest first: { at, done }, where done is where the first was led
  // to, or null if nothing was done.
  const sent = new Map()

  // Whether this is a second press, which has then been answered here.
  //   file   what came with it, if a file did
  return async function isAgain(req, res, file = null) {
    if (!req.body?.once) return false
    const mark = crypto.createHash('sha256').update(JSON.stringify([req.who.mark, req.originalUrl, req.body])).update(file || '').digest('base64url')
    for (const [key, { at }] of sent) {
      if (sent.size < MOST_KEPT && now() - at < KEPT_MS) break
      sent.delete(key)
    }
    while (sent.has(mark)) {
      const to = await sent.get(mark).done
      if (to) { res.redirect(303, to); return true }
    }
    let settle
    sent.set(mark, { at: now(), done: new Promise((resolve) => { settle = resolve }) })
    // The answer is the last thing that happens, whether or not whoever
    // asked is still there to be given it.
    const { end } = res
    res.end = function (...words) {
      const to = res.statusCode === 303 ? String(res.getHeader('location')) : null
      if (!to) sent.delete(mark)
      settle(to)
      return end.apply(this, words)
    }
    return false
  }
}
