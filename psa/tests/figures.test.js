// Sums of money and what is said of them (server/figures.js), and days
// (server/days.js).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pounds, roughly, priceOf, totalOf, progressOf, inWords, listed, inSentence } from '../server/figures.js'
import { dayOf, dayAndMonth, fullDay, whenOf } from '../server/days.js'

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
  assert.equal(fullDay('2027-01-01'), '1 January 2027')
})

test('the day it is, is the day it is in the UK', () => {
  assert.equal(dayOf('2027-01-12T23:30:00Z'), '2027-01-12')
  assert.equal(dayOf('2027-06-12T23:30:00Z'), '2027-06-13')
})

test('an event says when it is in its own words, or gives its date', () => {
  assert.equal(whenOf({ happens: 'Most Saturdays', onDay: null }), 'Most Saturdays')
  assert.equal(whenOf({ happens: '', onDay: '2027-06-19' }), '19 June')
  assert.equal(whenOf({ happens: '', onDay: null }), '')
})

test('small numbers are written as words', () => {
  assert.deepEqual([1, 2, 3, 12].map(inWords), ['One', 'Two', 'Three', '12'])
})

test('a list is written as it would be said', () => {
  assert.equal(listed([]), '')
  assert.equal(listed(['a']), 'a')
  assert.equal(listed(['a', 'b']), 'a and b')
  assert.equal(listed(['a', 'b', 'c']), 'a, b and c')
})

test('a project has a small letter inside a sentence, unless it is a name', () => {
  for (const [name, said] of [['Cricket covers', 'cricket covers'], ['Football box goals', 'football box goals'], ['Goalposts', 'goalposts'], ['Sports Day', 'Sports Day'], ['Colours Legacy Fund', 'Colours Legacy Fund'], ['PSA shop', 'PSA shop'], ['1st XI dugouts', '1st XI dugouts'], ['New covers for the AstroTurf', 'new covers for the AstroTurf'], ['Under 13s kit', 'under 13s kit'], ['T-shirts', 'T-shirts']]) assert.equal(inSentence(name), said)
})
