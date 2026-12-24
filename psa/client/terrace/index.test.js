import { expect, test } from 'vitest'
import { startTerrace } from './index.js'

const page = ({ stage = {}, grid = {}, slabs = 60 } = {}) => ({
  querySelector: q => ({ '[data-stage]': stage, '[data-slabs]': grid })[q],
  querySelectorAll: () => Array.from({ length: slabs }, () => ({ dataset: {} })),
})

test('where movement is not wanted, or there is no terrace to show, the grid is left as it is', () => {
  const win = { innerHeight: 740, innerWidth: 360, navigator: {}, document: {}, IntersectionObserver: class {}, requestIdleCallback() { throw new Error('should not have begun') } }
  expect(startTerrace(page(), { calm: true, win })).toBeNull()
  for (const not of [{ stage: null }, { grid: null }, { slabs: 0 }]) expect(startTerrace(page(not), { win })).toBeNull()
  // Nor on too short a screen, where data is being saved, or for someone sent further down the page.
  for (const not of [{ innerHeight: 320 }, { navigator: { connection: { saveData: true } } }, { location: { hash: '#interest' }, document: { getElementById: () => ({}) } }]) expect(() => startTerrace(page(), { win: { ...win, ...not } })).not.toThrow()
  expect(() => startTerrace(page(), { win })).toThrow('should not have begun')
})
