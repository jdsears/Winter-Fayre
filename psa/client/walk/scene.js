// The College fields at golden hour, drawn in 3D for the walk on the home
// page (plan.js says where things stand and where the camera goes,
// ground.js draws the turf, and index.js runs it).
//
// What is near is drawn for real: the goals, the tables, the posts, the
// water and the covers, from the same models as the site's pictures
// (assets/3d). What is far was painted once by the light of the evening
// views (assets/3d/far.py) and is laid on plain shapes: the sky, the
// woods, two great trees and the front of the pavilion. That is what lets
// a phone draw it.
//
// Nobody is in it. Nothing is asked of the visitor and nothing is sent.

import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry,
  DirectionalLight, DoubleSide, EdgesGeometry, FrontSide, Group, HemisphereLight, InstancedBufferGeometry, LineBasicMaterial,
  LineSegments, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  PointLight, Points, Scene, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TextureLoader,
  Vector3, WebGLRenderer, ACESFilmicToneMapping,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PLACES, SUN_WAY, SUN_UP, LIGHT_UP, rad, viewAt, nearness } from './plan.js'
import { createGround, castShadows } from './ground.js'
import thingsAt from '../../assets/walk/things.glb?url'
import skyAt from '../../assets/walk/sky.webp?url'
import beltAt from '../../assets/walk/belt.webp?url'
import greatAt from '../../assets/walk/great.webp?url'
import beechAt from '../../assets/walk/beech.webp?url'
import pavilionAt from '../../assets/walk/pavilion.webp?url'
import pavingAt from '../../assets/walk/paving.webp?url'

// From the plan's places (x, y along the ground, z up) to the scene's.
const spot = (x, y, z = 0) => new Vector3(x, z, -y)
const towards = (way, up) => new Vector3(Math.cos(rad(way)) * Math.cos(rad(up)), Math.sin(rad(up)), -Math.sin(rad(way)) * Math.cos(rad(up)))
const TO_SUN = towards(SUN_WAY, SUN_UP)
const TO_LIGHT = towards(SUN_WAY, LIGHT_UP)

// How the painted pieces were seen (assets/3d/far.py has the same).
const HALF = rad(115)
const SKY = [rad(-4), rad(50)]
const BELT = [rad(-1.2), rad(11.3)]
const MIDDLE = spot(15, 35, 2)
const TREES = [
  // which, where, how wide the picture is, how high up its middle is, turned about
  ['great', 3.5, 82, 40, 14.4, false],
  ['beech', 37, 84, 31, 11.4, false],
  ['great', 74, 118, 36, 13.0, true],
  ['beech', -24, 92, 29, 10.7, true],
]
const PAVILION = { wide: 20.6, high: 20.6 / 4, middle: 2.42 }

const GOLD = new Color('#d6b36a')
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

const load = (loader, at) => new Promise((done, failed) => loader.load(at, done, undefined, failed))

export async function createWalk({ canvas, win, small = false, name = 'WYMONDHAM COLLEGE' }) {
  const doc = win.document
  const pictures = new TextureLoader()
  const [gltf, sky, belt, great, beech, front, paving] = await Promise.all([
    load(new GLTFLoader(), thingsAt),
    ...[skyAt, beltAt, greatAt, beechAt, pavilionAt, pavingAt].map(at => load(pictures, at)),
    doc.fonts?.load?.('800 80px "Barlow Condensed"').catch(() => null),
  ])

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
  const around = /* glsl */`
#define PI 3.14159265
float way(vec3 d) { float a = atan(-d.z, d.x) - ${rad(SUN_WAY).toFixed(5)}; return a - 2. * PI * floor((a + PI) / (2. * PI)); }
float up(vec3 d) { return atan(d.y, length(d.xz)); }
`
  const skyMaterial = (low = 0) => new ShaderMaterial({
    uniforms: { map: { value: sky }, uTo: { value: TO_SUN } },
    side: BackSide, depthWrite: false, depthTest: false, toneMapped: false,
    vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); }',
    fragmentShader: `varying vec3 vWay; uniform sampler2D map; uniform vec3 uTo;
${around}
void main() {
  vec3 d = normalize(vWay);
  vec2 uv = vec2(.5 - way(d) / ${(2 * HALF).toFixed(5)}, (up(d) - (${SKY[0].toFixed(5)})) / ${(SKY[1] - SKY[0]).toFixed(5)});
  vec3 col = textureLod(map, clamp(uv, vec2(.002, .004), vec2(.998, .996)), 0.).rgb;
  float near_ = max(dot(d, uTo), 0.);
  col += vec3(1., .62, .30) * (pow(near_, 900.) * .9 + pow(near_, 60.) * .16);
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
${around}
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
  const trees = TREES.map(([kind, x, y, wide, middle, about]) => {
    const map = kind === 'great' ? great : beech
    const g = new PlaneGeometry(wide, wide * map.image.height / map.image.width)
    if (about) { const uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)) }
    const m = new Mesh(g, new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, alphaTest: 0.02 }))
    m.position.copy(spot(x, y, middle))
    m.renderOrder = -8 + (200 - y) * -0.001
    scene.add(m)
    return m
  })

  // ------------------------------------------------- what stands near by
  const models = gltf.scene
  const part = (n) => models.getObjectByName(n)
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

  // Every colour in the models, as light falls on it. The names are the
  // models' own (assets/3d/web.py).
  const lettering = nameOf(doc, name, sharp)
  const dull = { 'white paint': 0.42 }
  const own = {
    net: () => netting(time, TO_SUN),
    // A low sun would turn a polished table white, and theirs are blue.
    'table top': (from) => new MeshLambertMaterial({ name: 'table top', color: from.color }),
    name: () => new MeshStandardMaterial({ map: lettering, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }),
  }
  const made = new Map()
  const dress = (from) => {
    if (!made.has(from.name)) {
      made.set(from.name, own[from.name]?.(from) || new MeshStandardMaterial({ name: from.name, color: from.color, roughness: dull[from.name] ?? from.roughness, metalness: from.metalness, side: FrontSide }))
    }
    return made.get(from.name)
  }
  const things = {}
  for (const child of [...models.children]) things[child.userData.name || child.name] = child
  for (const [key, at] of Object.entries(PLACES)) {
    const it = things[key]
    if (!it) continue
    it.position.copy(spot(at.x, at.y))
    it.rotation.y = at.turn
    scene.add(it)
  }
  const far = things.stumps.clone()
  far.position.copy(spot(0, 20.12))
  far.rotation.y = Math.PI
  scene.add(things.stumps, far)

  // The pavilion.
  const pavilion = pavilionOf(front, sharp)
  pavilion.position.copy(spot(PLACES.pavilion.x, PLACES.pavilion.y))
  pavilion.rotation.y = PLACES.pavilion.turn
  scene.add(pavilion)
  const lamp = new PointLight(new Color(1, 0.62, 0.28), 16, 13, 1.6)
  lamp.position.set(0, 2.2, 4.2)
  pavilion.add(lamp)

  for (const it of [things.goals, things.tables, things.posts, things.water, things.stumps, far]) {
    it.traverse((o) => {
      if (!o.isMesh) return
      o.material = dress(o.material)
      if (o.material.name === 'net') o.renderOrder = 4
      if (o.material === own.name) o.renderOrder = 5
    })
  }
  const covers = ghost(things.covers, time, dot(doc, 'rgba(255,186,84,', 1))

  // --------------------------------------------------------- the ground
  scene.updateMatrixWorld(true)
  const casting = { goals: [things.goals], tables: [things.tables], posts: [things.posts], stumps: [things.stumps], far: [far], water: [things.water] }
  const shade = castShadows(renderer, function* casters(key) {
    for (const top of casting[key] || []) {
      const all = []
      top.traverse((o) => { if (o.isMesh && o.material.name !== 'name' && !/^name/.test(o.material.name)) all.push(o) })
      for (const o of all) yield [o, o.material.isShaderMaterial ? 0.22 : 1]
    }
  })
  const field = createGround({ renderer, shade, paving, small, doc })
  field.shared.uToSun.value = TO_SUN
  scene.add(field.ground, field.grass)
  pavilion.add(field.terrace)

  // -------------------------------------------------------- what moves
  const balls = {}
  for (const [key, colour] of [['football', '#f2ea6a'], ['rugby ball', '#efe9df']]) {
    const b = things[key]
    b.traverse((o) => { if (o.isMesh) o.material = new MeshStandardMaterial({ color: colour, roughness: 0.45, emissive: colour, emissiveIntensity: 0.22 }) })
    balls[key] = b
  }
  things.goals.add(balls.football)
  things.posts.add(balls['rugby ball'])
  const pingpong = new Mesh(new SphereGeometry(0.02, 12, 8), new MeshStandardMaterial({ color: '#fff4e0', emissive: '#ffb45a', emissiveIntensity: 0.5 }))
  const table = new Group()
  table.position.set(-1.95, 0, 0.25)
  table.rotation.y = rad(8)
  table.add(pingpong)
  things.tables.add(table)
  const under = new Mesh(new PlaneGeometry(0.6, 0.6), new MeshBasicMaterial({ map: dot(doc, 'rgba(8,4,0,', 0.75), transparent: true, depthWrite: false, toneMapped: false, color: '#000000' }))
  under.rotation.x = -Math.PI / 2
  things.goals.add(under)

  const spray = water(time, small)
  things.water.add(spray)
  const sparks = motes({ time, many: small ? 34 : 60, size: 0.020, box: new Vector3(3.6, 2.4, 13), rise: 0.16, colour: new Color(1, 0.76, 0.34) })
  sparks.position.set(0, 1.1, 0)
  things.covers.add(sparks)
  const air = motes({ time, many: small ? 50 : 90, size: 0.008, box: new Vector3(16, 3.2, 16), rise: 0.03, colour: new Color(1, 0.70, 0.34), sunward: true })
  scene.add(air)

  // The sun's own glow over everything in front of it.
  const glare = new Sprite(new SpriteMaterial({ map: dot(doc, 'rgba(255,190,110,', 1), blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, opacity: 0.4 }))
  glare.renderOrder = 20
  glare.scale.setScalar(150)
  scene.add(glare)

  const hits = made.get('net').uniforms
  const goalWay = new Vector3(0, 0, -1).applyAxisAngle(new Vector3(0, 1, 0), PLACES.goals.turn)

  function play(now) {
    // Every few seconds a ball is struck into the net, which gives, and it
    // drops and lies there until the next.
    const T = 6.4, t = now % T
    const from = [-2.6, 0.11, 9.5], to = [2.35, 1.62, -1.55]
    const b = balls.football
    const flight = 0.92
    if (t < flight) {
      const k = t / flight
      b.position.set(from[0] + (to[0] - from[0]) * k + Math.sin(k * Math.PI) * -0.5, from[1] + (to[1] - from[1]) * k + Math.sin(k * Math.PI) * 1.05, from[2] + (to[2] - from[2]) * k)
      b.rotation.set(-t * 16, t * 5, 0)
      hits.uBulge.value = 0
    } else {
      const s = t - flight
      const gives = Math.exp(-s * 5.2) * Math.cos(s * 9) + 0
      hits.uBulge.value = s < 0.07 ? 0.5 * s / 0.07 : 0.5 * Math.max(-0.14, gives)
      const drop = Math.max(0, s - 0.16)
      const fall = Math.max(0.11, to[1] - 4.9 * drop * drop)
      const landed = Math.max(0, drop - Math.sqrt((to[1] - 0.11) / 4.9))
      const hop = landed > 0 ? Math.abs(Math.sin(landed * 7.5)) * 0.30 * Math.exp(-landed * 3.2) : 0
      const roll = 1 - Math.exp(-landed * 1.4)
      b.position.set(to[0] - roll * 0.9, fall + hop, to[2] - Math.min(0.42, s * 6) + Math.min(0.42, drop * 1.2) + roll * 0.75)
      b.rotation.set(-14.7 + roll * 4, 4.6 - roll, 0)
    }
    const g = b.position
    hits.uHit.value.set(to[0], to[1], to[2]).applyMatrix4(things.goals.matrixWorld)
    hits.uAway.value.copy(goalWay)
    under.position.set(g.x, 0.075, g.z)
    under.material.opacity = clamp(1.1 - g.y * 0.55, 0.15, 1)
    under.scale.setScalar(1 + g.y * 0.55)

    // A kick at the posts, over the bar and between them.
    const R = 7.2, r = (now + 2.2) % R, up = clamp(r / 2.3, 0, 1)
    const k = balls['rugby ball']
    k.visible = r < 2.3
    k.position.set(-1.7 + 2.0 * up, 0.15 + 26 * up * (1 - up) * 0.92 + 0.6 * up, 13.5 - 30 * up)
    k.rotation.set(-r * 13, 0.2, 0.12)

    // And a rally on one of the tables, with a bounce on each side.
    const C = 0.78, c = now / C, leg = Math.floor(c), q = c - leg
    const way = leg % 2 ? -1 : 1
    const ends = 1.52, bounce = 0.74, atq = (-ends + 2 * ends * q)
    const cross = Math.sin(leg * 2.4) * 0.34 * (1 - q) + Math.sin((leg + 1) * 2.4) * 0.34 * q
    const h = q < bounce
      ? 0.98 + (0.78 - 0.98) * (q / bounce) + 1.05 * (q / bounce) * (1 - q / bounce) * 0.42
      : 0.78 + (0.98 - 0.78) * ((q - bounce) / (1 - bounce)) + 0.5 * ((q - bounce) / (1 - bounce)) * (1 - (q - bounce) / (1 - bounce)) * 0.35
    pingpong.position.set(cross, h, atq * way)
  }

  // Everything is made ready before it is seen, so that nothing stutters
  // as it comes into view.
  for (const t of [sky, belt, great, beech, front, paving, lettering]) renderer.initTexture(t)
  if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(scene, camera)
  else renderer.compile(scene, camera)

  const head = part('head')
  const toCamera = new Vector3()
  const see = new Vector3()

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

  return {
    // Asked for when it is being drawn too slowly (index.js).
    easeOff() {
      if (ratio > 1) { ratio = ratio > 1.5 ? 1.4 : 1; renderer.setPixelRatio(ratio) } else field.bare()
    },
    // lean is how far to the right everything is set, as a share of the
    // width, where the words lie over the left of it.
    resize(w, h, lean = 0) {
      if (!(w > 0 && h > 0)) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      if (lean) camera.setViewOffset(w, h, -w * lean, 0, w, h)
      else camera.clearViewOffset()
      camera.updateProjectionMatrix()
    },
    // t     how far along the stops the walk is
    // now   the time, in seconds
    render(t, now, stops) {
      const v = viewAt(t, stops, camera.aspect)
      // It is never quite still: a breath of movement, as if held.
      const pos = { x: v.pos.x + Math.sin(now * 0.31) * 0.05, y: v.pos.y, z: v.pos.z + Math.sin(now * 0.43) * 0.022 }
      camera.position.set(pos.x, pos.z, -pos.y)
      camera.up.set(0, 1, 0)
      see.set(v.look.x, v.look.z, -v.look.y)
      camera.lookAt(see)
      if (Math.abs(camera.fov - v.fov) > 0.001) { camera.fov = v.fov; camera.updateProjectionMatrix() }
      time.value = now
      const high = renderer.domElement.height || 1
      field.lay(pos, v.look, 2 * Math.tan(rad(v.fov) / 2) / high, now)
      for (const tree of trees) tree.rotation.y = Math.atan2(camera.position.x - tree.position.x, camera.position.z - tree.position.z)
      if (head) head.rotation.y = headAt(now)
      play(now)
      air.position.copy(camera.position).addScaledVector(toCamera.copy(see).sub(camera.position).setY(0).normalize(), 7).setY(2.1)
      glare.position.copy(camera.position).addScaledVector(TO_SUN, 200)
      // The covers come into sight only as they are walked up to.
      const next = stops.indexOf('covers')
      covers.much(next < 0 ? 0 : t > next ? 1 : nearness(t, next))
      // The sun's glow is less when one of the great trees is in front of it.
      glare.material.opacity = 0.40 * (1 - 0.72 * shut())
      renderer.render(scene, camera)
    },
    dispose() {
      field.dispose()
      env.dispose()
      scene.traverse((o) => { o.geometry?.dispose?.(); for (const m of [o.material].flat()) { m?.map?.dispose?.(); m?.dispose?.() } })
      renderer.dispose()
    },
  }
}

// ------------------------------------------------------------- small makings

// A soft round dot, for a glow or a shadow.
function dot(doc, colour, much) {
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

// The College's name as it is on the posts, in the site's own letters.
function nameOf(doc, words, sharp) {
  const c = doc.createElement('canvas')
  c.width = 1024
  c.height = Math.round(1024 / 9.2)
  const g = c.getContext('2d')
  g.fillStyle = '#ffffff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '800 104px "Barlow Condensed", "Arial Narrow", sans-serif'
  const wide = g.measureText(words).width
  g.setTransform(Math.min(1.25, 990 / wide), 0, 0, 1, 512, c.height / 2 + 6)
  g.fillText(words, 0, 0)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = sharp
  return t
}

// The nets. Their squares are drawn here, always as fine as the screen
// can show, and the net gives where a ball has struck it.
function netting(time, toSun) {
  const m = new ShaderMaterial({
    name: 'net',
    uniforms: { uHit: { value: new Vector3(0, -10, 0) }, uAway: { value: new Vector3(0, 0, -1) }, uBulge: { value: 0 }, uToSun: { value: toSun } },
    transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: `uniform vec3 uHit; uniform vec3 uAway; uniform float uBulge; varying vec2 vOn; varying vec3 vAt;
void main() {
  vOn = uv;
  vec4 at = modelMatrix * vec4(position, 1.);
  float d = distance(at.xyz, uHit);
  at.xyz += uAway * uBulge * exp(-d * d * 1.1);
  vAt = at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
}`,
    fragmentShader: `varying vec2 vOn; varying vec3 vAt; uniform vec3 uToSun;
void main() {
  vec2 w = max(fwidth(vOn), 1e-4);
  vec2 d = abs(fract(vOn - .5) - .5);
  // A cord is a fortieth of a square. Where that is finer than the screen
  // can show it is drawn as wide as it can and as faint as it should be.
  vec2 cord = vec2(.030);
  vec2 wide = max(cord, w * .62);
  vec2 line = (1. - smoothstep(wide - w * .5, wide + w * .5, d)) * min(vec2(1.), cord * 1.9 / wide);
  float a = max(line.x, line.y) + min(line.x, line.y) * .4;
  vec3 to = normalize(vAt - cameraPosition);
  float through = pow(max(dot(to, uToSun), 0.), 4.);
  vec3 col = mix(vec3(.62, .50, .56), vec3(1.6, 1.05, .56), .25 + .75 * through);
  gl_FragColor = vec4(col, a * .82);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  })
  return m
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

// What is still being raised for, drawn in gold light: there to be seen,
// and not there yet.
function ghost(top, time, glow) {
  const uniforms = { uTime: time, uMuch: { value: 1 }, uGold: { value: GOLD } }
  const film = (solid) => new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: `varying vec3 vAt; varying vec3 vOut; varying float vHigh;
void main() { vec4 at = modelMatrix * vec4(position, 1.); vAt = at.xyz; vHigh = at.y; vOut = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * at; }`,
    fragmentShader: `varying vec3 vAt; varying vec3 vOut; varying float vHigh; uniform float uTime; uniform float uMuch; uniform vec3 uGold;
void main() {
  vec3 to = normalize(cameraPosition - vAt);
  float edge = pow(1. - abs(dot(to, normalize(vOut))), 2.2);
  float sweep = fract(uTime * .11) * 26. - 6.;
  float along = exp(-pow((-vAt.z * .8 + vHigh * 1.4 - sweep) * .9, 2.));
  gl_FragColor = vec4(mix(uGold * vec3(1.25, .98, .62), vec3(1., .70, .26), edge * .8 + along * .6), clamp(${solid ? '.72 + edge * .28' : '.22 + edge * .66'} + along * .35, 0., 1.) * uMuch);
  #include <colorspace_fragment>
}`,
  })
  const lines = new LineBasicMaterial({ color: new Color('#ffdf9a'), transparent: true, depthWrite: false, toneMapped: false })
  const add = [], sheet = film(false), frame = film(true)
  top.traverse((o) => {
    if (!o.isMesh) return
    if (/seam/.test(o.material.name)) { o.visible = false; return }
    if (o.material.name === 'name') { o.visible = false; return }
    add.push([o, new LineSegments(new EdgesGeometry(o.geometry, 32), lines)])
    o.renderOrder = o.material.name === 'cover' ? 7 : 6
    o.material = o.material.name === 'cover' ? sheet : frame
  })
  for (const [o, l] of add) { l.renderOrder = 8; o.add(l) }
  // And a pool of its light on the ground.
  const pool = new Mesh(new PlaneGeometry(9, 13), new MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false }))
  pool.rotation.x = -Math.PI / 2
  pool.position.y = 0.02
  pool.renderOrder = 5
  top.add(pool)
  return { much(k) { top.visible = k > 0.01; uniforms.uMuch.value = k; lines.opacity = 0.95 * k; pool.material.opacity = 0.34 * k } }
}

// How far round the sprinkler's head is at a moment.
const headAt = (now) => Math.sin(now * 0.42) * 0.95

// The water, as drops lit from behind. Where each is depends only on the
// time, so nothing has to be remembered from one frame to the next.
function water(time, small) {
  const many = small ? 900 : 1700
  const g = new InstancedBufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.instanceCount = many
  const mesh = new Mesh(g, new ShaderMaterial({
    uniforms: { uTime: time, uToSun: { value: TO_SUN } },
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    vertexShader: `uniform float uTime; uniform vec3 uToSun; varying vec2 vOn; varying float vMuch; varying float vSoft;
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  float id = float(gl_InstanceID);
  float a1 = hash(id), a2 = hash(id + 11.1), a3 = hash(id + 23.7), a4 = hash(id + 41.3);
  // One in ten is a drift of fine spray, and not a drop.
  float mist = step(.90, a4);
  float T = mix(1.25, 1.9, mist);
  float age = fract(uTime / T + a1) * T;
  float born = uTime - age;
  float turn = sin(born * .42) * .95 + (a2 - .5) * .10;
  float speed = mix(4.4, 11.4, pow(a3, .55)) * mix(1., .82, mist);
  float tilt = .46 + (a4 - .5) * .13;
  vec3 v = vec3(cos(turn) * cos(tilt), sin(tilt), -sin(turn) * cos(tilt)) * speed;
  float slow = exp(-age * mix(.18, .55, mist));
  vec3 at = vec3(0., .98, 0.) + v * (1. - slow) / mix(.18, .55, mist);
  at.y -= mix(4.9, 1.9, mist) * age * age;
  vec3 going = v * slow; going.y -= mix(9.8, 3.8, mist) * age;
  vec4 w = modelMatrix * vec4(at, 1.);
  going = mat3(modelMatrix) * going;
  float gone = step(w.y, .01);
  vec3 to = normalize(w.xyz - cameraPosition);
  float far = distance(w.xyz, cameraPosition);
  vec3 across = normalize(cross(going, to));
  vec3 along = normalize(going);
  float wide = mix(mix(.0030, .0070, a2), .10 + age * .42, mist);
  wide = max(wide, far * .0007);
  float len = mix(wide * 1.2 + length(going) * .0052, wide, mist);
  vec3 p = w.xyz + across * position.x * wide + along * position.y * len;
  float through = pow(max(dot(to, uToSun), 0.), 6.);
  vMuch = mix((.20 + .95 * through) * mix(.45, 1., a1), (.0010 + .0042 * through), mist) * (1. - gone) * smoothstep(0., .05, age) * (1. - smoothstep(.8, 1., age / T) * mist);
  vOn = position.xy;
  vSoft = mist;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`,
    fragmentShader: `varying vec2 vOn; varying float vMuch; varying float vSoft;
void main() {
  float r = dot(vOn, vOn);
  if (r > 1.) discard;
  float a = mix(1. - r * r, (1. - r) * (1. - r), vSoft);
  gl_FragColor = vec4(mix(vec3(1., .80, .52), vec3(1., .84, .66), vSoft) * a * vMuch, 1.);
  #include <colorspace_fragment>
}`,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 8
  return mesh
}

// Specks that drift up through the light: over the covers, and in the air.
function motes({ time, many, size, box, rise, colour, sunward = false }) {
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
