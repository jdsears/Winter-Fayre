// Future projects: the current appeal, the wish list, and other ways in.

import { html } from '../html.js'
import { writer } from '../words.js'
import { priceOf, totalOf, roughly, inSentence, listed } from '../figures.js'
import { document, titled } from './layout.js'
import { pageTop, bandHead, tiles, slab, inCase, raisedSoFar, giveToFund, whereFundsAre } from './parts.js'
import { picture, picturesOf } from './pictures.js'

function now(view) {
  const { edit } = view
  const project = view.content.raising[0]
  if (!project) return edit?.none('projects')
  const [first, ...rest] = writer(view).paragraphs(project.details || project.summary)
  const facts = project.facts.map(f => [f.figure, f.words])
  return html`<section class="band band-cream" aria-labelledby="now">${edit?.row(edit.way('totals', 'Update a total'), edit.add('projects'), edit.all('projects'))}
  <div class="wrap stack">
    <div class="rise">${slab(view, {
      cls: 'feature-now',
      pencil: edit?.entry('projects', project),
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
  const { content, edit } = view
  const to = content.to('pavilion')
  if (!to) return ''
  const says = content.part('projects-pavilion')
  return html`<section class="band band-deep" aria-labelledby="pavilion">${edit?.row(edit.words('projects-pavilion'))}
  <div class="wrap story-band">
    ${picture(view, 'slab', { cls: 'story-picture', sizes: '(min-width: 1000px) 620px, 100vw' })}
    <div class="column">
      ${says('over') && html`<p class="eyebrow">${says('over')}</p>`}
      <h2 class="rise" id="pavilion">Pave the Pavilion</h2>
      <p class="lede">${says('first')}</p>
      ${writer(view).paragraphs(says('words'), 'soft')}
      <p><a class="btn btn-gold" href="${to}">See the terrace</a></p>
    </div>
  </div>
</section>`
}

function wishList(view) {
  const { content, edit } = view
  const [wish, more] = ['wish', 'projects-ways'].map(content.part)
  const { paragraphs } = writer(view)
  const smaller = content.raising.slice(1)
  const funds = whereFundsAre(content)
  const business = content.to('business')
  const ways = [
    business && html`<div class="column">
        <h3 class="way-name">${more('business')}</h3>
        <p>${more('business-words')}</p>
        <p><a class="more" href="${business}">Business supporters</a></p>
      </div>`,
    smaller.length > 0 && html`<div class="column">
        <h3 class="way-name">${more('smaller')}</h3>
        <p>${listed(smaller.map(p => `${p.name} (${priceOf(p)})`))}.</p>
        ${funds && html`<p><a class="more" href="${funds}">See the funds</a></p>`}
      </div>`,
  ].filter(Boolean)
  if (!content.wish.length && !ways.length) return ''
  return html`<section class="band band-white" id="more" aria-label="More to fund">${edit?.row(content.wish.length > 0 && edit.words('wish'), ways.length > 0 && edit.words('projects-ways'), edit.add('projects'), edit.all('projects'))}
  <div class="wrap stack">
    ${content.wish.length > 0 && html`<div class="title-row">
      ${bandHead('wish', { over: wish('over'), title: wish('name'), words: paragraphs(wish('words')) })}
      ${totalOf(content.wish) > 0 && html`<p class="total-box"><span class="total-words">Indicative total</span> <span class="total">about ${roughly(totalOf(content.wish))}</span></p>`}
    </div>
    <ul class="cases cases-four">${content.wish.map(p => inCase(view, p))}
    </ul>
    ${wish('prices') && html`<div class="column muted small">${paragraphs(wish('prices'))}</div>`}`}
    ${ways.length > 0 && html`<div class="halves halves-roomy ways">${ways}</div>`}
  </div>
</section>`
}

export function renderProjects(view) {
  const { content, edit } = view
  const { raising: [next], funded: [last] } = content
  const says = content.part('projects-top')
  return document({
    view,
    title: titled('Future projects'),
    description: 'What the PSA is raising for next in sport at Wymondham College, the wish list, and the smaller funds you can give to.',
    body: html`${pageTop({
      over: says('over'),
      title: says('title'),
      pencils: edit?.row(edit.words('projects-top')),
      words: next && html`<p class="lede">Now raising ${priceOf(next)} for ${inSentence(next.name)}${last ? `, with ${inSentence(last.name)} already funded` : ''}.</p>`,
    })}
${now(view)}
${pavilion(view)}
${wishList(view)}`,
  })
}
