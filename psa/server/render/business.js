// Business supporters: how a local business can give, what it could give
// to, a form to say so, and those that have.
//
// A supporter gets its name and a link here and nothing else. The link is
// marked as a sponsor's, so that nobody can give for the sake of a search
// engine's good opinion.

import { html } from '../html.js'
import { writer } from '../words.js'
import { priceOf } from '../figures.js'
import { COLLEGE_PSA_PAGE } from '../site.js'
import { formBand } from './form.js'
import { document, giveLink, titled } from './layout.js'
import { pageTop, bandHead } from './parts.js'
import { picture, picturesOf } from './pictures.js'

// A step does not speak of the form on this page while there is none.
const stepWords = (words, form) => (form ? words : words.replace(/^Use the form on this page, s/, 'S'))

function towards({ content, edit }) {
  const list = [...content.raising, ...content.wish]
  if (!list.length) return ''
  const says = content.part('business-towards')
  const more = [['projects', 'All projects'], ['double', 'Could your company match staff giving?']].filter(([key]) => content.to(key))
  return html`<section class="band band-white" aria-labelledby="towards">${edit?.row(edit.words('business-towards'), edit.all('projects'))}
  <div class="wrap halves halves-roomy">
    <div class="column">
      ${bandHead('towards', { over: says('over'), title: says('title') })}
      ${more.map(([key, words]) => html`<p><a class="more" href="${content.to(key)}">${words}</a></p>`)}
    </div>
    <ul class="prices">${list.map(p => html`
      <li class="price"><span class="price-name">${p.name}${p.place && html` <span class="place">${p.place}</span>`}</span> <span class="price-sum">${priceOf(p)}</span></li>`)}
    </ul>
  </div>
</section>`
}

function listed(view) {
  const { content, edit } = view
  if (!content.supporters.length) return edit?.none('supporters')
  const says = content.part('business-listed')
  return html`<section class="band band-cream" aria-labelledby="supporters">${edit?.row(edit.words('business-listed'), edit.add('supporters'), edit.all('supporters'))}
  <div class="wrap stack">
    <h2 class="rise" id="supporters">${says('title')}</h2>
    <ul class="cards cards-small">${content.supporters.map(s => html`
      <li class="plaque rise">${edit?.entry('supporters', s)}${s.link ? html`<a class="plaque-name" href="${s.link}" rel="sponsored noopener">${s.name}</a>` : html`<span class="plaque-name">${s.name}</span>`}</li>`)}
    </ul>
    ${writer(view).paragraphs(says('words'), 'muted')}
  </div>
</section>`
}

export function renderBusiness(view) {
  const { content, form, edit } = view
  const [top, how] = ['business-top', 'business-how'].map(content.part)
  const tell = writer(view).paragraphs(content.text('business-form.words'), 'soft')
  return document({
    view,
    title: titled('Business supporters'),
    description: 'How a local business can give to sport at Wymondham College, and be listed on this site with a link to its website.',
    body: html`${pageTop({
      over: top('over'),
      title: top('title'),
      pencils: edit?.row(edit.words('business-top')),
      words: html`<p class="soft hero-text">A simple way for local firms to support ${content.text('sport.teams')} teams across a state boarding school where sport runs seven days a week. ${top('words')}</p>
      <p class="buttons">${giveLink('btn btn-gold', 'Give as a business')}${form && html`<a class="btn btn-line" href="#${form.at}">Tell us about your gift</a>`}</p>`,
      beside: picture(view, picturesOf(content.wish[0])[0], { cls: 'top-picture', sizes: '(min-width: 900px) 540px, 100vw', now: true }),
    })}
<section class="band band-cream" aria-labelledby="how">${edit?.row(edit.words('business-how'))}
  <div class="wrap stack">
    <h2 class="rise" id="how">${how('title')}</h2>
    <ol class="steps">${how('steps').map(([name, words], i) => html`
      <li class="step rise">
        <span class="step-number leaf" aria-hidden="true">${i + 1}</span>
        <h3 class="way-name">${name}</h3>
        <p class="soft">${stepWords(words, form)}</p>
      </li>`)}
    </ol>
  </div>
</section>
${towards(view)}
${listed(view)}
${formBand(view, {
      part: 'business-form',
      words: tell,
      without: html`${tell}
      <p><a class="more more-gold" href="${COLLEGE_PSA_PAGE}">The PSA on the College website</a></p>`,
    })}`,
  })
}
