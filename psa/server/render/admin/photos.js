// The screens of the photographs (../../admin/routes/photos.js): all of
// them, adding one, one by itself, its film, and which one stands beside
// something on a page.

import { html } from '../../html.js'
import { dayOf, fullDay } from '../../days.js'
import { FILM_PLACE } from '../../places.js'
import { picture } from '../pictures.js'
import { backTo, on, screen, tokenIn, doneBox, saidBox, saveBar, way, ways } from './frame.js'
import { box, sure } from './boxes.js'
import { smallShot, smallDrawing } from './marks.js'
import { plus } from './icons.js'

const LIBRARY = ['/admin/photos', 'Photographs']
const RULE = "Everyone shown must be covered by the College's photo consent."
const short = (text, most = 70) => (text.length > most ? `${text.slice(0, most).replace(/\s\S*$/, '')}...` : text)

// One as large as the screen has room for: all of it, or cut to the shape
// it is to be shown in.
const CUTS = { whole: 'shot-whole', wide: 'shot-cut', square: 'shot-cut photo-square', broad: 'shot-cut photo-broad' }
const large = (view, photo, shape = 'whole') => picture(view, photo, { cls: CUTS[shape], sizes: '(min-width: 900px) 760px, 100vw', now: true })

// Several, each a way on to somewhere.
//   to      gives where
//   words   what is said under it, besides its number
//   says    and what is in it, if that does not say
const shots = (photos, { to, words, says = () => '' }) => html`<ul class="shots">${photos.map(p => html`
    <li><a class="shot" href="${to(p)}">${smallShot(p, 'shot-top', says(p))}<span class="shot-words"><strong>Number ${p.id}.</strong> ${words(p)}</span></a></li>`)}
  </ul>`

// What is wrong with a box that a file goes in, or that is to be ticked.
const wrongIn = (form, id) => form.errors[id] && html`<p class="field-wrong" id="wrong-${id}">${form.errors[id]}</p>`
const chooseFile = (form, { label, help, takes }) => html`<div class="field">
      <label for="box-file">${label}</label>
      <p class="field-help" id="help-file">${help}</p>
      ${wrongIn(form, 'file')}
      <input type="file" id="box-file" name="file" accept="${takes}" required aria-describedby="help-file${form.errors.file && ' wrong-file'}"${form.errors.file && html` aria-invalid="true"`}>
    </div>`
const agreedBox = (form, f) => html`<div class="field agreed">
      ${wrongIn(form, f.id)}
      ${box({ ...f, needed: true }, form)}
    </div>`
const notYet = (form, said) => saidBox(said || (Object.keys(form.errors).length ? 'This has not been added yet. Please look at what is marked below.' : null))

// The form a photograph is added with. Its script shows what was chosen,
// and says if it is too large before it is sent (client/desk.js).
const addForm = (view, { action, form, ask: [words, agreed], save = 'Add it' }) => html`<form class="form desk-form" method="post" action="${action}#said" enctype="multipart/form-data" data-keep data-send="15">
    ${tokenIn(view)}
    ${notYet(form, form.said)}
    <div class="form-card">${chooseFile(form, { label: 'The photograph', help: 'A JPEG, a PNG or a WebP, up to 15 MB. Where and when it was taken, and on what, are taken out of it.', takes: 'image/jpeg,image/png,image/webp' })}
    <canvas class="chosen" hidden data-chosen></canvas>
    ${box(words, form)}${agreedBox(form, agreed)}
    <div class="buttons desk-buttons"><button class="btn btn-purple" type="submit" data-sending="Sending it...">${save}</button></div></div>
  </form>`

// Every photograph, after the places on the pages.
//   places   where one can stand, and which is there (../../admin/photographs.js)
//   used     what each is beside
//   said     what has just been done, and put, the place it was done to
//   keeps    whether there is anywhere to keep them
export function renderLibrary(view, { photos, places, used, said, put, keeps }) {
  const of = new Map(photos.map(p => [p.id, p]))
  const beside = (p) => { const [first, ...rest] = used.get(p.id) || []; return first ? `${short(first.name)}${rest.length ? `, and ${rest.length} more` : ''}` : 'Not used yet' }
  return screen(view, {
    title: 'Photographs',
    back: ['/admin', 'Home'],
    about: html`<p>${RULE} If someone asks for one to be taken down, delete it here. It leaves the site at once.</p>`,
    does: keeps && html`<a class="btn btn-purple" href="/admin/photos/new">${plus}Add a photograph</a>`,
    body: html`${doneBox(said)}
${!keeps && html`<p class="desk-note">There is nowhere to keep photographs yet. They can be added once an owner has set up the storage for them in Railway.</p>`}
<section class="desk-part-of" aria-labelledby="places">
  <h2 class="desk-under" id="places">Places on the pages</h2>
  <ul class="entries">${places.map(s => way({ to: s.at, name: s.name, shows: (!s.photoId && s.own && smallDrawing(view, s.own.file)) || smallShot(of.get(s.photoId)), words: s.photoId ? null : s.without, state: s.photoId || s.own ? null : 'None yet', id: `p-${s.key}`, done: put?.key === s.key && put.words }))}
  </ul>
  <p class="muted small">A news story, a quote, someone on the committee and a project can each have one too. Open it to add one or change it.</p>
</section>
<section class="desk-part-of" aria-labelledby="all">
  <h2 class="desk-under" id="all">All of them</h2>
  ${photos.length ? html`<div data-every-photo>${shots(photos, { to: p => `/admin/photos/${p.id}`, words: beside, says: p => p.words })}</div>` : html`<p class="desk-empty">There are none yet.</p>`}
</section>`,
  })
}

export const renderUpload = (view, { form, ask, action, back }) => screen(view, {
  title: 'Add a photograph',
  back,
  about: html`<p>${RULE}</p>`,
  body: addForm(view, { action, form, ask }),
})

// Who said that everyone in it had agreed, and when.
const agreedBy = (who, when) => `${who} said on ${fullDay(dayOf(when))} that the College's photo consent covers everyone shown.`

// One by itself.
//   used    what it is beside, and places, where else it could go
export function renderPhoto(view, { photo, form, words, said, done, used, places }) {
  const free = places.filter(p => p.photoId !== photo.id)
  return screen(view, {
    title: `Photograph ${photo.id}`,
    back: LIBRARY,
    body: html`${doneBox(done)}
${large(view, photo)}
<p class="muted small">${agreedBy(photo.agreedBy, photo.agreedAt)}</p>
<section class="desk-part-of" aria-labelledby="where">
  <h2 class="desk-under" id="where">Where it is</h2>
  ${used.length ? ways(used.map(u => (u.to ? way({ to: u.to, name: u.name }) : html`
    <li class="entry entry-plain"><span class="entry-words"><span class="entry-name">${u.name}</span></span></li>`))) : html`<p class="desk-empty">Nowhere yet, so no visitor can see it.</p>`}
  ${free.length > 0 && html`<details class="earlier"${!used.length && html` open`}><summary>Put it on a page</summary>${ways(free.map(p => way({ to: `${p.at}?photo=${photo.id}`, name: p.name, state: p.photoId ? 'Has one now' : null })))}</details>`}
  <p class="muted small">For a news story, a quote, someone on the committee or a project, open it and choose this one there. It can go between two paragraphs of a news story too: open the story, and press Photograph over the box it is written in.</p>
</section>
<form class="form desk-form" method="post" action="/admin/photos/${photo.id}#said" data-keep>
    ${tokenIn(view)}<input type="hidden" name="seen" value="${form.seen}">
    ${saidBox(said || (Object.keys(form.errors).length ? 'This has not been saved yet. Please look at what is marked below.' : form.cautions?.words ? 'This has not been saved yet. Please look again at what is marked below.' : null))}
    <div class="form-card">${box(words, form)}${form.cautions?.words && sure('It is right as it is. Save it.')}
    <div class="buttons desk-buttons"><button class="btn btn-purple" type="submit">Save</button></div></div>
  </form>
<section class="desk-part-of" aria-labelledby="film">
  <h2 class="desk-under" id="film">Its film</h2>
  ${photo.film ? html`<p>It has a film of ${Math.max(1, Math.round(photo.seconds))} seconds. ${agreedBy(photo.filmAgreedBy, photo.filmAgreedAt)}</p>
  <video class="shot-film" controls muted playsinline preload="none" poster="/media/${photo.name}-${photo.widths[0]}.webp" width="${photo.width}" height="${photo.height}" aria-label="The film of photograph ${photo.id}"><source src="/media/${photo.film}.mp4" type="video/mp4"></video>
  <form method="post" action="/admin/photos/${photo.id}/film/off">${tokenIn(view)}<p class="buttons">${view.photos && html`<a class="btn btn-outline btn-small" href="/admin/photos/${photo.id}/film">Choose another</a> `}<button class="btn btn-outline btn-small" type="submit">Delete the film</button></p></form>` : html`<p>A film of up to 30 seconds can play in its place: ${FILM_PLACE}. This photograph is what is there before it plays.</p>
  ${view.photos && html`<p><a class="more" href="/admin/photos/${photo.id}/film">Add a film to it</a></p>`}`}
</section>
<p><a class="more more-wrong" href="/admin/photos/${photo.id}/delete">Delete this photograph</a></p>`,
  })
}

export const renderFilm = (view, { photo, form, agreed }) => screen(view, {
  title: 'Add a film',
  back: [`/admin/photos/${photo.id}`, `Photograph ${photo.id}`],
  about: html`<p>It plays by itself, over and over, with no sound. Photograph ${photo.id} is what is there before it plays, and for anyone who would rather have things keep still.</p>`,
  body: html`<form class="form desk-form" method="post" action="/admin/photos/${photo.id}/film#said" enctype="multipart/form-data" data-keep data-send="60">
    ${tokenIn(view)}
    ${notYet(form, form.said)}
    <div class="form-card">${chooseFile(form, { label: 'The film', help: 'An MP4, or one straight from a phone: up to 30 seconds, and 60 MB. Its sound is taken off, and so are where and when it was filmed.', takes: 'video/mp4,video/quicktime' })}
    ${agreedBox(form, agreed)}
    <div class="buttons desk-buttons"><button class="btn btn-purple" type="submit" data-sending="Sending it...">Add it</button></div></div>
  </form>`,
})

export const renderDeletePhoto = (view, { photo, used }) => screen(view, {
  title: 'Delete this photograph?',
  back: [`/admin/photos/${photo.id}`, 'Go back'],
  body: html`<form class="form desk-form" method="post" action="/admin/photos/${photo.id}/delete">
    ${tokenIn(view)}
    <div class="form-card">
    ${smallShot(photo, 'shot-one')}
    <p class="desk-what">${photo.words}</p>
    ${used.length > 0 && html`<p>It is used in ${used.length === 1 ? 'one place' : `${used.length} places`}.</p>
    <ul class="dots">${used.map(u => html`<li>${u.name}</li>`)}</ul>`}
    <p>It will leave the site at once, and every copy of it${photo.film ? ', with its film,' : ''} will be deleted from the storage. It cannot be brought back.</p>
    <div class="buttons desk-buttons">
      <button class="btn btn-wrong" type="submit">Delete it</button>
      <a class="btn btn-outline" href="/admin/photos/${photo.id}">Keep it</a>
    </div>
    </div>
  </form>`,
})

// The photograph for something: the one that is there, a new one, or one
// that is here already.
//   spot   what it is for (../../admin/photographs.js)
//   cuts   whether its place takes something off the edges of one
//   keeps  whether there is anywhere to keep them
export function renderChoose(view, { spot, photos, form, ask, keeps, cuts }) {
  const there = photos.find(p => p.id === spot.photoId)
  const others = photos.filter(p => p !== there)
  return screen(view, {
    title: there ? 'Its photograph' : 'Add a photograph',
    tab: `A photograph: ${spot.name}`,
    back: backTo(view, spot.back),
    about: html`<p><strong>${spot.name}</strong></p><p>${spot.help}</p>`,
    body: html`${there && html`<section class="desk-part-of" aria-labelledby="there">
  <h2 class="desk-under" id="there">There now</h2>
  ${large(view, there, spot.shape)}
  <form method="post" action="${spot.at}/off">${tokenIn(view)}<p class="buttons"><a class="btn btn-outline btn-small" href="/admin/photos/${there.id}">Photograph ${there.id}</a> ${cuts(there) && html`<a class="btn btn-outline btn-small" href="${on(view, `${spot.at}?photo=${there.id}`)}">Change how it is cut</a> `}<button class="btn btn-outline btn-small" type="submit">Take it off</button></p></form>
</section>`}
${!there && spot.own && html`<section class="desk-part-of" aria-labelledby="until">
  <h2 class="desk-under" id="until">There until then</h2>
  ${large(view, spot.own, spot.shape)}
</section>`}
${keeps ? html`<section class="desk-part-of" aria-labelledby="new">
  <h2 class="desk-under" id="new">${there ? 'A new one in its place' : 'A new one'}</h2>
  <p>${RULE} You can look at it on the page before anyone else does.</p>
  ${addForm(view, { action: `${spot.at}/new`, form, ask })}
</section>` : html`<p class="desk-note">There is nowhere to keep photographs yet. They can be added once an owner has set up the storage for them in Railway.</p>`}
${others.length > 0 && html`<section class="desk-part-of" aria-labelledby="here">
  <h2 class="desk-under" id="here">Or one that is here already</h2>
  ${shots(others, { to: p => on(view, `${spot.at}?photo=${p.id}`), words: p => short(p.words) })}
</section>`}`,
  })
}

// Whether to put this one there, cut as it would be.
//   asks     what there is to ask about that, if anything
//   naming   what there is to ask about its words, if they seem to have
//            somebody's whole name in them
export const renderPut = (view, { spot, photo, asks, naming, form, said }) => screen(view, {
  title: 'Put it on the site?',
  tab: `A photograph: ${spot.name}`,
  back: [on(view, spot.at), 'Choose another'],
  about: html`<p><strong>${spot.name}</strong></p>`,
  saves: true,
  body: html`<form class="form desk-form" method="post" action="${spot.at}#said" data-cut data-looks>
    ${tokenIn(view)}<input type="hidden" name="seen" value="${form.seen}"><input type="hidden" name="photo" value="${photo.id}">
    ${saidBox(said)}
    <div class="form-card">${large(view, { ...photo, focus: form.typed.focus || photo.focus }, spot.shape)}
    ${asks.map(f => box(f, form))}
    ${naming && html`<p class="desk-note">${naming} <a href="/admin/photos/${photo.id}">Change what it says</a>.</p>`}</div>
    ${saveBar(html`<button class="btn btn-purple" type="submit" name="do" value="save">Put it on the site</button><button class="btn btn-outline" type="submit" name="do" value="look" formaction="${spot.at}/look${spot.part && `#${spot.part}`}">See how it looks first</button>`)}
  </form>`,
})
