// The pictures on a page: the site's own, and the photographs and film
// that are added in the admin.
//
// The site's own are made in 3D for it (assets/3d), which the foot of
// every page says. They sit beside words that say the same, so most have
// nothing more to say to someone listening. A photograph always says what
// it shows. The site has a few of its own as well, of the pavilion
// (assets/photographs/), for places that have none from the admin yet.
//
// Wherever there is a picture it is one of three: the name of a drawing, a
// photograph as the database has it (content.js), or one of the site's own
// as its place has it (../places.js).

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
const drawingsOf = (project) => (project && SHOWN[project.slug]) || []
export const picturesOf = (project) => (project?.photo ? [project.photo] : drawingsOf(project))

// Where a project stands on the fields, if it does (client/walk/plan.js).
const STANDS = ['goals', 'tables', 'posts', 'water', 'covers']
export const standsAt = (project) => drawingsOf(project).find(name => STANDS.includes(name)) || null

// And the stories the site starts with, by theirs.
const TOLD = { 'sports-fund-appeal': 'covers', 'new-table-tennis-tables': 'tables', 'safer-rugby-pitches': 'posts', 'pave-the-pavilion': 'slab' }
export const pictureFor = (story) => story.photo || TOLD[story.slug] || null

const everySize = (files) => files.map(f => `${f.src} ${f.width}w`).join(', ')
const when = (now) => raw(now ? ' fetchpriority="high"' : ' loading="lazy"')

// Which part of a photograph is still there where its edges are cut off.
const CUT = { middle: 'photo', top: 'photo photo-top', bottom: 'photo photo-bottom', left: 'photo photo-left', right: 'photo photo-right' }
// The most a phone is ever given, however fine its screen.
const FOR_A_PHONE = 960

function photograph({ name, words, width, height, widths, focus }, { cls, sizes, now }) {
  const at = (most) => widths.filter(w => w <= most).map(w => `/media/${name}-${w}.webp ${w}w`).join(', ')
  return html`<picture class="${CUT[focus]} ${cls}">
    <source media="(max-width: 599px)" srcset="${at(FOR_A_PHONE)}" sizes="${sizes}">
    <img src="/media/${name}-${widths[0]}.webp" srcset="${at(Infinity)}" sizes="${sizes}" width="${width}" height="${height}" alt="${words}"${when(now)} decoding="async">
  </picture>`
}

// One of the site's own, and what is said under it.
function ownPhotograph({ assets }, { file, words, under }, { cls, sizes, now }) {
  const files = assets.pictures.get(file)
  const { width, height } = files.at(-1)
  return html`<figure class="own-photo">
    <span class="photo ${cls}"><img src="${files[0].src}" srcset="${everySize(files)}" sizes="${sizes}" width="${width}" height="${height}" alt="${words}"${when(now)} decoding="async"></span>
    <figcaption class="muted small">${under}</figcaption>
  </figure>`
}

// A short film, over the photograph that is its still. It is silent. The
// script begins it when it is near, unless the visitor would rather not,
// and gives it a button that stops it (client/film.js). With no script
// it is the still, with the browser's own controls.
export function film({ film: file, name, words, width, height, widths, focus }, { cls }) {
  const still = widths.filter(w => w <= FOR_A_PHONE).at(-1)
  return html`<div class="${CUT[focus]} film ${cls}" data-film>
      <video muted loop playsinline preload="none" controls poster="/media/${name}-${still}.webp" width="${width}" height="${height}" aria-label="${words}"><source src="/media/${file}.mp4" type="video/mp4"></video>
      <button class="film-button" type="button" hidden data-film-button>${raw('<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="film-stop" d="M6 4h4v16H6zM14 4h4v16h-4z"/><path class="film-go" d="M7 3.5v17l14-8.5z"/></svg>')}<span class="unseen" data-film-words>Stop the film</span></button>
    </div>`
}

// One picture, at whichever of its sizes suits the screen.
//   shows   the name of a drawing, or a photograph
//   sizes   how wide it is shown, as a browser asks to be told
//   now     whether it is on the first screen, and wanted at once
export function picture(view, shows, { cls = 'picture', sizes = '100vw', alt = '', now = false } = {}) {
  if (!shows) return ''
  if (shows.file) return ownPhotograph(view, shows, { cls, sizes, now })
  if (typeof shows === 'object') return photograph(shows, { cls, sizes, now })
  const files = view.assets.pictures.get(shows)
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
