// A form on a page, as it stands: ready to fill in, needing something put
// right, not sent, or sent (server/forms.js).
//
// It is sent to its page's own address, and to the place there where
// whatever is said about it will be. So a browser goes straight to that,
// and so does someone listening to the page, with no script.

import { html } from '../html.js'
import { FORMS, TRAP } from '../forms.js'
import { COLLEGE_PSA_PAGE } from '../site.js'

const otherWays = html`<a href="${COLLEGE_PSA_PAGE}">the College website</a> has other ways to reach the PSA.`
const SAID = {
  check: () => 'This has not been sent yet. Please look at what is marked below, and send it again.',
  again: form => `This has not been sent yet. Nothing you typed is lost: please press ${form.button} once more.`,
  wait: () => html`This has not been sent, because the site has had a lot of messages. Nothing you typed is lost: please try again later. If it cannot wait, ${otherWays}`,
  failed: () => html`This has not been sent, because the site could not send its email just now. Nothing you typed is lost: please try again in a minute. If it still does not go, ${otherWays}`,
  elsewhere: () => 'Please fill in the form here.',
}

// A box to tick and the words beside it, all of which can be pressed.
export const tick = (words, inside, ticked) => html`<label class="tick"><input type="checkbox" ${inside}${ticked && html` checked`}><span>${words}</span></label>`

const ticks = (form, f) => html`<fieldset class="field ticks">
        <legend>${f.label} <span class="field-note">(as many as you like)</span></legend>
        ${f.options.map(o => tick(o, html`name="${f.id}" value="${o}"`, form.values[f.id]?.includes(o)))}
      </fieldset>
      `

function field(form, f) {
  if (f.kind === 'ticks') return ticks(form, f)
  const id = `${form.at}-${f.id}`
  const value = form.values[f.id] || ''
  const wrong = form.errors[f.id]
  const shared = html`id="${id}" name="${f.id}"${f.most && html` maxlength="${f.most}"`}${f.ask && html` required`}${f.fills && html` autocomplete="${f.fills}"`}${f.keys && html` inputmode="${f.keys}"`}${wrong && html` aria-invalid="true" aria-describedby="${id}-wrong"`}`
  const box = {
    line: () => html`<input ${shared} value="${value}">`,
    email: () => html`<input type="email" ${shared} value="${value}">`,
    words: () => html`<textarea rows="4" ${shared}>${value}</textarea>`,
    choice: () => html`<select ${shared}>${f.options.map(o => html`<option value="${o}"${o === value && html` selected`}>${o}</option>`)}</select>`,
  }[f.kind || 'line']
  return html`<div class="field">
        <label for="${id}">${f.label}${!f.ask && f.kind !== 'choice' && html` <span class="field-note">(if you like)</span>`}</label>
        ${wrong && html`<p class="field-wrong" id="${id}-wrong">${wrong}</p>`}
        ${box()}
      </div>
      `
}

// While its page is being edited it is only to be looked at.
function drawn({ form, content, page, edit }) {
  if (form.said === 'sent') {
    return html`<div class="form form-sent" id="${form.at}-said" role="status" tabindex="-1">
      <h3 class="form-thanks">Thank you</h3>
      <p>${form.thanks}</p>
    </div>`
  }
  const privacy = content.to('privacy')
  const [open, close] = edit ? [html`<div class="form" inert>`, html`</div>`] : [html`<form class="form" method="post" action="${page.path}#${form.at}-said">
      <input type="hidden" name="stamp" value="${form.stamp}">`, html`</form>`]
  return html`${open}
      ${form.said && html`<p class="form-said" id="${form.at}-said" role="alert" tabindex="-1">${SAID[form.said](form)}</p>`}
      ${form.fields.map(f => field(form, f))}<div class="unseen" aria-hidden="true"><label>Leave this empty <input name="${TRAP}" tabindex="-1" autocomplete="off"></label></div>
      <button class="btn btn-purple" type="submit">${form.button}</button>
      <p class="small muted">${form.use || 'We use this only to reply to you.'}${privacy && html` <a href="${privacy}">Privacy</a>`}</p>
    ${close}`
}

// The part of a page that its form is in.
//   part      the words it has of its own (../texts.js)
//   words     what stands beside the form
//   without   what is said instead while the site has no email to send
//             with, when there is no form
export function formBand(view, { part, words, without }) {
  const { form, page } = view
  const { at } = FORMS[page.key]
  const heading = html`<h2 class="rise" id="${at}">${view.content.part(part)('title')}</h2>`
  return html`<section class="band band-deep" aria-labelledby="${at}">${view.edit?.row(view.edit.words(part))}
  <div class="wrap halves${form && ' halves-form'}">
    ${form ? html`<div class="column">
      ${heading}
      ${words}
    </div>
    ${drawn(view)}` : html`${heading}
    <div class="column">
      ${without}
    </div>`}
  </div>
</section>`
}
