// What someone had typed, when they turn out to have been signed out by
// the time they press Save. None of it is saved, or kept here: it is sent
// straight back to them inside the page that asks for their address, and
// goes on with them to the one that says to look in their email. There,
// once they have signed in, one press sends it where it was going, and
// its form comes back as they left it.
//
// So it does not hang on the browser's Back button, which forgets what
// was typed in one browser and asks an alarming question in another. A
// file cannot be carried, and has to be chosen again.

import { fromHere } from '../security.js'

// Far more than anyone types. Longer than this is not worth the journey.
const MOST = 200 * 1000
const AN_ADDRESS = /^\/admin(\/\w[\w.-]*)+$/

// What was sent, in one piece for a hidden box, or null if there is
// nothing to carry or it came from another site. A password is never put
// in a page, so what was typed to change one is typed again.
export function pack(req) {
  if (!fromHere(req) || !req.is('urlencoded') || /^\/password\b/i.test(req.path)) return null
  const { token, once, ...boxes } = req.body
  const packed = JSON.stringify({ to: `${req.baseUrl}${req.path}`, boxes })
  return packed.length <= MOST && unpack(packed) ? packed : null
}

// The same, opened: { to, boxes: [[name, value]] }, or null for anything
// that is not one.
export function unpack(packed) {
  try {
    const { to, boxes } = JSON.parse(packed)
    if (typeof to !== 'string' || !AN_ADDRESS.test(to)) return null
    return { to, boxes: Object.entries(boxes).flatMap(([name, value]) => [value].flat().map(v => [name, String(v)])) }
  } catch {
    return null
  }
}
