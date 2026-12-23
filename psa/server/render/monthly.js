// Give monthly: what a regular gift comes to, and what it makes possible.
//
// The choices belong to the script (client/give.js). Without it the card
// is an example, already worked out. Either way it only does sums: what
// is chosen is sent nowhere, and the words beside the button say to
// choose it again on JustGiving.

import { html } from '../html.js'
import { inSentence } from '../figures.js'
import { MONTHLY, MONTHLY_FIRST, pounds, worth } from '../../shared/giving.js'
import { document, giveLink, titled } from './layout.js'
import { pageTop } from './parts.js'
import { tick } from './form.js'

const aYear = (gift) => worth(gift, { giftAid: true }).total * 12

const means = (next) => new Map([
  [500, 'Training equipment that every team uses, every week.'],
  [1000, 'A steady contribution towards the current appeal.'],
  [2500, `A meaningful share of a project${next ? ` like ${inSentence(next.name)}` : ''}.`],
  [5000, 'Helps the PSA commit to the next big project sooner.'],
])

const calculator = () => html`<div class="calc" role="group" aria-label="What a monthly gift comes to" data-monthly>
      <fieldset class="calc-part with-script">
        <legend class="calc-name">Choose a monthly amount</legend>
        <div class="amounts">${MONTHLY.map(gift => html`
          <label class="amount"><input type="radio" name="amount" value="${gift}"${gift === MONTHLY_FIRST && html` checked`}><span>${pounds(gift)}</span></label>`)}
        </div>
        ${tick('I am a UK taxpayer. Add Gift Aid at no extra cost to me.', html`data-gift-aid`, true)}
      </fieldset>
      <p class="calc-name without-script">${pounds(MONTHLY_FIRST)} a month from a UK taxpayer, with Gift Aid</p>
      <dl class="calc-sums">
        <div class="calc-sum"><dt>Sport receives each month</dt><dd data-each>${pounds(worth(MONTHLY_FIRST, { giftAid: true }).total)}</dd></div>
        <div class="calc-sum calc-sum-main"><dt>Over a year</dt><dd class="leaf" data-year>${pounds(aYear(MONTHLY_FIRST))}</dd></div>
      </dl>
      <div class="give">
        ${giveLink('btn btn-gold', 'Give monthly on JustGiving')}
        <p class="small">Choose monthly on JustGiving and enter <strong data-enter>${pounds(MONTHLY_FIRST)}</strong>.</p>
      </div>
    </div>`

export function renderMonthly(view) {
  const { content } = view
  const words = means(content.raising[0])
  return document({
    view,
    title: titled('Give monthly'),
    description: 'What a regular gift to sport at Wymondham College comes to over a year, with Gift Aid, and what it makes possible.',
    body: html`${pageTop({
      over: 'Give monthly',
      title: 'A little every month, a lot for sport',
      words: html`<p class="soft hero-text">Regular gifts let the PSA plan ahead and commit to projects with confidence. Choose an amount, add Gift Aid if you can, and see what it adds up to.</p>`,
      beside: calculator(),
    })}
<section class="band band-cream" aria-labelledby="possible">
  <div class="wrap stack">
    <h2 class="rise" id="possible">What regular giving makes possible</h2>
    <ul class="cards cards-small">${MONTHLY.map(gift => html`
      <li class="card card-edged rise">
        <h3 class="amount-name">${pounds(gift)}<span class="unseen"> a month</span></h3>
        <p class="small"><strong>${pounds(aYear(gift))} a year with Gift Aid</strong></p>
        <p class="muted">${words.get(gift)}</p>
      </li>`)}
    </ul>
  </div>
</section>
<section class="band band-white" aria-label="Other ways to give">
  <div class="wrap halves halves-roomy">
    <div class="column">
      <p class="eyebrow">Prefer a one-off gift?</p>
      <h2 class="rise">Every gift counts</h2>
      <p>Give any amount, once, on the PSA's sports page on JustGiving.</p>
      <p>${giveLink('btn btn-purple', 'Give once on JustGiving')}</p>
    </div>
    <div class="column">
      <p class="eyebrow">Gift Aid in one line</p>
      <h2 class="rise">25p more for every £1</h2>
      <p>If you pay UK income or capital gains tax at least equal to the Gift Aid claimed, the PSA can reclaim basic rate tax on your gift.</p>
      ${content.to('double') && html`<p><a class="more" href="${content.to('double')}">More ways to double your gift</a></p>`}
    </div>
  </div>
</section>`,
  })
}
