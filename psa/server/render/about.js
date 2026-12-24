// About the PSA. The committee is listed once there is someone to list
// (the admin adds them, with their agreement). Until then it is not
// mentioned.

import { html } from '../html.js'
import { SITE, CHARITY_REGISTER, COLLEGE_PSA_PAGE } from '../site.js'
import { formBand } from './form.js'
import { document, titled } from './layout.js'
import { pageTop, bandHead } from './parts.js'

export function renderAbout(view) {
  const { content, assets } = view
  const { logo340, logo680, logo960 } = assets.brand
  const blocks = [
    { name: 'How funds are allocated', text: 'Money raised for sport remains PSA funds. The committee agrees projects with the College, and trustees oversee every pound.', to: content.to('support'), words: 'See what we have funded' },
    { name: 'Accounts', text: 'Annual accounts are filed with the Charity Commission and can be viewed on the public register.', to: CHARITY_REGISTER, words: 'Charity Commission register' },
    { name: 'Governance', text: 'PSA trustees retain financial oversight. The College retains responsibility for sport, safeguarding and sponsor approval.', to: content.to('alumni'), words: 'Ambassadors and governance' },
    { name: 'Impact reporting', text: 'A termly update on this site shows what has been raised, what it bought and who to thank.', to: content.to('news'), words: 'News and thank you' },
  ]
  const committee = content.committee.length > 0 && html`<section class="band band-white" aria-labelledby="committee">
  <div class="wrap halves halves-roomy">
    ${bandHead('committee', { over: 'The committee', title: 'Who runs the PSA' })}
    <ul class="people">${content.committee.map(m => html`
      <li><span class="sign-name">${m.name}</span>${m.role && html` <span class="sign-role">${m.role}</span>`}</li>`)}
    </ul>
  </div>
</section>`
  const college = html`<p><a class="more more-gold" href="${COLLEGE_PSA_PAGE}">The PSA on the College website</a></p>`
  return document({
    view,
    title: titled('About the PSA'),
    description: `The ${SITE.charity} is a registered charity, number ${SITE.number}. Every parent, carer and member of staff is automatically a free member.`,
    body: html`${pageTop({
      over: 'About the PSA',
      title: 'Parents and staff, working together',
      words: html`<p class="soft hero-text">The ${SITE.charity} is a registered charity, number ${SITE.number}. Every parent, carer and member of staff is automatically a free member. We bring the community together through events, run the PSA shop including uniform and sports equipment, and fund equipment and opportunities across the College.</p>`,
      beside: html`<img class="logo" src="${logo680.src}" srcset="${[logo340, logo680, logo960].map(l => `${l.src} ${l.width}w`).join(', ')}" sizes="(min-width: 900px) 380px, 300px" width="${logo960.width}" height="${logo960.height}" alt="${SITE.charity}, registered charity ${SITE.number}">`,
    })}
<section class="band band-cream" aria-label="How the PSA works">
  <ul class="wrap cards cards-four">${blocks.map(b => html`
    <li class="card card-roomy rise">
      <h2 class="block-name">${b.name}</h2>
      <p class="muted small block-text">${b.text}</p>
      ${b.to && html`<p><a class="more small" href="${b.to}">${b.words}</a></p>`}
    </li>`)}
  </ul>
</section>
${committee}
${formBand(view, {
      title: 'Contact the PSA',
      words: html`<p class="soft">Questions about giving, sponsorship, volunteering or an idea for a project. A committee member will reply.</p>
      ${college}`,
      without: html`<p class="soft">Questions about giving, sponsorship, volunteering or an idea for a project are all welcome.</p>
      ${college}`,
    })}`,
  })
}
