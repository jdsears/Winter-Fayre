// Who may sign in: the list, someone's own form, and taking them off it.

import { html } from '../../html.js'
import { momentOf } from '../../days.js'
import { screen, tokenIn, doneBox, saidBox, way, ways } from './frame.js'
import { entryForm } from './lists.js'
import { initials } from './menu.js'
import { plus } from './icons.js'

const back = ['/admin/people', 'People']

export const renderPeople = (view, { people, done, entry }) => screen(view, {
  title: 'People',
  back: ['/admin', 'Home'],
  about: html`<p>Who may sign in. An editor has news, events, photographs, quotes, awards and the committee. An owner has everything.</p>`,
  does: html`<a class="btn btn-purple" href="/admin/people/new">${plus}Invite someone</a>`,
  body: html`${doneBox(!entry && done)}
${ways(people.map(p => way({ to: `/admin/people/${p.id}`, name: p.id === view.who.id ? `${p.name} (you)` : p.name, words: `${p.email}. ${p.signedInAt ? `Last signed in ${momentOf(p.signedInAt, view.now)}` : 'Has not signed in yet'}`, state: p.role === 'owner' ? 'Owner' : 'Editor', id: `e${p.id}`, done: p.id === entry && done, shows: initials(p.name) })))}`,
})

export const renderPerson = (view, { person = null, fields, form, said = null }) => screen(view, {
  title: person ? person.name : 'Invite someone',
  back,
  about: person && html`<p>${person.email}</p>`,
  saves: true,
  body: entryForm(view, {
    action: `/admin/people/${person ? person.id : 'new'}`, fields, form, said, looks: false, save: person ? 'Save' : 'Add them and send a link',
    more: person && html`<p class="form-gone"><a class="more more-wrong" href="/admin/people/${person.id}/remove">Take ${person.id === view.who.id ? 'yourself' : 'them'} off the list</a></p>`,
  }),
})

export const renderRemove = (view, { person, said = null }) => screen(view, {
  title: `Take ${person.id === view.who.id ? 'yourself' : person.name} off the list?`,
  back: [`/admin/people/${person.id}`, 'Go back'],
  body: html`<form class="form desk-form" method="post" action="/admin/people/${person.id}/remove#said">
    ${tokenIn(view)}
    ${saidBox(said)}
    <div class="form-card">
      <p>${person.id === view.who.id ? 'You' : 'They'} will be signed out at once and will not be able to sign in again. Everything already on the site stays as it is.</p>
      <div class="buttons desk-buttons">
        <button class="btn btn-wrong" type="submit">Take ${person.id === view.who.id ? 'me' : 'them'} off</button>
        <a class="btn btn-outline" href="/admin/people/${person.id}">Go back</a>
      </div>
    </div>
  </form>`,
})
