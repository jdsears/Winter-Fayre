// The walk round the College fields on the home page (plan.js says where
// the camera goes, ground.js and scene.js draw the fields).
//
// The page tells what the PSA has funded in cards, each with its own
// picture, whole and with no script (server/render/home.js). Where a
// phone or a computer can draw 3D, and before anyone has scrolled that
// far, this turns the same cards into a walk: the fields are pinned at
// the top of a phone, or beside the words on a wide screen, and the
// camera goes to each thing as it is read about. The words are the same
// ones. They are never covered, and scrolling is never taken over.
//
// Where 3D will not run, or a visitor has asked for less motion or less
// data, or is there already, the cards stay as they were. If the 3D stops
// working they come back, with the visitor still at the same words.
// Nothing is sent anywhere.
//
// It began as the arcade's story (its client/story/index.js).

import { progressAt } from './plan.js'

// The shortest screen it is pinned on, in pixels.
export const SHORT = 480

// Whether this browser draws 3D, and not by doing all the work itself,
// which would be slower than anyone would wait for.
export function canDraw3d(doc = globalThis.document) {
  try {
    const gl = doc.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    if (!gl) return false
    gl.getExtension?.('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

// Whether a visitor would thank us for it: not on a screen too short to
// share, not where data is being saved, and not on the smallest phones.
export function wouldSuit(win) {
  if (!(win.innerHeight >= SHORT)) return false
  const { connection, deviceMemory } = win.navigator || {}
  if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '')) return false
  return !(deviceMemory && deviceMemory < 3)
}

// Whether they were sent to a place further down the page, or have come
// back to where they were on it, which the browser finds for them as the
// page loads. Nothing above them may grow.
export function sentOn(win) {
  let to = ''
  try { to = decodeURIComponent((win.location?.hash || '').slice(1)) } catch { /* not an address of ours */ }
  return Boolean(to && win.document.getElementById(to))
}
const cameBack = (win) => ['reload', 'back_forward'].includes(win.performance?.getEntriesByType?.('navigation')[0]?.type)

// Where on the screen the words are being read: a little above the middle
// of the room under the stage, or of the whole screen where the stage is
// beside them.
const isBeside = (stage, width) => stage.width < width * 0.9
export function focusLine(stage, screen) {
  const beside = isBeside(stage, screen.width)
  const under = beside ? 0 : Math.max(0, Math.min(screen.height, stage.bottom))
  return under + (screen.height - under) * (beside ? 0.5 : 0.44)
}

// Keeping it moving on a slow phone. The time between frames is averaged,
// leaving out the first few while things settle. Slower than SLOW_MS, and
// it is drawn with fewer of the screen's pixels from then on, and last of
// all without the blades of grass.
export const SLOW_MS = 40
const WARM_UP = 24, SAMPLE = 45
export function pacer(scene) {
  let last = 0, frames = 0, counted = 0, total = 0
  return {
    rest() { last = 0 },
    frame(ms) {
      const gap = last ? ms - last : 0
      last = ms
      // A long gap is the page having been away, not a slow frame.
      if (!(gap > 0 && gap < 400)) return
      if (++frames <= WARM_UP) return
      total += gap
      if (++counted < SAMPLE) return
      if (total / counted > SLOW_MS) scene.easeOff()
      frames = counted = total = 0
    },
  }
}

// How quickly the camera catches up with the scroll: most of the way in a
// quarter of a second, so that a flick of the thumb is followed smoothly.
export const follow = (shown, target, dt) => shown + (target - shown) * (1 - Math.exp(-Math.max(0, dt) * 5.5))

export function startWalk(root, { calm = false, win = globalThis.window, bring = () => import('./scene.js') } = {}) {
  const doc = win.document
  const stage = root.querySelector('[data-stage]')
  const stops = [...root.querySelectorAll('[data-stop]')]
  if (calm || !win.IntersectionObserver || !stage || stops.length < 3 || !wouldSuit(win) || sentOn(win)) return null
  let walk = null
  // Not before the page itself has settled.
  const later = win.requestIdleCallback ? (f) => win.requestIdleCallback(f, { timeout: 1500 }) : (f) => win.setTimeout(f, 200)
  const start = () => later(() => {
    // Nothing that is on the screen already may move, or is above it.
    if (root.getBoundingClientRect().top <= win.innerHeight || !canDraw3d(doc)) return
    walk = begin(root, stage, stops, { win, doc, bring })
  })
  if (cameBack(win) && doc.readyState !== 'complete') win.addEventListener('load', start, { once: true })
  else start()
  return { stop: () => walk?.stop() }
}

function begin(root, stage, stops, { win, doc, bring }) {
  const el = (tag, cls) => { const node = doc.createElement(tag); node.className = cls; return node }
  const canvas = el('canvas', 'walk-canvas')
  const line = el('span', 'walk-line')
  stage.append(canvas, line)
  root.classList.add('walking')
  root.classList.replace('band-cream', 'band-night')

  const names = stops.map(s => s.dataset.stop)
  let scene = null, pace = null
  let shown = null, last = 0, raf = 0
  let seen = false, stopped = false, asked = false

  const target = () => {
    const centres = stops.map((s) => { const r = s.getBoundingClientRect(); return (r.top + r.bottom) / 2 })
    return progressAt(focusLine(stage.getBoundingClientRect(), { width: win.innerWidth, height: win.innerHeight }), centres)
  }
  const frame = (ms) => {
    raf = 0
    if (stopped || !scene) return
    pace.frame(ms)
    const now = ms / 1000
    const dt = last ? Math.min(0.1, now - last) : 0
    last = now
    const to = target()
    shown = shown === null || !dt ? shown ?? to : follow(shown, to, dt)
    scene.render(shown, now, names)
    line.style.transform = `scaleX(${(shown / (names.length - 1)).toFixed(4)})`
    stage.classList.add('on')
    if (seen) raf = win.requestAnimationFrame(frame)
  }
  const wake = () => {
    if (raf || stopped || !seen || !scene) return
    last = 0
    pace.rest()
    raf = win.requestAnimationFrame(frame)
  }
  const size = () => {
    const r = stage.getBoundingClientRect()
    scene?.resize(Math.round(r.width), Math.round(r.height), isBeside(r, win.innerWidth) ? 0.08 : 0)
  }

  // Fetched once someone has begun to go down the page and it is near, and
  // drawn only while it is in sight.
  const near = new win.IntersectionObserver((entries) => {
    if (asked || !entries.some(e => e.isIntersecting)) return
    asked = true
    near.disconnect()
    bring()
      .then(m => m.createWalk({ canvas, win, small: win.innerWidth < 700 }))
      .then((made) => {
        if (stopped) { made.dispose(); return }
        scene = made
        pace = pacer(scene)
        size()
        scene.render(0, 0, names)
        wake()
      })
      .catch(() => stop())
  }, { rootMargin: '160% 0px' })
  const onScroll = () => near.observe(root)
  if (win.scrollY > 0) onScroll()
  else win.addEventListener('scroll', onScroll, { once: true, passive: true })
  const inSight = new win.IntersectionObserver((entries) => { seen = entries.some(e => e.isIntersecting); wake() }, { rootMargin: '40px' })
  inSight.observe(stage)
  const onSize = () => { if (win.innerHeight < SHORT) { stop(); return } size(); wake() }
  win.addEventListener('resize', onSize)
  const onLost = (e) => { e.preventDefault?.(); stop() }
  canvas.addEventListener('webglcontextlost', onLost)

  // The cards again, with whoever is reading them still at the same one.
  function stop() {
    if (stopped) return
    stopped = true
    if (raf) win.cancelAnimationFrame(raf)
    win.removeEventListener('scroll', onScroll)
    near.disconnect()
    inSight.disconnect()
    win.removeEventListener('resize', onSize)
    canvas.removeEventListener('webglcontextlost', onLost)
    const reading = root.getBoundingClientRect().top < win.innerHeight ? stops[Math.min(stops.length - 1, Math.round(target()))] : null
    const was = reading?.getBoundingClientRect().top
    root.classList.remove('walking')
    root.classList.replace('band-night', 'band-cream')
    stage.classList.remove('on')
    canvas.remove()
    line.remove()
    if (reading) win.scrollBy({ top: reading.getBoundingClientRect().top - was, behavior: 'instant' })
    try { scene?.dispose() } catch { /* already gone */ }
  }
  return { stop }
}
