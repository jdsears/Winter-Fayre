// Double your support: what Gift Aid and an employer can add to a gift.
//
// The boxes and buttons belong to the script (client/give.js). Without
// it the card is an example, already worked out. Either way it only does
// sums, and what is typed is sent nowhere.

import { html } from '../html.js'
import { SITE } from '../site.js'
import { GIFTS, GIFT_FIRST, SUM_LETTERS, pounds, worth } from '../../shared/giving.js'
import { document, titled } from './layout.js'
import { pageTop } from './parts.js'
import { tick } from './form.js'

const THOUSAND = 100000
const WAYS = [
  ['Gift Aid', 'An extra 25p for every £1 from eligible UK taxpayers.', `${pounds(THOUSAND)} becomes ${pounds(worth(THOUSAND, { giftAid: true }).total)}`],
  ['Employer matched giving', 'Many employers match staff donations or fundraising pound for pound, up to a cap.', `${pounds(THOUSAND)} becomes ${pounds(worth(THOUSAND, { matched: true }).total)}`],
  ['Sponsor matching', 'A business or major supporter matches gifts to a sport, project or campaign up to an agreed amount.', 'Ask us about current matches'],
  ['Grant match funding', 'PSA income can unlock external grants that require match funding.', 'Your gift as the key'],
]

const EMAIL = {
  subject: `Matched giving request for ${SITE.name}`,
  lines: [
    'Hello,',
    `I have made a donation to the ${SITE.charity} (registered charity ${SITE.number}) to support sport at the College, a state boarding school in Norfolk.`,
    'Could you let me know whether our matched giving scheme could match my gift, and what information you need from me or from the PSA?',
    'Thank you.',
  ],
}
const mailto = `mailto:?subject=${encodeURIComponent(EMAIL.subject)}&body=${encodeURIComponent(EMAIL.lines.join('\r\n\r\n'))}`

const QUESTIONS = ({ business }) => [
  ['Am I eligible for Gift Aid?', 'You need to pay at least as much UK income or capital gains tax in the year as charities will claim back on everything you give.'],
  ['Can a business claim Gift Aid?', html`No. Gift Aid is for gifts from people and not from companies.${business && html` A business can still give, and be <a href="${business}">listed on this site</a>.`}`],
  ['How do I find out if my employer matches?', 'Ask HR or check your staff benefits portal. The email on this page is a good place to start.'],
  ['Can my gift go to a particular sport?', 'Yes. Name the sport or the project in your JustGiving message, so that the PSA can see what you had in mind.'],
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

const examples = () => html`<section class="band band-white" aria-labelledby="examples">
  <div class="wrap stack">
    <h2 class="rise" id="examples">Worked examples</h2>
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
  const { content } = view
  const business = content.to('business')
  return document({
    view,
    title: titled('Double your sponsorship'),
    description: 'How Gift Aid, employer matching, sponsor matching and grants can each add to what you give to sport at Wymondham College.',
    body: html`${pageTop({
      over: 'Double your sponsorship',
      title: 'Worth twice as much, at no extra cost to you',
      words: html`<p class="soft hero-text">Gift Aid, employer matching, sponsor matching and grant match funding can each add to what you give. Try your own figure.</p>`,
      beside: calculator(),
    })}
<section class="band band-cream" aria-labelledby="further">
  <div class="wrap stack">
    <h2 class="rise" id="further">Four ways to make it go further</h2>
    <ul class="cards cards-small">${WAYS.map(([name, words, comes]) => html`
      <li class="card card-edged rise">
        <h3 class="way-name">${name}</h3>
        <p class="muted">${words}</p>
        <p class="comes">${comes}</p>
      </li>`)}
    </ul>
    <p class="note"><strong>Good to know:</strong> Gift Aid applies to eligible individual donations, not to company matched donations. The PSA records them separately.</p>
  </div>
</section>
${examples()}
<section class="band band-cream" aria-label="Asking your employer, and questions">
  <div class="wrap halves halves-roomy">
    <div class="column">
      <p class="eyebrow">Ask your employer</p>
      <h2 class="rise">A ready-made email</h2>
      <div class="sheet ready">
        <p class="ready-subject"><span class="muted">Subject:</span> ${EMAIL.subject}</p>
        <div class="ready-words" data-ready>${EMAIL.lines.map(l => html`<p>${l}</p>`)}</div>
      </div>
      <p class="buttons"><a class="btn btn-purple" href="${mailto}">Open it as an email</a>
        <button class="btn btn-outline with-script" type="button" data-copy="[data-ready]"><span data-copy-words>Copy the words</span></button></p>
    </div>
    <div class="column">
      <p class="eyebrow">Questions</p>
      <h2 class="rise">Asked and answered</h2>
      <div class="asked">${QUESTIONS({ business }).map(([q, a]) => html`
        <details class="question"><summary>${q}</summary><p>${a}</p></details>`)}
      </div>
      ${business && html`<p><a class="more" href="${business}">Business supporters</a></p>`}
    </div>
  </div>
</section>`,
  })
}
