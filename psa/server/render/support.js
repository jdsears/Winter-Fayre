// PSA support for sport: what has been funded, and how it works.

import { html } from '../html.js'
import { writer } from '../words.js'
import { pounds, priceOf, totalOf, inWords, inSentence } from '../figures.js'
import { document, giveLink, titled } from './layout.js'
import { pageTop, bandHead, largeSum, slab } from './parts.js'
import { picturesOf } from './pictures.js'

function funded(view) {
  const { content, edit } = view
  if (!content.funded.length) return edit?.none('projects')
  const { paragraphs } = writer(view)
  return html`<section class="band band-cream" aria-label="What the PSA has funded">${edit?.row(edit.add('projects'), edit.all('projects'))}
  <ul class="wrap features features-turn">${content.funded.map(p => html`
    <li class="rise">${slab(view, {
      shows: picturesOf(p),
      pencil: edit?.entry('projects', p),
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
  const { content, edit } = view
  const { paragraphs } = writer(view)
  const [top, how, thanks] = ['support-top', 'support-how', 'support-thanks'].map(content.part)
  const steps = [...how('steps'), content.to('news') && ['Reported back', how('reported')]].filter(Boolean)
  const total = totalOf(content.funded)
  const many = content.funded.length
  const next = content.raising[0]
  return document({
    view,
    title: titled('PSA support for sport'),
    description: 'What the PSA has funded in sport at Wymondham College, and how money raised for sport is held, agreed and reported.',
    body: html`${pageTop({
      over: top('over'),
      title: top('title'),
      words: paragraphs(top('words'), 'soft hero-text'),
      pencils: edit?.row(edit.words('support-top')),
      beside: total > 0 && html`<div class="sum-box">
      <p class="sum-box-over">Recently invested in sport</p>
      ${largeSum(pounds(total), 'sum-box-sum')}
      <p class="soft small">${inWords(many)} ${many === 1 ? 'project' : 'projects'}, direct benefit to players across sports.</p>
    </div>`,
    })}
${funded(view)}
<section class="band band-white" aria-labelledby="how">${edit?.row(edit.words('support-how'))}
  <div class="wrap halves halves-roomy">
    ${bandHead('how', { over: how('over'), title: how('title'), words: html`<p>Everything raised for sport remains PSA funds, allocated through the PSA as now. This site simply makes that support more visible and gives more people a way to add to it.</p>` })}
    <ul class="cards cards-small cards-how">${steps.map(([name, text]) => html`
      <li class="how"><h3 class="how-name">${name}</h3><p class="muted small">${text}</p></li>`)}
    </ul>
  </div>
</section>
<section class="band band-deep" aria-labelledby="thanks">${edit?.row(edit.words('support-thanks'))}
  <div class="wrap title-row title-row-middle">
    <div class="fixtures-words">
      <h2 class="rise" id="thanks">${thanks('title')}</h2>
      <p class="soft">${thanks('words')}${next ? ` The next chapter starts with ${inSentence(next.name)}.` : ''}</p>
    </div>
    <p class="buttons">${content.to('projects') ? html`<a class="btn btn-gold" href="${content.to('projects')}">Fund a project</a>` : giveLink('btn btn-gold', 'Donate on JustGiving')}
      ${content.to('news') && html`<a class="btn btn-line" href="${content.to('news')}">News and thanks</a>`}</p>
  </div>
</section>`,
  })
}
