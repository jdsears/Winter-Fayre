import { expect, test } from 'vitest'
import { EDGE, TURN, fromFields, layOut, onFields, settled, slabAt, turned, viewOf } from './plan.js'
import { PLACES } from '../walk/plan.js'
import { seen } from '../../tests/support/seen.js'

const terrace = (rows, columns) => Array.from({ length: rows * columns }, (_, i) => ({ row: 1 + Math.floor(i / columns), column: 1 + i % columns }))
const SIXTY = layOut(terrace(6, 10))
const ASPECTS = [0.72, 0.92, 1.13, 1.6, 2.2, 3.2, 4.4]

test('sixty slabs of a metre lie in six rows of ten, with the first row by the pavilion', () => {
  expect(SIXTY).toMatchObject({ rows: 6, columns: 10, side: 1 })
  expect(SIXTY.at[0]).toEqual({ x: -4.5, y: EDGE - 0.5 })
  expect(SIXTY.at[59]).toEqual({ x: 4.5, y: EDGE - 5.5 })
  expect(SIXTY.near).toBeCloseTo(EDGE - 6)
})

test('however many there are, they are squares on the same piece of ground', () => {
  for (const [rows, columns] of [[1, 1], [3, 4], [6, 10], [10, 6], [12, 20], [50, 50]]) {
    const plan = layOut(terrace(rows, columns))
    expect(plan.side * columns).toBeLessThanOrEqual(10.0001)
    expect(plan.side * rows).toBeLessThanOrEqual(6.0001)
    for (const { x, y } of plan.at) { expect(Math.abs(x)).toBeLessThan(5); expect(y).toBeLessThan(EDGE); expect(y).toBeGreaterThan(EDGE - 6) }
  }
  expect(layOut([]).at).toEqual([])
})

test('a finger anywhere on a slab finds that one, and none off the terrace or where one is missing', () => {
  for (const plan of [SIXTY, layOut(terrace(4, 7))]) {
    plan.at.forEach(({ x, y }, i) => { for (const [dx, dy] of [[0, 0], [0.49, 0.49], [-0.49, 0.4], [0.2, -0.49]]) expect(slabAt(plan, x + dx * plan.side, y + dy * plan.side)).toBe(i) })
    for (const [x, y] of [[0, EDGE + 0.2], [0, plan.near - 0.2], [plan.columns * plan.side / 2 + 0.1, EDGE - 1], [-99, 4]]) expect(slabAt(plan, x, y)).toBe(-1)
  }
  expect(slabAt(layOut([{ row: 1, column: 1 }, { row: 2, column: 2 }]), 0.4, EDGE - 0.4)).toBe(-1)
})

test('a slab is lifted clear as it goes over, and lies flat at both ends', () => {
  expect(turned(0)).toEqual({ lift: 0, round: 0 })
  expect(turned(1).lift).toBeCloseTo(0, 5)
  expect(turned(1).round).toBe(1)
  let was = 0
  for (let k = 0; k <= 1.0001; k += 0.01) {
    const { lift, round } = turned(k)
    // Its corners never go through the ground, or through its neighbours.
    expect(lift).toBeGreaterThan(Math.abs(Math.sin(Math.PI * round)) * 0.485 - 0.03)
    expect(round).toBeGreaterThanOrEqual(was)
    was = round
  }
  for (let s = -1; s < 3; s += 0.05) { expect(settled(s)).toBeGreaterThanOrEqual(0); expect(settled(s)).toBeLessThan(0.03) }
  expect(TURN).toBeLessThan(1.5)
})

test('the whole terrace is in the picture, with the pavilion and the sky over it', () => {
  for (const aspect of ASPECTS) for (const down of [-0.5, 0, 0.5, 1, 2]) {
    const v = viewOf(SIXTY, aspect, { down })
    for (const [x, y] of [[-5, EDGE], [5, EDGE], [-5, SIXTY.near], [5, SIXTY.near]]) {
      const s = seen(v, aspect, { x, y })
      expect(s.deep).toBeGreaterThan(0)
      expect(Math.abs(s.across), `${aspect} ${down}`).toBeLessThan(1)
      expect(Math.abs(s.up), `${aspect} ${down}`).toBeLessThan(1)
    }
    // The ridge of the roof, and room above it.
    expect(seen(v, aspect, { x: 0, y: 0, z: 4.6 }).up).toBeLessThan(0.62)
  }
})

test('a slab that is picked is brought to the middle, below the pavilion', () => {
  for (const aspect of ASPECTS) for (const plan of [SIXTY, layOut(terrace(12, 20))]) plan.at.forEach(({ x, y }, slab) => {
    const v = viewOf(plan, aspect, { slab, down: 0.5 })
    const s = seen(v, aspect, { x, y })
    expect(Math.abs(s.across)).toBeLessThan(0.5)
    expect(s.up).toBeLessThan(-0.2)
    expect(s.up).toBeGreaterThan(-0.85)
    expect(v.pos.z).toBeGreaterThan(1)
  })
})

test('the pavilion stands where the walk has it', () => {
  const { x, y } = PLACES.pavilion
  expect(onFields({ x: 0, y: 0, z: 2 })).toEqual({ x, y, z: 2 })
  for (const at of [{ x: 3, y: -7, z: 1 }, { x: -5, y: -11, z: 0 }]) { const there = fromFields(onFields(at)); for (const k of ['x', 'y', 'z']) expect(there[k]).toBeCloseTo(at[k], 9) }
  // Its front is towards someone on the cricket square.
  expect(onFields({ x: 0, y: -3.2, z: 0 }).y).toBeLessThan(y - 3)
})
