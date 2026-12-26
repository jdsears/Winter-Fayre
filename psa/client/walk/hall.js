// The building the table tennis studio is in, far off to the left of the
// pavilion, for the walk to come up to and go in at a window of (plan.js
// has where it stands and the way there). Nobody has sent a photograph of
// its outside. It is drawn to go with the one of the studio: the same wall
// of windows, white frames and stout white posts, with the lights on.
//
// It was painted in two layers, from straight out in front (assets/3d/
// hall.py, which has the same numbers): its front, and the room that is
// seen through the windows. Each is laid on plain shapes of its own, so
// that the room moves behind the frames as the camera comes up to them.
//
// Nobody is in it. Nothing is asked of the visitor and nothing is sent.

import { AdditiveBlending, Group, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector4 } from 'three'
import { PATH, PLACES } from './plan.js'
import { dot, load, shapes, spot } from './evening.js'
import { bars } from './studio.js'
import S from '../../assets/walk/studio.js'
import frontLarge from '../../assets/walk/hall-front-large.webp?url'
import frontSmall from '../../assets/walk/hall-front-small.webp?url'
import insideLarge from '../../assets/walk/hall-inside-large.webp?url'
import insideSmall from '../../assets/walk/hall-inside-small.webp?url'

// Where it was painted from: how far out from the wall, how high, and how
// far down the studio the window is that it is straight in front of. And
// how much is seen from there, as tangents: left, right, down and up.
const EYE = { off: 13, high: 3.1, at: 6.45 }
const FRONT = [1.50, 1.65, 0.285, 0.05], INSIDE = [1.20, 0.92, 0.225, 0.012]
// The rest of it, in metres: the far end of the building past the studio,
// and the underside of the roof and its top.
const END = 24.4, EAVES = 3.12, ROOF = 3.59

export function hallPictures(small) {
  const pictures = new TextureLoader()
  return Promise.all([small ? frontSmall : frontLarge, small ? insideSmall : insideLarge].map(at => load(pictures, at)))
}

export function createHall({ doc, sharp, pictures: [front, inside] }) {
  const { left, wall, near, far, high, sill, head, posts, post } = S.room
  const face = wall + 0.30 // the outside of the wall
  // The studio's places, as they are from the foot of the wall before that
  // window: out from it, along it and up.
  const from = (x, y, z) => [x - face, y - EYE.at, z]
  const group = new Group()
  group.position.copy(spot(PLACES.tables.x, PLACES.tables.y))
  group.rotation.y = PLACES.tables.turn

  const laid = (map, seen) => new ShaderMaterial({
    uniforms: { map: { value: map }, uSeen: { value: new Vector4(...seen) } },
    toneMapped: false,
    vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vAt; uniform sampler2D map; uniform vec4 uSeen;
void main() {
  vec2 to = vec2(-vAt.z, vAt.y - ${EYE.high.toFixed(2)}) / max(${EYE.off.toFixed(2)} - vAt.x, .5);
  gl_FragColor = vec4(texture2D(map, clamp((to + uSeen.xz) / (uSeen.xz + uSeen.yw), .002, .998)).rgb, 1.);
  #include <colorspace_fragment>
}`,
  })
  for (const t of [front, inside]) { t.colorSpace = SRGBColorSpace; t.anisotropy = sharp }

  // ---------------------------------------------------------- its front
  const outside = shapes(from)
  const span = (x0, x1, y0, y1, z0, z1) => outside.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  span(wall, face + 0.045, near - 0.9, far + 0.2, 0, sill - 0.07)
  span(wall, face + 0.17, near - 0.05, far + 0.05, sill - 0.07, sill)
  span(wall, face + 0.07, near - 0.05, far + 0.05, head, EAVES)
  span(wall, face + 0.045, near - 0.9, near, sill - 0.07, EAVES)
  span(wall, face + 0.045, far, END, 0, EAVES)
  for (const y of [...posts, far - 0.06]) span(wall - 0.1, face + 0.135, y - post / 2 - 0.015, y + post / 2 + 0.015, 0, EAVES)
  bars(outside.box, S.room, near)
  span(left - 0.7, face + 0.8, near - 0.95, END + 0.95, EAVES, ROOF)
  outside.sheet([face - 0.2, near - 0.9, 0.02], [face + PATH, near - 0.9, 0.02], [face + PATH, END, 0.02], [face - 0.2, END, 0.02])
  group.add(new Mesh(outside.whole(), laid(front, FRONT)))

  // ------------------------------------------- the room behind the glass
  const room = shapes(from)
  // Its floor is a little above the turf that goes on under it.
  for (const z of [0.04, high]) room.sheet([left, near, z], [wall, near, z], [wall, far, z], [left, far, z])
  room.sheet([left, near, 0], [left, far, 0], [left, far, high], [left, near, high])
  for (const y of [near, far]) room.sheet([left, y, 0], [wall, y, 0], [wall, y, high], [left, y, high])
  for (let i = 0; i < S.many; i++) {
    room.box(2.74, 1.525, 0.10, 0, S.row * i, 0.71)
    room.sheet([0, S.row * i - 0.91, 0.76], [0, S.row * i + 0.91, 0.76], [0, S.row * i + 0.91, 0.915], [0, S.row * i - 0.91, 0.915])
  }
  group.add(new Mesh(room.whole(), laid(inside, INSIDE)))

  // What was not painted, and is only seen from the side or from above.
  const plain = (colour, ...corners) => {
    const it = shapes(from)
    for (const c of corners) it.sheet(...c)
    group.add(new Mesh(it.whole(), new MeshBasicMaterial({ color: colour, toneMapped: false })))
  }
  plain('#3f2540', [[left - 0.7, near - 0.95, ROOF + 0.01], [face + 0.8, near - 0.95, ROOF + 0.01], [face + 0.8, END + 0.95, ROOF + 0.01], [left - 0.7, END + 0.95, ROOF + 0.01]])
  plain('#4f2422', ...[near - 0.9, END].map(y => [[left - 0.2, y, 0], [face, y, 0], [face, y, EAVES], [left - 0.2, y, EAVES]]))

  // The windows' light on the grass in front.
  const pool = new Mesh(new PlaneGeometry(13, 44), new MeshBasicMaterial({ map: dot(doc, 'rgba(255,178,96,', 1), transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false, opacity: 0.20 }))
  pool.rotation.x = -Math.PI / 2
  pool.position.copy(spot(4.2, (near + far) / 2 - EYE.at, 0.05))
  pool.renderOrder = 5
  group.add(pool)

  return { group, solid: group.children.slice(0, 1), pictures: [front, inside] }
}
