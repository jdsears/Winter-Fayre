// The bar at the foot of the site's own pages, for someone signed in: how
// a change would look before it is saved, the page while it is being
// edited, and the way to edit whichever one they are on.

import { html } from '../../html.js'
import { tokenIn } from './frame.js'
import { panel } from './panel.js'

export const lookingBar = (view, { action, fields, seen, quiet }) => html`<div class="bar-foot" role="region" aria-label="Not saved yet">
  <form class="bar-in" method="post" action="${action}#said">
    ${tokenIn(view)}<input type="hidden" name="seen" value="${seen}">${fields}
    <p class="bar-words"><strong>Not saved yet.</strong> ${quiet ? 'This is how it would look. It is set to stay hidden for now.' : 'This is how it will look.'}</p>
    <p class="bar-does"><button class="btn btn-gold" type="submit" name="do" value="save">Save it</button> <button class="btn btn-line" type="submit" name="do" value="edit">Change it</button></p>
  </form>
</div>`

const bar = ({ label, words, does, slim = false }) => html`<div class="bar-foot${slim && ' bar-slim'}" role="region" aria-label="${label}">
  <div class="bar-in">
    <p class="bar-words" role="status">${words}</p>
    <p class="bar-does">${does}</p>
  </div>
</div>`

// A page while it is being edited (../../admin/editing.js).
//   from    which it is (../../admin/from.js), and path, where visitors have it
//   shown   whether they do
//   many    how many pencils are on it
//   said    what has just been done, if anything
export function editBar(view, { from, path, shown, many, said }) {
  const what = many ? 'Press a pencil to change what it is beside.' : view.who.role === 'owner' ? 'Its words are fixed, so there is nothing here to change.' : 'There is nothing here for an editor to change.'
  return html`${bar({
    label: 'You are editing',
    // On a phone what needs no saying is left out, so that there is more of
    // the page to see.
    slim: Boolean(many && shown && !said),
    words: said ? html`<strong id="said" tabindex="-1">${said}</strong>` : html`<strong>You are editing ${from.story || from.page === 'home' ? from.name.toLowerCase() : from.name}.</strong> ${what}${!shown && ' Visitors cannot see this page: it is hidden.'}`,
    does: html`<a class="btn btn-gold" href="${path}">Done</a> <a class="btn btn-line" href="/admin/site">All pages</a>`,
  })}${many > 0 && html`
${panel}`}`
}

// And a page as visitors have it, or would if it were not hidden.
//   to   where it is edited, if there is anything on it that can be
export const knownBar = ({ to, hidden }) => bar({
  label: 'You are signed in',
  words: hidden ? html`<strong>This page is hidden.</strong> You can see it because you are signed in.` : 'You are signed in. Visitors do not have this bar.',
  does: html`${to && html`<a class="btn btn-gold" href="${to}">Edit this page</a> `}<a class="btn btn-line" href="/admin">Admin</a>`,
  slim: !hidden,
})
