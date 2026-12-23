// Future projects: the current appeal, the wish list, and other ways in.

import { html } from '../html.js'
import { writer } from '../words.js'
import { priceOf, totalOf, roughly, inSentence, listed } from '../figures.js'
import { document, titled } from './layout.js'
import { pageTop, bandHead, tiles, raisedSoFar, giveToFund, whereFundsAre } from './parts.js'

function now(view) {
  const project = view.content.raising[0]
  if (!project) return ''
  const [first, ...rest] = writer(view).paragraphs(project.details || project.summary)
  return html`<section class="band band-cream" aria-labelledby="now">
  <div class="wrap${project.facts.length ? ' appeal' : ''}">
    <div class="appeal-card rise">
      <p class="badge">Now raising</p>
      <h2 class="appeal-name" id="now">${project.name}</h2>
      <div class="appeal-first">${first}</div>
      <div class="appeal-target">
        <p><span class="appeal-sum">${priceOf(project)}</span> <span class="muted small">PSA target</span></p>
        ${raisedSoFar(project)}
      </div>
      ${rest.length > 0 && html`<div class="column muted small">${rest}</div>`}
      ${giveToFund(project, 'btn-purple')}
    </div>
    ${project.facts.length > 0 && tiles(project.facts.map(f => [f.figure, f.words]))}
  </div>
</section>`
}

function wishList(view) {
  const { content } = view
  const { paragraphs } = writer(view)
  const smaller = content.raising.slice(1)
  const funds = whereFundsAre(content)
  const business = content.to('business')
  const ways = [
    business && html`<div class="column">
        <h3 class="way-name">Businesses can fund a project</h3>
        <p>A local business can give towards any project here and be listed on this site with a link to its website.</p>
        <p><a class="more" href="${business}">Business supporters</a></p>
      </div>`,
    smaller.length > 0 && html`<div class="column">
        <h3 class="way-name">Smaller funds</h3>
        <p>${listed(smaller.map(p => `${p.name} (${priceOf(p)})`))}.</p>
        ${funds && html`<p><a class="more" href="${funds}">See the funds</a></p>`}
      </div>`,
  ].filter(Boolean)
  if (!content.wish.length && !ways.length) return ''
  return html`<section class="band band-white" aria-label="More to fund">
  <div class="wrap stack">
    ${content.wish.length > 0 && html`<div class="title-row">
      ${bandHead('wish', { over: 'The wish list', title: content.text('wish.name'), words: paragraphs(content.text('wish.words')) })}
      ${totalOf(content.wish) > 0 && html`<p class="total-box"><span class="total-words">Indicative total</span> <span class="total">about ${roughly(totalOf(content.wish))}</span></p>`}
    </div>
    <ul class="cards">${content.wish.map(p => html`
      <li class="edged edged-cream edged-purple wish rise">
        ${p.place && html`<p class="place">${p.place}</p>`}
        <h3 class="wish-name">${p.name}</h3>
        <p class="muted small wish-text">${p.summary}</p>
        <p class="wish-sum">${priceOf(p)}</p>
      </li>`)}
    </ul>
    <div class="column muted small">${paragraphs(content.text('wish.prices'))}</div>`}
    ${ways.length > 0 && html`<div class="halves halves-roomy ways">${ways}</div>`}
  </div>
</section>`
}

export function renderProjects(view) {
  const { raising: [next], funded: [last] } = view.content
  return document({
    view,
    title: titled('Future projects'),
    description: 'What the PSA is raising for next in sport at Wymondham College, the wish list, and the smaller funds you can give to.',
    body: html`${pageTop({
      over: 'Future projects',
      title: 'Help us fund the next chapter of school sport',
      words: next && html`<p class="lede">Now raising ${priceOf(next)} for ${inSentence(next.name)}${last ? `, with ${inSentence(last.name)} already funded` : ''}.</p>`,
    })}
${now(view)}
${wishList(view)}`,
  })
}
