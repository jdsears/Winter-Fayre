// The screens of any list (../../admin/lists.js): the list, putting it in
// order, an entry's form, and deleting one.

import { html } from '../../html.js'
import { pageByKey } from '../../pages.js'
import { screen, tokenIn, doneBox, saidBox, way, ways } from './frame.js'
import { box, sure } from './boxes.js'
import { smallShot } from './photos.js'
import { arrowUp, arrowDown } from './icons.js'

const short = (text, most = 110) => { const one = String(text || '').replace(/\s+/g, ' '); return one.length > most ? `${one.slice(0, most).replace(/\s\S*$/, '')}...` : one }
const aOr = (words) => (/^[aeiou]/i.test(words) ? `an ${words}` : `a ${words}`)

// parts    the list in its parts: [{ name, rows }], or one with no name
// why      says why one of them is not on the site, if it is not
// closed   the page they are all on, if that is hidden
export function renderList(view, { key, list, parts, why, closed, said, entry }) {
  const many = parts.reduce((n, p) => n + p.rows.length, 0)
  const page = pageByKey(list.see || list.page)
  const inOrder = !list.order && many > 1
  return screen(view, {
    title: list.name,
    back: ['/admin', 'Admin'],
    first: html`<p class="soft desk-about">${list.about}</p>
    <p class="buttons"><a class="btn btn-gold" href="/admin/${key}/new">Add ${aOr(list.one)}</a>${(list.more || []).map(m => html`<a class="btn btn-line" href="${m.to}">${m.words}</a>`)}${page && html`<a class="btn btn-quiet" href="${page.path}">See the page</a>`}</p>`,
    body: html`${doneBox(!entry && said)}
${closed && html`<p class="desk-note">The page ${closed.label} is hidden, and so is everything here.</p>`}
${parts.map(({ name, rows }) => rows.length > 0 && html`<section class="desk-list"${name && html` aria-label="${name}"`}>
  ${name && html`<h2 class="desk-under">${name}</h2>`}
  ${ways(rows.map(r => way({ to: `/admin/${key}/${r.id}`, name: list.title(r), words: short(list.note(r)), state: why(r), id: `e${r.id}`, done: r.id === entry && said })))}
</section>
`)}
${many === 0 && html`<p class="desk-empty">There is nothing here yet.</p>`}
${inOrder && html`<p><a class="more" href="/admin/${key}/order">Change the order</a></p>`}`,
  })
}

// Up and down buttons for each, in the parts it is in.
//   parts   [{ name, rows: [{ id, name, words }] }]
export const renderOrder = (view, { key, title, parts }) => screen(view, {
  title: 'Change the order',
  tab: `The order of ${title}`,
  back: [`/admin/${key}`, title],
  body: html`<p>Each press moves one place, and is on the site at once.</p>
${parts.map(({ name, rows }) => rows.length > 0 && html`<section class="desk-list"${name && html` aria-label="${name}"`}>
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
`)}`,
})

// The form of an entry, new or not.
//   action   where it is sent
//   form     as it stands (boxes.js), with seen, what it was drawn from
//   looks    whether there is a page to look at it on
//   at       the part of that page it is in
export function entryForm(view, { action, fields, form, said, looks = true, at = null, save = 'Save' }) {
  const twice = Object.keys(form.cautions || {}).length > 0
  return html`<form class="form desk-form" method="post" action="${action}#said" data-keep>
    ${tokenIn(view)}<input type="hidden" name="seen" value="${form.seen}">
    ${saidBox(said || (Object.keys(form.errors).length ? 'This has not been saved yet. Please look at what is marked below.' : twice ? 'This has not been saved yet. Please look again at what is marked below.' : null))}
    ${fields.map(f => box(f, form))}${twice && sure('It is right as it is. Save it.')}
    <div class="buttons desk-buttons">
      <button class="btn btn-purple" type="submit" name="do" value="save">${save}</button>
      ${looks && html`<button class="btn btn-outline" type="submit" name="do" value="look" formaction="${action}/look${at && `#${at}`}">See how it looks first</button>`}
    </div>
  </form>`
}

// The photograph beside an entry, and the way to change it.
const photoOf = (view, { at, photo, one }) => html`<section class="desk-part-of" aria-labelledby="photo">
  <h2 class="desk-under" id="photo">Its photograph</h2>
  ${photo ? ways(way({ to: at, name: 'Change it, or take it off', words: photo.words, shows: smallShot(photo) })) : html`<p>${view.photos ? html`There is none beside this ${one}. <a href="${at}">Add one</a>.` : 'Photographs can be added once an owner has set up the storage for them in Railway.'}</p>`}
</section>`

//   photo   the one beside it, if it has one and can
export function renderEntry(view, { key, list, id, name, fields, form, photo = null, at = null, said = null }) {
  return screen(view, {
    title: id ? name : `Add ${aOr(list.one)}`,
    back: [`/admin/${key}`, list.name],
    body: html`${entryForm(view, { action: `/admin/${key}/${id || 'new'}`, fields, form, said, at })}
${id && list.photo && photoOf(view, { at: `/admin/${key}/${id}/photo`, photo, one: list.one })}
${id && html`<p><a class="more more-wrong" href="/admin/${key}/${id}/delete">Delete this ${list.one}</a></p>`}`,
  })
}

// Deleting asks first, and offers the gentler thing.
export const renderDelete = (view, { key, list, id, name, said = null }) => screen(view, {
  title: `Delete this ${list.one}?`,
  back: [`/admin/${key}/${id}`, 'Go back'],
  body: html`<form class="form desk-form" method="post" action="/admin/${key}/${id}/delete#said">
    ${tokenIn(view)}
    ${saidBox(said)}
    <p class="desk-what">${name}</p>
    <p>It will be gone from the site and from here, and cannot be brought back.${list.fields.some(f => f.id === 'published') && ' If you may want it again, untick the box that shows it on the site instead.'}</p>
    <div class="buttons desk-buttons">
      <button class="btn btn-wrong" type="submit">Delete it</button>
      <a class="btn btn-outline" href="/admin/${key}/${id}">Keep it</a>
    </div>
  </form>`,
})
