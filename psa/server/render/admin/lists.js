// The screens of any list (../../admin/lists.js): the list, putting it in
// order, an entry's form, and deleting one.

import { html } from '../../html.js'
import { pageByKey } from '../../pages.js'
import { backTo, on, screen, tokenIn, doneBox, saidBox, saveBar, way, ways } from './frame.js'
import { box, sure } from './boxes.js'
import { markOf, smallShot } from './marks.js'
import { writingFor } from './writing.js'
import { arrowUp, arrowDown, lens, plus } from './icons.js'

const short = (text, most = 110) => { const one = String(text || '').replace(/\s+/g, ' '); return one.length > most ? `${one.slice(0, most).replace(/\s\S*$/, '')}...` : one }
export const aOr = (words) => (/^[aeiou]/i.test(words) ? `an ${words}` : `a ${words}`)

// A box to find something in a long list with. The script brings it out
// (client/desk.js), since it is the script that looks.
const MANY = 8
export const find = (many) => many > MANY && html`<label class="find" hidden data-find>${lens}<span class="unseen">Find one of these</span><input type="search" placeholder="Find one of these" autocomplete="off" spellcheck="false" enterkeyhint="search"></label>
<p class="desk-empty" role="status" hidden data-found>There is nothing with those words in it.</p>`

// parts    the list in its parts: [{ name, rows }], or one with no name
// photos   every photograph, by its number, if one can be beside an entry
// why      says why one of them is not on the site, if it is not
// closed   the page they are all on, if that is hidden
export function renderList(view, { key, list, parts, photos, why, closed, said, entry }) {
  const many = parts.reduce((n, p) => n + p.rows.length, 0)
  const page = pageByKey(list.see || list.page)
  const inOrder = !list.order && many > 1
  return screen(view, {
    title: list.name,
    back: backTo(view, ['/admin', 'Home']),
    about: html`<p>${list.about}</p>`,
    does: html`<a class="btn btn-purple" href="${on(view, `/admin/${key}/new`)}">${plus}Add ${aOr(list.one)}</a>${(list.more || []).map(m => html`<a class="btn btn-outline" href="${on(view, m.to)}">${m.words}</a>`)}`,
    body: html`${doneBox(!entry && said)}
${closed && html`<p class="desk-note">The page ${closed.label} is hidden, and so is everything here.</p>`}
${find(many)}
${parts.map(({ name, rows }) => rows.length > 0 && html`<section class="desk-list"${name && html` aria-label="${name}"`}>
  ${name && html`<h2 class="desk-under">${name}</h2>`}
  ${ways(rows.map(r => way({ to: on(view, `/admin/${key}/${r.id}`), name: list.title(r), words: short(list.note(r)), state: why(r) || (closed && 'Its page is hidden'), isOn: true, id: `e${r.id}`, done: r.id === entry && said, shows: markOf(view, key, r, photos) })))}
</section>
`)}
${many === 0 && html`<p class="desk-empty">There is nothing here yet.</p>`}
<p class="desk-after">${inOrder && html`<a class="more" href="${on(view, `/admin/${key}/order`)}">Change the order</a>`}${page && !view.from && html`<a class="more" href="/admin/site/${page.key}">See it on the page</a>`}</p>`,
  })
}

// Up and down buttons for each, in the parts it is in.
//   parts   [{ name, rows: [{ id, name, words }] }]
export const renderOrder = (view, { key, title, parts }) => screen(view, {
  title: 'Change the order',
  tab: `The order of ${title}`,
  back: [on(view, `/admin/${key}`), title],
  about: html`<p>Each press moves one place, and is on the site at once.</p>`,
  body: parts.map(({ name, rows }) => rows.length > 0 && html`<section class="desk-list"${name && html` aria-label="${name}"`}>
  ${name && html`<h2 class="desk-under">${name}</h2>`}
  <ol class="entries">${rows.map((r, i) => html`
    <li class="entry entry-moves" id="e${r.id}" tabindex="-1">
      <span class="entry-words"><span class="entry-name">${r.name}</span>${r.words && html` <span class="entry-note">${short(r.words, 80)}</span>`}</span>
      <form class="moves" method="post" action="/admin/${key}/move">${tokenIn(view)}<input type="hidden" name="id" value="${r.id}">
        <button class="move" name="do" value="up"${i === 0 && html` disabled`}>${arrowUp}<span class="unseen">Move ${r.name} up</span></button>
        <button class="move" name="do" value="down"${i === rows.length - 1 && html` disabled`}>${arrowDown}<span class="unseen">Move ${r.name} down</span></button>
      </form>
    </li>`)}
  </ol>
</section>
`),
})

// The form of an entry, new or not. What says when and whether it shows,
// the way to save it, and whatever else goes with it, stand beside the
// rest where the screen is wide enough.
//   action   where it is sent
//   form     as it stands (boxes.js), with seen, what it was drawn from
//   looks    whether there is a page to look at it on
//   at       the part of that page it is in
//   more     what else goes with it
//   stands   how it stands now: what keeps it off the site, or '' if it is
//            on it, or null for one that is new
export function entryForm(view, { action, fields, form, said, looks = true, at = null, save = 'Save', more = null, stands = null }) {
  const twice = Object.keys(form.cautions || {}).length > 0
  const [main, beside] = [fields.filter(f => !f.beside), fields.filter(f => f.beside)]
  const again = twice && sure('It is right as it is. Save it.')
  return html`<form class="form desk-form${beside.length > 0 && ' desk-form-two'}" method="post" action="${action}#said" data-keep>
    ${tokenIn(view)}<input type="hidden" name="seen" value="${form.seen}">
    ${saidBox(said || (Object.keys(form.errors).length ? 'This has not been saved yet. Please look at what is marked below.' : twice ? 'This has not been saved yet. Please look again at what is marked below.' : null))}
    <div class="form-parts">
    <div class="form-card">${main.map(f => box(f, form))}${!beside.length && again}</div>
    ${(beside.length > 0 || more) && html`<div class="form-beside">
    ${beside.length > 0 && html`<div class="form-card">${beside.map(f => box(f, form))}${again}</div>`}
    ${more}
    </div>`}
    </div>
    ${saveBar(html`<button class="btn btn-purple" type="submit" name="do" value="save">${save}</button>${looks && html`<button class="btn btn-outline" type="submit" name="do" value="look" formaction="${action}/look${at && `#${at}`}">See how it looks first</button>`}`, stands)}
  </form>`
}

// The photograph beside an entry, and the way to change it.
const photoOf = (view, { at, photo, one }) => html`<section class="form-card form-photo" aria-labelledby="photo">
      <h2 class="form-title" id="photo">Its photograph</h2>
      ${photo ? html`<a class="shot shot-change" href="${on(view, at)}">${smallShot(photo, 'shot-top')}<span class="shot-words"><strong>Change it, or take it off</strong></span></a>` : view.photos ? html`<p>There is none beside this ${one}.</p>
      <p><a class="btn btn-outline btn-small" href="${on(view, at)}">${plus}Add one</a></p>` : html`<p>Photographs can be added once an owner has set up the storage for them in Railway.</p>`}
    </section>`

//   photo   the one beside it, if it has one and can
export function renderEntry(view, { key, list, id, name, fields, form, photo = null, at = null, said = null, stands = null }) {
  return screen(view, {
    title: id ? name : `Add ${aOr(list.one)}`,
    back: backTo(view, [`/admin/${key}`, list.name]),
    saves: true,
    body: html`${entryForm(view, {
      action: `/admin/${key}/${id || 'new'}`, fields, form, said, at, stands,
      more: id && html`${list.photo && photoOf(view, { at: `/admin/${key}/${id}/photo`, photo, one: list.one })}
    <p class="form-gone"><a class="more more-wrong" href="${on(view, `/admin/${key}/${id}/delete`)}">Delete this ${list.one}</a></p>`,
    })}
${writingFor(view, fields)}`,
  })
}

// Deleting asks first, and offers the gentler thing.
export const renderDelete = (view, { key, list, id, name, said = null }) => screen(view, {
  title: `Delete this ${list.one}?`,
  back: [on(view, `/admin/${key}/${id}`), 'Go back'],
  body: html`<form class="form desk-form" method="post" action="/admin/${key}/${id}/delete#said">
    ${tokenIn(view)}
    ${saidBox(said)}
    <div class="form-card">
      <p class="desk-what">${name}</p>
      <p>It will be gone from the site and from here, and cannot be brought back.${list.fields.some(f => f.id === 'published') && ' If you may want it again, untick the box that shows it on the site instead.'}</p>
      <div class="buttons desk-buttons">
        <button class="btn btn-wrong" type="submit">Delete it</button>
        <a class="btn btn-outline" href="${on(view, `/admin/${key}/${id}`)}">Keep it</a>
      </div>
    </div>
  </form>`,
})
