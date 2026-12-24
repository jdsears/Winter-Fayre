// The walk round the fields on the home page (index.js runs it and
// scene.js draws it): where each thing stands, where the camera is for
// each of the page's words, and how far along a scroll is.
//
// It began as the arcade's story (its client/story/path.js), and keeps
// that one's habits: the words are the story and the picture follows
// them. The fields are laid out as they are: the pavilion beyond the
// cricket square, the football pitch to the square's right, and the
// rugby posts far off to the right behind the pavilion.
//
// Nothing here draws. These are the numbers, so that they can be tested.
// Places are in metres on the ground: x to the right, and y away from the
// near end of the cricket strip, which is at nought. Height is z.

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
  tables: { x: 10.4, y: 54.6, turn: rad(-4) },
  posts: { x: 55, y: 76, turn: rad(-9) },
  water: { x: 4.4, y: 9, turn: rad(172) },
  covers: { x: -6.4, y: 8.4, turn: 0 },
}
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
  tables: { off: { x: -4.0, y: -7.2, z: 1.95 }, look: { x: 0.5, y: 0, z: 1.05 }, fov: 42 },
  posts: { off: { x: -2.9, y: -12.5, z: 1.25 }, look: { x: 0, y: 0, z: 3.7 }, fov: 47 },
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
