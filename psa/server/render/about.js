// About the PSA. The committee is listed once there is someone to list
// (the admin adds them, with their agreement), and the contact form comes
// with the site's email. Until then neither is mentioned.

import { html } from '../html.js'
import { SITE, CHARITY_REGISTER, COLLEGE_PSA_PAGE } from '../site.js'
import { document, eyebrow, titled } from './layout.js'

export function renderAbout(view) {
  const { content, assets } = view
  const { logo340, logo680 } = assets.brand
  const blocks = [
    { name: 'How funds are allocated', text: 'Money raised for sport remains PSA funds. The committee agrees projects with the College, and trustees oversee every pound.', to: content.to('support'), words: 'See what we have funded' },
    { name: 'Accounts', text: 'Annual accounts are filed with the Charity Commission and can be viewed on the public register.', to: CHARITY_REGISTER, words: 'Charity Commission register' },
    { name: 'Governance', text: 'PSA trustees retain financial oversight. The College retains responsibility for sport, safeguarding and sponsor approval.', to: content.to('alumni'), words: 'Ambassadors and governance' },
    { name: 'Impact reporting', text: 'A termly update on this site shows what has been raised, what it bought and who to thank.', to: content.to('news'), words: 'News and thank you' },
  ]
  return document({
    view,
    title: titled('About the PSA'),
    description: `The ${SITE.charity} is a registered charity, number ${SITE.number}. Every parent, carer and member of staff is automatically a free member.`,
    body: html`<section class="band band-purple">
  <div class="wrap page-top">
    <div class="page-words">
      ${eyebrow('About the PSA')}
      <h1>Parents and staff, working together</h1>
      <p class="soft hero-text">The ${SITE.charity} is a registered charity, number ${SITE.number}. Every parent, carer and member of staff is automatically a free member. We bring the community together through events, run the PSA shop including uniform and sports equipment, and fund equipment and opportunities across the College.</p>
    </div>
    <img class="logo" src="${logo680.src}" srcset="${logo340.src} 340w, ${logo680.src} 680w" sizes="(min-width: 900px) 300px, 260px" width="${logo680.width}" height="${logo680.height}" alt="${SITE.charity}, registered charity ${SITE.number}">
  </div>
</section>
<section class="band band-cream" aria-label="How the PSA works">
  <ul class="wrap cards cards-four">${blocks.map(b => html`
    <li class="card card-roomy rise">
      <h2 class="block-name">${b.name}</h2>
      <p class="muted small block-text">${b.text}</p>
      ${b.to && html`<p><a class="more small" href="${b.to}">${b.words}</a></p>`}
    </li>`)}
  </ul>
</section>
<section class="band band-deep" aria-labelledby="contact">
  <div class="wrap halves">
    <h2 class="rise" id="contact">Contact the PSA</h2>
    <div class="column">
      <p class="soft">Questions about giving, sponsorship, volunteering or an idea for a project are all welcome.</p>
      <p><a class="more more-gold" href="${COLLEGE_PSA_PAGE}">The PSA on the College website</a></p>
    </div>
  </div>
</section>`,
  })
}
