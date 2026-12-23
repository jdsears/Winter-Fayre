// The pieces that more than one page is made of.

import { html } from '../html.js'
import { priceOf, progressOf, inSentence } from '../figures.js'
import { eyebrow, giveLink, instagramLink } from './layout.js'

// The top of a page: the line over it, its heading, and what it is about.
//   beside   what stands next to that where there is room, if anything
//   below    what runs across under it, if anything
export const pageTop = ({ over, title, words, beside = null, below = null }) => html`<section class="band band-purple">
  <div class="wrap page-top${beside ? ' page-top-two' : ''}">
    <div class="page-words">
      ${eyebrow(over)}
      <h1>${title}</h1>
      ${words}
    </div>
    ${beside || below}
  </div>
</section>`

// The head of a band: the line over it, its heading, and a few words.
// id   what the band is named by
export const bandHead = (id, { over = null, title, words = null }) => html`<div class="column head">
      ${over && html`<p class="eyebrow">${over}</p>`}
      <h2 class="rise" id="${id}">${title}</h2>
      ${words}
    </div>`

// A sum written large. A longer one is written smaller, to stay inside
// its place on a phone.
export const largeSum = (sum, cls, inside = sum) => html`<p class="${cls}${sum.length > 7 ? ' sum-long' : ''}">${inside}</p>`

// A figure and what it counts, two to a row on a phone.
export const tiles = (list) => html`<ul class="tiles">${list.filter(([figure]) => figure).map(([figure, words]) => html`
      <li class="tile rise"><span class="tile-figure">${figure}</span> <span class="tile-words">${words}</span></li>`)}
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

export const fundCard = (project) => html`
      <li class="panel rise">
        <h3 class="panel-name">${project.name}</h3>
        <p class="panel-sum">${priceOf(project)}</p>
        <p class="small panel-text">${project.summary}</p>
        ${raisedSoFar(project)}
        ${giveToFund(project, 'btn-gold btn-small')}
      </li>`

// Where the funds are listed together, while they are.
export const whereFundsAre = (content) => (content.to('story') && content.raising.length ? `${content.to('story')}#funds` : null)

export const instagramBand = (id, title, words) => html`<section class="band band-purple band-slim" aria-labelledby="${id}">
  <div class="wrap title-row title-row-middle">
    <div class="fixtures-words">
      <h2 class="rise" id="${id}">${title}</h2>
      <p class="soft">${words}</p>
    </div>
    ${instagramLink('btn btn-line btn-plain', 20)}
  </div>
</section>`
