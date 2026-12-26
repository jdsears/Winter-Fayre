// The walk round the fields on the home page (index.js runs it and
// scene.js draws it): where each thing stands, where the camera is for
// each of the page's words, and how far along a scroll is.
//
// It began as the arcade's story (its client/story/path.js), and keeps
// that one's habits: the words are the story and the picture follows
// them. The fields are laid out as they are: the pavilion beyond the
// cricket square, the football pitch to the square's right, the rugby posts
// far off to the right behind the pavilion, and the building the table
// tennis studio is in far off to its left. The studio is a picture of its
// own: the walk crosses quickly to its building, goes in at the windows,
// and comes out again.
//
// Nothing here draws. These are the numbers, so that they can be tested.
// Places are in metres on the ground: x to the right, and y away from the
// near end of the cricket strip, which is at nought. Height is z.

import { follow } from '../stage.js'

export const rad = (d) => d * Math.PI / 180

// The sun: how far round (from x, towards y) and how far up. far.py
// paints the sky and the trees by the same one.
export const SUN_WAY = 75
export const SUN_UP = 6.2
// The light that falls comes from a little higher, so that no shadow runs
// on for ever.
export const LIGHT_UP = 11

export const PLACES = {
  pavilion: { x: 12, y: 62, turn: rad(-4) },
  goals: { x: 21, y: 31, turn: rad(-16) },
  // The building the studio is in: the foot of its wall, before the window
  // that the walk goes in at. It faces the way that turn says.
  tables: { x: -90, y: 52, turn: rad(-12) },
  posts: { x: 55, y: 76, turn: rad(-9) },
  water: { x: 4.4, y: 9, turn: rad(172) },
  covers: { x: -6.4, y: 8.4, turn: 0 },
}
// How wide the path is under the studio's windows.
export const PATH = 1.9
// The great trees by the way: how they are drawn is evening.js's. The first
// two are the ones by the pavilion, and the last two are by the studio.
export const TREES = [
  { kind: 'great', x: 3.5, y: 82, wide: 40, middle: 14.4 },
  { kind: 'beech', x: 37, y: 84, wide: 31, middle: 11.4 },
  { kind: 'great', x: 74, y: 118, wide: 36, middle: 13.0, about: true },
  { kind: 'beech', x: -24, y: 92, wide: 29, middle: 10.7, about: true },
  { kind: 'great', x: -112, y: 28, wide: 30, middle: 10.8, about: true },
  { kind: 'beech', x: -113, y: 76, wide: 24, middle: 8.8 },
]
// What the PSA has paid for, or is raising for, that can be walked to.
// server/render/pictures.js says which project each is. One that is not
// here is read without the camera moving.
export const THINGS = ['goals', 'tables', 'posts', 'water', 'covers']

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const lerp = (a, b, k) => a + (b - a) * k
const smooth = (k) => k * k * (3 - 2 * k)
const mix3 = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k) })

// The camera close to a thing: how far it stands off, what it looks at
// (both measured from the thing) and how wide its lens is.
const NEAR = {
  goals: { off: { x: -6.4, y: -11.2, z: 1.75 }, look: { x: -0.2, y: 0.6, z: 1.45 }, fov: 40 },
  // From beside one of them, near enough to read what is on it.
  posts: { off: { x: 4.5, y: -5.8, z: 1.3 }, look: { x: 0.2, y: 0.2, z: 2.3 }, fov: 52 },
  water: { off: { x: -8.6, y: -8.2, z: 1.5 }, look: { x: -2.4, y: 0, z: 1.35 }, fov: 42 },
  covers: { off: { x: -6.6, y: -13.2, z: 2.7 }, look: { x: 0.2, y: -0.6, z: 0.9 }, fov: 42 },
}

// The camera at a stop: { pos, look, fov }. aspect is the picture's width
// over its height: in a narrow one the camera stands further back, so
// that what it is looking at is still whole.
export function viewOf(stop, aspect = 1.1) {
  const back = aspect < 1.1 ? 1 + (1.1 - Math.max(0.5, aspect)) * 0.85 : 1
  if (stop === 'hello') {
    // It opens as the picture at the head of the page does: low at the
    // near end of the strip, the pavilion beyond, and the sun between the
    // two great trees.
    return { pos: { x: -1.7, y: -7.6, z: 1.45 }, look: { x: 3.6, y: 40, z: 5.2 }, fov: aspect > 1.3 ? 40 : 46 }
  }
  if (stop === 'give') {
    // And closes on the whole of it, from above the near end.
    const half = Math.tan(rad(48) / 2) * Math.max(0.55, aspect)
    const away = clamp(20 / half, 30, 64)
    return { pos: { x: 6 - away * 0.42, y: 16 - away * 0.86, z: away * 0.30 }, look: { x: 9, y: 30, z: 0.5 }, fov: 48 }
  }
  if (stop === INDOORS) return atTheWindow()
  const at = PLACES[stop], near = NEAR[stop]
  if (!at || !near) return viewOf('give', aspect)
  return {
    pos: { x: at.x + near.off.x * back, y: at.y + near.off.y * back, z: near.off.z * (0.6 + 0.4 * back) },
    look: { x: at.x + near.look.x, y: at.y + near.look.y, z: near.look.z },
    fov: near.fov,
  }
}

// Which way a camera is turned: round, up, and how far off is what it is
// looking at.
const aimOf = ({ pos, look }) => {
  const x = look.x - pos.x, y = look.y - pos.y, z = look.z - pos.z
  return { way: Math.atan2(y, x), up: Math.atan2(z, Math.hypot(x, y)), off: Math.hypot(x, y, z) }
}

// The camera for a place along the way: t runs from 0 at the first stop
// to one less than there are stops at the last. Between two it eases out
// of one and into the next, so that it rests at each, and it rises on the
// way as a camera on a crane would: higher, the further it has to go. It
// turns as a head does, from one thing to the next with the horizon always
// in the picture, and looks down a little from up there.
export function viewAt(t, stops, aspect = 1.1) {
  const last = stops.length - 1
  if (last < 1) return viewOf(stops[0] || 'hello', aspect)
  const at = clamp(Number.isFinite(t) ? t : 0, 0, last)
  const i = Math.min(last - 1, Math.floor(at))
  if (stops[i + 1] === INDOORS) return flight(viewOf(stops[i], aspect), (at - i) / (1 - WITHIN))
  if (stops[i] === INDOORS) return flight(viewOf(stops[i + 1], aspect), (at - i - WITHIN) / (1 - WITHIN), true)
  const k = smooth(at - i)
  const a = viewOf(stops[i], aspect)
  const b = viewOf(stops[i + 1], aspect)
  const pos = mix3(a.pos, b.pos, k)
  const far = Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y)
  const rise = Math.sin(k * Math.PI) * clamp(far * 0.085 - Math.abs(a.pos.z - b.pos.z) * 0.3, 0.5, 7)
  pos.z += rise
  const from = aimOf(a), to = aimOf(b)
  const way = lerp(from.way, to.way, k), up = lerp(from.up, to.up, k) - rise * rad(1.2), off = lerp(from.off, to.off, k)
  const look = { x: pos.x + Math.cos(way) * Math.cos(up) * off, y: pos.y + Math.sin(way) * Math.cos(up) * off, z: pos.z + Math.sin(up) * off }
  return { pos, look, fov: lerp(a.fov, b.fov, k) }
}

// ------------------------------------------------------------- the studio

export const INDOORS = 'tables'
// How near to that stop the walk is indoors: the rest of the way between it
// and the ones on either side of it is spent getting there.
export const WITHIN = 0.4

const out = (from, far, z) => ({ x: from.x + Math.cos(from.turn) * far, y: from.y + Math.sin(from.turn) * far, z })

// The camera at the studio's window, before the middle pane of it.
function atTheWindow() {
  return { pos: out(PLACES[INDOORS], 1.1, 1.72), look: { ...PLACES[INDOORS], z: 1.72 }, fov: 46 }
}

// Across the fields to the studio, or away from it (k from 0 to 1). It is
// far off to the left of everything else, so this is quick. The camera
// leaves where it was as a crane would, swings round to see where it is
// going, and is still moving as it reaches the window. When it comes out
// it is looking over the fields, and it slows down to rest at the next
// stop. It keeps to the front of the pavilion on the way.
function flight(stop, k, away = false) {
  k = clamp(k, 0, 1)
  const window_ = atTheWindow(), studio = PLACES[INDOORS]
  const round = { x: stop.pos.x - 20, y: Math.min(stop.pos.y, 34), z: 8 }
  const before = out(studio, 46, 6)
  const from = away ? window_ : stop, to = away ? stop : window_
  const [a, b] = away ? [before, round] : [round, before]
  // How far along it is: at rest at the stop, and not at the window.
  const s = away ? smooth(k) + 0.45 * (k ** 3 - 2 * k * k + k) : smooth(k) + 0.35 * (k ** 3 - k * k)
  const u = 1 - s, on = (axis) => u ** 3 * from.pos[axis] + 3 * u * u * s * a[axis] + 3 * u * s * s * b[axis] + s ** 3 * to.pos[axis]
  const pos = { x: on('x'), y: on('y'), z: on('z') }
  // The head turns first on the way there, and as it goes on the way back.
  const near = away ? 1 - smooth(k) : smooth(clamp(k * 1.5, 0, 1))
  const rest = aimOf(stop)
  const there = away
    ? { way: Math.max(rad(-8), Math.atan2(stop.pos.y - window_.pos.y, stop.pos.x - window_.pos.x)), up: rad(-2) }
    : { way: studio.turn + Math.PI, up: Math.atan2(1.72 - pos.z, Math.hypot(studio.x - pos.x, studio.y - pos.y) + 1) }
  const way = lerp(rest.way, there.way, near), up = lerp(rest.up, there.up, near) - (away ? Math.sin(k * Math.PI) * rad(4) : 0), off = lerp(rest.off, 12, near)
  return {
    pos,
    look: { x: pos.x + Math.cos(way) * Math.cos(up) * off, y: pos.y + Math.sin(way) * Math.cos(up) * off, z: pos.z + Math.sin(up) * off },
    fov: lerp(stop.fov, window_.fov, near) + Math.sin(k * Math.PI) * 5,
  }
}

// Whether it is the studio that is drawn, how much of it is hidden by the
// dark on the way in and out (0 to 1), and how far through it the walk is:
// -1 as it goes in, 0 at the stop, where the picture is at rest, and 1 as
// it leaves. The dark is the page's own plum. It falls as the camera
// reaches the glass, for a moment, and has lifted by the time the studio's
// words are being read.
export function indoors(t, stops) {
  const i = stops.indexOf(INDOORS)
  const by = i < 0 || !Number.isFinite(t) ? 2 : t - i
  const past = Math.abs(by) - WITHIN
  return {
    within: past < 0,
    dark: smooth(clamp(past < 0 ? (0.13 + past) / 0.11 : (0.09 - past) / 0.07, 0, 1)),
    by: clamp(by / WITHIN, -1, 1),
  }
}

// How the picture catches up with the words (follow, in ../stage.js). The
// way to the studio is so long that after one flick of a finger it would be
// over in a blur, so the camera takes about a second and a half to go there
// or to come back, and no less. Where the words have gone on well past it,
// it goes after them as quickly as ever.
export function keepUp(shown, target, dt, stops) {
  const next = follow(shown, target, dt), i = stops.indexOf(INDOORS)
  if (i < 0 || Math.abs((shown + next) / 2 - i) >= 1) return next
  const most = Math.max(0, dt) * (0.7 + 4 * Math.max(0, Math.abs(target - shown) - 1.1))
  return shown + clamp(next - shown, -most, most)
}

// The camera in the studio. The room was painted from one place
// (assets/3d/studio.py), and at the stop that is where the camera is: so
// that what is seen is the painting itself, whatever the shape of the
// screen. It comes in from a step behind there, and goes on past it. Which
// way it looks and how wide its lens is follow the shape of the picture: a
// narrow one turns to the nearest table, and one that is wide and low is
// never opened wider than was painted (most: half of it across, as a
// tangent).
export function viewIn(by, aspect, { eye, way, up }, most = 0.67) {
  const k = by * by, turn = way - 2.2 - clamp((1.1 - aspect) * 5, 0, 2.5)
  const lens = Math.min(Math.tan(rad(42 + clamp((1.21 - aspect) * 14, 0, 4.5)) / 2), most / aspect)
  const go = by < 0 ? { on: -1.1 * k, side: 0.22 * k, up: 0.10 * k } : { on: 1.35 * k, side: -0.10 * k, up: 0.40 * k }
  const c = Math.cos(rad(way)), s = Math.sin(rad(way))
  return {
    pos: { x: eye[0] + c * go.on - s * go.side, y: eye[1] + s * go.on + c * go.side, z: eye[2] + go.up },
    way: turn,
    up: up + 1 + (by < 0 ? 2.2 : -5) * k,
    fov: 2 * Math.atan(lens) / rad(1),
  }
}

// How far along a scroll is. focus is where on the screen the words are
// being read (pixels from the top); centres are the middles of the
// stops on the screen, top to bottom.
export function progressAt(focus, centres) {
  const n = centres.length
  if (!n || !(focus > centres[0])) return 0
  for (let i = 0; i < n - 1; i++) {
    const a = centres[i]
    const b = centres[i + 1]
    if (focus <= b) return b > a ? i + (focus - a) / (b - a) : i + 1
  }
  return n - 1
}

// How near the walk is to a stop: 1 when it is there, 0 when it is at the
// one before or after.
export const nearness = (t, i) => smooth(clamp(1.35 - Math.abs(t - i) * 1.35, 0, 1))
