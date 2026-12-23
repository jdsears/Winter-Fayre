// The pages that have been written, by their key in server/pages.js. A
// page that is not here cannot be reached and is linked to from nowhere,
// whatever its switch says.

import { renderHome } from './home.js'
import { renderAbout } from './about.js'
import { renderPrivacy } from './privacy.js'

export const RENDER = new Map([
  ['home', renderHome],
  ['about', renderAbout],
  ['privacy', renderPrivacy],
])
