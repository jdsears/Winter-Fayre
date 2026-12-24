// The pages that are not in the menu: an address with nothing at it, the
// site being away for a moment, something the site could not read, and
// the lock before launch.

import { html } from '../html.js'
import { SITE } from '../site.js'
import { document, eyebrow, giveLink, titled } from './layout.js'
import { dusk } from './pictures.js'

export function renderNotFound(view) {
  return document({
    view,
    title: titled('Page not found'),
    body: html`<section class="band band-purple band-tall">
  <div class="wrap page-top">
    <div class="page-words">
      ${eyebrow('Page not found')}
      <h1>There is nothing at this address</h1>
      <p class="soft hero-text">The page may have moved, or the address may have a slip in it.</p>
      <p class="buttons"><a class="btn btn-gold" href="/">Go to the home page</a></p>
    </div>
  </div>
</section>`,
  })
}

// A page that stands by itself: a card, like an invitation, over the
// College fields in the evening. Nothing in it is asked of the database.
export const alone = (view, { title, heading, inside, desk = false }) => document({
  view,
  title,
  bare: true,
  desk,
  body: html`<section class="lock">
  ${dusk(view, 'fields', { cls: 'lock-picture', alt: 'An artist\'s impression of the College fields on a summer evening, with the cricket pavilion under its trees.' })}
  <div class="wrap">
    <div class="lock-in">
      <img class="lock-shield" src="${view.assets.brand.shield.src}" width="84" height="84" alt="">
      <h1 class="lock-title">${heading}</h1>
      ${inside}
    </div>
  </div>
</section>`,
})

// Shown when the database cannot be reached and there is no copy to show.
export const renderAway = (view) => alone(view, {
  title: titled('Back in a moment'),
  heading: 'Back in a moment',
  inside: html`<p class="muted">The site cannot fetch its pages just now. Please try again in a minute.</p>
    <p class="buttons">${giveLink('btn btn-gold', 'Donate on JustGiving')}</p>`,
})

// Shown for an address or a form that is not one this site can make out.
export const renderUnread = (view) => alone(view, {
  title: titled('That did not work'),
  heading: 'That did not work',
  inside: html`<p class="muted">The site could not make sense of that. Please go back and try again, or start from the home page.</p>
    <p class="buttons"><a class="btn btn-gold" href="/">Go to the home page</a></p>`,
})

const SAID = {
  wrong: 'That is not the password. Please try again.',
  wait: 'There have been too many tries. Please wait ten minutes and try again.',
  elsewhere: 'Please type the password here and press Open the site.',
}

// The lock. next is the page being asked for, to go to once it is open.
export const renderLock = (view, { next = '/', said = null } = {}) => alone(view, {
  title: `${SITE.title}: not open yet`,
  heading: SITE.name,
  inside: html`<p class="muted">This site is being made ready and is not open yet. If the PSA has given you the password, type it here.</p>
    <form class="form" method="post" action="/preview">
      <input type="hidden" name="next" value="${next}">
      ${said && html`<p class="form-said" id="said" role="alert">${SAID[said]}</p>`}
      <label class="field"><span>Password</span><input type="password" name="password" autocomplete="current-password" required maxlength="200"${said ? html` aria-describedby="said" aria-invalid="true"` : ''}></label>
      <button class="btn btn-purple" type="submit">Open the site</button>
    </form>`,
})
