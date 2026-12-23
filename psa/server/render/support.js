// PSA support for sport: what has been funded, and how it works.

import { html } from '../html.js'
import { writer } from '../words.js'
import { pounds, priceOf, totalOf, inWords, inSentence } from '../figures.js'
import { document, giveLink, titled } from './layout.js'
import { pageTop, bandHead, largeSum, slab } from './parts.js'
import { picturesOf } from './pictures.js'

const HOW = [
  ['Raised by the community', 'Events, the PSA shop, membership, giving and sponsorship.'],
  ['Held by the PSA', 'A registered charity, with trustees overseeing every pound.'],
  ['Agreed with the College', 'Projects chosen with the PE Department and estates team.'],
  ['Reported back', 'Termly impact updates and thanks on the News page.', 'news'],
]

function funded(view) {
  const { content } = view
  if (!content.funded.length) return ''
  const { paragraphs } = writer(view)
  return html`<section class="band band-cream" aria-label="What the PSA has funded">
  <ul class="wrap features features-turn">${content.funded.map(p => html`
    <li class="rise">${slab(view, {
      shows: picturesOf(p),
      words: html`
          <p class="case-sum">${priceOf(p)}</p>
          <h2 class="feature-name">${p.name}</h2>
          <div class="column soft">${paragraphs(p.details || p.summary)}</div>
        `,
    })}</li>`)}
  </ul>
</section>`
}

export function renderSupport(view) {
  const { content } = view
  const total = totalOf(content.funded)
  const many = content.funded.length
  const next = content.raising[0]
  return document({
    view,
    title: titled('PSA support for sport'),
    description: 'What the PSA has funded in sport at Wymondham College, and how money raised for sport is held, agreed and reported.',
    body: html`${pageTop({
      over: 'PSA support for sport',
      title: 'Generosity you can see on every pitch',
      words: html`<p class="soft hero-text">Parents, carers, staff and volunteers bring the community together through events and the PSA shop, and the money raised goes straight into equipment and opportunities for players.</p>`,
      beside: total > 0 && html`<div class="sum-box">
      <p class="sum-box-over">Recently invested in sport</p>
      ${largeSum(pounds(total), 'sum-box-sum')}
      <p class="soft small">${inWords(many)} ${many === 1 ? 'project' : 'projects'}, direct benefit to players across sports.</p>
    </div>`,
    })}
${funded(view)}
<section class="band band-white" aria-labelledby="how">
  <div class="wrap halves halves-roomy">
    ${bandHead('how', { over: 'How it works', title: 'No separate pot', words: html`<p>Everything raised for sport remains PSA funds, allocated through the PSA as now. This site simply makes that support more visible and gives more people a way to add to it.</p>` })}
    <ul class="cards cards-small cards-how">${HOW.filter(([, , needs]) => !needs || content.to(needs)).map(([name, text]) => html`
      <li class="how"><h3 class="how-name">${name}</h3><p class="muted small">${text}</p></li>`)}
    </ul>
  </div>
</section>
<section class="band band-deep" aria-labelledby="thanks">
  <div class="wrap title-row title-row-middle">
    <div class="fixtures-words">
      <h2 class="rise" id="thanks">Thank you to every PSA supporter</h2>
      <p class="soft">Every raffle ticket, shop purchase, cake and hour volunteered made these projects happen.${next ? ` The next chapter starts with ${inSentence(next.name)}.` : ''}</p>
    </div>
    <p class="buttons">${content.to('projects') ? html`<a class="btn btn-gold" href="${content.to('projects')}">Fund a project</a>` : giveLink('btn btn-gold', 'Donate on JustGiving')}
      ${content.to('news') && html`<a class="btn btn-line" href="${content.to('news')}">News and thanks</a>`}</p>
  </div>
</section>`,
  })
}
