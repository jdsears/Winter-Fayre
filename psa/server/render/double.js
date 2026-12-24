// Double your support: what Gift Aid and an employer can add to a gift.
//
// The boxes and buttons belong to the script (client/give.js). Without
// it the card is an example, already worked out. Either way it only does
// sums, and what is typed is sent nowhere.

import { html } from '../html.js'
import { writer } from '../words.js'
import { GIFTS, GIFT_FIRST, SUM_LETTERS, pounds, worth } from '../../shared/giving.js'
import { document, titled } from './layout.js'
import { pageTop } from './parts.js'
import { tick } from './form.js'

const THOUSAND = 100000
const waysOf = (says) => [
  ['Gift Aid', 'An extra 25p for every £1 from eligible UK taxpayers.', `${pounds(THOUSAND)} becomes ${pounds(worth(THOUSAND, { giftAid: true }).total)}`],
  ['Employer matched giving', 'Many employers match staff donations or fundraising pound for pound, up to a cap.', `${pounds(THOUSAND)} becomes ${pounds(worth(THOUSAND, { matched: true }).total)}`],
  ['Sponsor matching', says('sponsor'), says('sponsor-now')],
  ['Grant match funding', says('grants'), says('grants-now')],
]

// What is asked of Gift Aid, before the rest (../texts.js).
const GIFT_AID = ({ business }) => [
  ['Am I eligible for Gift Aid?', 'You need to pay at least as much UK income or capital gains tax in the year as charities will claim back on everything you give.'],
  ['Can a business claim Gift Aid?', html`No. Gift Aid is for gifts from people and not from companies.${business && html` A business can still give, and be <a href="${business}">listed on this site</a>.`}`],
]

// One part of the total, and a bar as long as its share of it. The bar is
// drawn whole and drawn in, so that it can be moved without anything
// round it moving.
const share = (key, name, pence, total, cls = 'share') => html`
        <li class="${cls}"><span>${name}</span> <span class="share-sum" data-part="${key}">${pounds(pence)}</span><svg class="share-bar" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="4" transform="scale(${(pence / total).toFixed(4)} 1)" data-bar="${key}"/></svg></li>`

function calculator() {
  const { gift, aid, match, total } = worth(GIFT_FIRST, { giftAid: true, matched: true })
  return html`<div class="calc" role="group" aria-label="What a gift comes to" data-double>
      <div class="calc-part with-script">
        <label class="calc-name" for="gift">Your gift</label>
        <div class="money"><span aria-hidden="true">£</span><input id="gift" inputmode="decimal" autocomplete="off" maxlength="${SUM_LETTERS}" value="${gift / 100}" data-gift></div>
        <div class="presets" role="group" aria-label="Or one of these">${GIFTS.map(sum => html`
          <button class="preset" type="button" data-sum="${sum / 100}">${pounds(sum)}</button>`)}
        </div>
        ${tick('Add Gift Aid (UK taxpayer)', html`data-gift-aid`, true)}
        ${tick('My employer matches pound for pound', html`data-matched`, true)}
      </div>
      <p class="calc-name without-script">${pounds(gift)} from a UK taxpayer, matched pound for pound by an employer</p>
      <ul class="shares">${share('gift', 'Your gift', gift, total)}${share('aid', 'Gift Aid', aid, total, 'share share-aid')}${share('match', 'Employer', match, total, 'share share-match')}
      </ul>
      <div class="calc-total"><p>Sport receives</p> <output class="leaf" for="gift" data-total>${pounds(total)}</output></div>
    </div>`
}

const examples = (title) => html`<section class="band band-white" aria-labelledby="examples">
  <div class="wrap stack">
    <h2 class="rise" id="examples">${title}</h2>
    <table class="sums-table rise">
      <thead><tr><th scope="col">You give</th><th scope="col">With Gift Aid</th><th scope="col">Employer matched</th><th scope="col">Both</th></tr></thead>
      <tbody>${GIFTS.map(sum => html`
        <tr><th scope="row">${pounds(sum)}</th><td>${pounds(worth(sum, { giftAid: true }).total)}</td><td>${pounds(worth(sum, { matched: true }).total)}</td><td>${pounds(worth(sum, { giftAid: true, matched: true }).total)}</td></tr>`)}
      </tbody>
    </table>
    <p class="column muted">"Both" adds Gift Aid on your own gift and a pound-for-pound employer match, which is not Gift Aided. Employer schemes have their own caps and rules.</p>
  </div>
</section>`

export function renderDouble(view) {
  const { content, edit } = view
  const { paragraphs } = writer(view)
  const [top, ways, email, asked] = ['double-top', 'double-ways', 'double-email', 'double-questions'].map(content.part)
  const mailto = `mailto:?subject=${encodeURIComponent(email('subject'))}&body=${encodeURIComponent(email('words').join('\r\n\r\n'))}`
  const business = content.to('business')
  return document({
    view,
    title: titled('Double your sponsorship'),
    description: 'How Gift Aid, employer matching, sponsor matching and grants can each add to what you give to sport at Wymondham College.',
    body: html`${pageTop({
      over: top('over'),
      title: top('title'),
      words: paragraphs(top('words'), 'soft hero-text'),
      pencils: edit?.row(edit.words('double-top')),
      beside: calculator(),
    })}
<section class="band band-cream" aria-labelledby="further">${edit?.row(edit.words('double-ways'))}
  <div class="wrap stack">
    <h2 class="rise" id="further">${ways('title')}</h2>
    <ul class="cards cards-small">${waysOf(ways).map(([name, words, comes]) => html`
      <li class="card card-edged rise">
        <h3 class="way-name">${name}</h3>
        <p class="muted">${words}</p>
        ${comes && html`<p class="comes">${comes}</p>`}
      </li>`)}
    </ul>
    <p class="note"><strong>Good to know:</strong> Gift Aid applies to eligible individual donations, not to company matched donations. The PSA records them separately.</p>
  </div>
</section>
${examples(ways('examples'))}
<section class="band band-cream" aria-label="Asking your employer, and questions">${edit?.row(edit.words('double-email'), edit.words('double-questions'))}
  <div class="wrap halves halves-roomy">
    <div class="column" id="ready">
      ${email('over') && html`<p class="eyebrow">${email('over')}</p>`}
      <h2 class="rise">${email('title')}</h2>
      <div class="sheet ready">
        <p class="ready-subject"><span class="muted">Subject:</span> ${email('subject')}</p>
        <div class="ready-words" data-ready>${email('words').map(l => html`<p>${l}</p>`)}</div>
      </div>
      <p class="buttons"><a class="btn btn-purple" href="${mailto}">Open it as an email</a>
        <button class="btn btn-outline with-script" type="button" data-copy="[data-ready]"><span data-copy-words>Copy the words</span></button></p>
    </div>
    <div class="column" id="questions">
      ${asked('over') && html`<p class="eyebrow">${asked('over')}</p>`}
      <h2 class="rise">${asked('title')}</h2>
      <div class="asked">${[...GIFT_AID({ business }), ...asked('more')].map(([q, a]) => html`
        <details class="question"><summary>${q}</summary><p>${a}</p></details>`)}
      </div>
      ${business && html`<p><a class="more" href="${business}">Business supporters</a></p>`}
    </div>
  </div>
</section>`,
  })
}
