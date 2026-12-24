// Where something is in a picture, worked out from the numbers alone:
// across it and up it, each from -1 to 1, and how far off. For the tests
// and the browser check, which have to know where a thing should be.
//   view    { pos, look, fov }, in metres, with x to the right, y away and z up
//   aspect  the picture's width over its height

export function seen({ pos, look, fov }, aspect, { x, y, z = 0 }) {
  const way = Math.atan2(look.y - pos.y, look.x - pos.x)
  const up = Math.atan2(look.z - pos.z, Math.hypot(look.x - pos.x, look.y - pos.y))
  const [dx, dy, dz] = [x - pos.x, y - pos.y, z - pos.z]
  const on = dx * Math.cos(way) + dy * Math.sin(way), right = dx * Math.sin(way) - dy * Math.cos(way)
  const deep = on * Math.cos(up) + dz * Math.sin(up), high = -on * Math.sin(up) + dz * Math.cos(up)
  const half = Math.tan(fov * Math.PI / 360)
  return { across: right / deep / half / aspect, up: high / deep / half, deep }
}
