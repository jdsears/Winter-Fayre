// Become a member: who is one already, the supporter subscriptions, and a
// form for anyone who would like one. The PSA has not settled what
// they cost, so nothing here says, and the form only registers interest.

import { html } from '../html.js'
import { writer } from '../words.js'
import { linesOf } from '../texts.js'
import { COLLEGE_PSA_PAGE } from '../site.js'
import { formBand } from './form.js'
import { document, giveLink, titled } from './layout.js'
import { pageTop } from './parts.js'
import { picture } from './pictures.js'

export function renderMember(view) {
  const { content, edit, assets: { brand } } = view
  const { line, paragraphs } = writer(view)
  const [top, types, interest] = ['member-top', 'member-types', 'member-form'].map(content.part)
  return document({
    view,
    title: titled('Become a member'),
    description: 'Every parent, carer and member of staff at Wymondham College is a member of the PSA already. A supporter subscription is a way to give a little more to sport.',
    body: html`${pageTop({
      over: top('over'),
      title: top('title'),
      words: paragraphs(top('words'), 'soft hero-text'),
      pencils: edit?.row(edit.words('member-top')),
      beside: picture(view, 'sports', { cls: 'top-picture', sizes: '(min-width: 900px) 480px, 100vw', now: true }),
    })}
<section class="band band-cream" aria-labelledby="subscriptions">${edit?.row(edit.words('member-types'))}
  <div class="wrap stack">
    <h2 class="rise" id="subscriptions">${types('title')}</h2>
    <ul class="cards cards-small">${types('types').map(([name, who, has]) => html`
      <li class="type rise">
        <div class="type-top"><img class="type-shield" src="${brand.shield.src}" width="56" height="56" alt="" loading="lazy"><h3 class="type-name leaf">${name}</h3></div>
        <div class="type-words"><p>${who}</p>
        <ul class="ticked">${linesOf(has).map(h => html`<li>${h}</li>`)}</ul></div>
      </li>`)}
    </ul>
  </div>
</section>
${formBand(view, {
      part: 'member-form',
      words: html`${paragraphs(interest('words'), 'soft')}
      ${paragraphs(interest('until'), 'soft')}
      <p>${giveLink('btn btn-line', 'Donate on JustGiving')}</p>`,
      without: html`<p class="soft">Subscriptions are not open yet. ${line(interest('until'))}</p>
      <p><a class="more more-gold" href="${COLLEGE_PSA_PAGE}">The PSA on the College website</a></p>`,
    })}`,
  })
}
