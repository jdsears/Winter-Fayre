// The totals of what is being raised for now, a card to a fund.

import { html } from '../../html.js'
import { priceOf } from '../../figures.js'
import { backTo, screen, tokenIn, doneBox, saidBox, saveBar } from './frame.js'
import { box } from './boxes.js'

export const renderTotals = (view, { funds, form, today }) => screen(view, {
  title: 'Update a total',
  tab: 'Totals',
  back: backTo(view, ['/admin', 'Home']),
  saves: funds.length > 0,
  about: html`<p>What each fund has raised, and the day that was true. JustGiving gives one total for its whole page, so how it divides between the funds is yours to say.</p>`,
  body: funds.length ? html`<form class="form desk-form" method="post" action="/admin/totals#said" data-keep>
    ${tokenIn(view)}
    ${doneBox(form.done)}${saidBox(form.said)}
    <div class="form-card">${funds.map(p => html`<div class="fund"><fieldset>
      <legend class="fund-name">${p.name} <span class="fund-price">${priceOf(p)}</span></legend>
      <input type="hidden" name="seen-${p.id}" value="${p.seen}">
      <div class="fund-boxes" data-today="${today}">${p.fields.map(f => box(f, form))}</div>
    </fieldset></div>
    `)}
    <p class="muted small">A bar is shown on the site only for a fund with both. To stop showing one, empty its two boxes.</p></div>
    ${saveBar(html`<button class="btn btn-purple" type="submit" name="do" value="save">Save the totals</button><button class="btn btn-outline" type="submit" name="do" value="look" formaction="/admin/totals/look#funds">See how it looks first</button>`)}
  </form>` : html`<p class="desk-empty">Nothing is being raised for at the moment. <a href="/admin/projects">Projects and funds</a></p>`,
})
