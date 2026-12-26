// The walk round the College fields on the home page (plan.js says where
// the camera goes, evening.js, ground.js and scene.js draw the fields,
// and ../stage.js has when it is made and drawn).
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
//
// It began as the arcade's story (its client/story/index.js).

import { beginBelow, isBeside, openStage } from '../stage.js'
import { keepUp, progressAt } from './plan.js'

// Where on the screen the words are being read: a little above the middle
// of the room under the stage, or of the whole screen where the stage is
// beside them.
export function focusLine(stage, screen) {
  const beside = isBeside(stage, screen.width)
  const under = beside ? 0 : Math.max(0, Math.min(screen.height, stage.bottom))
  return under + (screen.height - under) * (beside ? 0.5 : 0.44)
}

export function startWalk(root, { calm = false, win = globalThis.window, bring = () => import('./scene.js') } = {}) {
  const stage = root.querySelector('[data-stage]')
  const stops = [...root.querySelectorAll('[data-stop]')]
  if (calm || !stage || stops.length < 3) return null
  let walk = null
  beginBelow(root, win, () => { walk = begin(root, stage, stops, { win, bring }) })
  return { stop: () => walk?.stop() }
}

function begin(root, stage, stops, { win, bring }) {
  const line = win.document.createElement('span')
  line.className = 'walk-line'
  root.classList.add('walking')
  root.classList.replace('band-cream', 'band-night')

  const names = stops.map(s => s.dataset.stop)
  const target = () => {
    const centres = stops.map((s) => { const r = s.getBoundingClientRect(); return (r.top + r.bottom) / 2 })
    return progressAt(focusLine(stage.getBoundingClientRect(), { width: win.innerWidth, height: win.innerHeight }), centres)
  }
  let shown = null
  const walk = openStage({
    root, stage, win,
    make: (canvas) => bring().then(m => m.createWalk({ canvas, win, small: win.innerWidth < 700 })),
    sized: (r) => (isBeside(r, win.innerWidth) ? 0.08 : 0),
    draw(scene, now, dt) {
      const to = target()
      shown = shown === null || !dt ? shown ?? to : keepUp(shown, to, dt, names)
      scene.render(shown, now, names)
      line.style.transform = `scaleX(${(shown / (names.length - 1)).toFixed(4)})`
    },
    // The cards again, with whoever is reading them still at the same one.
    gone() {
      const reading = root.getBoundingClientRect().top < win.innerHeight ? stops[Math.min(stops.length - 1, Math.round(target()))] : null
      const was = reading?.getBoundingClientRect().top
      root.classList.remove('walking')
      root.classList.replace('band-night', 'band-cream')
      line.remove()
      if (reading) win.scrollBy({ top: reading.getBoundingClientRect().top - was, behavior: 'instant' })
    },
  })
  stage.append(line)
  return walk
}
