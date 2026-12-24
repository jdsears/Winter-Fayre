// Choosing a password, or changing the one there is.

import { html } from '../../html.js'
import { FEWEST } from '../../admin/passwords.js'
import { screen, tokenIn, saidBox, saveBar } from './frame.js'

const back = ['/admin', 'Home']

// A box for a password, with a button that shows what is being typed. The
// button is the script's (client/desk.js), so it is not there without it.
//   autocomplete   whether it is one they have or a new one, for whatever
//                  remembers their passwords for them
export const passwordBox = ({ name, label, help = null, wrong = null, isNew = false, points = null }) => {
  const said = [help && `help-${name}`, wrong && `wrong-${name}`, points].filter(Boolean).join(' ')
  return html`<div class="field">
      <label for="box-${name}">${label}</label>
      ${help && html`<p class="field-help" id="help-${name}">${help}</p>`}${wrong && html`
      <p class="field-wrong" id="wrong-${name}">${wrong}</p>`}
      <span class="secret" data-secret><input type="password" id="box-${name}" name="${name}" autocomplete="${isNew ? 'new-password' : 'current-password'}" autocapitalize="none" spellcheck="false" required${said && html` aria-describedby="${said}"`}${(wrong || points) && html` aria-invalid="true"`}><button class="secret-show" type="button" hidden><span>Show</span><span class="unseen"> the password</span></button></span>
    </div>
    `
}

const linkForm = (view, words) => html`<form method="post" action="/admin/password/link">${tokenIn(view)}<button class="btn btn-outline" type="submit">${words}</button></form>`
const NO_MAIL = html`<p class="desk-note">The site has no email yet, so it cannot send a link. Whoever set it up in Railway can make one for an owner.</p>`

//   has     whether they have one already
//   wrong   what is wrong, by box
export function renderPassword(view, { has, hasMail, said = null, wrong = {} }) {
  const { fresh, email } = view.who
  // Someone with none, who came in too long ago to be asked for nothing.
  if (!fresh && !has) {
    return screen(view, {
      title: 'Choose a password',
      back,
      about: html`<p>So that you can sign in without waiting for an email.</p>`,
      body: html`<div class="desk-empty column">
  ${saidBox(said)}
  <p>To be sure that it is you, a link is sent to ${email} first. Open it, press Sign in, and you can choose a password straight away.</p>
  ${hasMail ? linkForm(view, 'Send me the link') : NO_MAIL}
</div>`,
    })
  }
  return screen(view, {
    title: !has ? 'Choose a password' : fresh ? 'Choose a new password' : 'Change your password',
    back,
    saves: true,
    about: html`<p>${has ? 'You will be signed out anywhere else you are signed in.' : 'So that next time you can sign in without waiting for an email.'}</p>`,
    body: html`<form class="form desk-form" method="post" action="/admin/password#said">
    ${tokenIn(view)}
    ${saidBox(said || Object.keys(wrong).length > 0 && 'That has not been saved yet. Please see below.')}
    <input type="email" name="email" value="${email}" autocomplete="username" readonly hidden>
    <div class="form-card">${!fresh && passwordBox({ name: 'old', label: 'The password you have now', wrong: wrong.old })}${passwordBox({ name: 'password', label: has ? 'Your new password' : 'Your password', help: `${FEWEST} letters or more. Three words that have nothing to do with each other are easy to remember, and very hard to guess.`, wrong: wrong.password, isNew: true })}
    <p class="muted">You sign in with this and ${email}. Nobody can look it up, not even an owner. If you forget it, you can always be sent a link.</p></div>
    ${saveBar(html`<button class="btn btn-purple" type="submit">Save my password</button><a class="btn btn-outline" href="/admin">${!has ? 'Do it later' : fresh ? 'Carry on without changing it' : 'Go back'}</a>`)}
  </form>
${!fresh && html`<section class="desk-part-of" aria-labelledby="forgotten">
  <h2 class="desk-under" id="forgotten">Forgotten the one you have?</h2>
  <p>A link can be sent to ${email}. Open it, press Sign in, and you can choose a new one without it.</p>
  ${hasMail ? linkForm(view, 'Send me a link') : NO_MAIL}
</section>`}`,
  })
}

export const renderLinkSent = (view) => screen(view, {
  title: 'Look in your email',
  back,
  body: html`<div class="desk-empty column">
  <p>A link is on its way to ${view.who.email}. It should be there in a minute, and works for fifteen. Open it, press Sign in, and you can choose a password straight away.</p>
  <p class="muted">If it does not come, look in the junk folder.</p>
</div>`,
})
