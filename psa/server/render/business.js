// Business supporters: how a local business can give, what it could give
// to, a form to say so, and those that have.
//
// A supporter gets its name and a link here and nothing else. The link is
// marked as a sponsor's, so that nobody can give for the sake of a search
// engine's good opinion.

import { html } from '../html.js'
import { priceOf } from '../figures.js'
import { COLLEGE_PSA_PAGE } from '../site.js'
import { formBand } from './form.js'
import { document, giveLink, titled } from './layout.js'
import { pageTop, bandHead } from './parts.js'
import { picture, picturesOf } from './pictures.js'

const steps = (forms) => [
  ['Give any amount', "On the PSA's sports page on JustGiving, as a one-off or regular gift."],
  ['Tell us about it', forms ? 'Use the form on this page, so that we know who to thank and what your gift is for.' : 'So that we know who to thank and what your gift is for.'],
  ['Get listed', 'Your business appears on this page with a link to your website, once approved by the College.'],
]

function towards({ content }) {
  const list = [...content.raising, ...content.wish]
  if (!list.length) return ''
  const more = [['projects', 'All projects'], ['double', 'Could your company match staff giving?']].filter(([key]) => content.to(key))
  return html`<section class="band band-white" aria-labelledby="towards">
  <div class="wrap halves halves-roomy">
    <div class="column">
      ${bandHead('towards', { over: 'Where your gift could go', title: 'Choose a project, or leave it to us' })}
      ${more.map(([key, words]) => html`<p><a class="more" href="${content.to(key)}">${words}</a></p>`)}
    </div>
    <ul class="prices">${list.map(p => html`
      <li class="price"><span class="price-name">${p.name}${p.place && html` <span class="place">${p.place}</span>`}</span> <span class="price-sum">${priceOf(p)}</span></li>`)}
    </ul>
  </div>
</section>`
}

const listed = ({ content }) => content.supporters.length > 0 && html`<section class="band band-cream" aria-labelledby="supporters">
  <div class="wrap stack">
    <h2 class="rise" id="supporters">Our business supporters</h2>
    <ul class="cards cards-small">${content.supporters.map(s => html`
      <li class="plaque rise">${s.link ? html`<a class="plaque-name" href="${s.link}" rel="sponsored noopener">${s.name}</a>` : html`<span class="plaque-name">${s.name}</span>`}</li>`)}
    </ul>
    <p class="muted">Every supporter is approved by the College before being listed.</p>
  </div>
</section>`

export function renderBusiness(view) {
  const { content, form } = view
  return document({
    view,
    title: titled('Business supporters'),
    description: 'How a local business can give to sport at Wymondham College, and be listed on this site with a link to its website.',
    body: html`${pageTop({
      over: 'Business supporters',
      title: 'Local businesses backing College sport',
      words: html`<p class="soft hero-text">A simple way for local firms to support ${content.text('sport.teams')} teams across a state boarding school where sport runs seven days a week. Give any amount, to sport as a whole or to a project, and we will list your business on this site with a link to your website.</p>
      <p class="buttons">${giveLink('btn btn-gold', 'Give as a business')}${form && html`<a class="btn btn-line" href="#${form.at}">Tell us about your gift</a>`}</p>`,
      beside: picture(view, picturesOf(content.wish[0])[0], { cls: 'top-picture', sizes: '(min-width: 900px) 540px, 100vw', now: true }),
    })}
<section class="band band-cream" aria-labelledby="how">
  <div class="wrap stack">
    <h2 class="rise" id="how">How it works</h2>
    <ol class="steps">${steps(form).map(([name, words], i) => html`
      <li class="step rise">
        <span class="step-number leaf" aria-hidden="true">${i + 1}</span>
        <h3 class="way-name">${name}</h3>
        <p class="soft">${words}</p>
      </li>`)}
    </ol>
  </div>
</section>
${towards(view)}
${listed(view)}
${formBand(view, {
      title: 'Tell us about your gift',
      words: html`<p class="soft">So that we can thank you, and add your listing.</p>`,
      without: html`<p class="soft">So that we can thank you, and add your listing.</p>
      <p><a class="more more-gold" href="${COLLEGE_PSA_PAGE}">The PSA on the College website</a></p>`,
    })}`,
  })
}
