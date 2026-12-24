// The admin's own script. Every screen of it works without this. What it
// adds: the link in an email needs one press and no pasting, leaving a
// form that has not been saved asks first, a second press of a button
// does nothing twice, a photograph is shown before it is sent, and a new
// total is given today's date.

import './admin.css'
import { startCut, startEnter, startKeep, startOnce, startSend, startTotals } from './desk.js'

const each = (selector, start) => { for (const el of document.querySelectorAll(selector)) start(el) }

each('[data-enter]', el => startEnter(el, { location: window.location, history: window.history }))
startOnce(document, window)
each('[data-keep]', el => startKeep(el, window))
each('[data-send]', el => startSend(el, window))
each('[data-cut]', startCut)
each('[data-today]', startTotals)
// What went wrong, or was done, is read out and is where Tab goes on from.
document.getElementById('said')?.focus({ preventScroll: true })
