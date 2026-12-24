// Signing in: asking for a link, what is said once it is on its way, and
// the page the link opens. Someone who was signed out as they saved has
// what they typed with them all the way (../../admin/carry.js).

import { html } from '../../html.js'
import { alone } from '../plain.js'

const SAID = {
  spent: 'That link has been used, or has run out. Each one works once, for fifteen minutes. Ask for a new one here.',
  address: 'That does not look like an email address. Please check it.',
  wait: 'There have been too many tries. Please wait ten minutes and try again.',
  elsewhere: 'Please sign in from here.',
  ended: 'You are not signed in any more, so that has not been done. Please sign in, and then do it again.',
  carried: 'You are not signed in any more, so that has not been saved yet. Nothing you typed is lost: sign in from here, and you can go back to it.',
}
const saidIn = (said) => said && html`<p class="form-said" id="said" role="alert">${SAID[said]}</p>`
const besides = (packed) => packed && html`<input type="hidden" name="carried" value="${packed}">`

//   packed   what they had typed, if there is any to go back to
export const renderSignIn = (view, { said = null, typed = '', hasMail = true, packed = null } = {}) => alone(view, {
  desk: true,
  title: 'Sign in | Admin',
  heading: 'Look after the site',
  inside: html`<p class="muted">For people the PSA has invited. Type your email address and you will be sent a link to sign in. There is no password.</p>
    ${!hasMail && html`<p class="form-said" role="status">The site has no email yet, so it cannot send a link.</p>`}
    <form class="form" method="post" action="/admin/sign-in">
      ${saidIn(said)}${besides(packed)}
      <label class="field"><span>Your email address</span><input type="email" name="email" value="${typed}" autocomplete="email" autocapitalize="none" spellcheck="false" required maxlength="254"${said === 'address' && html` aria-describedby="said" aria-invalid="true"`}></label>
      <button class="btn btn-purple" type="submit">Send me a link</button>
    </form>`,
})

//   back   the same, opened: where it was going, and its boxes
export const renderSent = (view, { packed = null, back = null } = {}) => alone(view, {
  desk: true,
  title: 'Look in your email | Admin',
  heading: 'Look in your email',
  inside: html`<p>If that address has been invited, a link to sign in is on its way to it. It should be there in a minute, and works for fifteen.</p>
    ${back && html`<form class="form" method="post" action="${back.to}#said">
      <p class="form-said">Keep this page open, because what you typed is in it. When you have signed in, come back to it here and press the button.</p>
      ${back.boxes.map(([name, value]) => html`<input type="hidden" name="${name}" value="${value}">`)}
      <button class="btn btn-purple" type="submit">Go back to what I typed</button>
    </form>
    `}<p class="muted">If it does not come, look in the junk folder, or check the address with whoever invited you.</p>
    ${back ? html`<form method="post" action="/admin/sign-in">${besides(packed)}<button class="btn-words" type="submit" name="do" value="another">Try another address</button></form>` : html`<p><a class="more" href="/admin">Try another address</a></p>`}`,
})

// The key is in the part of the address that a browser keeps to itself, so
// it is in no record of what was asked for. The script (client/admin.js)
// takes it from there. With no script the whole link is pasted in.
export const renderEnter = (view, said = null) => alone(view, {
  desk: true,
  title: 'Sign in | Admin',
  heading: 'Look after the site',
  inside: html`<form class="form" method="post" action="/admin/enter" data-enter>
      ${saidIn(said)}
      <p class="muted" data-enter-ready hidden>Your link is ready. Press the button to sign in on this phone or computer for seven days.</p>
      <label class="field" data-enter-box><span>Paste the whole link from your email here</span><input name="link" autocomplete="off" autocapitalize="none" spellcheck="false" required maxlength="300"></label>
      <button class="btn btn-purple" type="submit">Sign in</button>
    </form>
    <p><a class="more" href="/admin">Ask for a new link</a></p>`,
})
