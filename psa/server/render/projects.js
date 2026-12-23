// Future projects: the current appeal, the wish list, and other ways in.

import { html } from '../html.js'
import { writer } from '../words.js'
import { priceOf, totalOf, roughly, inSentence, listed } from '../figures.js'
import { document, titled } from './layout.js'
import { pageTop, bandHead, tiles, slab, inCase, raisedSoFar, giveToFund, whereFundsAre } from './parts.js'
import { picture, picturesOf } from './pictures.js'

function now(view) {
  const project = view.content.raising[0]
  if (!project) return ''
  const [first, ...rest] = writer(view).paragraphs(project.details || project.summary)
  const facts = project.facts.map(f => [f.figure, f.words])
  return html`<section class="band band-cream" aria-labelledby="now">
  <div class="wrap stack">
    <div class="rise">${slab(view, {
      cls: 'feature-now',
      shows: picturesOf(project).slice(0, 1),
      words: html`
          <p class="badge">Now raising</p>
          <h2 class="appeal-name" id="now">${project.name}</h2>
          <div class="soft appeal-first">${first}</div>
          <p class="appeal-target"><span class="case-sum">${priceOf(project)}</span> <span class="soft small">PSA target</span></p>
          ${raisedSoFar(project)}
          ${giveToFund(project, 'btn-gold')}
        `,
    })}</div>
    ${facts.length > 0 && tiles(facts)}
    ${rest.length > 0 && html`<div class="column">${rest}</div>`}
  </div>
</section>`
}

// The first campaign with a name of its own, while its page is open.
function pavilion(view) {
  const to = view.content.to('pavilion')
  if (!to) return ''
  return html`<section class="band band-deep" aria-labelledby="pavilion">
  <div class="wrap story-band">
    ${picture(view, 'slab', { cls: 'story-picture', sizes: '(min-width: 1000px) 620px, 100vw' })}
    <div class="column">
      <p class="eyebrow">Our first named campaign</p>
      <h2 class="rise" id="pavilion">Pave the Pavilion</h2>
      <p class="lede">Buy a slab. Leave your mark.</p>
      <p class="soft">Paving outside the cricket pavilion, divided into slabs that families, players, Houses, teams, Old Wymondhamians and businesses can sponsor. Every slab bought turns gold online, and the PSA plans a plaque at the pavilion.</p>
      <p><a class="btn btn-gold" href="${to}">See the terrace</a></p>
    </div>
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
    <ul class="cases cases-four">${content.wish.map(p => inCase(view, p))}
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
${pavilion(view)}
${wishList(view)}`,
  })
}
