import { expect, test } from 'vitest'
import { SLOW_MS, canDraw3d, focusLine, follow, pacer, sentOn, startWalk, wouldSuit } from './index.js'

const phone = (more = {}) => ({ innerHeight: 740, innerWidth: 360, navigator: {}, ...more })

test('it is offered on a phone or a computer, and not where it would not be thanked', () => {
  expect(wouldSuit(phone())).toBe(true)
  expect(wouldSuit(phone({ navigator: { deviceMemory: 4, connection: { effectiveType: '4g' } } }))).toBe(true)
  expect(wouldSuit(phone({ navigator: undefined }))).toBe(true)
  // A phone on its side, one saving its data, one on a slow signal, and one with little memory.
  expect(wouldSuit(phone({ innerHeight: 360 }))).toBe(false)
  expect(wouldSuit(phone({ navigator: { connection: { saveData: true } } }))).toBe(false)
  for (const effectiveType of ['slow-2g', '2g']) expect(wouldSuit(phone({ navigator: { connection: { effectiveType } } }))).toBe(false)
  expect(wouldSuit(phone({ navigator: { deviceMemory: 2 } }))).toBe(false)
})

test('someone sent to a place further down the page is left there', () => {
  const at = (hash) => ({ location: { hash }, document: { getElementById: id => (id === 'ways' ? {} : null) } })
  expect(sentOn(at('#ways'))).toBe(true)
  for (const hash of ['', '#', '#nowhere', '#%']) expect(sentOn(at(hash)), hash).toBe(false)
  expect(sentOn({ document: {} })).toBe(false)
})

test('it asks for a browser that draws 3D well, and takes no for an answer', () => {
  const asked = []
  const doc = (gl) => ({ createElement: () => ({ getContext: (kind, how) => { asked.push([kind, how]); return gl } }) })
  expect(canDraw3d(doc({ getExtension: () => null }))).toBe(true)
  expect(asked).toEqual([['webgl2', { failIfMajorPerformanceCaveat: true }]])
  expect(canDraw3d(doc(null))).toBe(false)
  expect(canDraw3d({ createElement() { throw new Error('no') } })).toBe(false)
})

test('words are read under the picture on a phone, and in the middle of a wide screen', () => {
  const read = focusLine({ width: 390, bottom: 420 }, { width: 390, height: 840 })
  expect(read).toBeGreaterThan(420)
  expect(read).toBeLessThan(420 + 420 / 2)
  expect(focusLine({ width: 980, bottom: 900 }, { width: 1440, height: 900 })).toBe(450)
  // Before the picture has reached the top, and after it has gone.
  expect(focusLine({ width: 390, bottom: 1500 }, { width: 390, height: 840 })).toBe(840)
  expect(focusLine({ width: 390, bottom: -200 }, { width: 390, height: 840 })).toBeCloseTo(370, 0)
})

test('it eases off when it is slow, and not for one long wait', () => {
  let eased = 0
  const run = (gap, frames) => { const p = pacer({ easeOff() { eased += 1 } }); let ms = 0; for (let i = 0; i < frames; i++) p.frame(ms += gap); return p }
  run(16, 400)
  expect(eased).toBe(0)
  run(SLOW_MS + 15, 100)
  expect(eased).toBe(1)
  run(SLOW_MS + 15, 160)
  expect(eased).toBe(3)
  // Away for a minute, and back.
  eased = 0
  const p = run(16, 60)
  p.frame(61000); p.rest(); p.frame(61016)
  expect(eased).toBe(0)
})

test('the camera follows the scroll without ever passing it', () => {
  let at = 0
  for (let i = 0; i < 90; i++) { const next = follow(at, 3, 1 / 60); expect(next).toBeGreaterThan(at); expect(next).toBeLessThanOrEqual(3); at = next }
  expect(at).toBeGreaterThan(2.99)
  expect(follow(1, 3, 0)).toBe(1)
})

test('where movement is not wanted, or there is too little to walk to, nothing is touched', () => {
  const stop = {}
  const root = (stops, stage = {}) => ({ querySelector: () => stage, querySelectorAll: () => Array(stops).fill(stop) })
  const win = { ...phone(), document: {}, IntersectionObserver: class {}, requestIdleCallback() { throw new Error('should not have begun') } }
  expect(startWalk(root(6), { calm: true, win })).toBeNull()
  expect(startWalk(root(2), { win })).toBeNull()
  expect(startWalk(root(6, null), { win })).toBeNull()
  expect(startWalk(root(6), { win: { ...win, innerHeight: 320 } })).toBeNull()
  expect(startWalk(root(6), { win: { ...win, IntersectionObserver: undefined } })).toBeNull()
})
