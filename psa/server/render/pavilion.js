// Pave the Pavilion: the idea, the terrace, and a form to register
// interest. No slab is sold here.
//
// The terrace is as the database has it, and a slab is gold only once it
// has been paid for (content.js). Someone may press any other to see how
// theirs would look: that is the script's doing (client/slabs.js), which
// is why a slab cannot be pressed until the script is there. It is
// forgotten when they leave, and nothing about it is sent. Where 3D can be
// drawn, the same terrace is pinned over the grid and follows it
// (client/terrace/index.js).

import { html } from '../html.js'
import { pounds } from '../figures.js'
import { COLLEGE_PSA_PAGE } from '../site.js'
import { formBand } from './form.js'
import { document, titled } from './layout.js'
import { duskTop, bandHead } from './parts.js'

function terrace({ content }) {
  const { slabs } = content
  if (!slabs.length) return ''
  const gold = slabs.filter(s => s.gold).length
  const rows = Map.groupBy(slabs, s => s.row)
  const slab = (s) => html`
          <button class="slab${s.gold && ' slab-gold'}" type="button" data-slab="Row ${s.row}, slab ${s.column}" data-row="${s.row}" data-column="${s.column}"${s.gold ? html` data-gold="${s.name}"` : html` aria-pressed="false"`} disabled><span class="unseen">Row ${s.row}, slab </span>${s.column}${s.gold && html`<span class="unseen">, gold${s.name && html`: ${s.name}`}</span>`}</button>`
  return html`<section class="band band-deep" data-terrace aria-labelledby="terrace">
  <div class="stage" data-stage aria-hidden="true"></div>
  <div class="wrap terrace">
    <div class="terrace-words">
      ${bandHead('terrace', {
        over: 'The terrace',
        title: gold ? `${gold} of ${slabs.length} slabs gold` : `${slabs.length} slabs, waiting for gold`,
        words: gold > 0 && html`<progress class="bar" max="${slabs.length}" value="${gold}" aria-label="Slabs that are gold"></progress>`,
      })}
      <div class="slab-said with-script" aria-live="polite">
        <p class="slab-name" data-slab-name>Pick a slab</p>
        <p class="soft" data-slab-words>Press any of them to see how yours would look.</p>
      </div>
      ${content.to('double') && html`<p><a class="more more-gold" href="${content.to('double')}">Double your slab with Gift Aid or employer matching</a></p>`}
      <p class="soft small">This is an illustration. How the terrace is laid, and how many slabs it has, will be settled before any are sold.</p>
    </div>
    <div class="paving" data-slabs>
      <p class="paving-side" id="nearest">Nearest the pavilion</p>
      ${[...rows].map(([row, list]) => html`<div class="paving-row" role="group" aria-label="Row ${row}">
        <p class="paving-row-name" aria-hidden="true">Row ${row}</p>
        <div class="paving-slabs">${list.map(slab)}
        </div>
      </div>
      `)}<p class="paving-side">Nearest the boundary</p>
    </div>
  </div>
</section>`
}

// The kinds of slab there are to be, once the PSA has agreed what each
// will cost.
const kinds = ({ content }) => content.levels.length > 0 && html`<section class="band band-white" aria-labelledby="levels">
  <div class="wrap halves halves-roomy">
    ${bandHead('levels', { over: 'Kinds of slab', title: 'Choose your mark', words: html`<p>What each slab will cost, and how whoever buys it is thanked.</p>` })}
    <ul class="prices">${content.levels.map(l => html`
      <li class="price"><span class="price-name">${l.name}${l.recognition && html` <span class="place">${l.recognition}</span>`}</span> <span class="price-sum">${pounds(l.price)}</span></li>`)}
    </ul>
  </div>
</section>`

function mark({ content }) {
  const roll = content.slabs.filter(s => s.gold && s.name)
  return html`<section class="band band-cream" aria-labelledby="mark">
  <div class="wrap halves halves-roomy">
    ${bandHead('mark', { over: 'Roll of honour', title: 'A permanent mark', words: html`<p>Slabs are for families, players, Houses, teams, Old Wymondhamians and businesses. Everyone who buys one will be named here, and the PSA plans a plaque at the pavilion.</p>` })}
    ${roll.length > 0 && html`<ul class="roll">${roll.map(s => html`<li>${s.name}</li>`)}</ul>`}
  </div>
</section>`
}

export function renderPavilion(view) {
  return document({
    view,
    title: titled('Pave the Pavilion'),
    description: 'The PSA\'s first named campaign: a slab outside the cricket pavilion at Wymondham College, turned gold for everyone who buys one.',
    over: true,
    body: html`${duskTop(view, {
      shows: ['terrace', 'the cricket pavilion in the last of the light, with a terrace of bare stone slabs in front of it.'],
      over: 'First named campaign',
      title: 'Pave the Pavilion',
      narrow: true,
      tall: true,
      first: 'Buy a slab. Leave your mark.',
      more: html`<p class="soft hero-text">The paving outside the cricket pavilion, divided into slabs. Every slab bought turns gold, here and on Instagram, until the whole terrace is complete. Leaving the shirt in a better place, one slab at a time.</p>`,
    })}
${terrace(view)}
${kinds(view)}
${mark(view)}
${formBand(view, {
      title: 'Be the first to hear',
      words: html`<p class="soft">Slabs are not on sale yet. Tell us that you are interested, and the PSA will write to you when they are.</p>`,
      without: html`<p class="soft">Slabs are not on sale yet. The PSA will say here when they are.</p>
      <p><a class="more more-gold" href="${COLLEGE_PSA_PAGE}">The PSA on the College website</a></p>`,
    })}`,
  })
}
