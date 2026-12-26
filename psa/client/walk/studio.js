// The College's table tennis studio, which the walk on the home page goes in
// to (plan.js has when, and where the camera is). It is drawn after a
// photograph of the real one: six tables in a row, a grey floor, a wall of
// windows with a grass bank outside, and the sun coming in low.
//
// It was painted once, finely, from the one place where the walk stops
// (assets/3d/studio.py and laid.py), and the painting is laid back from
// there on to plain shapes: the room, its windows, and each table and net.
// At the stop the picture is the painting itself. As the camera comes and
// goes the shapes move past one another as real ones do, since what one of
// them hides was painted too.
//
// Nobody is in it. Nothing is asked of the visitor and nothing is sent.

import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry,
  Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, TextureLoader, LinearFilter, Vector2, Vector3, Vector4,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rad, viewIn } from './plan.js'
import { clamp, dot, load, motes, shapes, spot } from './evening.js'
import S from '../../assets/walk/studio.js'
import roomLarge from '../../assets/walk/studio-room-large.webp?url'
import roomSmall from '../../assets/walk/studio-room-small.webp?url'
import tablesLarge from '../../assets/walk/studio-tables-large.webp?url'
import tablesSmall from '../../assets/walk/studio-tables-small.webp?url'
import outsideAt from '../../assets/walk/studio-outside.webp?url'

const HIGH = 0.76 // a table, in metres
const NET = 0.1525 // and the net over it

// The pictures, asked for with everything else the walk needs.
export function studioPictures(small) {
  const pictures = new TextureLoader()
  return Promise.all([small ? roomSmall : roomLarge, small ? tablesSmall : tablesLarge, outsideAt].map(at => load(pictures, at)))
}

// The thin white bars of the windows, from one post to the next: the same
// ones from indoors and from out (hall.js). Where the near wall cuts across
// a window, there is only what is left of it.
export function bars(box, { wall, sill, head, posts, post }, near = -Infinity) {
  const glass = wall + 0.17
  for (const y of near > -Infinity ? [posts[0] - 4, ...posts.slice(0, -1)] : posts) {
    const from = Math.max(near, y + post / 2), to = y + 4 - post / 2
    for (const k of [1, 2]) if (y + post / 2 + (4 - post) * k / 3 > near) box(0.075, 0.062, head - sill, glass, y + post / 2 + (4 - post) * k / 3, (head + sill) / 2)
    for (const z of [sill + 0.03, head - 0.03, 2.10]) box(0.070, to - from, 0.058, glass, (from + to) / 2, z)
  }
}

export function createStudio({ doc, time, small, sharp, pictures: [room, tables, outside], table, net }) {
  const scene = new Scene()
  const camera = new PerspectiveCamera(42, 1, 0.12, 700)
  const cut = S[small ? 'small' : 'large']
  for (const t of [room, tables, outside]) t.colorSpace = SRGBColorSpace
  room.anisotropy = sharp
  // The tables share a sheet, and a smaller copy of it would run them together.
  tables.generateMipmaps = false
  tables.minFilter = LinearFilter

  // -------------------------------------- the painting, laid from its place
  const a = rad(S.way), b = rad(S.up)
  const ahead = new Vector3(Math.cos(a) * Math.cos(b), Math.sin(b), -Math.sin(a) * Math.cos(b))
  const right = new Vector3(Math.sin(a), 0, Math.cos(a))
  const above = new Vector3().crossVectors(right, ahead)
  const half = Math.tan(rad(S.fov) / 2)
  const from = {
    uEye: { value: spot(...S.eye) }, uAhead: { value: ahead }, uRight: { value: right }, uAbove: { value: above },
    uHalf: { value: new Vector2(half * S.shape, half) },
  }
  // seen is the part of the painting this piece is of, and on is where that
  // is on its sheet: left, top, right and bottom, as shares of each.
  const laid = (map, seen, on = [0, 0, 1, 1]) => new ShaderMaterial({
    uniforms: { ...from, map: { value: map }, uSeen: { value: new Vector4(...seen) }, uOn: { value: new Vector4(...on) } },
    toneMapped: false, side: DoubleSide,
    vertexShader: `uniform vec3 uEye; varying vec3 vFrom;
void main() { vec4 at = modelMatrix * vec4(position, 1.); vFrom = at.xyz - uEye; gl_Position = projectionMatrix * viewMatrix * at; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uAhead; uniform vec3 uRight; uniform vec3 uAbove; uniform vec2 uHalf; uniform vec4 uSeen; uniform vec4 uOn;
varying vec3 vFrom;
void main() {
  vec2 at = vec2(dot(vFrom, uRight), -dot(vFrom, uAbove)) / max(dot(vFrom, uAhead), .05) / uHalf * .5 + .5;
  vec2 on = mix(uOn.xy, uOn.zw, clamp((at - uSeen.xy) / (uSeen.zw - uSeen.xy), 0., 1.));
  gl_FragColor = vec4(texture2D(map, vec2(on.x, 1. - on.y)).rgb, 1.);
  #include <colorspace_fragment>
}`,
  })

  // ---------------------------------------------------------- the room
  const { left, wall, near, far, high, sill, head, posts, post } = S.room
  const { box, sheet, whole } = shapes()
  const T = 0.30, long = far - near, middle = (far + near) / 2
  for (const z of [0, high]) sheet([left, near, z], [wall + 0.4, near, z], [wall + 0.4, far, z], [left, far, z])
  sheet([left, near, 0], [left, far, 0], [left, far, high], [left, near, high])
  sheet([left, far, 0], [wall + 0.4, far, 0], [wall + 0.4, far, high], [left, far, high])
  // The wall of windows: under them, over them, the posts between, and bars.
  box(T, long, sill - 0.04, wall + T / 2, middle, (sill - 0.04) / 2)
  box(T + 0.12, long, 0.04, wall + T / 2 - 0.06, middle, sill - 0.02)
  box(T, long, high - head, wall + T / 2, middle, (high + head) / 2)
  for (const y of posts) box(T + 0.10, post, high, wall + T / 2 - 0.05, y, high / 2)
  bars(box, S.room)
  scene.add(new Mesh(whole(), laid(room, cut.room)))
  // And what they look out on, as far off as it seems.
  const view = new Mesh(new PlaneGeometry(640, 90), laid(outside, S.seen.outside))
  view.rotation.y = -Math.PI / 2
  view.position.copy(spot(wall + 8, 290, 20))
  scene.add(view)

  // -------------------------------------------------------- the tables
  const shapeOf = (top) => {
    const all = []
    top.updateMatrixWorld(true)
    top.traverse((o) => {
      if (!o.isMesh) return
      const g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(new Float32Array(o.geometry.getAttribute('position').count * 3), 3))
      const from_ = o.geometry.getAttribute('position'), to = g.getAttribute('position'), p = new Vector3()
      for (let i = 0; i < from_.count; i++) { p.fromBufferAttribute(from_, i).applyMatrix4(o.matrixWorld); to.setXYZ(i, p.x, p.y, p.z) }
      g.setIndex([...o.geometry.index.array])
      all.push(g)
    })
    const one = mergeGeometries(all)
    all.forEach(g => g.dispose())
    return one
  }
  const tableShape = shapeOf(table), netShape = shapeOf(net)
  const cloths = []
  for (let i = 0; i < S.many; i++) {
    const at = spot(0, S.row * i)
    for (const [kind, shape] of [['table', tableShape], ['net', netShape]]) {
      const it = new Mesh(shape, laid(tables, S.seen[`${kind}-${i}`], cut.on[`${kind}-${i}`]))
      it.position.copy(at)
      scene.add(it)
    }
    const span = 1.525 + 0.305, g = new PlaneGeometry(span, NET - 0.012)
    const uv = g.getAttribute('uv')
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * span / 0.022, uv.getY(k) * NET / 0.022)
    g.rotateY(Math.PI / 2)
    g.translate(0, HIGH + NET / 2 - 0.003, at.z)
    cloths.push(g)
  }
  // The nets' cloth: always as fine as the screen can show.
  const cloth = new Mesh(mergeGeometries(cloths), new ShaderMaterial({
    uniforms: { uInk: { value: new Color('#17121a') } }, transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false,
    vertexShader: 'varying vec2 vOn; void main() { vOn = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vOn; uniform vec3 uInk;
void main() {
  vec2 w = max(fwidth(vOn), 1e-4), d = abs(fract(vOn - .5) - .5), wide = max(vec2(.055), w * .6);
  vec2 line = (1. - smoothstep(wide - w * .5, wide + w * .5, d)) * min(vec2(1.), .085 / wide);
  gl_FragColor = vec4(uInk, min(1., max(line.x, line.y) + min(line.x, line.y) * .4) * .86);
  #include <colorspace_fragment>
}`,
  }))
  cloth.renderOrder = 2
  cloths.forEach(g => g.dispose())
  scene.add(cloth)

  // -------------------------------------------------------- what moves
  const ball = new Mesh(new SphereGeometry(0.02, 14, 10), new MeshBasicMaterial({ color: '#fff1d6', toneMapped: false }))
  const under = new Mesh(new PlaneGeometry(0.16, 0.16), new MeshBasicMaterial({ map: dot(doc, 'rgba(10,6,26,', 0.8), transparent: true, depthWrite: false, toneMapped: false, color: '#000000' }))
  under.rotation.x = -Math.PI / 2
  under.renderOrder = 1
  const rally = new Group()
  rally.add(ball, under)
  scene.add(rally)
  const dust = motes({ time, many: small ? 70 : 130, size: 0.0055, box: new Vector3(7.4, 2.7, 13), rise: 0.02, colour: new Color(0.60, 0.42, 0.22) })
  dust.position.copy(spot(0.6, 2.4, 1.45))
  scene.add(dust)

  // A rally on the nearest table, with a bounce on each side of the net.
  function play(now) {
    const C = 0.78, c = now / C, leg = Math.floor(c), q = c - leg
    const way = leg % 2 ? -1 : 1
    const ends = 1.52, bounce = 0.74, low = HIGH + 0.02
    const side = (n) => Math.sin(n * 2.4) * 0.40
    const cross = side(leg) * (1 - q) + side(leg + 1) * q
    const down = q / bounce, on = (q - bounce) / (1 - bounce)
    const h = q < bounce
      ? low + 0.20 * (1 - down) + 0.46 * down * (1 - down)
      : low + 0.20 * on + 0.18 * on * (1 - on)
    const x = (-ends + 2 * ends * q) * way
    ball.position.copy(spot(x, cross, h))
    under.position.copy(spot(x, cross, HIGH + 0.002))
    under.visible = Math.abs(x) < 1.36
    under.material.opacity = clamp(1 - (h - low) * 3.4, 0.12, 0.9)
    under.scale.setScalar(0.55 + (h - low) * 2.6)
  }

  const see = new Vector3()
  return {
    scene, camera, pictures: [room, tables, outside],
    resize(w, h, lean) {
      camera.aspect = w / h
      if (lean) camera.setViewOffset(w, h, -w * lean, 0, w, h)
      else camera.clearViewOffset()
      camera.updateProjectionMatrix()
    },
    // by is how far through the room the walk is, and now is the time.
    look(by, now) {
      const v = viewIn(by, camera.aspect, S, small ? 0.56 : 0.67)
      camera.position.copy(spot(v.pos.x + Math.sin(now * 0.31) * 0.025, v.pos.y, v.pos.z + Math.sin(now * 0.43) * 0.012))
      const w = rad(v.way), u = rad(v.up)
      camera.lookAt(see.copy(camera.position).add(spot(Math.cos(w) * Math.cos(u), Math.sin(w) * Math.cos(u), Math.sin(u))))
      if (Math.abs(camera.fov - v.fov) > 0.001) { camera.fov = v.fov; camera.updateProjectionMatrix() }
      play(now)
    },
    dispose() {
      scene.traverse((o) => { o.geometry?.dispose?.(); if (o.material) { o.material.map?.dispose?.(); o.material.dispose() } })
      for (const t of [room, tables, outside]) t.dispose()
    },
  }
}
