import { expect, test } from 'vitest'
import { figureAt, readFigure } from './count.js'

test('a sum is read, and anything else is left alone', () => {
  expect(readFigure('£29,000')).toEqual({ before: '£', to: 29000 })
  expect(readFigure(' £500 ')).toEqual({ before: '£', to: 500 })
  expect(readFigure('69')).toEqual({ before: '', to: 69 })
  for (const other of ['£12.50', '£7 a tie', 'about £500', '', '£1,00', '-5']) expect(readFigure(other)).toBeNull()
})

test('it starts at nothing, never goes back or past, and ends on the figure', () => {
  expect(figureAt(29000, 0)).toBe(0)
  expect(figureAt(29000, 1)).toBe(29000)
  expect(figureAt(29000, 5)).toBe(29000)
  expect(figureAt(29000, -1)).toBe(0)
  let last = 0
  for (let s = 0; s <= 1; s += 0.01) {
    const now = figureAt(29000, s)
    expect(now).toBeGreaterThanOrEqual(last)
    expect(now).toBeLessThanOrEqual(29000)
    last = now
  }
})
