// The pieces that more than one page is made of.
//
// While a page is being edited (../admin/editing.js) the view has pencils
// to put beside what may be changed on it (edit). For a visitor it has
// none, and nothing here or on any page says a word of them.

import { html } from '../html.js'
import { priceOf, progressOf, inSentence } from '../figures.js'
import { filmIcon } from './art.js'
import { eyebrow, giveLink, instagramLink } from './layout.js'
import { dusk, picture, picturesOf } from './pictures.js'

// The top of a page that starts with the College fields in the evening.
// On a phone only the heading stands on the sky, large enough to be read
// there, with the fields under it and the rest of the words below them on
// plain purple. Where there is room they all stand beside what is shown.
// Its page is drawn with over (layout.js), so that the header is on it.
//   shows   which view of the fields, and what it is of
//   first   a line in gold to start the words with, if there is one
//   more    what comes after it, if anything
//   pencils what may be changed in it, while it is being edited
export const duskTop = (view, { shows: [name, alt], over, title, first = null, more = null, narrow = false, tall = false, pencils = null }) => html`<section class="hero${narrow && ' hero-narrow'}${tall && ' hero-tall'}">
  ${dusk(view, name, { cls: 'hero-picture', alt: `An artist's impression of ${alt}` })}
  <div class="wrap hero-words">
    ${eyebrow(over)}
    <h1>${title}</h1>
  </div>
  <div class="wrap hero-more">
    ${first && html`<p class="lede">${first}</p>`}
    ${more}${pencils}
  </div>
</section>`

// The top of any other page: the line over it, its heading, and what it
// is about.
//   beside   what stands next to that where there is room, if anything
//   below    what runs across under them both, if anything
export const pageTop = ({ over, title, words, beside = null, below = null, pencils = null }) => html`<section class="band band-purple">
  <div class="wrap page-top${beside ? ' page-top-two' : ''}">
    <div class="page-words">
      ${eyebrow(over)}
      <h1>${title}</h1>
      ${words}${pencils}
    </div>
    ${beside}
    ${below && html`<div class="page-below">${below}</div>`}
  </div>
</section>`

// The head of a band: the line over it, its heading, and a few words.
// id   what the band is named by
export const bandHead = (id, { over = null, title, words = null }) => html`<div class="column head">
      ${over && html`<p class="eyebrow">${over}</p>`}
      <h2 class="rise" id="${id}">${title}</h2>
      ${words}
    </div>`

// The head of a band with a photograph to the side of it, once there is
// one. On a phone it is under the words.
export const beside = (head, photo) => (photo ? html`<div class="beside">
    ${head}
    ${photo}
  </div>` : head)

// A sum written as large as its place allows. A longer one is written
// smaller, to stay inside it.
export const largeSum = (sum, cls, inside = sum) => html`<div class="sum-in"><p class="${cls}${sum.length > 7 ? ' sum-long' : ''}">${inside}</p></div>`

// Something shown as it would stand in a cabinet: lit from above, with a
// word over it and its name beneath.
//   top     what is over it
//   shows   the name of its picture, if it has one (pictures.js)
//   sizes   how wide that is shown
//   foot    what stands at its foot, if anything
//   stop    where it stands on the fields, for the walk round them
//   pencil  the way to change it, while its page is being edited
export const caseOf = (view, { top, shows = null, sizes = CASE, place = null, name, words, foot = null, stop = null, pencil = null }) => html`
      <li class="case${foot ? ' case-footed' : ''} rise"${stop && html` data-stop="${stop}"`}>${pencil}
        <div class="case-top">${top}</div>
        <div class="case-shows">${shows && picture(view, shows, { sizes })}</div>
        <div class="case-words">
          ${place && html`<p class="place">${place}</p>`}
          <h3 class="case-name">${name}</h3>
          <p class="soft small">${words}</p>
        </div>
        ${foot && html`<div class="case-foot">${foot}</div>`}
      </li>`
const CASE = '(min-width: 1200px) 300px, (min-width: 660px) 50vw, 100vw'

// What the PSA has funded, or hopes to, with its price over it.
export const inCase = (view, project, more = {}) => caseOf(view, {
  top: html`<p class="case-sum">${priceOf(project)}</p>`,
  shows: picturesOf(project)[0],
  place: project.place,
  name: project.name,
  words: project.summary,
  pencil: view.edit?.entry('projects', project),
  ...more,
})

// A wide slab with words to one side and what they are about to the
// other, or under them on a phone.
//   shows   the names of its pictures
export const slab = (view, { shows = [], words, cls = '', pencil = null }) => html`<div class="feature${cls && ` ${cls}`}">${pencil}
        <div class="feature-words">${words}</div>
        ${shows.length > 0 && html`<div class="feature-shows${shows.length > 1 ? ' feature-two' : ''}">${shows.map(name => picture(view, name, { sizes: SLAB }))}</div>`}
      </div>`
export const SLAB = '(min-width: 1280px) 690px, (min-width: 900px) 55vw, 100vw'

// A figure and what it counts: in a line across, and two to a row on a
// phone.
export const tiles = (list) => html`<ul class="tiles">${list.filter(([figure]) => figure).map(([figure, words]) => html`
      <li class="tile"><span class="tile-figure">${figure}</span> <span class="tile-words">${words}</span></li>`)}
    </ul>`

export const namesIn = (text) => text.split(',').map(name => name.trim()).filter(Boolean)

// What a fund has raised, once someone has said so (figures.js).
export function raisedSoFar(project) {
  const so = progressOf(project)
  if (!so) return ''
  return html`<div class="raised">
        ${so.share !== null && html`<progress class="bar" max="100" value="${so.share}" aria-label="${project.name}, raised so far"></progress>`}
        <p class="small">${so.words}</p>
      </div>`
}

// A gift to one fund. Nothing on JustGiving knows which button was
// tapped, so the giver is asked to say.
export const giveToFund = (project, looks) => html`<div class="give">
        ${giveLink(`btn ${looks}`, project.button || `Give to ${inSentence(project.name)}`, project.slug)}
        <p class="small">Please name the fund in your JustGiving message.</p>
      </div>`

// A fund that can be given to.
export const fundCase = (view, project) => inCase(view, project, {
  foot: html`${raisedSoFar(project)}
        ${giveToFund(project, 'btn-gold btn-small')}`,
})

// Where the funds are listed together, while they are.
export const whereFundsAre = (content) => (content.to('story') && content.raising.length ? `${content.to('story')}#funds` : null)

// The PE Department on Instagram, with its latest posts while there are
// any to show (../instagram.js). Each leads to the post itself.
//   part   its words (../texts.js)
export function instagramBand(view, id, part) {
  const posts = view.posts()
  const says = view.content.part(part)
  return html`<section class="band band-purple band-slim" aria-labelledby="${id}">${view.edit?.row(view.edit.words(part))}
  <div class="wrap">
    <div class="title-row title-row-middle">
      <div class="fixtures-words">
        <h2 class="rise" id="${id}">${says('title')}</h2>
        <p class="soft">${says('words')}</p>
      </div>
      ${instagramLink('btn btn-line btn-plain', 20)}
    </div>
    ${posts.length > 0 && html`<ul class="posts" aria-label="The latest posts, on Instagram">${posts.map(p => html`
      <li><a class="post" href="${p.link}" rel="noopener"><img src="/instagram/${p.name}.webp" width="${p.side}" height="${p.side}" alt="${p.words}" loading="lazy" decoding="async">${p.film && html`<span class="post-film">${filmIcon(18)}</span>`}</a></li>`)}
    </ul>`}
  </div>
</section>`
}
