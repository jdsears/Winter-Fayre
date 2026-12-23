// A sum of money that counts up from nothing, once, as it comes into
// view. The page holds the finished figure from the start, and a screen
// reader is told only that.

export const LASTS_MS = 1600

// "£29,000" as { before: '£', to: 29000 }, or null for anything that is
// not a whole number of pounds.
export function readFigure(text) {
  const m = /^(£?)(\d{1,3}(?:,\d{3})*|\d+)$/.exec(String(text).trim())
  return m ? { before: m[1], to: Number(m[2].replaceAll(',', '')) } : null
}

// Fast at first and slowing to the figure itself.
export const figureAt = (to, share) => Math.round(to * (1 - Math.pow(1 - Math.min(1, Math.max(0, share)), 3)))

export function startCount(el, { calm = false, win = globalThis.window } = {}) {
  const figure = readFigure(el.textContent)
  if (!figure || calm || !win.IntersectionObserver) return null
  const finished = el.textContent
  const write = (n) => { el.textContent = figure.before + n.toLocaleString('en-GB') }
  // Its room is kept, so nothing moves as the digits come.
  const seen = new win.IntersectionObserver((entries) => {
    if (!entries.some(e => e.isIntersecting)) return
    seen.disconnect()
    let from = null
    const step = (ms) => {
      from ??= ms
      const share = (ms - from) / LASTS_MS
      if (share >= 1) { el.textContent = finished; return }
      write(figureAt(figure.to, share))
      win.requestAnimationFrame(step)
    }
    win.requestAnimationFrame(step)
  }, { threshold: 0.4 })
  seen.observe(el)
  return seen
}
