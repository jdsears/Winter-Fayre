// The ground of the walk: mown turf in the last of the sun, with the long
// shadows of what stands on it, the cricket strips, the white lines and
// the paving by the pavilion. The light is worked out in one place (LIGHT
// below) for the turf, the blades of grass that stand up out of it, and
// the paving, so that they all agree.

import {
  AddEquation, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CustomBlending, DataTexture,
  InstancedBufferGeometry, LessDepth, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NoColorSpace, OneFactor,
  OrthographicCamera, PlaneGeometry, RedFormat, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, DoubleSide,
  UnsignedByteType, Vector2, Vector4, WebGLRenderTarget, SRGBColorSpace,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PATH, PLACES, SUN_WAY, LIGHT_UP, rad } from './plan.js'

// Along the ground, towards the sun.
export const SUNWARD = new Vector2(Math.cos(rad(SUN_WAY)), Math.sin(rad(SUN_WAY)))

// Which part of the ground each thing's shadow falls on: the middle of a
// square of it, and half its side.
const towards = (at, far, half) => ({ x: at.x - SUNWARD.x * far, y: at.y - SUNWARD.y * far, half })
export const SPOTS = {
  goals: towards(PLACES.goals, 5, 11.5),
  posts: towards(PLACES.posts, 13, 17),
  tables: towards(PLACES.tables, 8, 27),
  stumps: towards({ x: 0, y: 0 }, 1.6, 2.6),
  far: towards({ x: 0, y: 20.12 }, 1.6, 2.6),
  water: towards(PLACES.water, 2.2, 3.4),
}
const NAMES = Object.keys(SPOTS)
const COUNT = NAMES.length

export const LIGHT = /* glsl */`
uniform sampler2D uShade;
uniform sampler2D uCloud;
uniform vec4 uSpots[${COUNT}];
uniform vec2 uSunward;
uniform vec3 uSun;
uniform vec3 uSky;
// How much of the sun (r) and of the sky (g) something standing near by
// keeps off this bit of ground.
vec2 shadeAt(vec2 p) {
  vec2 most = vec2(0.);
  for (int i = 0; i < ${COUNT}; i++) {
    vec2 q = (p - uSpots[i].xy) / uSpots[i].z;
    vec2 e = 1. - abs(q);
    if (e.x > 0. && e.y > 0.) {
      vec2 uv = vec2((uSpots[i].w + .5 + q.x * .494) / ${COUNT}., q.y * .494 + .5);
      most = max(most, textureLod(uShade, uv, 0.).rg * smoothstep(0., .08, min(e.x, e.y)));
    }
  }
  return most;
}
// The long shadows of the trees: bands that run away from the sun, soft
// and broken, with the sun let in on each thing that is walked to.
float letIn(vec2 p) {
  float k = 0.;
  k += exp(-dot(p - vec2(${PLACES.goals.x.toFixed(1)}, ${PLACES.goals.y - 3}.), p - vec2(${PLACES.goals.x.toFixed(1)}, ${PLACES.goals.y - 3}.)) / 170.);
  k += exp(-dot(p - vec2(${PLACES.posts.x.toFixed(1)}, ${PLACES.posts.y - 5}.), p - vec2(${PLACES.posts.x.toFixed(1)}, ${PLACES.posts.y - 5}.)) / 210.);
  k += exp(-dot(p - vec2(.5, 3.), p - vec2(.5, 3.)) / 60.);
  k += exp(-dot(p - vec2(${(PLACES.tables.x + 22).toFixed(1)}, ${(PLACES.tables.y - 3).toFixed(1)}), p - vec2(${(PLACES.tables.x + 22).toFixed(1)}, ${(PLACES.tables.y - 3).toFixed(1)})) / 420.);
  // The covers are kept in the shade, where their gold shows.
  k -= 2.2 * exp(-dot((p - vec2(${PLACES.covers.x.toFixed(1)}, ${(PLACES.covers.y - 1).toFixed(1)})) * vec2(1., .55), (p - vec2(${PLACES.covers.x.toFixed(1)}, ${(PLACES.covers.y - 1).toFixed(1)})) * vec2(1., .55)) / 26.);
  return max(k, -1.2);
}
float sunAt(vec2 p) {
  vec2 q = vec2(dot(p, vec2(uSunward.y, -uSunward.x)), dot(p, uSunward));
  float broad = texture(uCloud, vec2(q.x * .019 + .31, q.y * .0028)).r;
  float fine = texture(uCloud, vec2(q.x * .083, q.y * .0095 + .4)).r;
  float d = broad * .62 + fine * .38;
  return mix(.04, 1., smoothstep(.50 - .19 * letIn(p), .62 - .12 * letIn(p), d));
}
vec3 lightAt(vec2 p) {
  vec2 s = shadeAt(p);
  return uSun * sunAt(p) * (1. - s.r) + uSky * (1. - .8 * s.g);
}
`

// ------------------------------------------------- what the light is made of

// Soft clouds that join up at their edges, for the shade of the trees and
// the wear in the turf.
function clouds(size = 256) {
  const out = new Float32Array(size * size)
  let seed = 7
  const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  let much = 0.5
  for (const cells of [4, 8, 16, 32, 64]) {
    const at = Array.from({ length: cells * cells }, next)
    const s = (k) => k * k * (3 - 2 * k)
    for (let y = 0; y < size; y++) {
      const v = y / size * cells, y0 = Math.floor(v), ky = s(v - y0)
      for (let x = 0; x < size; x++) {
        const u = x / size * cells, x0 = Math.floor(u), kx = s(u - x0)
        const x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells
        const a = at[y0 * cells + x0] * (1 - kx) + at[y0 * cells + x1] * kx
        const b = at[y1 * cells + x0] * (1 - kx) + at[y1 * cells + x1] * kx
        out[y * size + x] += (a * (1 - ky) + b * ky) * much
      }
    }
    much *= 0.5
  }
  const bytes = new Uint8Array(size * size)
  for (let i = 0; i < out.length; i++) bytes[i] = Math.max(0, Math.min(255, (out[i] / 0.97 - 0.5) * 1.25 * 255 + 127.5))
  const t = new DataTexture(bytes, size, size, RedFormat, UnsignedByteType)
  t.wrapS = t.wrapT = RepeatWrapping
  t.minFilter = LinearMipmapLinearFilter
  t.magFilter = LinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

// Mown grass seen from above, a metre and a half of it: thousands of short
// strokes, dark below and light above, that join up at the edges.
function turf(doc, sharp) {
  const size = 512
  const canvas = doc.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')
  c.fillStyle = 'rgb(62, 62, 62)'
  c.fillRect(0, 0, size, size)
  c.lineCap = 'round'
  let seed = 11
  const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  for (let layer = 0; layer < 9; layer++) {
    const tone = 74 + layer * 17
    c.strokeStyle = `rgb(${tone}, ${tone}, ${tone})`
    c.lineWidth = 1.7 - layer * 0.07
    c.beginPath()
    for (let i = 0; i < 1150 - layer * 70; i++) {
      const x = next() * size, y = next() * size, a = next() * Math.PI * 2, long = 7 + next() * 13
      const dx = Math.cos(a) * long, dy = Math.sin(a) * long
      for (const ox of (x + dx > size ? [0, -size] : x + dx < 0 ? [0, size] : [0])) {
        for (const oy of (y + dy > size ? [0, -size] : y + dy < 0 ? [0, size] : [0])) { c.moveTo(x + ox, y + oy); c.lineTo(x + dx + ox, y + dy + oy) }
      }
    }
    c.stroke()
  }
  const t = new CanvasTexture(canvas)
  t.colorSpace = NoColorSpace
  t.wrapS = t.wrapT = RepeatWrapping
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = sharp
  return t
}

// The shadows, drawn once as the scene begins. Each thing is flattened
// onto the ground from many places across the sun's face, for a shadow
// that is sharp at its foot and soft at its far end, and from all over
// the sky, for the darker ground close in under it.
const FROM_SUN = 22, FROM_SKY = 30, FROM = FROM_SUN + FROM_SKY
export function castShadows(renderer, casters) {
  const SIZE = 512
  const target = new WebGLRenderTarget(SIZE * COUNT, SIZE, { format: RGBAFormat, type: UnsignedByteType, depthBuffer: true, generateMipmaps: false, minFilter: LinearFilter, magFilter: LinearFilter })
  const ways = []
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < FROM_SUN; i++) {
    const r = Math.sqrt((i + 0.5) / FROM_SUN) * 1.15, a = i * golden
    const way = rad(SUN_WAY + r * Math.cos(a) * 1.3), up = rad(LIGHT_UP + r * Math.sin(a))
    ways.push(new Vector4(Math.cos(way) / Math.tan(up), Math.sin(way) / Math.tan(up), 1 / FROM_SUN, 0))
  }
  for (let i = 0; i < FROM_SKY; i++) {
    const r = Math.sqrt((i + 0.5) / FROM_SKY) * 0.94, a = i * golden
    const flat = r / Math.sqrt(1 - r * r)
    ways.push(new Vector4(Math.cos(a) * flat, Math.sin(a) * flat, 0, 1 / FROM_SKY))
  }
  const material = new ShaderMaterial({
    uniforms: { uWays: { value: ways }, uSpot: { value: new Vector4() } },
    vertexShader: `uniform vec4 uWays[${FROM}]; uniform vec4 uSpot; attribute float much; varying vec2 vMuch;
void main() {
  vec4 way = uWays[gl_InstanceID];
  vec3 at = (modelMatrix * vec4(position, 1.)).xyz;
  vec2 ground = vec2(at.x, -at.z) - way.xy * max(at.y, 0.);
  vMuch = way.zw * much;
  gl_Position = vec4((ground - uSpot.xy) / uSpot.z, 1. - 2. * (float(gl_InstanceID) + 1.) / ${FROM + 1}., 1.);
}`,
    fragmentShader: 'varying vec2 vMuch; void main() { gl_FragColor = vec4(vMuch, 0., 0.); }',
    blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor,
    depthTest: true, depthWrite: true, depthFunc: LessDepth, side: DoubleSide, transparent: true, toneMapped: false,
  })
  const was = renderer.autoClear
  renderer.setRenderTarget(target)
  renderer.setClearColor(0x000000, 0)
  renderer.clear()
  renderer.autoClear = false
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  NAMES.forEach((name, i) => {
    const parts = []
    for (const [mesh, much] of casters(name)) {
      mesh.updateWorldMatrix(true, false)
      const g = new BufferGeometry()
      const from = mesh.geometry.getAttribute('position')
      const places = new Float32Array(from.count * 3)
      for (let k = 0; k < from.count; k++) { places[k * 3] = from.getX(k); places[k * 3 + 1] = from.getY(k); places[k * 3 + 2] = from.getZ(k) }
      g.setAttribute('position', new BufferAttribute(places, 3))
      g.setAttribute('much', new BufferAttribute(new Float32Array(from.count).fill(much), 1))
      g.setIndex(mesh.geometry.index ? Array.from(mesh.geometry.index.array) : Array.from({ length: from.count }, (_, k) => k))
      g.applyMatrix4(mesh.matrixWorld)
      parts.push(g)
    }
    if (!parts.length) return
    const whole = mergeGeometries(parts)
    const many = new InstancedBufferGeometry()
    many.index = whole.index
    many.setAttribute('position', whole.getAttribute('position'))
    many.setAttribute('much', whole.getAttribute('much'))
    many.instanceCount = FROM
    const spot = SPOTS[name]
    material.uniforms.uSpot.value.set(spot.x, spot.y, spot.half, 0)
    const mesh = new Mesh(many, material)
    mesh.frustumCulled = false
    const scene = new Scene()
    scene.add(mesh)
    target.viewport.set(i * SIZE, 0, SIZE, SIZE)
    target.scissor.set(i * SIZE, 0, SIZE, SIZE)
    target.scissorTest = true
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    many.dispose(); whole.dispose(); parts.forEach(g => g.dispose())
  })
  renderer.setRenderTarget(null)
  renderer.autoClear = was
  material.dispose()
  return target
}

// Where nothing stands that would cast one.
export function noShadows() {
  const texture = new DataTexture(new Uint8Array(4), 1, 1)
  texture.needsUpdate = true
  return { texture, dispose() { texture.dispose() } }
}

// ------------------------------------------------------------- the turf

const COMMON = /* glsl */`
#define PI 3.14159265
uniform vec3 uHaze;
uniform vec3 uToSun;
const vec3 DARK = vec3(.012, .034, .008);
const vec3 PALE = vec3(.078, .152, .034);
const vec3 STRAW = vec3(.235, .172, .080);
// The stripes it is mown in, light and dark, as far as the cricket goes.
// Out beyond that, on the way to the studio, there are none.
float bandAt(vec2 p) {
  float w = p.x / 2.6;
  float d = abs(fract(w) - .5);
  float soft = max(fwidth(w), .012);
  return mix(.98, mix(.78, 1.20, smoothstep(.25 - soft, .25 + soft, d)), smoothstep(-48., -32., p.x));
}
// The two strips cut for cricket, which are near enough bare.
float stripAt(vec2 p, float rough) {
  float a = max(abs(p.x) - 1.525, abs(p.y - 10.05) - 11.5);
  float b = max(abs(p.x - ${PLACES.covers.x.toFixed(1)}) - 1.525, abs(p.y - ${PLACES.covers.y.toFixed(1)}) - 10.6);
  return 1. - smoothstep(-.04, .05, min(a, b) + rough * .09);
}
`

// The paving at the walk's pavilion: how far it comes out from the wall,
// where no grass stands because of it (q is from the pavilion), and how
// much of the windows' light falls on it. The pitches are marked out
// round it.
const { x: X, y: Y, turn: TURN } = PLACES.tables
const BY_THE_STUDIO = `dot(p - vec2(${X.toFixed(1)}, ${Y.toFixed(1)}), vec2(${Math.cos(TURN).toFixed(4)}, ${Math.sin(TURN).toFixed(4)})) < ${(PATH + 0.04).toFixed(2)}`
const PAVED = { deep: 8.2, bare: `(abs(q.x) < 10.4 && q.y > -12.4 && q.y < 4.) || ${BY_THE_STUDIO}`, lit: 1, pitches: true }

export function createGround({ renderer, shade, paving, small, doc, paved = PAVED }) {
  const sharp = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const shared = {
    uShade: { value: shade.texture },
    uCloud: { value: clouds() },
    uSpots: { value: NAMES.map((n, i) => new Vector4(SPOTS[n].x, SPOTS[n].y, SPOTS[n].half, i)) },
    uSunward: { value: SUNWARD },
    uSun: { value: new Color(4.3, 2.25, 0.76) },
    uSky: { value: new Color(0.42, 0.27, 0.42) },
    uHaze: { value: new Color(0.115, 0.040, 0.040) },
    uToSun: { value: null },
    uGrass: { value: turf(doc, sharp) },
  }
  const g = PLACES.goals, r = PLACES.posts
  const field = new ShaderMaterial({
    uniforms: shared,
    vertexShader: 'varying vec3 vAt; void main() { vec4 at = modelMatrix * vec4(position, 1.); vAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }',
    fragmentShader: `varying vec3 vAt;
uniform sampler2D uGrass;
${LIGHT}${COMMON}
// Whether p is on a line from a to b, w metres wide, seen from any way off.
float on(vec2 p, vec2 a, vec2 b, float w) {
  vec2 q = abs(p - (a + b) * .5) - abs(b - a) * .5 - w * .5;
  float d = max(q.x, q.y), soft = max(fwidth(d), .004);
  return (1. - smoothstep(-soft, soft, d)) * min(1., w / soft);
}
vec2 stood(vec2 p, vec2 at, float turn) { p -= at; float c = cos(turn), s = sin(turn); return vec2(c * p.x + s * p.y, -s * p.x + c * p.y); }
void main() {
  vec2 p = vec2(vAt.x, -vAt.z);
  float far = distance(vAt, cameraPosition);
  vec3 to = (vAt - cameraPosition) / far;
  float wear = texture(uCloud, p * .21).r, patchy = texture(uCloud, p * .037 + .2).r;
  float g1 = texture(uGrass, p * .66).r, g2 = texture(uGrass, p.yx * .23 + .37).r;
  float grain = mix(g1, g2, .35);
  float band = bandAt(p);
  float bare = stripAt(p, wear - .5);
  // Light seen through the blades, looking towards the sun.
  float through = pow(max(dot(to, uToSun), 0.), 5.);
  vec3 col = mix(DARK, PALE, clamp((grain - .28) * 1.55 + (patchy - .5) * .30, 0., 1.));
  col *= band;
  col *= 1. + through * vec3(1.25, .70, .20);
  vec3 straw = STRAW * (.62 + .55 * grain + .38 * (wear - .5));
  col = mix(col, straw, bare * .92);
  // White lines: the creases at both ends of the strip, the football
  // pitch and the rugby one.
  float line = 0.;
  if (abs(p.x) < 2.2 && p.y > -1.6 && p.y < 21.8) {
    vec2 q = vec2(p.x, p.y > 10.06 ? 20.12 - p.y : p.y);
    line = max(on(q, vec2(-1.32, 0.), vec2(1.32, 0.), .055), on(q, vec2(-1.83, 1.22), vec2(1.83, 1.22), .055));
    line = max(line, on(vec2(abs(q.x), q.y), vec2(1.32, -1.22), vec2(1.32, 1.22), .055));
  }
#if ${paved.pitches ? 1 : 0}
  vec2 f = stood(p, vec2(${g.x.toFixed(1)}, ${g.y.toFixed(1)}), ${g.turn.toFixed(4)});
  if (abs(f.x) < 34. && f.y > -56. && f.y < .4) {
    f.x = abs(f.x);
    line = max(line, on(f, vec2(0., 0.), vec2(27., 0.), .12));
    line = max(line, max(on(f, vec2(9.16, -5.5), vec2(9.16, 0.), .12), on(f, vec2(0., -5.5), vec2(9.16, -5.5), .12)));
    line = max(line, max(on(f, vec2(20.16, -16.5), vec2(20.16, 0.), .12), on(f, vec2(0., -16.5), vec2(20.16, -16.5), .12)));
    line = max(line, on(f, vec2(27., -56.), vec2(27., 0.), .12));
    line = max(line, 1. - smoothstep(.10, .14, length(f - vec2(0., -11.))));
  }
  vec2 y = stood(p, vec2(${r.x.toFixed(1)}, ${r.y.toFixed(1)}), ${r.turn.toFixed(4)});
  if (abs(y.x) < 29. && y.y > -26. && y.y < 8.) {
    line = max(line, on(y, vec2(-28., 0.), vec2(28., 0.), .12));
    line = max(line, on(vec2(abs(y.x), y.y), vec2(28., -26.), vec2(28., 8.), .12));
    line = max(line, on(vec2(mod(abs(y.x) + 1.5, 10.) - 5., y.y), vec2(-1.5, -5.), vec2(1.5, -5.), .12));
  }
#endif
  col = mix(col, vec3(.72, .62, .50) * (.55 + .6 * g1), line * .86);
  col *= lightAt(p);
  // The haze that gathers as it gets further off.
  col = mix(col, uHaze * (1. + 2.2 * through), 1. - exp(-pow(far / 190., 2.)));
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  })
  const ground = new Mesh(new CircleGeometry(154, 72), field)
  ground.rotation.x = -Math.PI / 2
  ground.position.set(15, 0, -35)
  ground.frustumCulled = false

  // The blades that stand up out of it, in the few metres nearest what is
  // being looked at. There is one patch of them, which is laid down again
  // wherever the camera looks.
  const side = small ? 104 : 148, step = small ? 0.125 : 0.115
  const BLADES = 7
  const at = [], root = []
  let seed = 5
  const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  for (let b = 0; b < BLADES; b++) {
    const a = next() * Math.PI * 2, out = Math.sqrt(next()) * 0.085, lean = 0.25 + next() * 0.5, high = 0.6 + next() * 0.6, tint = next()
    for (const [s, up] of [[-1, 0], [1, 0], [0, 1]]) {
      at.push(s, up, high)
      root.push(Math.cos(a) * out, Math.sin(a) * out, a + lean * 4, tint)
    }
  }
  const tuft = new InstancedBufferGeometry()
  tuft.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
  tuft.setAttribute('root', new BufferAttribute(new Float32Array(root), 4))
  tuft.instanceCount = side * side
  const patch = { uMiddle: { value: new Vector2() }, uPixel: { value: 0.001 }, uTime: { value: 0 } }
  const blades = new ShaderMaterial({
    uniforms: { ...shared, ...patch },
    side: DoubleSide,
    vertexShader: `attribute vec4 root;
uniform vec2 uMiddle; uniform float uPixel; uniform float uTime;
varying vec3 vCol;
${LIGHT}
#define fwidth(x) .02
${COMMON}
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  float id = float(gl_InstanceID);
  float wide = float(${side}) * ${step.toFixed(4)};
  vec2 cell = vec2(mod(id, ${side}.), floor(id / ${side}.));
  vec2 p = (cell + vec2(hash(id), hash(id + 7.7))) * ${step.toFixed(4)};
  p = uMiddle - wide * .5 + mod(p - uMiddle + wide * .5, wide);
  vec2 off = (p - uMiddle) / (wide * .5);
  float whole = 1. - smoothstep(.62, .98, length(off));
  float turn = hash(id + 3.3) * 6.2832;
  float c = cos(turn), s = sin(turn);
  p += mat2(c, s, -s, c) * root.xy;
  float wear = textureLod(uCloud, p * .21, 1.).r;
  float bare = stripAt(p, wear - .5);
  // None on what is paved.
  vec2 q = p - vec2(${PLACES.pavilion.x.toFixed(1)}, ${PLACES.pavilion.y.toFixed(1)});
  if (${paved.bare}) whole = 0.;
  float high = .050 * position.z * whole * (1. - .86 * bare) * (.75 + .5 * hash(id + 1.1));
  float far = distance(cameraPosition, vec3(p.x, 0., -p.y));
  float half_ = max(.0021, far * uPixel * .52) * step(.0005, high);
  float a = root.z + turn;
  float sway = sin(uTime * 1.3 + p.x * .9 + p.y * .7) * .10 + sin(uTime * 2.9 + p.x * 2.3) * .04;
  vec2 lean = vec2(cos(a), sin(a)) * high * (.42 + sway) * position.y;
  vec3 at = vec3(p.x + lean.x, high * position.y, -p.y - lean.y);
  vec3 across = normalize(cross(vec3(0., 1., 0.), cameraPosition - at));
  at += across * position.x * half_;
  vec3 to = normalize(at - cameraPosition);
  float through = pow(max(dot(to, uToSun), 0.), 5.);
  float band = bandAt(p);
  vec3 col = mix(DARK * 1.4, PALE * 1.22, clamp(position.y * .72 + root.w * .34 - .06, 0., 1.)) * band;
  col = mix(col, STRAW * .9, bare);
  col *= 1. + through * position.y * vec3(2.5, 1.45, .35);
  col *= lightAt(p);
  vCol = col;
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
}`,
    fragmentShader: `varying vec3 vCol; void main() { gl_FragColor = vec4(vCol, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  })
  const grass = new Mesh(tuft, blades)
  grass.frustumCulled = false

  // The paving in front of the pavilion, warm from its windows.
  const flags = new ShaderMaterial({
    uniforms: { ...shared, uPaving: { value: paving } },
    vertexShader: 'varying vec3 vAt; varying vec2 vOn; void main() { vOn = position.xy; vec4 at = modelMatrix * vec4(position, 1.); vAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }',
    fragmentShader: `varying vec3 vAt; varying vec2 vOn;
uniform sampler2D uPaving;
${LIGHT}
uniform vec3 uHaze; uniform vec3 uToSun;
void main() {
  vec2 p = vec2(vAt.x, -vAt.z);
  vec3 to = normalize(vAt - cameraPosition);
  vec3 stone = texture(uPaving, vOn / 4.).rgb;
  float joint = smoothstep(.10, .30, dot(stone, vec3(.333)));
  stone = mix(vec3(.24, .185, .135), stone * vec3(.92, .78, .62), .40) * mix(.35, 1., joint);
  vec2 s = shadeAt(p);
  // The windows' light, falling off as it comes away from the wall.
  float out_ = ${(paved.deep / 2).toFixed(2)} - vOn.y;
  float glow = exp(-out_ / 2.6) * (1. - smoothstep(6.8, 9.2, abs(vOn.x)));
  // It lies in a pool before each door and window.
  float pools = .55 + .45 * (exp(-pow((abs(vOn.x) - 6.6) / .8, 2.)) + exp(-pow((abs(vOn.x) - 3.9) / 1.2, 2.)) + exp(-pow((abs(vOn.x) - 1.05) / 1.0, 2.)));
  vec3 light = uSun * .30 * sunAt(p) * (1. - s.r) + uSky * vec3(1.05, 1.10, .85) * (1. - .8 * s.g) + vec3(5.0, 2.60, .90) * ${paved.lit.toFixed(2)} * glow * pools * (1. - .6 * s.g);
  float shine = pow(1. - max(-to.y, 0.), 6.) * pow(max(dot(to, uToSun), 0.), 3.);
  vec3 col = stone * light + vec3(.55, .26, .12) * shine * (1. - s.r);
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  })
  paving.wrapS = paving.wrapT = RepeatWrapping
  paving.anisotropy = sharp
  paving.colorSpace = SRGBColorSpace
  const terrace = new Mesh(new PlaneGeometry(20, paved.deep), flags)
  terrace.rotation.x = -Math.PI / 2
  terrace.position.set(0, 0.035, 3.2 + paved.deep / 2)

  let mown = false
  return {
    ground, grass, terrace, shared,
    // Lays the patch of grass where the camera is looking, on the ground a
    // few metres in front of it.
    lay(camera, look, pixel, now) {
      const wide = side * step
      const ahead = new Vector2(look.x - camera.x, look.y - camera.y)
      const far = Math.min(ahead.length(), 1.5 + wide * 0.40)
      ahead.normalize().multiplyScalar(far)
      patch.uMiddle.value.set(camera.x + ahead.x, camera.y + ahead.y)
      patch.uPixel.value = pixel
      patch.uTime.value = now
      grass.visible = !mown && camera.z < 5.5
    },
    // Without the blades, for a phone that finds them too much.
    bare() { mown = true },
    dispose() {
      for (const m of [field, blades, flags]) m.dispose()
      for (const m of [ground, grass, terrace]) m.geometry.dispose()
      shared.uCloud.value.dispose(); shared.uGrass.value.dispose(); shade.dispose()
    },
  }
}
