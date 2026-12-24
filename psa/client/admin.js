// The admin's own script. Every screen of it works without this. What it
// adds: the link in an email needs one press and no pasting, a password
// can be seen as it is typed, the menu opens over the page, something can
// be found in a long list, leaving a form that has not been saved asks
// first, a second press of a button does nothing twice, a photograph is
// shown before it is sent, a new total is given today's date, and on a
// page that is being edited a pencil's form opens beside it.

import './admin.css'
import { startEnter, startKeep, startMenu, startOnce, startParts } from './desk.js'
import { startPanel } from './panel.js'

const each = (selector, start) => { for (const el of document.querySelectorAll(selector)) start(el) }

each('[data-enter]', el => startEnter(el, { location: window.location, history: window.history }))
each('[data-side]', el => startMenu(el, { doc: document, page: window, wide: window.matchMedia('(min-width: 1000px)') }))
startOnce(document, window)
each('[data-keep]', el => startKeep(el, window))
startParts(document, window)
startPanel(document, window)
// What went wrong, or was done, is read out and is where Tab goes on from.
document.getElementById('said')?.focus({ preventScroll: true })
