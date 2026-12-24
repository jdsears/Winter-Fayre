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
import { writer } from '../words.js'
import { pounds } from '../figures.js'
import { COLLEGE_PSA_PAGE } from '../site.js'
import { formBand } from './form.js'
import { document, titled } from './layout.js'
import { duskTop, bandHead, beside } from './parts.js'
import { picture } from './pictures.js'

function terrace(view) {
  const { content, edit } = view
  const { slabs } = content
  if (!slabs.length) return ''
  const says = content.part('pavilion-terrace')
  const gold = slabs.filter(s => s.gold).length
  const rows = Map.groupBy(slabs, s => s.row)
  const slab = (s) => html`
          <button class="slab${s.gold && ' slab-gold'}" type="button" data-slab="Row ${s.row}, slab ${s.column}" data-row="${s.row}" data-column="${s.column}"${s.gold ? html` data-gold="${s.name}"` : html` aria-pressed="false"`} disabled><span class="unseen">Row ${s.row}, slab </span>${s.column}${s.gold && html`<span class="unseen">, gold${s.name && html`: ${s.name}`}</span>`}</button>`
  return html`<section class="band band-deep" data-terrace aria-labelledby="terrace">${edit?.row(edit.way('slabs', 'The slabs'), edit.words('pavilion-terrace'))}
  <div class="stage" data-stage aria-hidden="true"></div>
  <div class="wrap terrace">
    <div class="terrace-words">
      ${bandHead('terrace', {
        over: says('over'),
        title: gold ? `${gold} of ${slabs.length} slabs gold` : `${slabs.length} slabs, waiting for gold`,
        words: gold > 0 && html`<progress class="bar" max="${slabs.length}" value="${gold}" aria-label="Slabs that are gold"></progress>`,
      })}
      <div class="slab-said with-script" aria-live="polite">
        <p class="slab-name" data-slab-name>Pick a slab</p>
        <p class="soft" data-slab-words>Press any of them to see how yours would look.</p>
      </div>
      ${content.to('double') && html`<p><a class="more more-gold" href="${content.to('double')}">Double your slab with Gift Aid or employer matching</a></p>`}
      ${writer(view).paragraphs(says('note'), 'soft small')}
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
function kinds(view) {
  const { content, edit } = view
  if (!content.levels.length) return edit?.none('levels')
  const says = content.part('pavilion-levels')
  return html`<section class="band band-white" aria-labelledby="levels">${edit?.row(edit.words('pavilion-levels'), edit.add('levels'), edit.all('levels'))}
  <div class="wrap halves halves-roomy">
    ${bandHead('levels', { over: says('over'), title: says('title'), words: writer(view).paragraphs(says('words')) })}
    <ul class="prices">${content.levels.map(l => html`
      <li class="price">${edit?.entry('levels', l)}<span class="price-name">${l.name}${l.recognition && html` <span class="place">${l.recognition}</span>`}</span> <span class="price-sum">${pounds(l.price)}</span></li>`)}
    </ul>
  </div>
</section>`
}

function mark(view) {
  const { content, edit } = view
  const says = content.part('pavilion-mark')
  const roll = content.slabs.filter(s => s.gold && s.name)
  return html`<section class="band band-cream" aria-labelledby="mark">${edit?.row(edit.words('pavilion-mark'), edit.photo('pavilion-now'), edit.way('slabs', 'The slabs'))}
  <div class="wrap stack">
    ${beside(
      bandHead('mark', { over: says('over'), title: says('title'), words: writer(view).paragraphs(says('words')) }),
      picture(view, content.photoAt('pavilion-now'), { cls: 'beside-photo', sizes: '(min-width: 1000px) 560px, 100vw' }),
    )}
    ${roll.length > 0 && html`<ul class="roll">${roll.map(s => html`<li>${s.name}</li>`)}</ul>`}
  </div>
</section>`
}

export function renderPavilion(view) {
  const { content, edit } = view
  const { paragraphs } = writer(view)
  const says = content.part('pavilion-top')
  return document({
    view,
    title: titled('Pave the Pavilion'),
    description: 'The PSA\'s first named campaign: a slab outside the cricket pavilion at Wymondham College, turned gold for everyone who buys one.',
    over: true,
    body: html`${duskTop(view, {
      shows: ['terrace', 'the cricket pavilion in the last of the light, with a terrace of bare stone slabs in front of it.'],
      over: says('over'),
      title: 'Pave the Pavilion',
      pencils: edit?.row(edit.words('pavilion-top')),
      narrow: true,
      tall: true,
      first: says('first'),
      more: paragraphs(says('words'), 'soft hero-text'),
    })}
${terrace(view)}
${kinds(view)}
${mark(view)}
${formBand(view, {
      part: 'pavilion-form',
      words: paragraphs(content.text('pavilion-form.words'), 'soft'),
      without: html`<p class="soft">Slabs are not on sale yet. The PSA will say here when they are.</p>
      <p><a class="more more-gold" href="${COLLEGE_PSA_PAGE}">The PSA on the College website</a></p>`,
    })}`,
  })
}
