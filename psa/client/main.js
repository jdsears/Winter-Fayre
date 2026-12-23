// The one script on the site's pages. Every page is whole without it.
// What it adds: the menu opening under the header, a figure that counts
// up, and a little movement where it is welcome. It sets no cookie,
// keeps nothing on the visitor's device and sends nothing anywhere.

import './site.css'
import { startMenu } from './menu.js'
import { startCount } from './count.js'
import { startRise } from './rise.js'
import { justArrived } from './arrive.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

startMenu(document)
for (const el of document.querySelectorAll('[data-count-up]')) startCount(el, { calm })
startRise(document, { calm })
// One gold shimmer across the shield as someone arrives, and not on the
// pages they go on to.
if (!calm && justArrived(document.referrer, window.location.origin)) document.documentElement.classList.add('shimmer')
