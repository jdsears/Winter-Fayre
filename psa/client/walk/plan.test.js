import { expect, test } from 'vitest'
import { INDOORS, PLACES, THINGS, TREES, WITHIN, indoors, keepUp, nearness, progressAt, viewAt, viewIn, viewOf } from './plan.js'
import { follow } from '../stage.js'
import STUDIO from '../../assets/walk/studio.js'

const STOPS = ['hello', 'goals', 'tables', 'posts', 'water', 'covers', 'give']
const ASPECTS = [0.75, 0.95, 1.1, 1.6, 2.2]
const ORDERS = [STOPS, ['hello', 'water', 'posts', 'tables', 'goals', 'covers', 'give'], ['hello', 'tables', 'give'], ['hello', 'goals', 'posts', 'tables', 'give']]
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

test('everything that can be walked to has a place, and nothing else has one but the pavilion', () => {
  expect(Object.keys(PLACES).sort()).toEqual([...THINGS, 'pavilion'].sort())
})

test('at each stop the thing is in the middle of the picture, on any shape of screen', () => {
  for (const aspect of ASPECTS) {
    // The tables are indoors, in a picture of their own: see below.
    for (const stop of THINGS.filter(s => s !== INDOORS)) {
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
  for (const aspect of ASPECTS) {
    STOPS.forEach((stop, i) => {
      const at = viewAt(i, STOPS, aspect), should = viewOf(stop, aspect)
      expect(far(at.pos, should.pos)).toBeLessThan(1e-9)
      if (stop !== INDOORS) expect(far(at.look, should.look)).toBeLessThan(1e-9)
    })
  }
  expect(viewOf('something an admin added')).toEqual(viewOf('give'))
  expect(viewAt(0, ['hello'])).toEqual(viewOf('hello'))
  expect(viewAt(0, [])).toEqual(viewOf('hello'))
})

const deg = Math.PI / 180
const wayOf = ({ pos, look }) => Math.atan2(look.y - pos.y, look.x - pos.x) / deg
// Where something is as the studio's building has it: how far out from the
// wall, and how far along it from the window that the walk goes in at.
const fromTheWall = ({ x, y }) => {
  const { x: X, y: Y, turn } = PLACES[INDOORS], c = Math.cos(turn), s = Math.sin(turn)
  return { out: (x - X) * c + (y - Y) * s, along: (y - Y) * c - (x - X) * s }
}

test('the way between is smooth, over the grass, and never through a building or a tree', () => {
  const orders = [STOPS, ['hello', 'water', 'posts', 'tables', 'goals', 'covers', 'give'], ['hello', 'tables', 'covers'], ['hello', 'posts', 'goals', 'give'], ['hello', 'covers', 'tables', 'water', 'something added', 'give'], ['hello', 'something added', 'tables', 'give']]
  for (const stops of orders) {
    for (const aspect of ASPECTS) {
      let last = viewAt(0, stops, aspect)
      for (let t = 0; t <= stops.length - 1; t += 0.005) {
        const v = viewAt(t, stops, aspect), said = `${stops} at ${t.toFixed(3)}, ${aspect}`
        if (indoors(t, stops).within) { last = v; continue } // another picture
        // It is a long way to the studio, and so it is quick.
        const flies = Math.abs(t - stops.indexOf(INDOORS)) < 1 && stops.includes(INDOORS)
        expect(far(v.pos, last.pos), said).toBeLessThan(flies ? 2.3 : 1)
        expect(Math.abs(wayOf(v) - wayOf(last)), said).toBeLessThan(flies ? 2.6 : 1.4)
        expect(v.pos.z, said).toBeGreaterThan(1)
        const { x, y } = PLACES.pavilion
        expect(Math.abs(v.pos.x - x) < 10.5 && Math.abs(v.pos.y - y) < 4.5 && v.pos.z < 5, said).toBe(false)
        expect(fromTheWall(v.pos).out, said).toBeGreaterThan(1)
        for (const tree of TREES) expect(Math.hypot(v.pos.x - tree.x, v.pos.y - tree.y), said).toBeGreaterThan(tree.wide * 0.42)
        // It looks towards the evening sun, and never round at where
        // nothing has been painted. On the way to the studio it looks at
        // that, and on the way back out over the fields.
        expect(Math.abs(wayOf(v) - 75), said).toBeLessThan(flies ? 95 : 62)
        // And the horizon is in the picture, below its top eighth.
        const up = Math.atan2(v.look.z - v.pos.z, Math.hypot(v.look.x - v.pos.x, v.look.y - v.pos.y))
        expect(Math.tan(-up) / Math.tan(v.fov * Math.PI / 360), said).toBeLessThan(0.75)
        last = v
      }
    }
  }
})

test('the studio is far to the left of the pavilion, and the walk goes all the way to its window', () => {
  const { pavilion, tables } = PLACES
  expect(pavilion.x - tables.x).toBeGreaterThan(90)
  for (const stops of ORDERS) {
    const i = stops.indexOf(INDOORS)
    for (const aspect of ASPECTS) {
      // It leaves the last stop at rest, and arrives moving.
      const pace = (a, b) => far(viewAt(a, stops, aspect).pos, viewAt(b, stops, aspect).pos)
      expect(pace(i - 1, i - 0.995)).toBeLessThan(0.05)
      expect(pace(i + 0.995, i + 1)).toBeLessThan(0.05)
      // At the glass, when it is dark, it looks straight in through the
      // middle of the window.
      const there = viewAt(i - WITHIN, stops, aspect), at = fromTheWall(there.pos)
      expect(at.out).toBeLessThan(1.5)
      expect(Math.abs(at.along)).toBeLessThan(0.1)
      expect(Math.abs(wayOf(there) - 180 - tables.turn / deg)).toBeLessThan(0.5)
      // And the building is what it looks at for the second half of the way.
      for (let k = 0.5; k < 1; k += 0.05) {
        const v = viewAt(i - 1 + k * (1 - WITHIN), stops, aspect)
        const off = Math.abs(wayOf(v) - (Math.atan2(tables.y - v.pos.y, tables.x - v.pos.x) / deg + 360) % 360)
        expect(off, `${stops} at ${k.toFixed(2)}, ${aspect}`).toBeLessThan(Math.atan(Math.tan(v.fov / 2 * deg) * aspect) / deg * 0.8)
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

test('the way to the studio is quick and never a blur, and the picture is never left behind', () => {
  // How long it takes to come to rest where the words are, in seconds.
  const takes = (from, to, stops = STOPS) => {
    let at = from, s = 0
    for (; Math.abs(at - to) > 0.02 && s < 9; s += 1 / 60) {
      const next = keepUp(at, to, 1 / 60, stops)
      expect(Math.abs(next - to)).toBeLessThan(Math.abs(at - to))
      at = next
    }
    return s
  }
  for (const [from, to] of [[1, 2], [2, 1], [2, 3], [3, 2]]) {
    expect(takes(from, to)).toBeGreaterThan(1.3)
    expect(takes(from, to)).toBeLessThan(1.8)
  }
  // From one end of the walk to the other in one go, it does not dawdle.
  expect(takes(0, 6)).toBeLessThan(1.6)
  expect(takes(6, 0)).toBeLessThan(1.6)
  // And everywhere else it is as it was.
  expect(keepUp(4, 5, 1 / 60, STOPS)).toBe(follow(4, 5, 1 / 60))
  expect(keepUp(1, 2, 1 / 60, STOPS.filter(s => s !== INDOORS))).toBe(follow(1, 2, 1 / 60))
  expect(keepUp(1.4, 2, 0, STOPS)).toBe(1.4)
})

test('a thing is near only from the stop before it', () => {
  expect(nearness(5, 5)).toBe(1)
  expect(nearness(4, 5)).toBe(0)
  expect(nearness(0, 5)).toBe(0)
  expect(nearness(4.7, 5)).toBeGreaterThan(nearness(4.4, 5))
})

// ---- the tables, which are indoors


test('the picture is clear at every stop, and dark whenever it goes in or out', () => {
  for (const stops of ORDERS) {
    stops.forEach((stop, i) => expect(indoors(i, stops)).toMatchObject({ within: stop === INDOORS, dark: 0 }))
    let last = indoors(0, stops), changes = 0
    for (let t = 0; t <= stops.length - 1; t += 0.002) {
      const now = indoors(t, stops)
      if (now.within !== last.within) { changes++; expect(Math.min(now.dark, last.dark), `${stops} at ${t}`).toBe(1) }
      expect(Math.abs(now.dark - last.dark)).toBeLessThan(0.05)
      expect(Math.abs(now.by)).toBeLessThanOrEqual(1)
      last = now
    }
    expect(changes).toBe(2)
    expect(indoors(stops.indexOf(INDOORS), stops).by).toBe(0)
  }
})

test('with the tables hidden from the page, the walk never goes in', () => {
  const stops = STOPS.filter(s => s !== INDOORS)
  for (let t = 0; t <= stops.length - 1; t += 0.05) expect(indoors(t, stops)).toMatchObject({ within: false, dark: 0 })
  expect(indoors(NaN, STOPS)).toMatchObject({ within: false, dark: 0 })
})

test('in the studio the camera is where it was painted from, and shows nothing that was not painted', () => {
  const { eye, way, up, fov, shape, room } = STUDIO
  const half = Math.tan(fov / 2 * deg)
  // Which way things are across, up and ahead, for a camera turned so.
  const turned = (way_, up_) => {
    const a = way_ * deg, b = up_ * deg
    const ahead = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)], right = [Math.sin(a), -Math.cos(a), 0]
    return { ahead, right, above: [right[1] * ahead[2] - right[2] * ahead[1], right[2] * ahead[0] - right[0] * ahead[2], right[0] * ahead[1] - right[1] * ahead[0]] }
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const from = turned(way, up)
  // On a wide screen everything is set a little to the right, and the left
  // tenth of the picture is behind the band (.walking .stage::after).
  for (const [aspects, most, edges, [l, , r]] of [[[1.05, 1.21, 1.6, 2.4, 4.6], 0.67, [-0.96, 0, 0.84], STUDIO.large.room], [[0.75, 0.92, 1.12, 1.4, 2.4], 0.56, [-1, 0, 1], STUDIO.small.room]]) {
    for (const aspect of aspects) {
      const rest = viewIn(0, aspect, STUDIO, most)
      expect([rest.pos.x, rest.pos.y, rest.pos.z]).toEqual(eye)
      for (let by = -1; by <= 1; by += 0.02) {
        if (indoors(2 + by * WITHIN, STOPS).dark > 0.6) continue // hidden
        const v = viewIn(by, aspect, STUDIO, most), at = [v.pos.x, v.pos.y, v.pos.z], see = turned(v.way, v.up), lens = Math.tan(v.fov / 2 * deg)
        expect(at[0]).toBeGreaterThan(room.left + 0.5)
        expect(at[0]).toBeLessThan(room.wall - 0.5)
        expect(at[2]).toBeLessThan(room.high - 0.3)
        for (const x of edges) {
          for (const y of [-1, 1]) {
            const go = [0, 1, 2].map(k => see.ahead[k] + see.right[k] * x * lens * aspect + see.above[k] * y * lens)
            // Where that corner of the picture meets the room.
            const reach = Math.min(...[[0, room.left], [0, room.wall], [1, room.far], [2, 0], [2, room.high]].map(([k, w]) => (w - at[k]) / go[k]).filter(d => d > 0))
            const to = at.map((v_, k) => v_ + go[k] * reach - eye[k]), away = dot(to, from.ahead)
            expect(away).toBeGreaterThan(0)
            const across = dot(to, from.right) / away / (half * shape) / 2 + 0.5, high = Math.abs(dot(to, from.above) / away / half)
            const said = `by ${by.toFixed(2)} at ${aspect}, corner ${x}, ${y}`
            expect(high, said).toBeLessThan(1)
            expect(across, said).toBeGreaterThan(l)
            expect(across, said).toBeLessThan(r)
          }
        }
      }
    }
  }
})
