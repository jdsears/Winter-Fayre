// The passages that are in no list: all of them by their page, and one.

import { html } from '../../html.js'
import { pageByKey } from '../../pages.js'
import { screen, tokenIn, saidBox, way, ways } from './frame.js'
import { box } from './boxes.js'
import { tick } from '../form.js'

const short = (text) => { const one = text.replace(/\s+/g, ' '); return one.length > 90 ? `${one.slice(0, 90).replace(/\s\S*$/, '')}...` : one }

export const renderWords = (view, { passages, done, entry }) => screen(view, {
  title: 'Words and key figures',
  back: ['/admin', 'Admin'],
  first: html`<p class="soft desk-about">The passages and numbers that are not in a list. Everything else is worked out from the lists, or is part of the page.</p>`,
  body: [...Map.groupBy(passages, p => p.page)].map(([page, list]) => html`<section class="desk-list" aria-label="${pageByKey(page).label}">
  <h2 class="desk-under">${pageByKey(page).label}</h2>
  ${ways(list.map(p => way({ to: `/admin/words/${p.key}`, name: p.label, words: short(p.value) || 'Nothing yet, so nothing is shown', id: `e-${p.key.replaceAll('.', '-')}`, done: entry === p.key && done })))}
</section>
`),
})

export const renderPassage = (view, { key, text, field, form }) => screen(view, {
  title: text.label,
  back: ['/admin/words', 'Words and key figures'],
  body: html`<form class="form desk-form" method="post" action="/admin/words/${key}#said" data-keep>
    ${tokenIn(view)}<input type="hidden" name="seen" value="${form.seen}">
    ${saidBox(form.said || (form.errors.words && 'This has not been saved yet. Please look at what is marked below.'))}
    ${text.agreed && html`<p class="muted">${text.agreed.why}</p>`}
    ${box(field, form)}
    ${text.agreed && html`<div class="sure">${tick(text.agreed.tick, html`name="agreed" value="yes"`, false)}</div>`}
    <div class="buttons desk-buttons">
      <button class="btn btn-purple" type="submit" name="do" value="save">Save</button>
      <button class="btn btn-outline" type="submit" name="do" value="look" formaction="/admin/words/${key}/look${text.at && `#${text.at}`}">See how it looks first</button>
    </div>
    ${form.changed && html`<p class="desk-back-to"><button class="btn-words" type="submit" name="do" value="back" formnovalidate>Put back the words it began with</button></p>`}
  </form>`,
})
