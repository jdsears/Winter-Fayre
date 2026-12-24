import { expect, test } from 'vitest'
import { focusLine, startWalk } from './index.js'

const phone = (more = {}) => ({ innerHeight: 740, innerWidth: 360, navigator: {}, ...more })

test('words are read under the picture on a phone, and in the middle of a wide screen', () => {
  const read = focusLine({ width: 390, bottom: 420 }, { width: 390, height: 840 })
  expect(read).toBeGreaterThan(420)
  expect(read).toBeLessThan(420 + 420 / 2)
  expect(focusLine({ width: 980, bottom: 900 }, { width: 1440, height: 900 })).toBe(450)
  // Before the picture has reached the top, and after it has gone.
  expect(focusLine({ width: 390, bottom: 1500 }, { width: 390, height: 840 })).toBe(840)
  expect(focusLine({ width: 390, bottom: -200 }, { width: 390, height: 840 })).toBeCloseTo(370, 0)
})

test('where movement is not wanted, or there is too little to walk to, nothing is touched', () => {
  const stop = {}
  const root = (stops, stage = {}) => ({ querySelector: () => stage, querySelectorAll: () => Array(stops).fill(stop) })
  const win = { ...phone(), document: {}, IntersectionObserver: class {}, requestIdleCallback() { throw new Error('should not have begun') } }
  expect(startWalk(root(6), { calm: true, win })).toBeNull()
  expect(startWalk(root(2), { win })).toBeNull()
  expect(startWalk(root(6, null), { win })).toBeNull()
  // Nor on too short a screen, or in a browser without what it needs.
  for (const not of [{ innerHeight: 320 }, { IntersectionObserver: undefined }]) expect(() => startWalk(root(6), { win: { ...win, ...not } })).not.toThrow()
  expect(() => startWalk(root(6), { win })).toThrow('should not have begun')
})
