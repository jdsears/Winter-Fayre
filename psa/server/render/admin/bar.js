// The bar at the foot of the site's own pages: how a change would look
// before it is saved, or a word to someone signed in that the page they
// are on is hidden from everyone else.

import { html } from '../../html.js'

export const lookingBar = (view, { action, fields, seen, quiet }) => html`<div class="bar-foot" role="region" aria-label="Not saved yet">
  <form class="bar-in" method="post" action="${action}#said">
    <input type="hidden" name="token" value="${view.token}"><input type="hidden" name="seen" value="${seen}">${fields}
    <p class="bar-words"><strong>Not saved yet.</strong> ${quiet ? 'This is how it would look. It is set to stay hidden for now.' : 'This is how it will look.'}</p>
    <p class="bar-does"><button class="btn btn-gold" type="submit" name="do" value="save">Save it</button> <button class="btn btn-line" type="submit" name="do" value="edit">Change it</button></p>
  </form>
</div>`

export const hiddenBar = html`<div class="bar-foot" role="region" aria-label="This page is hidden">
  <div class="bar-in">
    <p class="bar-words"><strong>This page is hidden.</strong> You can see it because you are signed in.</p>
    <p class="bar-does"><a class="btn btn-line" href="/admin/pages">Pages</a></p>
  </div>
</div>`
