// Headings and cards rise a little as they come into view, once. It
// starts when one is seen and finishes by itself, so that wherever a
// visitor stops, nothing is left half faded. Only what is still below
// the screen waits: nothing someone is already looking at disappears,
// and with no script everything is simply there.

export function startRise(doc, { calm = false, win = globalThis.window } = {}) {
  if (calm || !win.IntersectionObserver) return 0
  const below = [...doc.querySelectorAll('.rise')].filter(el => el.getBoundingClientRect().top > win.innerHeight)
  if (!below.length) return 0
  const seen = new win.IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue
      seen.unobserve(e.target)
      e.target.classList.replace('rise-wait', 'rise-now')
    }
  })
  for (const el of below) { el.classList.add('rise-wait'); seen.observe(el) }
  return below.length
}
