// The evening on the College fields, as the site's two 3D pictures share
// it: the walk on the home page (scene.js) and the terrace on Pave the
// Pavilion (../terrace/scene.js). It is the light, and what is far off:
// the sky, the woods, the great trees and the pavilion, painted once by
// the light of the evening views (assets/3d/far.py) and laid on plain
// shapes. That is what lets a phone draw it.
//
// Nobody is in it. Nothing is asked of the visitor and nothing is sent.

import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry,
  DirectionalLight, DoubleSide, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, PointLight, Points, Scene, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace,
  TextureLoader, Vector3, WebGLRenderer, ACESFilmicToneMapping,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PLACES, TREES, SUN_WAY, SUN_UP, LIGHT_UP, rad } from './plan.js'
import skyAt from '../../assets/walk/sky.webp?url'
import beltAt from '../../assets/walk/belt.webp?url'
import greatAt from '../../assets/walk/great.webp?url'
import beechAt from '../../assets/walk/beech.webp?url'
import pavilionAt from '../../assets/walk/pavilion.webp?url'
import pavingAt from '../../assets/walk/paving.webp?url'

// From the plan's places (x, y along the ground, z up) to the scene's.
export const spot = (x, y, z = 0) => new Vector3(x, z, -y)
const towards = (way, up) => new Vector3(Math.cos(rad(way)) * Math.cos(rad(up)), Math.sin(rad(up)), -Math.sin(rad(way)) * Math.cos(rad(up)))
export const TO_SUN = towards(SUN_WAY, SUN_UP)
const TO_LIGHT = towards(SUN_WAY, LIGHT_UP)

// How the painted pieces were seen (assets/3d/far.py has the same).
const HALF = rad(115)
const SKY = [rad(-4), rad(50)]
const BELT = [rad(-1.2), rad(11.3)]
const MIDDLE = spot(15, 35, 2)
export const PAVILION = { wide: 20.6, high: 20.6 / 4, middle: 2.42 }

// The painted sky as it is seen in a direction, with the sun's own light
// in it: for the sky itself, and for what shines with it.
const AROUND = /* glsl */`
#define PI 3.14159265
float way(vec3 d) { float a = atan(-d.z, d.x) - ${rad(SUN_WAY).toFixed(5)}; return a - 2. * PI * floor((a + PI) / (2. * PI)); }
float up(vec3 d) { return atan(d.y, length(d.xz)); }
`
export const SKY_SEEN = /* glsl */`${AROUND}
uniform sampler2D uSkyMap; uniform vec3 uTo;
vec3 skySeen(vec3 d) {
  vec2 uv = vec2(.5 - way(d) / ${(2 * HALF).toFixed(5)}, (up(d) - (${SKY[0].toFixed(5)})) / ${(SKY[1] - SKY[0]).toFixed(5)});
  // Past the ends of what was painted, it goes back the other way.
  uv.x = abs(uv.x); uv.x = uv.x > 1. ? 2. - uv.x : uv.x;
  vec3 col = textureLod(uSkyMap, clamp(uv, vec2(.002, .004), vec2(.998, .996)), 0.).rgb;
  float near_ = max(dot(d, uTo), 0.);
  return col + vec3(1., .62, .30) * (pow(near_, 900.) * .9 + pow(near_, 60.) * .16);
}
`

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
export const load = (loader, at) => new Promise((done, failed) => loader.load(at, done, undefined, failed))

export async function createEvening({ canvas, win, small = false }) {
  const doc = win.document
  const pictures = new TextureLoader()
  const [sky, belt, great, beech, front, paving] = await Promise.all([skyAt, beltAt, greatAt, beechAt, pavilionAt, pavingAt].map(at => load(pictures, at)))

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  renderer.setClearColor('#4d2341')
  let ratio = Math.min(win.devicePixelRatio || 1, 2)
  renderer.setPixelRatio(ratio)
  const sharp = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  for (const t of [sky, belt, great, beech, front]) { t.colorSpace = SRGBColorSpace; t.anisotropy = sharp }

  const scene = new Scene()
  const camera = new PerspectiveCamera(46, 1, 0.12, 420)
  const time = { value: 0 }

  // ------------------------------------------------------------- the sky
  const skyMaterial = (low = 0) => new ShaderMaterial({
    uniforms: { uSkyMap: { value: sky }, uTo: { value: TO_SUN } },
    side: BackSide, depthWrite: false, depthTest: false, toneMapped: false,
    vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); }',
    fragmentShader: `varying vec3 vWay;
${SKY_SEEN}
void main() {
  vec3 d = normalize(vWay);
  vec3 col = skySeen(d);
  ${low ? 'col = mix(col * 1.2, vec3(.05, .06, .02), smoothstep(.02, -.10, d.y));' : ''}
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`,
  })
  const dome = new Mesh(new SphereGeometry(100, 40, 24), skyMaterial())
  dome.renderOrder = -10
  dome.frustumCulled = false
  scene.add(dome)

  // The woods round the horizon.
  const woods = new Mesh(new CylinderGeometry(150, 150, 34, 96, 6, true), new ShaderMaterial({
    uniforms: { map: { value: belt } },
    side: BackSide, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 vFrom; void main() { vFrom = position + vec3(0., 13.8, 0.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vFrom; uniform sampler2D map;
${AROUND}
void main() {
  vec2 uv = vec2(.5 - way(vFrom) / ${(2 * HALF).toFixed(5)}, (up(vFrom) - (${BELT[0].toFixed(5)})) / ${(BELT[1] - BELT[0]).toFixed(5)});
  // Past the ends of what was painted, it is laid again the other way about.
  uv.x = abs(uv.x); uv.x = uv.x > 1. ? 2. - uv.x : uv.x;
  if (uv.y > .995) discard;
  gl_FragColor = texture2D(map, vec2(uv.x, max(uv.y, .01)));
  if (gl_FragColor.a < .02) discard;
  #include <colorspace_fragment>
}`,
  }))
  woods.position.copy(MIDDLE).add(new Vector3(0, 13.8, 0))
  woods.renderOrder = -9
  scene.add(woods)

  // The great trees. Each is a picture that turns to face the camera.
  const trees = TREES.map(({ kind, x, y, wide, middle, about }) => {
    const map = kind === 'great' ? great : beech
    const g = new PlaneGeometry(wide, wide * map.image.height / map.image.width)
    if (about) { const uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)) }
    const m = new Mesh(g, new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, alphaTest: 0.02 }))
    m.position.copy(spot(x, y, middle))
    scene.add(m)
    return m
  })

  // ----------------------------------------------------------- the light
  const env = (() => {
    const makes = new PMREMGenerator(renderer)
    const s = new Scene()
    s.add(new Mesh(new SphereGeometry(10, 32, 20), skyMaterial(1)))
    const made = makes.fromScene(s, 0.02)
    makes.dispose()
    return made
  })()
  scene.environment = env.texture
  scene.environmentIntensity = 0.50

  const sun = new DirectionalLight(new Color(1, 0.58, 0.24), 7.5)
  sun.position.copy(TO_LIGHT).multiplyScalar(50)
  const above = new HemisphereLight(new Color(0.62, 0.42, 0.72), new Color(0.20, 0.15, 0.07), 1.25)
  const front_ = new DirectionalLight(new Color(1, 0.76, 0.72), 0.95)
  front_.position.copy(towards(SUN_WAY + 205, 30)).multiplyScalar(50)
  scene.add(sun, above, front_)

  // The pavilion.
  const pavilion = pavilionOf(front, sharp)
  pavilion.position.copy(spot(PLACES.pavilion.x, PLACES.pavilion.y))
  pavilion.rotation.y = PLACES.pavilion.turn
  scene.add(pavilion)
  const lamp = new PointLight(new Color(1, 0.62, 0.28), 16, 13, 1.6)
  lamp.position.set(0, 2.2, 4.2)
  pavilion.add(lamp)

  const air = motes({ time, many: small ? 50 : 90, size: 0.008, box: new Vector3(16, 3.2, 16), rise: 0.03, colour: new Color(1, 0.70, 0.34), sunward: true })
  scene.add(air)

  // The sun's own glow over everything in front of it.
  const glare = new Sprite(new SpriteMaterial({ map: dot(doc, 'rgba(255,190,110,', 1), blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, opacity: 0.4 }))
  glare.renderOrder = 20
  glare.scale.setScalar(150)
  scene.add(glare)

  // How much of the sun is behind a tree, from where the camera is.
  function shut() {
    let most = 0
    for (const tree of trees) {
      const away = Math.hypot(tree.position.x - camera.position.x, tree.position.z - camera.position.z)
      const x = camera.position.x + TO_SUN.x * away - tree.position.x, z = camera.position.z + TO_SUN.z * away - tree.position.z
      const y = camera.position.y + TO_SUN.y * away - tree.position.y
      const half = tree.geometry.parameters.width * 0.40
      const r = Math.hypot(Math.hypot(x, z), y) / half
      most = Math.max(most, clamp((1.12 - r) / 0.34, 0, 1))
    }
    return most
  }

  const see = new Vector3(), ahead = new Vector3()
  return {
    doc, renderer, scene, camera, time, sharp, pavilion, paving, front, sky,

    // Everything is made ready before it is seen, so that nothing stutters
    // as it comes into view.
    async ready(more = [], rooms = []) {
      for (const t of [sky, belt, great, beech, front, paving, ...more]) renderer.initTexture(t)
      for (const it of [{ scene, camera }, ...rooms]) {
        if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(it.scene, it.camera)
        else renderer.compile(it.scene, it.camera)
      }
    },
    // Fewer of the screen's pixels, for a phone that finds it too much.
    // Says whether there were any to spare.
    coarser() {
      if (!(ratio > 1)) return false
      ratio = ratio > 1.5 ? 1.4 : 1
      renderer.setPixelRatio(ratio)
      return true
    },
    // lean is how far to the right everything is set, as a share of the
    // width, where words lie over the left of it.
    resize(w, h, lean = 0) {
      if (!(w > 0 && h > 0)) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      if (lean) camera.setViewOffset(w, h, -w * lean, 0, w, h)
      else camera.clearViewOffset()
      camera.updateProjectionMatrix()
    },
    // Points the camera (pos, look and fov as the plans have them) at a
    // moment, and says where that is, and how big a pixel is a metre off.
    look(v, now) {
      // It is never quite still: a breath of movement, as if held.
      const pos = { x: v.pos.x + Math.sin(now * 0.31) * 0.05, y: v.pos.y, z: v.pos.z + Math.sin(now * 0.43) * 0.022 }
      camera.position.set(pos.x, pos.z, -pos.y)
      camera.up.set(0, 1, 0)
      see.set(v.look.x, v.look.z, -v.look.y)
      camera.lookAt(see)
      if (Math.abs(camera.fov - v.fov) > 0.001) { camera.fov = v.fov; camera.updateProjectionMatrix() }
      time.value = now
// Each tree is turned to the camera, and the nearest is drawn last.
      for (const tree of trees) {
        const x = camera.position.x - tree.position.x, z = camera.position.z - tree.position.z
        tree.rotation.y = Math.atan2(x, z)
        tree.renderOrder = -8 - Math.min(0.9, Math.hypot(x, z) / 1000)
      }
      air.position.copy(camera.position).addScaledVector(ahead.copy(see).sub(camera.position).setY(0).normalize(), 7).setY(2.1)
      glare.position.copy(camera.position).addScaledVector(TO_SUN, 200)
      // The sun's glow is less when one of the great trees is in front of it.
      glare.material.opacity = 0.40 * (1 - 0.72 * shut())
      return { pos, pixel: 2 * Math.tan(rad(v.fov) / 2) / (renderer.domElement.height || 1) }
    },
    dispose() {
      env.dispose()
      scene.traverse((o) => { o.geometry?.dispose?.(); for (const m of [o.material].flat()) { m?.map?.dispose?.(); m?.dispose?.() } })
      renderer.dispose()
    },
  }
}

// ------------------------------------------------------------- small makings

// A soft round dot, for a glow or a shadow.
export function dot(doc, colour, much) {
  const c = doc.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const f = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [at, k] of [[0, 1], [0.12, 0.74], [0.28, 0.40], [0.5, 0.15], [0.75, 0.04], [1, 0]]) f.addColorStop(at, `${colour}${(k * much).toFixed(3)})`)
  g.fillStyle = f
  g.fillRect(0, 0, 128, 128)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

// Plain shapes, gathered into one, for a painting to be laid on. from says
// where a place is, as x to the right, y away and z up.
export function shapes(from = (x, y, z) => [x, y, z]) {
  const parts = []
  return {
    box(wide, deep, tall, x, y, z) {
      const g = new BoxGeometry(wide, tall, deep), at = spot(...from(x, y, z))
      g.translate(at.x, at.y, at.z)
      parts.push(g)
    },
    // A flat piece, with its four corners in order.
    sheet(...corners) {
      const g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(new Float32Array(corners.flatMap(c => spot(...from(...c)).toArray())), 3))
      g.setAttribute('normal', new BufferAttribute(new Float32Array(12), 3))
      g.setAttribute('uv', new BufferAttribute(new Float32Array(8), 2))
      g.setIndex([0, 1, 2, 0, 2, 3])
      parts.push(g)
    },
    whole() {
      const one = mergeGeometries(parts)
      parts.forEach(g => g.dispose())
      return one
    },
  }
}

// The pavilion, from the measurements its models were built to
// (assets/3d/things.py): each wall and slope where it stands, with the
// painted front laid on it from straight ahead.
function pavilionOf(map, sharp) {
  const { wide, high, middle } = PAVILION
  const uv = (x, z) => [x / wide + 0.5, (z - middle) / high + 0.5]
  const at = [], on = [], index = []
  // Each corner is [x, y, z], and may be given another place in the picture.
  const face = (corners, from) => {
    const first = at.length / 3
    corners.forEach(([x, y, z], i) => { at.push(x, z, -y); on.push(...uv(...(from ? from[i] : [x, z]))) })
    for (let i = 1; i < corners.length - 1; i++) index.push(first, first + i, first + i + 1)
  }
  const EAVES = 2.55, RIDGE = 4.55, DROP = 2.26875, F = -3.2
  face([[-7.45, F, 0], [7.45, F, 0], [7.45, F, EAVES], [-7.45, F, EAVES]])
  for (const s of [-1, 1]) {
    const flip = (list) => (s < 0 ? list : list.reverse())
    face(flip([[s * 9.55, -1.2, 0], [s * 7.45, -1.2, 0], [s * 7.45, -1.2, EAVES], [s * 9.55, -1.2, EAVES]]), flip([[s * 9.25, 0], [s * 7.7, 0], [s * 7.7, EAVES], [s * 9.25, EAVES]]))
    face(flip([[s * 7.5, -1.2, 0], [s * 7.5, F, 0], [s * 7.5, F, EAVES], [s * 7.5, -1.2, EAVES]]), flip([[s * 9.2, 0], [s * 7.8, 0], [s * 7.8, EAVES], [s * 9.2, EAVES]]))
  }
  // The roof, with slates from further along it where the picture has the
  // gable in front.
  const roof = (a, b, from = [a, b]) => face([[a, -3.68, DROP - 0.09], [b, -3.68, DROP - 0.09], [b, 0, RIDGE + 0.06], [a, 0, RIDGE + 0.06]], [[from[0], DROP - 0.09], [from[1], DROP - 0.09], [from[1], RIDGE + 0.06], [from[0], RIDGE + 0.06]])
  roof(-9.88, -3.42)
  roof(-3.42, 3.42, [-9.6, -3.45])
  roof(3.42, 9.88)
  // The gable's own slopes, in slate from further along the roof.
  const slate = [[-8.6, 2.5], [-6.6, 2.5], [-6.6, 4.3], [-8.6, 4.3]]
  face([[-3.3, -3.94, 2.21], [-3.3, -3.6, 2.21], [0, -0.86, 4.0], [0, -3.94, 4.0]], slate)
  face([[3.3, -3.6, 2.21], [3.3, -3.94, 2.21], [0, -3.94, 4.0], [0, -0.86, 4.0]], slate)
  face([[-3.33, -3.95, 2.16], [3.33, -3.95, 2.16], [0, -3.95, 4.04]])
  // Its two ends and the back of its roof, which the walk goes by on the way
  // to the studio. They were not painted, and are boarded like the open
  // corners beside them.
  const END = 9.5, BACK = 3.68
  for (const s of [-1, 1]) {
    const board = (across, z) => [s * (7.75 + 1.45 * across), z]
    face([[s * END, -1.2, 0], [s * END, -F, 0], [s * END, -F, EAVES], [s * END, -1.2, EAVES]], [board(1, 0.05), board(0, 0.05), board(0, 2.5), board(1, 2.5)])
    face([[s * END, F, EAVES], [s * END, -F, EAVES], [s * END, 0, RIDGE - 0.1]], [board(1, 0.35), board(0, 0.35), board(0.5, 2.25)])
    for (const to of [-BACK, BACK]) {
      face([[s * 9.87, to, DROP - 0.24], [s * 9.87, to, DROP - 0.06], [s * 9.87, 0, RIDGE + 0.07], [s * 9.87, 0, RIDGE - 0.12]], [board(0.9, 1.0), board(0.9, 1.1), board(0.8, 1.1), board(0.8, 1.0)])
    }
  }
  face([[9.88, BACK, DROP - 0.09], [-9.88, BACK, DROP - 0.09], [-9.88, 0, RIDGE + 0.06], [9.88, 0, RIDGE + 0.06]], [[-9.6, 2.4], [-3.6, 2.4], [-3.6, 4.4], [-9.6, 4.4]])
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(on), 2))
  g.setIndex(index)
  const group = new Group()
  group.add(new Mesh(g, new MeshBasicMaterial({ map, side: DoubleSide, toneMapped: false, alphaTest: 0.5 })))

  // White posts, and the railings round the open corners.
  const white = new MeshStandardMaterial({ color: '#f4f1ec', roughness: 0.4 })
  const parts = []
  const post = (w, h, d, x, y, z) => { const b = new BoxGeometry(w, h, d); b.translate(x, z, -y); parts.push(b) }
  for (const s of [-1, 1]) {
    for (const x of [9.4, 7.5]) post(0.13, 2.47, 0.13, s * x, -3.15, 1.235)
    post(0.13, EAVES, 0.13, s * 9.52, -1.2, EAVES / 2)
    for (const z of [0.14, 0.98]) { post(1.9, 0.06, 0.07, s * 8.45, -3.15, z); post(0.07, 0.06, 1.9, s * 9.4, -2.2, z) }
    for (let k = 0; k < 14; k++) { post(0.045, 0.84, 0.045, s * (9.3 - 0.13 * (k + 0.5)), -3.15, 0.56); post(0.045, 0.84, 0.045, s * 9.4, -3.1 + 0.13 * (k + 0.5), 0.56) }
  }
  group.add(new Mesh(mergeGeometries(parts), white))
  parts.forEach(p => p.dispose())
  return group
}

// Specks that drift up through the light: over the covers, and in the air.
// sunward is for the ones that go along with the camera, and are seen only
// against the sun.
export function motes({ time, many, size, box, rise, colour, sunward = false }) {
  const g = new BufferGeometry()
  const at = new Float32Array(many * 3)
  let seed = 3
  const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  for (let i = 0; i < at.length; i++) at[i] = next()
  g.setAttribute('position', new BufferAttribute(at, 3))
  const m = new Points(g, new ShaderMaterial({
    uniforms: { uTime: time, uBox: { value: box }, uSize: { value: size }, uColour: { value: colour }, uToSun: { value: TO_SUN } },
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `uniform float uTime; uniform vec3 uBox; uniform float uSize; uniform vec3 uToSun; varying float vMuch;
void main() {
  vec3 seed = position;
  vec3 k = seed;
  ${sunward ? 'k -= modelMatrix[3].xyz / uBox;' : ''}
  k.y += uTime * ${rise.toFixed(3)} * (.6 + .8 * seed.x) / uBox.y * 1.;
  k.x += sin(uTime * (.2 + seed.z * .3) + seed.y * 40.) * .02;
  k.z += cos(uTime * (.17 + seed.x * .3) + seed.z * 40.) * .02;
  k = fract(k);
  vec3 at = (k - .5) * uBox;
  vec4 w = modelMatrix * vec4(at, 1.);
  vec4 v = viewMatrix * w;
  float edge = smoothstep(0., .15, k.y) * (1. - smoothstep(.7, 1., k.y));
  float blink = .55 + .45 * sin(uTime * (.8 + seed.x * 1.6) + seed.z * 50.);
  float through = ${sunward ? 'pow(max(dot(normalize(w.xyz - cameraPosition), uToSun), 0.), 6.)' : '1.'};
  vMuch = edge * blink * through;
  gl_PointSize = clamp(uSize * projectionMatrix[1][1] * 700. / -v.z, 1.5, 9.);
  gl_Position = projectionMatrix * v;
}`,
    fragmentShader: `varying float vMuch; uniform vec3 uColour;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  float a = pow(max(0., 1. - r), 2.);
  gl_FragColor = vec4(uColour * a * vMuch * 1.4, 1.);
  #include <colorspace_fragment>
}`,
  }))
  m.frustumCulled = false
  m.renderOrder = 9
  return m
}
