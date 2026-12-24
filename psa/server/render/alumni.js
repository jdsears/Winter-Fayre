// Old Wymondhamians: the ambassadors the PSA is looking for, the College's
// sporting alumni, and a form to stay in touch.

import { html } from '../html.js'
import { writer } from '../words.js'
import { linesOf } from '../texts.js'
import { COLLEGE_PSA_PAGE } from '../site.js'
import { formBand } from './form.js'
import { document, titled } from './layout.js'
import { duskTop, bandHead, beside } from './parts.js'
import { picture } from './pictures.js'
import { sportDisc } from './awards.js'

function alumni(view) {
  const { content, edit } = view
  const sports = content.sports.filter(s => s.alumni.length)
  if (!sports.length) return edit?.none('alumni')
  const { line, paragraphs } = writer(view)
  const says = content.part('alumni-list')
  return html`<section class="band band-cream" aria-labelledby="alumni">${edit?.row(edit.words('alumni-list'), edit.add('alumni'), edit.all('alumni'))}
  <div class="wrap stack">
    ${bandHead('alumni', { over: says('over'), title: says('title'), words: paragraphs(says('words')) })}
    <ul class="cards-packed">${sports.map(s => html`
      <li><div class="card alumni-card rise">${edit?.entry('sports', s)}
        <div class="sport-head">${sportDisc(s.name)}<h3 class="sport-name">${s.name}</h3></div>
        ${s.alumniWords && html`<p class="muted small">${line(s.alumniWords)}</p>`}
        <ul class="people">${s.alumni.map(a => html`
          <li>${edit?.entry('alumni', a)}<span class="sign-name">${a.name}</span> <span class="sign-role">${a.note}</span></li>`)}
        </ul>
      </div></li>`)}
    </ul>
    ${paragraphs(says('end'))}
  </div>
</section>`
}

export function renderAlumni(view) {
  const { content, edit } = view
  const { paragraphs } = writer(view)
  const [top, voices, means, form] = ['alumni-top', 'alumni-ambassadors', 'alumni-means', 'alumni-form'].map(content.part)
  const then = content.photoAt('alumni-then')
  return document({
    view,
    title: titled('Old Wymondhamians'),
    description: 'Sporting alumni of Wymondham College, and how Old Wymondhamians and former parents can help today\'s players.',
    over: true,
    body: html`${duskTop(view, {
      shows: ['pavilion', 'the cricket pavilion in the last of the light, its white railings and its clock in the sun, and trees behind.'],
      over: top('over'),
      title: top('title'),
      more: paragraphs(top('words'), 'soft hero-text'),
      pencils: edit?.row(edit.words('alumni-top')),
    })}
<section class="band band-cream" aria-labelledby="ambassadors">${edit?.row(edit.words('alumni-ambassadors'), edit.photo('alumni-then'))}
  <div class="wrap stack">
    ${beside(bandHead('ambassadors', { over: voices('over'), title: voices('title'), words: paragraphs(voices('words')) }), picture(view, then, { cls: 'beside-photo', sizes: '(min-width: 1000px) 560px, 100vw' }))}
    <ul class="lined">${voices('profiles').map(([name, text]) => html`
      <li class="rise"><h3 class="profile">${name}</h3><p class="muted small">${text}</p></li>`)}
    </ul>
  </div>
</section>
<section class="band band-white" id="means" aria-label="What being an ambassador means">${edit?.row(edit.words('alumni-means'))}
  <div class="wrap cards cards-lists">${means('lists').map(([over, title, items]) => html`
    <div class="column">
      <p class="eyebrow">${over}</p>
      <h2 class="list-name rise">${title}</h2>
      <ul class="dots">${linesOf(items).map(i => html`<li>${i}</li>`)}</ul>
    </div>`)}
  </div>
</section>
${alumni(view)}
${formBand(view, {
      part: 'alumni-form',
      words: html`${paragraphs(form('words'), 'soft')}
      <p class="saying">${form('saying')}</p>`,
      without: html`<p class="soft">Tell us when you were at the College and how you would like to help. A memory or a photograph is just as welcome.</p>
      <p><a class="more more-gold" href="${COLLEGE_PSA_PAGE}">The PSA on the College website</a></p>`,
    })}`,
  })
}
