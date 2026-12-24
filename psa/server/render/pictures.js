// The site's own pictures on a page. They are made in 3D for this site
// (assets/3d) and none of them is a photograph, which the foot of every
// page says. They sit beside words that say the same, so most have
// nothing more to say to someone listening.

import { html, raw } from '../html.js'

// What each project's picture is of, by the project's own name in the
// database. One that an admin adds has none, and its card closes up.
const SHOWN = {
  'football-goals': ['goals', 'goals-nine'],
  'table-tennis-tables': ['tables'],
  'rugby-post-protectors': ['posts'],
  'cricket-irrigation': ['water'],
  'cricket-covers': ['covers'],
  'sports-awards-evening': ['awards'],
  'sports-day': ['sports-day'],
  'colours-legacy-fund': ['colours'],
  'netball-scoreboard': ['netball-board'],
  'rugby-scoreboard': ['rugby-board'],
  'football-scoreboard': ['football-board'],
  dugouts: ['dugouts'],
}
export const picturesOf = (project) => (project && SHOWN[project.slug]) || []

// Where a project stands on the fields, if it does (client/walk/plan.js).
const STANDS = ['goals', 'tables', 'posts', 'water', 'covers']
export const standsAt = (project) => picturesOf(project).find(name => STANDS.includes(name)) || null

// And the stories the site starts with, by theirs.
const TOLD = { 'sports-fund-appeal': 'covers', 'new-table-tennis-tables': 'tables', 'safer-rugby-pitches': 'posts', 'pave-the-pavilion': 'slab' }
export const pictureFor = (story) => TOLD[story.slug] || null

const everySize = (files) => files.map(f => `${f.src} ${f.width}w`).join(', ')
const when = (now) => raw(now ? ' fetchpriority="high"' : ' loading="lazy"')

// One picture, at whichever of its sizes suits the screen.
//   sizes   how wide it is shown, as a browser asks to be told
//   now     whether it is on the first screen, and wanted at once
export function picture({ assets }, name, { cls = 'picture', sizes = '100vw', alt = '', now = false } = {}) {
  const files = assets.pictures.get(name)
  if (!files) return ''
  const { width, height } = files.at(-1)
  return html`<img class="${cls}" src="${files[0].src}" srcset="${everySize(files)}" sizes="${sizes}" width="${width}" height="${height}" alt="${alt}"${when(now)} decoding="async">`
}

// The College fields in the evening, right across the page. Each view is
// kept twice, tall for a phone and wide, as <name>-near and <name>-wide.
export function dusk({ assets }, name, { cls, alt }) {
  const [near, wide] = ['near', 'wide'].map(shape => assets.pictures.get(`${name}-${shape}`))
  if (!near || !wide) return ''
  const [n, w] = [near.at(-1), wide.at(-1)]
  return html`<picture class="${cls}">
    <source media="(min-width: 600px)" srcset="${everySize(wide)}" sizes="100vw" width="${w.width}" height="${w.height}">
    <img src="${near[0].src}" srcset="${everySize(near)}" sizes="100vw" width="${n.width}" height="${n.height}" alt="${alt}"${when(true)} decoding="async">
  </picture>`
}
