// Sums of money, and what is said of them (server/figures.js).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pounds, roughly, priceOf, totalOf, dayAndMonth, progressOf, inWords } from '../server/figures.js'

test('pence are written as pounds, with pence only when there are some', () => {
  assert.equal(pounds(2900000), '£29,000')
  assert.equal(pounds(164900), '£1,649')
  assert.equal(pounds(1250), '£12.50')
  assert.equal(pounds(0), '£0')
})

test('a fund counted by the thing says so, and is left out of a total', () => {
  const tie = { amount: 700, unit: 'a tie' }
  assert.equal(priceOf(tie), '£7 a tie')
  assert.equal(priceOf({ amount: 250000, unit: '' }), '£2,500')
  assert.equal(totalOf([tie, { amount: 250000, unit: '' }, { amount: 50000, unit: '' }]), 300000)
  assert.equal(totalOf([]), 0)
})

test('a wish list is given to the nearest fifty pounds', () => {
  assert.equal(roughly(474900), '£4,750')
  assert.equal(roughly(172400), '£1,700')
})

test('how a fund is doing is shown only with an amount and the day it was true', () => {
  const fund = { amount: 250000, unit: '', raised: null, raisedOn: null }
  assert.equal(progressOf(fund), null)
  assert.equal(progressOf({ ...fund, raised: 40000 }), null)
  assert.deepEqual(progressOf({ ...fund, raised: 40000, raisedOn: '2027-01-12' }), { words: '£400 raised by 12 January', share: 16 })
  // Nothing raised yet is something someone has said, too.
  assert.deepEqual(progressOf({ ...fund, raised: 0, raisedOn: '2027-01-12' }), { words: '£0 raised by 12 January', share: 0 })
  // More than was asked for fills the bar, and a fund counted by the thing has no bar.
  assert.equal(progressOf({ ...fund, raised: 300000, raisedOn: '2027-01-12' }).share, 100)
  assert.equal(progressOf({ amount: 700, unit: 'a tie', raised: 7000, raisedOn: '2027-01-12' }).share, null)
})

test('a day is the day that was typed, in summer and in winter', () => {
  assert.equal(dayAndMonth('2027-07-01'), '1 July')
  assert.equal(dayAndMonth('2027-01-31'), '31 January')
})

test('small numbers are written as words', () => {
  assert.deepEqual([1, 2, 3, 12].map(inWords), ['One', 'Two', 'Three', '12'])
})
