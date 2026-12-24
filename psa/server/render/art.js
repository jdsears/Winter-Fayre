// The site's own drawings: its icons. They are fixed markup, so they are
// written with raw().

import { html, raw } from '../html.js'

const icon = (size, inside, { width = 2, cls = 'icon' } = {}) => raw(`<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inside}</svg>`)

export const menuIcon = icon(18, '<path d="M4 7h16M4 12h16M4 17h16"/>')
// On the picture of something that is a film.
export const filmIcon = (size = 20) => raw(`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M7 3.5v17l14-8.5z"/></svg>`)
export const instagramIcon = (size = 20) => icon(size, '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>')

const SPORTS = [
  ['Football', 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 8l3.5 2.5l-1.3 4h-4.4l-1.3-4zM12 3v5M20.5 10l-5 .5M17.5 19l-3.3-4.5M6.5 19l3.3-4.5M3.5 10l5 .5'],
  ['Rugby', 'M5 19C2 16 4 8 9 5s11-3 10 1s-3 10-8 13s-3 3-6 0zM8 16l8-8M10 12l2 2M12 10l2 2'],
  ['Hockey', 'M8 3l3 13c.4 2-1 4-3 4H5M17 18a2 2 0 1 0 0.01 0'],
  ['Cricket', 'M17 3l4 4l-9 9l-4-4zM8 12l-5 5l4 4l5-5M18 19a2 2 0 1 0 0.01 0'],
  ['Netball', 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'],
  ['Table tennis', 'M10 4a6 6 0 1 1 0 12a6 6 0 1 1 0-12M14.5 14.5L20 20M18 5a1.5 1.5 0 1 0 0.01 0'],
]
const OTHERS = [
  ['Athletics', 'M8 5h8a7 7 0 0 1 0 14h-8a7 7 0 0 1 0-14M8 9h8a3 3 0 0 1 0 6h-8a3 3 0 0 1 0-6M12 15v4'],
  ['Tennis', 'M9 3a6 6 0 1 0 0 12a6 6 0 1 0 0-12M13.3 13.3L20 20M3.6 7h10.8M3.6 11h10.8M7 3.4v11.2M11 3.4v11.2M19 5a1.5 1.5 0 1 0 0.01 0'],
]
const DRAWN = new Map([...SPORTS, ...OTHERS])

// A sport's own icon, if it has one.
export const sportIcon = (name, size = 30) => DRAWN.has(name) && icon(size, `<path d="${DRAWN.get(name)}"/>`, { width: 1.5, cls: 'icon sport' })

export const sportsRow = () => html`<div class="strip">
  <ul class="wrap sports" aria-label="The sports">${SPORTS.map(([name]) => html`
    <li>${sportIcon(name)}<span>${name}</span></li>`)}
  </ul>
</div>`
