// The pavilion's terrace in 3D, slab by slab, in the same evening as the
// walk on the home page (../walk/evening.js has the light and what is far
// off, ../walk/ground.js the turf, plan.js the numbers, and index.js runs
// it).
//
// Every slab is stone on one face and gold on the other, and lies stone
// side up until it is bought, or picked to see how it would look. Then it
// is lifted, turned over and set down again.
//
// Nobody is in it. Nothing is asked of the visitor and nothing is sent.

import {
  Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, Vector3, Vector4,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { PLACES } from '../walk/plan.js'
import { createEvening, clamp, motes, PAVILION, SKY_SEEN, TO_SUN } from '../walk/evening.js'
import { createGround, noShadows, LIGHT } from '../walk/ground.js'
import { follow } from '../stage.js'
import { EDGE, TURN, fromFields, layOut, onFields, settled, slabAt, turned, viewOf } from './plan.js'

const THICK = 0.055, JOINT = 0.03, BED = 0.014
// From the fields' measurements to the pavilion's, in a shader: how far
// along its front something is, and how far beyond it.
const { turn } = PLACES.pavilion
const COS = Math.cos(turn).toFixed(5), SIN = `(${Math.sin(turn).toFixed(5)})`
const along = (x, y) => `(${COS} * ${x} + ${SIN} * ${y})`
const beyond = (x, y) => `(${COS} * ${y} - ${SIN} * ${x})`
const HERE = /* glsl */`vec2 here(vec2 p) { p -= vec2(${PLACES.pavilion.x.toFixed(2)}, ${PLACES.pavilion.y.toFixed(2)}); return vec2(${along('p.x', 'p.y')}, ${beyond('p.x', 'p.y')}); }`

// slabs are { row, column, gold }, in the order the page has them.
export async function createTerrace({ canvas, win, small = false, slabs }) {
  const evening = await createEvening({ canvas, win, small })
  const { doc, renderer, scene, camera, time, pavilion, paving, front, sky } = evening
  const plan = layOut(slabs)
  const across = plan.columns * plan.side, deep = plan.rows * plan.side

  // No grass on the paving, in the pavilion, or on the terrace.
  const none = (half, from, to) => `(abs(${along('q.x', 'q.y')}) < ${half.toFixed(3)} && ${beyond('q.x', 'q.y')} > ${from.toFixed(3)} && ${beyond('q.x', 'q.y')} < ${to.toFixed(3)})`
  const field = createGround({
    renderer, shade: noShadows(), paving, small, doc,
    paved: { deep: -EDGE - 3.2, lit: 0.5, pitches: false, bare: `${none(10.02, EDGE - 0.02, 3.2)} || ${none(across / 2 + 0.03, plan.near - 0.03, EDGE + 0.1)}` },
  })
  field.shared.uToSun.value = TO_SUN
  // It is later here than on the walk, and the turf is quieter for it.
  field.shared.uSun.value = new Color(1.75, 0.94, 0.36)
  field.shared.uSky.value = new Color(0.50, 0.33, 0.48)
  scene.add(field.ground, field.grass)
  pavilion.add(field.terrace)

  // ---------------------------------------------------------- the slabs
  const count = slabs.length
  // For each: how far over it is, whether it is being pointed at, and two
  // numbers of its own, so that no two are cut from the same stone.
  const is = new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage)
  let seed = 19
  const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  slabs.forEach((_, i) => is.setXYZW(i, 0, 0, next(), next()))
  const shape = new RoundedBoxGeometry(plan.side - JOINT, THICK, plan.side - JOINT, 2, 0.011)
  shape.setAttribute('is', is)
  const hot = new Vector4(0, 0, 0, 0)
  const uniforms = { ...field.shared, uFront: { value: front }, uSkyMap: { value: sky }, uTo: { value: TO_SUN }, uHot: { value: hot }, uTime: time }
  const stone = new ShaderMaterial({ uniforms, vertexShader: SLAB_AT, fragmentShader: slabLook() })
  const laid = new InstancedMesh(shape, stone, count)
  laid.instanceMatrix.setUsage(DynamicDrawUsage)
  laid.frustumCulled = false
  pavilion.add(laid)

  // The bed they lie on, which shows between them and under one that is
  // lifted.
  const bed = new Mesh(new PlaneGeometry(across + 0.03, deep + 0.03), new ShaderMaterial({ uniforms, vertexShader: BED_AT, fragmentShader: BED_LOOK }))
  bed.rotation.x = -Math.PI / 2
  bed.position.set(0, BED, -EDGE + deep / 2)
  pavilion.add(bed)

  const gold = new Color(1, 0.76, 0.34)
  const sparks = motes({ time, many: small ? 26 : 40, size: 0.015, box: new Vector3(plan.side * 1.25, 1.7, plan.side * 1.25), rise: 0.22, colour: gold.clone() })
  sparks.visible = false
  pavilion.add(sparks)

  // -------------------------------------------------------- what moves
  // over: how far each has turned; landed: when it last came down.
  const over = new Float32Array(count), pointed = new Float32Array(count), landed = new Float32Array(count).fill(-9)
  const pose = new Matrix4(), spin = new Matrix4()
  const lay = (i, now) => {
    const { x, y } = plan.at[i]
    const { lift, round } = turned(over[i])
    pose.makeTranslation(x, BED + THICK / 2 + lift * plan.side + settled(now - landed[i]) * plan.side, -y)
    laid.setMatrixAt(i, pose.multiply(spin.makeRotationX(-Math.PI * round)))
    is.setX(i, round)
    is.setY(i, pointed[i])
  }
  for (let i = 0; i < count; i++) lay(i, 0)

  let began = null, picked = -1, warm = 0, flash = 0, flashed = -1
  let cam = null
  // Those that are bought turn over one after another, once, as the
  // terrace is first seen.
  const bought = slabs.map((_, i) => i).filter(i => slabs[i].gold)
  const waits = new Map(bought.map((i, k) => [i, 0.7 + k * Math.min(0.09, 2.4 / bought.length)]))

  function play(now, dt, pick, over_) {
    began ??= now
    let changed = false
    for (let i = 0; i < count; i++) {
      const to = i === pick || (waits.has(i) && now - began > waits.get(i)) ? 1 : 0
      const was = over[i]
      if (was !== to) {
        over[i] = clamp(was + Math.sign(to - was) * dt / TURN, 0, 1)
        if (over[i] === to) { landed[i] = now; if (to) { flash = 1; flashed = i } }
      }
      const at = follow(pointed[i], i === over_ ? 1 : 0, dt, 12)
      const lit = Math.abs(at - pointed[i]) > 0.002
      pointed[i] = lit ? at : i === over_ ? 1 : 0
      if (was !== over[i] || lit || now - landed[i] < 0.8) { lay(i, now); changed = true }
    }
    if (changed) { laid.instanceMatrix.needsUpdate = true; is.needsUpdate = true }
    // The light of the one just turned, on those round it.
    if (pick !== picked) picked = pick
    warm = follow(warm, pick >= 0 && over[pick] > 0.5 ? 1 : 0, dt, 4)
    flash *= Math.exp(-dt * 2.6)
    const from = pick >= 0 && over[pick] > 0.5 ? pick : flashed
    if (from >= 0) {
      const { x, y } = plan.at[from]
      hot.set(x, y, warm + flash * 1.6, 0)
      sparks.position.set(x, 0.85, -y)
      sparks.visible = warm > 0.02
      sparks.material.uniforms.uColour.value.copy(gold).multiplyScalar(warm * (1 + flash * 2))
    }
  }

  await evening.ready()

  const ray = new Vector3()
  return {
    plan,
    easeOff() { if (!evening.coarser()) field.bare() },
    resize: evening.resize,
    // Which slab is at a place in the picture (both from -1 to 1, up and to
    // the right), or -1.
    hit(x, y) {
      ray.set(x, y, 0.5).unproject(camera).sub(camera.position)
      if (!(ray.y < 0)) return -1
      const far = (BED + THICK - camera.position.y) / ray.y
      const at = fromFields({ x: camera.position.x + ray.x * far, y: -(camera.position.z + ray.z * far), z: 0 })
      return slabAt(plan, at.x, at.y)
    },
    // pick  the slab that is picked, or -1
    // over  the one being pointed at, or -1
    // down  how far through the terrace's words the page is, from 0 to 1
    render(now, dt, { pick = -1, over: over_ = -1, down = 0 } = {}) {
      play(now, dt, pick, over_)
      const to = viewOf(plan, camera.aspect, { slab: pick, down })
      if (!cam) cam = to
      else for (const k of ['pos', 'look']) for (const a of ['x', 'y', 'z']) cam[k][a] = follow(cam[k][a], to[k][a], dt, 2.4)
      const v = { pos: onFields(cam.pos), look: onFields(cam.look), fov: to.fov }
      const { pos, pixel } = evening.look(v, now)
      field.lay(pos, v.look, pixel, now)
      renderer.render(scene, camera)
    },
    dispose() {
      field.dispose()
      evening.dispose()
    },
  }
}

// --------------------------------------------------------- how a slab looks

const SLAB_AT = /* glsl */`attribute vec4 is;
varying vec3 vAt; varying vec3 vOut; varying vec3 vOn; varying vec3 vFace; varying vec4 vIs;
void main() {
  vOn = position; vFace = normal; vIs = is;
  mat4 all = modelMatrix * instanceMatrix;
  vec4 at = all * vec4(position, 1.);
  vAt = at.xyz; vOut = mat3(all) * normal;
  gl_Position = projectionMatrix * viewMatrix * at;
}`
const BED_AT = /* glsl */`varying vec3 vAt; void main() { vec4 at = modelMatrix * vec4(position, 1.); vAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }`

// The light on the terrace: what is left of the sky's, the last of the
// sun, the windows, and the glow of a slab that has just turned to gold.
const FALLS = /* glsl */`
uniform vec4 uHot; uniform vec3 uHaze; uniform vec3 uToSun;
${HERE}
vec3 windows(vec2 l) {
  float out_ = max(-3.2 - l.y, 0.);
  float pools = .55 + .45 * (exp(-pow((abs(l.x) - 6.6) / 1.1, 2.)) + exp(-pow((abs(l.x) - 3.9) / 1.5, 2.)) + exp(-pow((abs(l.x) - 1.05) / 1.3, 2.)));
  return vec3(4.6, 2.35, .84) * (exp(-out_ / 1.9) + .035) * (1. - smoothstep(7.2, 11., abs(l.x))) * mix(pools, 1., smoothstep(2., 6., out_));
}
vec3 glows(vec2 l) { vec2 d = l - uHot.xy;
  return vec3(1.5, .84, .26) * uHot.z * exp(-dot(d, d) * .75); }
`

const slabLook = () => /* glsl */`varying vec3 vAt; varying vec3 vOut; varying vec3 vOn; varying vec3 vFace; varying vec4 vIs;
uniform sampler2D uFront; uniform float uTime;
${LIGHT}${SKY_SEEN}${FALLS}
vec3 bumped(vec3 n, float h, float much) {
  vec3 dx = dFdx(vAt), dy = dFdy(vAt);
  vec3 a = cross(dy, n), b = cross(n, dx);
  float d = dot(dx, a);
  return normalize(abs(d) * n - much * sign(d) * (dFdx(h) * a + dFdy(h) * b));
}
void main() {
  vec2 p = vec2(vAt.x, -vAt.z), l = here(p);
  vec3 to = normalize(vAt - cameraPosition), n = normalize(vOut);
  // Which face this is: stone above, gold below, and the edge between them
  // as the slab goes over.
  float gilt = mix(smoothstep(.35, .65, vIs.x), step(vFace.y, 0.), step(.6, abs(vFace.y)));
  vec2 u = vOn.xz + vec2(vIs.z, vIs.w) * 23.;
  float broad = texture(uCloud, u * .29).r, fine = texture(uCloud, u * 1.35 + .3).r, grain = texture(uCloud, u * 5.5 + .7).r;

  // Stone: sawn sandstone, a little worn, each slab its own shade of it.
  float h = broad * .30 + fine * .34 + grain * .36;
  vec3 sn = bumped(n, h, .0105);
  vec3 rock = mix(vec3(.080, .071, .064), vec3(.225, .200, .172), clamp(h * 1.5 - .22, 0., 1.)) * mix(.78, 1.18, vIs.w);
  rock = mix(rock, rock * vec3(1.12, .92, .80), vIs.z * .7);
  vec3 wall = normalize(vec3(0., 1.15, -max(.4, -3.2 - l.y)));
  float flat_ = clamp(dot(sn, wall) / wall.y, 0., 1.9), low = clamp(dot(sn, uToSun) / .19, 0., 1.9);
  vec3 falls = uSun * .40 * sunAt(p) * low + uSky * vec3(1.15, 1.10, 1.0) * (.45 + .55 * n.y) + windows(l) * mix(flat_, 1., .35) + glows(l);
  vec3 col = rock * falls;
  col += rock * vec3(1., .72, .36) * vIs.y * .55;

  col = toneMapping(col);
  // Gold: it shines with the sky, and with the lit front of the pavilion.
  // Its colours are the site's own leaf (../site.css), and are put on the
  // screen as they are.
  if (gilt > .001) {
    // Leaf laid by hand is never quite flat.
    float beaten = texture(uCloud, u * .42).r * .7 + texture(uCloud, u * 1.5 + .2).r * .3;
    vec3 gn = bumped(n, beaten, .012);
    vec3 r = reflect(to, gn);
    // Low down, where the light is, it shines; higher up it is dusk. The
    // front of the pavilion lies across it, as it would in still water.
    float shine = .12 + .58 * exp(-pow((abs(r.y) - .28) * 2.5, 2.)) + .34 * pow(max(dot(normalize(vec3(r.x, abs(r.y), r.z)), uTo), 0.), 14.);
    vec2 way_ = vec2(${along('r.x', '-r.z')}, ${beyond('r.x', '-r.z')});
    if (way_.y > .001) {
      float t = (-3.2 - l.y) / way_.y;
      vec2 on = vec2((l.x + t * way_.x) / ${PAVILION.wide.toFixed(2)} + .5, (vAt.y + t * r.y - ${PAVILION.middle.toFixed(2)}) / ${PAVILION.high.toFixed(3)} + .5);
      if (on.x > 0. && on.x < 1. && on.y > 0. && on.y < 1.) { vec4 f = textureLod(uFront, on, 3.6 + t * .2); shine *= mix(1., .66 + .9 * dot(f.rgb, vec3(.4, .4, .2)), f.a * .8); }
    }
    // A glint that goes slowly across, as light does on leaf.
    float sweep = exp(-pow((fract(uTime * .07 + dot(l, vec2(.035, .05))) - .5) * 9., 2.));
    // Each lies a hair out of true, so no two shine alike.
    shine += dot(vOn.xz, vec2(.42, -.55)) + (vIs.z - .5) * .16;
    shine = (shine - .10) * (.62 + .76 * beaten) + sweep * .22 + windows(l).r * .02;
    shine += uHot.z * exp(-dot(l - uHot.xy, l - uHot.xy) * 3.) * .10 + vIs.y * .10 + pow(max(1. - n.y, 0.), 2.) * .25 * (1. - vIs.x * .6);
    vec3 leaf = mix(vec3(.115, .042, .008), vec3(.560, .262, .036), smoothstep(0., .50, shine));
    leaf = mix(leaf, vec3(.900, .600, .165), smoothstep(.42, .98, shine));
    leaf = mix(leaf, vec3(1., .90, .62), smoothstep(.98, 1.7, shine));
    col = mix(col, leaf, gilt);
  }
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`

const BED_LOOK = /* glsl */`varying vec3 vAt;
${LIGHT}${FALLS}
void main() {
  vec2 l = here(vec2(vAt.x, -vAt.z));
  vec3 col = vec3(.045, .034, .026) * (uSky * .7 + windows(l) * .5 + glows(l) * 1.4);
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
