// The College fields at golden hour, drawn in 3D for the walk on the home
// page (plan.js says where things stand and where the camera goes,
// evening.js has the light and what is far off, ground.js draws the turf,
// and index.js runs it).
//
// What is near is drawn for real: the goals, the posts, the water and the
// covers, from the same models as the site's pictures (assets/3d). The
// tables are indoors, in a picture of its own (studio.js), and the walk
// goes to the building they are in (hall.js) and in at the window.
//
// Nobody is in it. Nothing is asked of the visitor and nothing is sent.

import {
  AdditiveBlending, Color, DoubleSide, EdgesGeometry, FrontSide, InstancedBufferGeometry, BufferAttribute,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, ShaderMaterial,
  SRGBColorSpace, TextureLoader, Vector3,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { PLACES, indoors, viewAt, nearness } from './plan.js'
import { createEvening, clamp, dot, load, motes, spot, TO_SUN } from './evening.js'
import { createGround, castShadows } from './ground.js'
import { createHall, hallPictures } from './hall.js'
import { createStudio, studioPictures } from './studio.js'
import thingsAt from '../../assets/walk/things.glb?url'
import padAt from '../../assets/walk/pad.webp?url'

const GOLD = new Color('#d6b36a')

export async function createWalk({ canvas, win, small = false }) {
  const [gltf, printed, pictures, fronts, evening] = await Promise.all([
    load(new GLTFLoader(), thingsAt),
    load(new TextureLoader(), padAt),
    studioPictures(small),
    hallPictures(small),
    createEvening({ canvas, win, small }),
  ])
  const { doc, renderer, scene, camera, time, sharp, pavilion, paving } = evening

  const models = gltf.scene
  const part = (n) => models.getObjectByName(n)
  // Every colour in the models, as light falls on it. The names are the
  // models' own (assets/3d/web.py).
  printed.colorSpace = SRGBColorSpace
  printed.anisotropy = sharp
  printed.flipY = false // as the models have it
  const dull = { 'white paint': 0.42 }
  const own = {
    net: () => netting(time, TO_SUN),
    // The design on the rugby posts' protectors. The side that is seen has
    // its back to the sun, and is lit a little, to be read.
    pad: () => new MeshStandardMaterial({ name: 'pad', map: printed, roughness: 0.55, emissive: '#ffffff', emissiveMap: printed, emissiveIntensity: 0.10 }),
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

  for (const it of [things.goals, things.posts, things.water, things.stumps, far]) {
    it.traverse((o) => {
      if (!o.isMesh) return
      o.material = dress(o.material)
      if (o.material.name === 'net') o.renderOrder = 4
    })
  }
  // The building the studio is in, far off to the left.
  const hall = createHall({ doc, sharp, pictures: fronts })
  scene.add(hall.group)
  const covers = ghost(things.covers, time, dot(doc, 'rgba(255,186,84,', 1))

  // --------------------------------------------------------- the ground
  scene.updateMatrixWorld(true)
  const casting = { goals: [things.goals], posts: [things.posts], tables: hall.solid, stumps: [things.stumps], far: [far], water: [things.water] }
  const shade = castShadows(renderer, function* casters(key) {
    for (const top of casting[key] || []) {
      const all = []
      top.traverse((o) => { if (o.isMesh) all.push(o) })
      for (const o of all) yield [o, o.material.name === 'net' ? 0.22 : 1]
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
  const under = new Mesh(new PlaneGeometry(0.6, 0.6), new MeshBasicMaterial({ map: dot(doc, 'rgba(8,4,0,', 0.75), transparent: true, depthWrite: false, toneMapped: false, color: '#000000' }))
  under.rotation.x = -Math.PI / 2
  things.goals.add(under)

  const spray = water(time, small)
  things.water.add(spray)
  const sparks = motes({ time, many: small ? 34 : 60, size: 0.020, box: new Vector3(3.6, 2.4, 13), rise: 0.16, colour: new Color(1, 0.76, 0.34) })
  sparks.position.set(0, 1.1, 0)
  things.covers.add(sparks)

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
    k.position.set(-1.7 + 2.0 * up, 0.15 + 16.5 * up * (1 - up) + 0.6 * up, 13.5 - 30 * up)
    k.rotation.set(-r * 13, 0.2, 0.12)
  }

  // ------------------------------------------------------- the studio
  const studio = createStudio({ doc, time, small, sharp, pictures, table: things.table, net: things['table net'] })
  // The dark between the fields and there, over whichever is drawn.
  const night = [scene, studio.scene].map((of) => { const v = veil(); of.add(v); return v })
  await evening.ready([printed, ...hall.pictures, ...studio.pictures], [studio])

  const head = part('head')
  return {
    // Asked for when it is being drawn too slowly (index.js).
    easeOff() { if (!evening.coarser()) field.bare() },
    resize(...size) {
      evening.resize(...size)
      studio.resize(...size)
    },
    // t     how far along the stops the walk is
    // now   the time, in seconds
    render(t, now, stops) {
      const { within, dark, by } = indoors(t, stops)
      for (const v of night) { v.visible = dark > 0; v.material.uniforms.uMuch.value = dark }
      if (within) {
        time.value = now
        studio.look(by, now)
        renderer.render(studio.scene, studio.camera)
        return
      }
      const v = viewAt(t, stops, camera.aspect)
      const { pos, pixel } = evening.look(v, now)
      field.lay(pos, v.look, pixel, now)
      if (head) head.rotation.y = headAt(now)
      play(now)
      // The covers come into sight only as they are walked up to.
      const next = stops.indexOf('covers')
      covers.much(next < 0 ? 0 : t > next ? 1 : nearness(t, next))
      renderer.render(scene, camera)
    },
    dispose() {
      field.dispose()
      for (const t of hall.pictures) t.dispose()
      studio.dispose()
      evening.dispose()
    },
  }
}

// ------------------------------------------------------------- small makings

// The dark that falls between one place and another: the page's own plum,
// over everything.
function veil() {
  const m = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: { uMuch: { value: 0 }, uPlum: { value: new Color('#36152d') } },
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform float uMuch; uniform vec3 uPlum;
void main() {
  gl_FragColor = vec4(uPlum, uMuch);
  #include <colorspace_fragment>
}`,
  }))
  m.frustumCulled = false
  m.renderOrder = 100
  m.visible = false
  return m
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

