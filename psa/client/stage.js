// What the site's 3D pictures have in common (the walk on the home page
// and the terrace on Pave the Pavilion): whether this browser and this
// visitor would have one, and a stage that is made when it is near, drawn
// only while it is in sight, eased off on a slow phone, and gone without
// fuss if it stops working.
//
// Nothing of a picture is fetched until someone has begun to go down the
// page. Scrolling is never taken over. Nothing is sent anywhere.

// The shortest screen a picture is pinned on, in pixels.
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

// Begins once the page itself has settled, unless what the band says is on
// the screen by then, or above it: nothing there may move. first is where
// its words begin. The top of a page with a picture in 3D fills the screen
// (.hero-tall and .opening in site.css), so that they start at its foot, or
// within a pixel of it: a screen need not be a whole number of them high.
export function beginBelow(first, win, begin) {
  if (!win.IntersectionObserver || !wouldSuit(win) || sentOn(win)) return
  const doc = win.document
  const later = win.requestIdleCallback ? (f) => win.requestIdleCallback(f, { timeout: 1500 }) : (f) => win.setTimeout(f, 200)
  const start = () => later(() => {
    if (first.getBoundingClientRect().top > win.innerHeight - 1 && canDraw3d(doc)) begin()
  })
  if (cameBack(win) && doc.readyState !== 'complete') win.addEventListener('load', start, { once: true })
  else start()
}

// Whether the stage stands beside the words, and not over them.
export const isBeside = (stage, width) => stage.width < width * 0.9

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

// How quickly something catches up with where it should be: with a pace of
// 5.5, most of the way in a quarter of a second.
export const follow = (shown, target, dt, pace = 5.5) => shown + (target - shown) * (1 - Math.exp(-Math.max(0, dt) * pace))

// The stage. make(canvas) fetches the picture and gives { render, resize,
// easeOff, dispose }; draw(scene, now, dt) draws it at a moment; and gone
// is told when it has stopped, for the page to be put back.
export function openStage({ root, stage, win, make, draw, sized = () => 0, gone = () => {} }) {
  const doc = win.document
  const canvas = doc.createElement('canvas')
  canvas.className = 'stage-canvas'
  stage.append(canvas)
  let scene = null, pace = null
  let last = 0, raf = 0
  let seen = false, stopped = false, asked = false

  const frame = (ms) => {
    raf = 0
    if (stopped || !scene) return
    pace.frame(ms)
    const now = ms / 1000
    const dt = last ? Math.min(0.1, now - last) : 0
    last = now
    draw(scene, now, dt)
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
    scene?.resize(Math.round(r.width), Math.round(r.height), sized(r))
  }

  // Fetched once someone has begun to go down the page and it is near, and
  // drawn only while it is in sight.
  const near = new win.IntersectionObserver((entries) => {
    if (asked || !entries.some(e => e.isIntersecting)) return
    asked = true
    near.disconnect()
    make(canvas)
      .then((made) => {
        if (stopped) { made.dispose(); return }
        scene = made
        pace = pacer(scene)
        size()
        draw(scene, 0, 0)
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

  function stop() {
    if (stopped) return
    stopped = true
    if (raf) win.cancelAnimationFrame(raf)
    win.removeEventListener('scroll', onScroll)
    near.disconnect()
    inSight.disconnect()
    win.removeEventListener('resize', onSize)
    canvas.removeEventListener('webglcontextlost', onLost)
    gone()
    stage.classList.remove('on')
    canvas.remove()
    try { scene?.dispose() } catch { /* already gone */ }
  }
  return { canvas, stop }
}
