// The pavilion's terrace in 3D, on Pave the Pavilion (plan.js has the
// numbers, scene.js draws it, and ../stage.js says when it is made and
// drawn).
//
// The grid of buttons is the terrace on that page, whole by itself
// (server/render/pavilion.js, ../slabs.js). Where 3D can be drawn, and
// before anyone has scrolled that far, the same terrace is pinned over
// the grid, in front of the pavilion, and follows it. A slab picked in
// either is picked in the other: the picture only ever presses the grid's
// own buttons. If the 3D stops working the grid is left as it was.

import { beginBelow, openStage } from '../stage.js'

export function startTerrace(root, { calm = false, win = globalThis.window, bring = () => import('./scene.js') } = {}) {
  const stage = root.querySelector('[data-stage]')
  const grid = root.querySelector('[data-slabs]')
  const slabs = [...root.querySelectorAll('[data-slab]')]
  if (calm || !stage || !grid || !slabs.length) return null
  let terrace = null
  beginBelow(stage.nextElementSibling || root, win, () => { terrace = begin(root, stage, grid, slabs, { win, bring }) })
  return { stop: () => terrace?.stop() }
}

const isGold = (slab) => 'gold' in slab.dataset
const isPicked = (slab) => slab.getAttribute('aria-pressed') === 'true'

function begin(root, stage, grid, slabs, { win, bring }) {
  const said = win.document.createElement('p')
  said.className = 'terrace-at'
  root.classList.add('terracing')
  root.classList.replace('band-deep', 'band-night')

  let scene = null
  let pick = slabs.findIndex(isPicked), over = -1
  const say = () => {
    const slab = slabs[pick]
    said.textContent = slab ? [slab.dataset.slab, slab.dataset.gold].filter(Boolean).join(': ') : ''
    stage.classList.toggle('picked', Boolean(slab))
  }
  // The grid says which has been pressed, and has already said so in words.
  const onSlab = ({ detail: slab }) => { pick = isGold(slab) || isPicked(slab) ? slabs.indexOf(slab) : -1; say() }
  // What a mouse, or the keyboard, is on in the grid is lit in the picture.
  const onOver = (e) => { over = e.pointerType === 'touch' ? -1 : slabs.indexOf(e.target.closest('[data-slab]')) }
  const onOut = () => { over = -1 }
  const listen = [['slab', onSlab], ['pointerover', onOver], ['pointerout', onOut], ['focusin', onOver], ['focusout', onOut]]
  for (const [name, f] of listen) grid.addEventListener(name, f)

  const terrace = openStage({
    root, stage, win,
    make: (canvas) => bring().then(m => m.createTerrace({
      canvas, win, small: win.innerWidth < 700,
      slabs: slabs.map(s => ({ row: Number(s.dataset.row), column: Number(s.dataset.column), gold: isGold(s) })),
    })),
    draw(made, now, dt) {
      scene = made
      const { top, height } = root.getBoundingClientRect()
      scene.render(now, dt, { pick, over, down: (win.innerHeight * 0.4 - top) / height })
    },
    // The grid by itself again, where it was on the screen.
    gone() {
      const was = grid.getBoundingClientRect().top
      const passed = root.getBoundingClientRect().top < win.innerHeight
      for (const [name, f] of listen) grid.removeEventListener(name, f)
      root.classList.remove('terracing')
      root.classList.replace('band-night', 'band-deep')
      said.remove()
      if (passed) win.scrollBy({ top: grid.getBoundingClientRect().top - was, behavior: 'instant' })
    },
  })
  stage.append(said)
  say()

  // Pointing at the picture itself. A finger that moves scrolls the page,
  // as it does anywhere else: only a tap is a tap.
  const { canvas } = terrace
  const at = (e) => {
    const r = canvas.getBoundingClientRect()
    return scene ? scene.hit((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2) : -1
  }
  canvas.addEventListener('click', (e) => { slabs[at(e)]?.click() })
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    over = at(e)
    canvas.style.cursor = over < 0 ? '' : 'pointer'
  })
  canvas.addEventListener('pointerleave', onOut)
  return terrace
}
