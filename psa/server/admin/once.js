// The same form sent twice. On a slow phone someone presses Save again
// before the first press has been answered, and the browser sends the
// whole of it once more. That is not a second entry, so nothing is done
// again: it is told what became of the first.
//
// That holds only while it is still true. The page may be an older one,
// with the same button on it, and what the first press did may have been
// undone since. To say "It has been taken off" then, and do nothing,
// would leave a photograph where it was. So once anything has been
// changed, by anyone, the press is taken as a new one. The two that would
// be wrong to do twice, adding something and moving it along by one, are
// still done once and no more, and the page they lead to looks at how
// things are before it says anything.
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
const NEVER_TWICE = /\/(?:new|add|move)\/?$/i

export const newOnce = () => crypto.randomBytes(12).toString('base64url')

//   changes   how many changes there have been, by anyone
export function createOnce({ now, changes }) {
  // The oldest first: { at, done }, where done is where the first was led
  // to (to), or null if nothing was done, and how many changes there had
  // been by then (after).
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
      const first = sent.get(mark)
      const { to, after } = await first.done
      if (to && (NEVER_TWICE.test(req.path) || after === changes())) { res.redirect(303, to); return true }
      // Of several at once, one is taken as new and the rest wait for it.
      if (sent.get(mark) === first) sent.delete(mark)
    }
    let settle
    const own = { at: now(), done: new Promise((resolve) => { settle = resolve }) }
    sent.set(mark, own)
    // The answer is the last thing that happens, whether or not whoever
    // asked is still there to be given it.
    const { end } = res
    res.end = function (...words) {
      const to = res.statusCode === 303 ? String(res.getHeader('location')) : null
      if (!to && sent.get(mark) === own) sent.delete(mark)
      settle({ to, after: changes() })
      return end.apply(this, words)
    }
    return false
  }
}
