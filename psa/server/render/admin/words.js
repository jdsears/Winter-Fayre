// The words of the pages that are in no list: every part of every page,
// and one of them.

import { html } from '../../html.js'
import { pageByKey } from '../../pages.js'
import { backTo, screen, tokenIn, saidBox, saveBar, way, ways } from './frame.js'
import { box } from './boxes.js'
import { find } from './lists.js'
import { writingFor } from './writing.js'
import { tick } from '../form.js'

const short = (text) => { const one = text.replace(/\s+/g, ' '); return one.length > 90 ? `${one.slice(0, 90).replace(/\s\S*$/, '')}...` : one }

//   parts   each with its heading as it is now, or what there is in place
//           of one, and says, every word of it, for finding it by any
export const renderWords = (view, { parts, done, entry }) => screen(view, {
  title: 'Words and key figures',
  back: ['/admin', 'Home'],
  about: html`<p>Every heading and paragraph that is not in a list. It is easier to change them on the page itself: open it under <a href="/admin/site">Pages</a>, and press the pencil beside the words.</p>`,
  body: html`${find(parts.length)}
${[...Map.groupBy(parts, p => p.page)].map(([page, list]) => html`<section class="desk-list" aria-label="${pageByKey(page).label}">
  <h2 class="desk-under">${pageByKey(page).label}</h2>
  ${ways(list.map(p => way({ to: `/admin/words/${p.key}`, name: p.label, words: short(p.heading) || 'Nothing yet, so nothing is shown', says: p.says, id: `e-${p.key}`, done: entry === p.key && done })))}
</section>
`)}
<p class="desk-after muted">What is not here is fixed on purpose: the privacy page, how Gift Aid and tax work, the charity's name and number, that funds raised remain PSA funds, that a pupil is shown by first name and initial, and what each form asks.</p>`,
})

export const renderPart = (view, { key, part, fields, form }) => screen(view, {
  title: part.label,
  tab: `${pageByKey(part.page).label}: ${part.label}`,
  back: backTo(view, ['/admin/words', 'Words and key figures']),
  about: html`<p>On ${pageByKey(part.page).label === 'Home' ? 'the home page' : pageByKey(part.page).label}. ${part.about}</p>`,
  saves: true,
  body: html`<form class="form desk-form" method="post" action="/admin/words/${key}#said" data-keep>
    ${tokenIn(view)}<input type="hidden" name="seen" value="${form.seen}">
    ${saidBox(form.said || (Object.keys(form.errors).length > 0 && 'This has not been saved yet. Please look at what is marked below.'))}
    <div class="form-card">
    ${part.agreed && html`<p class="muted">${part.agreed.why}</p>`}
    ${fields.map(f => box(f, form))}
    ${part.agreed && html`<div class="sure">${tick(part.agreed.tick, html`name="agreed" value="yes"`, false)}</div>`}
    </div>
    ${saveBar(html`<button class="btn btn-purple" type="submit" name="do" value="save">Save</button><button class="btn btn-outline" type="submit" name="do" value="look" formaction="/admin/words/${key}/look${part.at && `#${part.at}`}">See how it looks first</button>`)}
    ${form.changed && html`<p class="form-gone"><button class="btn-words" type="submit" name="do" value="back" formnovalidate>Put back the words it began with</button></p>`}
  </form>
${writingFor(view, fields)}`,
})
