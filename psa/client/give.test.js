// The sums in the calculators (shared/giving.js), and how what comes of
// them is drawn (give.js).

import { test, expect } from 'vitest'
import { GIFTS, GIFT_FIRST, MONTHLY, MONTHLY_FIRST, SUM_LETTERS, pounds, readSum, worth } from '../shared/giving.js'
import { sizeOf } from './give.js'

test('money is written as people write it', () => {
  expect([0, 1, 50, 100, 1250, 100000, 123456789].map(pounds)).toEqual(['£0', '£0.01', '£0.50', '£1', '£12.50', '£1,000', '£1,234,567.89'])
})

test('Gift Aid adds a quarter, an employer adds as much again, and there is no Gift Aid on that', () => {
  expect(worth(100000)).toEqual({ gift: 100000, aid: 0, match: 0, total: 100000 })
  expect(worth(100000, { giftAid: true })).toEqual({ gift: 100000, aid: 25000, match: 0, total: 125000 })
  expect(worth(100000, { matched: true })).toEqual({ gift: 100000, aid: 0, match: 100000, total: 200000 })
  expect(worth(100000, { giftAid: true, matched: true })).toEqual({ gift: 100000, aid: 25000, match: 100000, total: 225000 })
  // Whole pence, whatever is typed.
  for (let gift = 0; gift < 500; gift += 1) {
    const { aid, total } = worth(gift, { giftAid: true })
    expect(Number.isInteger(aid)).toBe(true)
    expect(Math.abs(aid - gift / 4)).toBeLessThanOrEqual(0.5)
    expect(total).toBe(gift + aid)
  }
})

test('a sum is read however someone types it, and anything else is nothing', () => {
  const read = { '100': 10000, '£1,000': 100000, ' 12.50 ': 1250, '12.5': 1250, '7.': 700, '.5': 50, '0.999': 99, '1 000': 100000, '': 0, ' ': 0, '-5': 0, '-£5': 0, '£': 0, '.': 0, 'ten': 0, '1e9': 0, '1.2.3': 0, '10p': 0, 'NaN': 0, 'Infinity': 0, '999999999': 99999999900, '9999999999': 0 }
  for (const [typed, pence] of Object.entries(read)) expect([typed, readSum(typed)]).toEqual([typed, pence])
  expect([undefined, null, 5].map(readSum)).toEqual([0, 0, 500])
})

test('however large a sum may be, what it comes to is written whole and has a size to be drawn at', () => {
  const most = readSum('9'.repeat(SUM_LETTERS))
  const { total } = worth(most, { giftAid: true, matched: true })
  expect(Number.isSafeInteger(total)).toBe(true)
  expect(pounds(total)).toBe('£2,249,999,997.75')
  expect(sizeOf(pounds(total))).toBe('longest')
  expect(['£225', '£12.50', '£22,500', '£1,234.50', '£2,250,000', '£22,499,997.75'].map(sizeOf)).toEqual(['usual', 'usual', 'usual', 'long', 'long', 'longest'])
})

test('what each calculator starts with is one of the choices it offers', () => {
  expect(MONTHLY).toContain(MONTHLY_FIRST)
  expect(GIFTS).toContain(GIFT_FIRST)
})
