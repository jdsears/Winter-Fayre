// The one script on the site's pages. Every page is whole without it.
// What it adds: the menu opening under the header, a figure that counts
// up, sums that can be worked out again, slabs that can be tried in
// gold, a short film that plays by itself, and a little movement where it
// is welcome. It sets no cookie,
// keeps nothing on the visitor's device and sends nothing anywhere.

import './site.css'
import { startMenu } from './menu.js'
import { startCount } from './count.js'
import { startRise } from './rise.js'
import { startMonthly, startDouble, startCopy } from './give.js'
import { startSlabs } from './slabs.js'
import { startFilm } from './film.js'
import { startTerrace } from './terrace/index.js'
import { startWalk } from './walk/index.js'
import { justArrived } from './arrive.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const each = (selector, start) => { for (const el of document.querySelectorAll(selector)) start(el) }

startMenu(document)
// A page that is being edited in the admin keeps still, as it was drawn.
if (!document.body.matches('[data-editing]')) {
  each('[data-count-up]', el => startCount(el, { calm }))
  each('[data-monthly]', startMonthly)
  each('[data-double]', startDouble)
  each('[data-copy]', el => startCopy(el))
  each('[data-slabs]', el => startSlabs(el))
  each('[data-film]', el => startFilm(el, { calm, saving: Boolean(navigator.connection?.saveData) }))
  each('[data-terrace]', el => startTerrace(el, { calm }))
  each('[data-walk]', el => startWalk(el, { calm }))
  startRise(document, { calm })
  // One gold shimmer across the shield as someone arrives, and not on the
  // pages they go on to.
  if (!calm && justArrived(document.referrer, window.location.origin)) document.documentElement.classList.add('shimmer')
}
