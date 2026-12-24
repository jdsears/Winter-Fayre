// The terrace as an owner sees it: gold where a slab is paid for, marked
// where it is someone's and not paid for yet. Each is a link to its form.

import { html } from '../../html.js'
import { backTo, on, screen, tokenIn, doneBox, saidBox, saveBar, way, ways } from './frame.js'
import { box } from './boxes.js'

const kept = (s) => !s.paid && Boolean(s.name || s.levelId)
const whose = (s) => [s.name || 'No name to show', s.level, s.paid ? 'paid for' : 'not paid for yet'].filter(Boolean).join(', ')

export const renderSlabs = (view, { slabs, fields, form, said, done }) => screen(view, {
  title: 'The terrace',
  back: backTo(view, ['/admin', 'Home']),
  about: html`<p>Press a slab to say whose it is. It turns gold on the site once you mark it as paid for, and not before.</p>`,
  does: html`<a class="btn btn-outline" href="${on(view, '/admin/levels')}">Kinds of slab</a>`,
  body: html`${doneBox(done)}
${slabs.length > 0 && html`<div class="paving paving-desk">
  <p class="paving-side">Nearest the pavilion</p>
  ${[...Map.groupBy(slabs, s => s.row)].map(([row, list]) => html`<div class="paving-row" role="group" aria-label="Row ${row}">
    <p class="paving-row-name" aria-hidden="true">Row ${row}</p>
    <div class="paving-slabs">${list.map(s => html`
      <a class="slab${s.paid && ' slab-gold'}${kept(s) && ' slab-kept'}" href="${on(view, `/admin/slabs/${s.row}/${s.column}`)}"><span class="unseen">Row ${s.row}, slab </span>${s.column}${(s.paid || kept(s)) && html`<span class="unseen">, ${whose(s)}</span>`}</a>`)}
    </div>
  </div>
  `)}<p class="paving-side">Nearest the boundary</p>
</div>`}
${slabs.some(s => s.paid || kept(s)) && html`<section class="desk-list" aria-labelledby="taken">
  <h2 class="desk-under" id="taken">Slabs that are someone's</h2>
  ${ways(slabs.filter(s => s.paid || kept(s)).map(s => way({ to: on(view, `/admin/slabs/${s.row}/${s.column}`), name: s.name || 'No name to show', words: [`Row ${s.row}, slab ${s.column}`, s.level].filter(Boolean).join(', '), state: s.paid ? null : 'Not paid for yet' })))}
</section>`}
<section class="desk-list" aria-labelledby="size">
  <h2 class="desk-under" id="size">How many slabs there are</h2>
  <form class="form desk-form" method="post" action="/admin/slabs#said">
    ${tokenIn(view)}
    ${saidBox(said)}
    <div class="form-card">${fields.map(f => box(f, form))}
      <div class="buttons desk-buttons"><button class="btn btn-outline" type="submit">Change how many there are</button></div>
    </div>
  </form>
</section>
${!view.from && html`<p class="desk-after"><a class="more" href="/admin/site/pavilion#edit-slabs">See it on the page</a></p>`}`,
})

export const renderSlab = (view, { slab, fields, form }) => screen(view, {
  title: `Row ${slab.row}, slab ${slab.column}`,
  back: [on(view, '/admin/slabs'), 'The terrace'],
  saves: true,
  body: html`<form class="form desk-form" method="post" action="/admin/slabs/${slab.row}/${slab.column}#said" data-keep>
    ${tokenIn(view)}<input type="hidden" name="seen" value="${form.seen}">
    ${saidBox(form.said || (Object.keys(form.errors).length ? 'This has not been saved yet. Please look at what is marked below.' : null))}
    <div class="form-card">${fields.map(f => box(f, form))}</div>
    ${saveBar(html`<button class="btn btn-purple" type="submit" name="do" value="save">Save</button><button class="btn btn-outline" type="submit" name="do" value="look" formaction="/admin/slabs/${slab.row}/${slab.column}/look#terrace">See how it looks first</button>`)}
  </form>`,
})
