// Old Wymondhamians: the ambassadors the PSA is looking for, the College's
// sporting alumni, and a form to stay in touch.

import { html } from '../html.js'
import { writer } from '../words.js'
import { COLLEGE_PSA_PAGE } from '../site.js'
import { formBand } from './form.js'
import { document, titled } from './layout.js'
import { duskTop, bandHead, beside } from './parts.js'
import { picture } from './pictures.js'
import { sportDisc } from './awards.js'

const PROFILES = [
  ['A recent leaver', "Close to today's players and fluent on social media."],
  ['An established business alumnus or alumna', 'Opens doors to sponsors and employer matching.'],
  ['An older Old Wymondhamian', 'Memories, history and the long view of College sport.'],
  ['A former parent', 'Knows the PSA and the touchline from the inside.'],
  ['Marketing or fundraising experience', 'Helps shape the story and the campaigns.'],
]
const LISTS = [
  ['The role', 'What ambassadors do', ['Test the sporting story', 'Provide memories and quotes', 'Champion membership and legacy', 'Host an annual alumni event', 'Open doors to sponsors']],
  ['Governance', 'Clear lines', ['PSA trustees retain financial oversight', 'The College retains responsibility for sport and safeguarding', 'The College approves every sponsor']],
  ['Recognition', 'Our thanks', ['Fixture invitations', 'Impact updates', 'Supporter recognition', 'Named funds']],
]

function alumni(view) {
  const sports = view.content.sports.filter(s => s.alumni.length)
  if (!sports.length) return ''
  const { line } = writer(view)
  return html`<section class="band band-cream" aria-labelledby="alumni">
  <div class="wrap stack">
    ${bandHead('alumni', { over: 'Sporting alumni', title: 'Celebrating excellence', words: html`<p>From England internationals to professional players and elite pathway athletes, our alumni show what is possible when opportunity, coaching and commitment come together.</p>` })}
    <ul class="cards-packed">${sports.map(s => html`
      <li><div class="card alumni-card rise">
        <div class="sport-head">${sportDisc(s.name)}<h3 class="sport-name">${s.name}</h3></div>
        ${s.alumniWords && html`<p class="muted small">${line(s.alumniWords)}</p>`}
        <ul class="people">${s.alumni.map(a => html`
          <li><span class="sign-name">${a.name}</span> <span class="sign-role">${a.note}</span></li>`)}
        </ul>
      </div></li>`)}
    </ul>
    <p>If we have missed anyone, please let us know. We would love to celebrate them too.</p>
  </div>
</section>`
}

export function renderAlumni(view) {
  const then = view.content.photoAt('alumni-then')
  return document({
    view,
    title: titled('Old Wymondhamians'),
    description: 'Sporting alumni of Wymondham College, and how Old Wymondhamians and former parents can help today\'s players.',
    over: true,
    body: html`${duskTop(view, {
      shows: ['pavilion', 'the cricket pavilion in the last of the light, its white railings and its clock in the sun, and trees behind.'],
      over: 'Old Wymondhamians',
      title: 'Once a player, always part of the team',
      more: html`<p class="soft hero-text">Old Wymondhamians and former parents carry the College's sporting story out into the world. Share your memories, mentor the next generation, and help today's players have what you had, and more.</p>`,
    })}
<section class="band band-cream" aria-labelledby="ambassadors">
  <div class="wrap stack">
    ${beside(bandHead('ambassadors', { over: 'Ambassadors', title: 'Three to five voices for sport', words: html`<p>We are inviting a small group of Old Wymondhamians and former parents to act as ambassadors and advisers, bringing a mix of generations and experience.</p>` }), picture(view, then, { cls: 'beside-photo', sizes: '(min-width: 1000px) 560px, 100vw' }))}
    <ul class="lined">${PROFILES.map(([name, text]) => html`
      <li class="rise"><h3 class="profile">${name}</h3><p class="muted small">${text}</p></li>`)}
    </ul>
  </div>
</section>
<section class="band band-white" aria-label="What being an ambassador means">
  <div class="wrap cards cards-lists">${LISTS.map(([over, title, items]) => html`
    <div class="column">
      <p class="eyebrow">${over}</p>
      <h2 class="list-name rise">${title}</h2>
      <ul class="dots">${items.map(i => html`<li>${i}</li>`)}</ul>
    </div>`)}
  </div>
</section>
${alumni(view)}
${formBand(view, {
      title: 'Stay involved',
      words: html`<p class="soft">Tell us when you were at the College and how you would like to help. We will send alumni news and the date of the next sport reunion.</p>
      <p class="saying">Share a memory or a photograph and it could feature on Our Sporting Story.</p>`,
      without: html`<p class="soft">Tell us when you were at the College and how you would like to help. A memory or a photograph is just as welcome.</p>
      <p><a class="more more-gold" href="${COLLEGE_PSA_PAGE}">The PSA on the College website</a></p>`,
    })}`,
  })
}
