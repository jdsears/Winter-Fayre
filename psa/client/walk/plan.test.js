import { expect, test } from 'vitest'
import { PLACES, THINGS, nearness, progressAt, viewAt, viewOf } from './plan.js'

const STOPS = ['hello', 'goals', 'tables', 'posts', 'water', 'covers', 'give']
const ASPECTS = [0.75, 0.95, 1.1, 1.6, 2.2]
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

test('everything that can be walked to has a place, and nothing else has one but the pavilion', () => {
  expect(Object.keys(PLACES).sort()).toEqual([...THINGS, 'pavilion'].sort())
})

test('at each stop the thing is in the middle of the picture, on any shape of screen', () => {
  for (const aspect of ASPECTS) {
    for (const stop of THINGS) {
      const { pos, look, fov } = viewOf(stop, aspect)
      const at = { ...PLACES[stop], z: 1 }
      // How far the thing is from the middle, in degrees across and up.
      const across = Math.abs(Math.atan2(look.y - pos.y, look.x - pos.x) - Math.atan2(at.y - pos.y, at.x - pos.x)) * 180 / Math.PI
      const half = Math.atan(Math.tan(fov * Math.PI / 360) * aspect) * 180 / Math.PI
      expect(across, `${stop} at ${aspect}`).toBeLessThan(half * 0.6)
      expect(Math.hypot(at.x - pos.x, at.y - pos.y)).toBeGreaterThan(6)
      expect(Math.hypot(at.x - pos.x, at.y - pos.y)).toBeLessThan(28)
      expect(pos.z).toBeGreaterThan(1)
    }
  }
})

test('it stops where it should, and a stop with no place shows the whole field', () => {
  for (const aspect of ASPECTS) for (const part of ['pos', 'look']) STOPS.forEach((stop, i) => expect(far(viewAt(i, STOPS, aspect)[part], viewOf(stop, aspect)[part])).toBeLessThan(1e-9))
  expect(viewOf('something an admin added')).toEqual(viewOf('give'))
  expect(viewAt(0, ['hello'])).toEqual(viewOf('hello'))
  expect(viewAt(0, [])).toEqual(viewOf('hello'))
})

test('the way between is smooth, over the grass, and never through the pavilion or a tree', () => {
  const orders = [STOPS, ['hello', 'water', 'posts', 'tables', 'goals', 'covers', 'give'], ['hello', 'tables', 'covers'], ['hello', 'posts', 'goals', 'give']]
  for (const stops of orders) {
    for (const aspect of ASPECTS) {
      let last = viewAt(0, stops, aspect)
      for (let t = 0; t <= stops.length - 1; t += 0.005) {
        const v = viewAt(t, stops, aspect)
        expect(far(v.pos, last.pos)).toBeLessThan(1)
        expect(v.pos.z).toBeGreaterThan(1)
        const { x, y } = PLACES.pavilion
        expect(Math.abs(v.pos.x - x) < 10.5 && Math.abs(v.pos.y - y) < 4.5 && v.pos.z < 5, `${stops} at ${t}`).toBe(false)
        for (const [tx, ty] of [[3.5, 82], [37, 84]]) expect(Math.hypot(v.pos.x - tx, v.pos.y - ty)).toBeGreaterThan(17)
        // It looks towards the evening sun, and never round at where
        // nothing has been painted.
        const way = Math.atan2(v.look.y - v.pos.y, v.look.x - v.pos.x) * 180 / Math.PI
        expect(Math.abs(way - 75)).toBeLessThan(62)
        // And the horizon is in the picture, below its top eighth.
        const up = Math.atan2(v.look.z - v.pos.z, Math.hypot(v.look.x - v.pos.x, v.look.y - v.pos.y))
        expect(Math.tan(-up) / Math.tan(v.fov * Math.PI / 360), `${stops} at ${t}`).toBeLessThan(0.75)
        last = v
      }
    }
  }
})

test('a place out of range, or no number at all, is the nearest stop', () => {
  expect(viewAt(-3, STOPS)).toEqual(viewAt(0, STOPS))
  expect(viewAt(99, STOPS).pos).toEqual(viewOf('give').pos)
  expect(viewAt(NaN, STOPS)).toEqual(viewAt(0, STOPS))
})

test('how far along follows the words past the line they are read at', () => {
  const centres = [100, 500, 900]
  expect(progressAt(0, centres)).toBe(0)
  expect(progressAt(100, centres)).toBe(0)
  expect(progressAt(300, centres)).toBe(0.5)
  expect(progressAt(500, centres)).toBe(1)
  expect(progressAt(700, centres)).toBe(1.5)
  expect(progressAt(5000, centres)).toBe(2)
  expect(progressAt(50, [])).toBe(0)
  expect(progressAt(NaN, centres)).toBe(0)
})

test('a thing is near only from the stop before it', () => {
  expect(nearness(5, 5)).toBe(1)
  expect(nearness(4, 5)).toBe(0)
  expect(nearness(0, 5)).toBe(0)
  expect(nearness(4.7, 5)).toBeGreaterThan(nearness(4.4, 5))
})
