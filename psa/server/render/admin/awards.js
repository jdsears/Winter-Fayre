// A year of winners at once, the order of the trophies, and the file.

import { html } from '../../html.js'
import { listed } from '../../figures.js'
import { MOST_LETTERS } from '../../admin/awards.js'
import { ASK_AGAIN } from '../../admin/names.js'
import { backTo, on, screen, tokenIn, doneBox, saidBox, saveBar } from './frame.js'
import { arrowUp, arrowDown } from './icons.js'
import { sure } from './boxes.js'

const back = (view) => [on(view, '/admin/awards'), 'Award winners']
const nameOf = (t) => [t.category, t.detail].filter(Boolean).join(', ') || t.award

export function renderYear(view, { year, years, list, form, done }) {
  const { errors, whole = [], said } = form
  return screen(view, {
    title: `Winners in ${year}`,
    back: backTo(view, back(view)),
    about: html`<p>Every trophy there is, with a box for who won it. Leave a box empty if it was not given. A pupil is shown by their first name and initial only.</p>`,
    saves: list.length > 0,
    body: html`<p class="buttons years">${[...new Set([...years, year, year - 1, year + 1])].filter(y => y <= Math.max(year, ...years) + 1).sort((a, b) => b - a).slice(0, 6).map(y => html`<a class="btn btn-outline btn-small" href="${on(view, `/admin/awards/year/${y}`)}"${y === year && html` aria-current="page"`}>${y}</a>`)}</p>
${list.length ? html`<form class="form desk-form" method="post" action="/admin/awards/year/${year}#said" data-keep>
    ${tokenIn(view)}
    ${doneBox(done)}${saidBox(said)}
    <div class="form-card">${[...Map.groupBy(list, t => t.award)].map(([award, trophies]) => html`<div class="fund"><fieldset>
      <legend class="fund-name">${award}</legend>
      <div class="fund-in">${trophies.map((t) => { const wrong = errors[t.key] || (whole.includes(t.key) && ASK_AGAIN); return html`<div class="field">
        <input type="hidden" name="key-${t.box}" value="${t.key}"><input type="hidden" name="was-${t.box}" value="${t.was ?? t.winner}">
        <label for="winner-${t.box}">${nameOf(t)}${t.hidden && html` <span class="field-note">(hidden from the site)</span>`}</label>
        ${wrong && html`<p class="field-wrong" id="wrong-${t.box}">${wrong}</p>`}
        <input id="winner-${t.box}" name="winner-${t.box}" value="${t.winner}" maxlength="${MOST_LETTERS}"${wrong && html` aria-invalid="true" aria-describedby="wrong-${t.box}"`}>
      </div>
      ` })}</div>
    </fieldset></div>
    `)}${whole.length > 0 && sure('They are right as they are. Save them.')}</div>
    ${saveBar(html`<button class="btn btn-purple" type="submit">Save the winners</button>`)}
  </form>
  <p>For an award that is not here, <a href="${on(view, '/admin/awards/new')}">add its first winner</a>.</p>` : html`<p class="desk-empty">There are no awards yet. <a href="${on(view, '/admin/awards/new')}">Add a winner</a>, or <a href="${on(view, '/admin/awards/import')}">load them from a file</a>.</p>`}`,
  })
}

// Up and down for one thing: what it is called, and what says which it is.
const moves = (view, { name, field, value, first, last }) => html`<form class="moves" method="post" action="/admin/awards/move">${tokenIn(view)}<input type="hidden" name="${field}" value="${value}">
        <button class="move" name="do" value="up"${first && html` disabled`}>${arrowUp}<span class="unseen">Move ${name} up</span></button>
        <button class="move" name="do" value="down"${last && html` disabled`}>${arrowDown}<span class="unseen">Move ${name} down</span></button>
      </form>`

export function renderTrophies(view, { groups }) {
  let n = 0
  return screen(view, {
    title: 'Change the order',
    tab: 'The order of the awards',
    back: back(view),
    about: html`<p>Each press moves one place, for every year, and is on the site at once.</p>`,
    body: html`${groups.map(([award, trophies], g) => { const at = n; return html`<section class="desk-list" aria-label="${award}">
  <div class="desk-moves" id="a${at}" tabindex="-1"><h2 class="desk-under">${award}</h2>
      ${groups.length > 1 && moves(view, { name: award, field: 'award', value: award, first: g === 0, last: g === groups.length - 1 })}</div>
  <ol class="entries">${trophies.map((t, i) => html`
    <li class="entry entry-moves" id="t${n++}" tabindex="-1">
      <span class="entry-words"><span class="entry-name">${nameOf(t)}</span></span>
      ${trophies.length > 1 && moves(view, { name: nameOf(t), field: 'key', value: t.key, first: i === 0, last: i === trophies.length - 1 })}
    </li>`)}
  </ol>
</section>
` })}`,
  })
}

export const renderImport = (view, { wrong = [] } = {}) => screen(view, {
  title: 'Load winners from a file',
  back: back(view),
  body: html`<form class="form desk-form" method="post" action="/admin/awards/import#said" enctype="multipart/form-data">
    ${tokenIn(view)}
    ${wrong.length > 0 && saidBox(html`Nothing has been added. ${wrong.length === 1 ? wrong[0] : html`${wrong.slice(0, 8).map(w => html`<span class="said-line">${w}</span>`)}${wrong.length > 8 && html`<span class="said-line">And ${wrong.length - 8} more.</span>`}`}`)}
    <div class="form-card">
      <label class="field"><span>The file</span><input type="file" name="file" accept=".csv,text/csv" required></label>
      <p class="muted small">A table saved as CSV. Its first line names its columns: year, award, category, detail, winner. You will be shown what is in it before anything is added.</p>
      <div class="buttons desk-buttons"><button class="btn btn-purple" type="submit">See what is in it</button></div>
    </div>
  </form>`,
})

export function renderFound(view, { winners, text, weighed, said = null }) {
  const { added, changed, same, whole, years } = weighed
  const nothing = !added && !changed
  const say = (n, words) => n > 0 && html`<li><strong>${n.toLocaleString('en-GB')}</strong> ${words}</li>`
  return screen(view, {
    title: 'What is in the file',
    back: [on(view, '/admin/awards/import'), 'Choose another file'],
    body: html`${saidBox(said)}<p>Winners for ${listed(years.map(String))}.</p>
<ul class="dots">${say(added, 'to add')}${say(changed, 'on the site already with another winner, which will take the one from the file')}${say(same, 'on the site already and the same')}</ul>
${whole.length > 0 && html`<div class="form-said" role="status"><p>${whole.length === 1 ? 'One of these looks like a whole surname.' : 'Some of these look like whole surnames.'} Pupils are shown by their first name and initial only. Unless that is right as it is, please change it in the file and choose the file again.</p>
<ul class="dots">${whole.map(w => html`<li>${w}</li>`)}</ul></div>`}
${nothing ? html`<p><a class="btn btn-purple" href="${on(view, '/admin/awards')}">There is nothing to add</a></p>` : html`<form method="post" action="/admin/awards/import/add#said">${tokenIn(view)}<input type="hidden" name="text" value="${text}">
  ${whole.length > 0 && sure('That is right as it is')}
  <p class="buttons desk-buttons"><button class="btn btn-purple" type="submit">Add them to the site</button> <a class="btn btn-outline" href="${on(view, '/admin/awards')}">Leave it</a></p>
</form>`}
${years.toReversed().map(year => html`<details class="found"><summary>${year}</summary>
  <table class="found-table"><thead><tr><th scope="col">Award</th><th scope="col">Winner</th></tr></thead><tbody>${winners.filter(w => w.year === year).map(w => html`
    <tr><td>${[w.award, w.category, w.detail].filter(Boolean).join(', ')}</td><td>${w.winner}</td></tr>`)}
  </tbody></table>
</details>
`)}`,
  })
}
