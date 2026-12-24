// Become a member: who is one already, the four supporter subscriptions,
// and a form for anyone who would like one. The PSA has not settled what
// they cost, so nothing here says, and the form only registers interest.

import { html } from '../html.js'
import { COLLEGE_PSA_PAGE } from '../site.js'
import { formBand } from './form.js'
import { document, giveLink, titled } from './layout.js'
import { pageTop } from './parts.js'
import { picture } from './pictures.js'

const TYPES = [
  ['Individual', 'For parents, staff and friends who want to give a little more each year.', ['Termly impact updates', 'Your name on the supporters list']],
  ['Family', 'One subscription for the whole household, ideal for families with several players.', ['Termly impact updates', 'Your family name on the supporters list', 'Sports Day invitation']],
  ['Alumni', 'For Old Wymondhamians who want to stay part of College sport.', ['Alumni news and events', 'Fixture invitations', 'Mentoring opportunities']],
  ['Supporter', 'For former parents, grandparents and local friends of the College.', ['Termly impact updates', 'Fixture invitations']],
]

export function renderMember(view) {
  const { content, assets: { brand } } = view
  const until = content.to('monthly') ? html`Until then, you can <a href="${content.to('monthly')}">give monthly</a>, or once, on the PSA's page on JustGiving.` : html`Until then, you can give on the PSA's page on JustGiving.`
  return document({
    view,
    title: titled('Become a member'),
    description: 'Every parent, carer and member of staff at Wymondham College is a member of the PSA already. A supporter subscription is a way to give a little more to sport.',
    body: html`${pageTop({
      over: 'Become a member',
      title: 'You are already one of us',
      words: html`<p class="soft hero-text">Every Wymondham College parent, carer and member of staff is automatically a free member of the PSA. A supporter subscription is a simple way to add regular, reliable funding for sport, and it is open to Old Wymondhamians, former parents and friends of the College too.</p>`,
      beside: picture(view, 'sports', { cls: 'top-picture', sizes: '(min-width: 900px) 480px, 100vw', now: true }),
    })}
<section class="band band-cream" aria-labelledby="subscriptions">
  <div class="wrap stack">
    <h2 class="rise" id="subscriptions">Annual supporter subscriptions</h2>
    <ul class="cards cards-small">${TYPES.map(([name, who, has]) => html`
      <li class="type rise">
        <div class="type-top"><img class="type-shield" src="${brand.shield.src}" width="56" height="56" alt="" loading="lazy"><h3 class="type-name leaf">${name}</h3></div>
        <div class="type-words"><p>${who}</p>
        <ul class="ticked">${has.map(h => html`<li>${h}</li>`)}</ul></div>
      </li>`)}
    </ul>
  </div>
</section>
${formBand(view, {
      title: 'Be the first to hear',
      words: html`<p class="soft">Subscriptions are not open yet. Tell us which would suit you, and the PSA will write to you when they are. It takes a minute.</p>
      <p class="soft">${until}</p>
      <p>${giveLink('btn btn-line', 'Donate on JustGiving')}</p>`,
      without: html`<p class="soft">Subscriptions are not open yet. ${until}</p>
      <p><a class="more more-gold" href="${COLLEGE_PSA_PAGE}">The PSA on the College website</a></p>`,
    })}`,
  })
}
