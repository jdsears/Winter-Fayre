// The pavilion's terrace in 3D (index.js runs it and scene.js draws it):
// where each slab lies, which one a finger is on, how one turns over, and
// where the camera is.
//
// Nothing here draws. These are the numbers, so that they can be tested.
// Places are in metres from the middle of the pavilion: x to the right
// along its front, y away from someone looking at it, and z up. Its front
// wall is at -3.2 (assets/3d/things.py).

import { PLACES, rad } from '../walk/plan.js'

// Where the paving along the front of the pavilion ends and the slabs
// begin, and the ground they are laid on.
export const EDGE = -4.98
const WIDE = 10, DEEP = 6

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const smooth = (k) => { const c = clamp(k, 0, 1); return c * c * c * (c * (c * 6 - 15) + 10) }

// The slabs as the page has them, each { row, column }: row 1 is nearest
// the pavilion, and column 1 is on the left. However many there are, they
// are laid as squares on the same piece of ground.
export function layOut(slabs) {
  const rows = Math.max(1, ...slabs.map(s => s.row))
  const columns = Math.max(1, ...slabs.map(s => s.column))
  const side = Math.min(1.25, WIDE / columns, DEEP / rows)
  const at = slabs.map(({ row, column }) => ({ x: (column - (columns + 1) / 2) * side, y: EDGE - (row - 0.5) * side }))
  const found = new Map(slabs.map(({ row, column }, i) => [`${row} ${column}`, i]))
  return { rows, columns, side, at, near: EDGE - rows * side, found }
}

// Which slab a place on the ground is in, or -1.
export function slabAt(plan, x, y) {
  const row = Math.floor((EDGE - y) / plan.side) + 1
  const column = Math.floor(x / plan.side + plan.columns / 2) + 1
  return plan.found.get(`${row} ${column}`) ?? -1
}

// A slab turning over, from stone at 0 to gold at 1: how high it is, in
// slabs, and how far round. It is lifted clear before it turns, and is
// flat again before it is down.
export const TURN = 1.15
export function turned(k) {
  const c = clamp(k, 0, 1)
  return { lift: Math.sin(Math.PI * c) ** 0.75 * 0.64, round: smooth((c - 0.12) / 0.76) }
}
// What it does in the moment after it lands.
export const settled = (since) => (since >= 0 && since < 0.7 ? Math.abs(Math.sin(since * 14)) * Math.exp(-since * 9) * 0.03 : 0)

// The camera: { pos, look, fov }. aspect is the picture's width over its
// height. With no slab picked it sees the whole terrace with the pavilion
// beyond, from a little to one side, and goes slowly round to the other as
// the page is scrolled (down runs from 0 to 1). With one picked it comes
// in to it.
const LENS = 44
export function viewOf(plan, aspect, { slab = -1, down = 0 } = {}) {
  const half = Math.tan(rad(LENS) / 2)
  const wide = aspect > 1.4
  const along = clamp(down, 0, 1) - 0.4
  if (slab >= 0) {
    const { x, y } = plan.at[slab]
    const off = wide ? 6.4 : 7.2, high = off * 0.42
    // The slab lies in the lower part of the picture, with the pavilion
    // and the last of the light over it.
    const tilt = Math.atan2(high, off) - rad(LENS) / 2 * 0.60
    return {
      pos: { x: x * 0.72 + along * 1.6, y: y - off, z: high },
      look: { x: x * 0.93, y: y - off + 9 * Math.cos(tilt), z: high - 9 * Math.sin(tilt) },
      fov: LENS,
    }
  }
  const across = plan.columns * plan.side
  const off = Math.max(11.4, (across + 1.5) / (2 * half * Math.max(0.4, aspect)))
  const from = rad(28)
  const pos = { x: along * (wide ? 6 : 3), y: plan.near - off * Math.cos(from), z: off * Math.sin(from) }
  // The near edge of the terrace lies just inside the foot of the picture,
  // and its middle stays in the middle.
  const tilt = from - rad(LENS) / 2 * 0.86
  const y = plan.near + plan.rows * plan.side / 2
  return { pos, look: { x: 0, y, z: pos.z - (y - pos.y) * Math.tan(tilt) }, fov: LENS }
}

// From the pavilion's own measurements to the fields' (../walk/plan.js).
const { x: X, y: Y, turn } = PLACES.pavilion
const c = Math.cos(turn), s = Math.sin(turn)
export const onFields = ({ x, y, z }) => ({ x: X + x * c - y * s, y: Y + x * s + y * c, z })
export const fromFields = ({ x, y, z }) => ({ x: (x - X) * c + (y - Y) * s, y: -(x - X) * s + (y - Y) * c, z })
