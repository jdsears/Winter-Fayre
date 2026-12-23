// The site's own drawings: icons and the gold lines behind a page's
// top. They are fixed markup, so they are written with raw().

import { html, raw } from '../html.js'

const icon = (size, inside, { width = 2, cls = 'icon' } = {}) => raw(`<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inside}</svg>`)

export const menuIcon = icon(18, '<path d="M4 7h16M4 12h16M4 17h16"/>')
export const instagramIcon = (size = 20) => icon(size, '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>')

const SPORTS = [
  ['Football', 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 8l3.5 2.5l-1.3 4h-4.4l-1.3-4zM12 3v5M20.5 10l-5 .5M17.5 19l-3.3-4.5M6.5 19l3.3-4.5M3.5 10l5 .5'],
  ['Rugby', 'M5 19C2 16 4 8 9 5s11-3 10 1s-3 10-8 13s-3 3-6 0zM8 16l8-8M10 12l2 2M12 10l2 2'],
  ['Hockey', 'M8 3l3 13c.4 2-1 4-3 4H5M17 18a2 2 0 1 0 0.01 0'],
  ['Cricket', 'M17 3l4 4l-9 9l-4-4zM8 12l-5 5l4 4l5-5M18 19a2 2 0 1 0 0.01 0'],
  ['Netball', 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'],
  ['Table tennis', 'M10 4a6 6 0 1 1 0 12a6 6 0 1 1 0-12M14.5 14.5L20 20M18 5a1.5 1.5 0 1 0 0.01 0'],
]
export const sportsRow = () => html`<ul class="sports">${SPORTS.map(([name, path]) => html`
    <li><span class="sport">${icon(28, `<path d="${path}"/>`, { width: 1.6 })}</span>${name}</li>`)}
  </ul>`

// The glow and the three dashed lines behind the home page's top.
export const heroArt = raw(`<div class="hero-art" aria-hidden="true">
    <div class="glow"></div>
    <svg viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice" focusable="false">
      <path class="line line-a" d="M-40 620 C 260 520, 420 760, 760 600 S 1240 420, 1500 520"/>
      <path class="line line-b" d="M-40 180 C 300 80, 520 300, 820 160 S 1260 40, 1500 120"/>
      <path class="line line-c" d="M1100 820 C 1180 640, 1380 600, 1500 420"/>
    </svg>
  </div>`)
