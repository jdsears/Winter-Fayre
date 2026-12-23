// The awards, arranged for a page (server/awards.js).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { awardsOf, groupsOf, winnerIn } from '../server/awards.js'
import { AWARDS, YEARS } from './support/invented.js'

const entries = AWARDS.flatMap(([award, category, detail, winners]) => winners.flatMap((winner, i) => (winner ? [{ year: YEARS[i], award, category, detail, winner }] : [])))

test('each award is a table: what it is given for down the side, the years across', () => {
  const awards = awardsOf(entries)
  assert.deepEqual([...awards.keys()], ['Sports Personality of the Year', 'Players of the Year', 'Team of the Year', 'Community Spirit'])
  const personality = awards.get('Sports Personality of the Year')
  assert.equal(personality.rows.length, 14)
  assert.deepEqual(personality.years, [2023, 2024, 2025, 2026])
  // Every winner that went in comes out, under its own year.
  const out = [...awards.values()].flatMap(a => a.rows.flatMap(r => [...r.winners].map(([year, winner]) => [year, a.name, r.category, r.detail, winner].join('|'))))
  assert.deepEqual(out.sort(), entries.map(e => [e.year, e.award, e.category, e.detail, e.winner].join('|')).sort())
  assert.equal(awardsOf([]).size, 0)
})

test('three years stand side by side, the latest first and the rest after', () => {
  assert.deepEqual(groupsOf([2024, 2025, 2026]), [[2024, 2025, 2026]])
  assert.deepEqual(groupsOf([2023, 2024, 2025, 2026]), [[2024, 2025, 2026], [2023]])
  assert.deepEqual(groupsOf([]), [])
})

test('a year with no winner says why', () => {
  const row = (name) => awardsOf(entries).get('Players of the Year').rows.find(r => r.category === name)
  assert.deepEqual(winnerIn(row('The Newly Invented Cup'), 2024), { words: 'New award', won: false })
  assert.deepEqual(winnerIn(row('The Now and Then Cup'), 2025), { words: 'Not awarded', won: false })
  assert.equal(winnerIn(row('The Now and Then Cup'), 2024).won, true)
})
