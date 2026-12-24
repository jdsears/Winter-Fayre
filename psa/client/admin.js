// The admin's own script. Every screen of it works without this. What it
// adds: the link in an email needs one press and no pasting, a password
// can be seen as it is typed, the menu opens over the page, something can
// be found in a long list, leaving a form that has not been saved asks
// first, a second press of a button does nothing twice, a photograph is
// shown before it is sent, and a new total is given today's date.

import './admin.css'
import { startCut, startDays, startEnter, startFind, startKeep, startMenu, startOnce, startSecret, startSend, startTotals } from './desk.js'

const each = (selector, start) => { for (const el of document.querySelectorAll(selector)) start(el) }

each('[data-enter]', el => startEnter(el, { location: window.location, history: window.history }))
each('[data-secret]', startSecret)
each('[data-side]', el => startMenu(el, { doc: document, page: window, wide: window.matchMedia('(min-width: 1000px)') }))
each('[data-find]', el => startFind(el, { doc: document, page: window }))
each('[data-days]', startDays)
startOnce(document, window)
each('[data-keep]', el => startKeep(el, window))
each('[data-send]', el => startSend(el, window))
each('[data-cut]', startCut)
each('[data-today]', startTotals)
// What went wrong, or was done, is read out and is where Tab goes on from.
document.getElementById('said')?.focus({ preventScroll: true })
