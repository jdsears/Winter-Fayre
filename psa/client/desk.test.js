// The admin's script (desk.js), with stand-ins for the few parts of a page
// that each piece of it touches. npm run check tries it in a real browser.

import { test, expect } from 'vitest'
import { keyIn, startEnter, startKeep, startOnce, startTotals } from './desk.js'

const KEY = 'abcdefghijkmnpqrstuvwxyz23456789'

test('a key is read from the end of a link, and nothing else is', () => {
  expect(keyIn(`#${KEY}`)).toBe(KEY)
  for (const other of ['', '#', KEY, `#${KEY}2`, `#${KEY.slice(1)}`, `#${KEY.toUpperCase()}`, '#words', `#${'l'.repeat(32)}`]) expect(keyIn(other)).toBe(null)
})

// The page a link opens, with this at the end of its address.
function enter(hash) {
  const parts = { '[data-enter-box]': { hidden: false }, '[data-enter-ready]': { hidden: true } }
  const link = { value: '' }
  const moved = []
  startEnter({ elements: { link }, querySelector: what => parts[what] }, { location: { hash, pathname: '/admin/enter' }, history: { replaceState: (...to) => moved.push(to[2]) } })
  return { typed: link.value, box: !parts['[data-enter-box]'].hidden, ready: !parts['[data-enter-ready]'].hidden, moved }
}

test('the page a link opens is ready to press, and its key is taken out of the address', () => {
  expect(enter(`#${KEY}`)).toEqual({ typed: KEY, box: false, ready: true, moved: ['/admin/enter'] })
  // Without one there is a box to paste it into, and nothing is touched.
  expect(enter('')).toEqual({ typed: '', box: true, ready: false, moved: [] })
  expect(enter('#words')).toEqual({ typed: '', box: true, ready: false, moved: [] })
})

const happens = (type, more = {}) => Object.assign(new Event(type, { cancelable: true }), more)

test('a form is sent once, and is ready again if someone comes back to it', () => {
  const [doc, page] = [new EventTarget(), new EventTarget()]
  startOnce(doc, page)
  // An event's target is the thing it was sent to, so each stands for a form.
  const send = () => { const e = happens('submit'); doc.dispatchEvent(e); return !e.defaultPrevented }
  expect([send(), send(), send()]).toEqual([true, false, false])
  page.dispatchEvent(happens('pageshow'))
  expect([send(), send()]).toEqual([true, false])
})

test('a total is given today as its day, unless a day has been chosen', () => {
  const [sum, day] = [Object.assign(new EventTarget(), { value: '' }), Object.assign(new EventTarget(), { value: '2026-11-01' })]
  startTotals({ dataset: { today: '2027-01-12' }, querySelectorAll: () => [sum, day] })
  const type = (box, value) => { box.value = value; box.dispatchEvent(happens('input')) }
  type(sum, '4')
  expect(day.value).toBe('2027-01-12')
  type(sum, ' ')
  expect(day.value).toBe('')
  type(day, '2027-01-02')
  type(sum, '400')
  expect(day.value).toBe('2027-01-02')
})

// A form, of which only what is typed in it is looked at.
function keep({ said = false } = {}) {
  const typed = { title: 'As it was' }
  const form = Object.assign(new EventTarget(), { querySelector: () => (said ? {} : null) })
  const page = new EventTarget()
  const Real = globalThis.FormData
  globalThis.FormData = class { *[Symbol.iterator]() { yield* Object.entries(typed) } }
  startKeep(form, page)
  const leaving = () => { const e = happens('beforeunload'); page.dispatchEvent(e); return !e.defaultPrevented }
  return { typed, form, page, leaving, done: () => { globalThis.FormData = Real } }
}

test('leaving asks first only when something has been typed and not saved', () => {
  const at = keep()
  expect(at.leaving()).toBe(true)
  at.typed.title = 'Half typed'
  expect(at.leaving()).toBe(false)
  at.typed.title = 'As it was'
  expect(at.leaving()).toBe(true)
  // Pressing Save is not leaving it.
  at.typed.title = 'Ready'
  at.form.dispatchEvent(happens('submit'))
  expect(at.leaving()).toBe(true)
  // Coming back to it is.
  at.page.dispatchEvent(happens('pageshow'))
  expect(at.leaving()).toBe(false)
  at.done()
  // One that came back with something to put right has not been saved yet.
  const back = keep({ said: true })
  expect(back.leaving()).toBe(false)
  back.done()
})
