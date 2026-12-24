// The boxes of a form in the admin, drawn from what its fields say of
// themselves (../../admin/fields.js), each with its label over it, any
// help under that, and what is wrong with it if something is.
//
// A field that says so (always) is not marked as one that may be left, one
// that says so (needed) must be ticked, and a choice may be drawn with
// every one of its options spelled out (spelled). One that is seldom
// wanted is folded away (folded).
//
// None of them tells the browser to forget what is typed in it
// (autocomplete="off"). One that is told so gives nothing back to someone
// who was signed out as they saved, and goes back to the page before.
//
// form   the form as it stands:
//   typed      what is in each box
//   errors     what is wrong, by field
//   cautions   what is worth a second look, by field

import { html } from '../../html.js'
import { tick } from '../form.js'

const pairs = (f, form) => html`<fieldset class="field facts" id="box-${f.id}">
      <legend>${f.label} <span class="field-note">(if you like)</span></legend>
      ${about(f, form)}
      ${form.typed[f.id].map((p, i) => html`<div class="fact">
        <label class="field"><span>Figure ${i + 1}</span><input name="${f.id}-figure-${i + 1}" value="${p.figure}" maxlength="12"></label>
        <label class="field"><span>What it is</span><input name="${f.id}-words-${i + 1}" value="${p.words}" maxlength="90"></label>
      </div>
      `)}
    </fieldset>
    `

const about = (f, form) => {
  const wrong = form.errors[f.id] || form.cautions?.[f.id]
  return html`${f.help && html`<p class="field-help" id="help-${f.id}">${f.help}</p>`}${wrong && html`
      <p class="field-wrong" id="wrong-${f.id}">${wrong}</p>`}`
}

export const box = (f, form) => (f.folded ? html`<details class="earlier"${form.typed[f.id] && html` open`}><summary>${f.folded}</summary>${drawnBox(f, form)}</details>` : drawnBox(f, form))

function drawnBox(f, form) {
  if (f.kind === 'facts') return pairs(f, form)
  const value = form.typed[f.id]
  const wrong = form.errors[f.id] || form.cautions?.[f.id]
  if (f.kind === 'tick') return html`${f.help && about(f, form)}${tick(f.label, html`name="${f.id}" value="yes"${f.needed && html` required`}${f.help && html` aria-describedby="help-${f.id}"`}`, value)}
    `
  if (f.spelled) return html`<fieldset class="field ticks" id="box-${f.id}">
      <legend>${f.label}</legend>
      ${about(f, form)}
      ${f.options.map(o => html`<label class="tick"><input type="radio" name="${f.id}" value="${o.value}"${String(o.value) === String(value) && html` checked`}><span>${o.words ? html`<strong>${o.label}.</strong> ${o.words}` : o.label}</span></label>`)}
    </fieldset>
    `
  const said = [f.help && `help-${f.id}`, wrong && `wrong-${f.id}`].filter(Boolean).join(' ')
  const shared = html`id="box-${f.id}" name="${f.id}"${f.ask && html` required`}${f.most && html` maxlength="${f.most}"`}${wrong && html` aria-invalid="true"`}${said && html` aria-describedby="${said}"`}`
  // As tall as what may be put in it, within reason.
  const several = html`<textarea ${shared} rows="${Math.min(12, Math.max(3, Math.ceil(f.most / 160)))}">${value}</textarea>`
  const drawn = {
    words: () => several,
    lines: () => several,
    paragraphs: () => several,
    money: () => html`<span class="pounds"><span aria-hidden="true">£</span><input ${shared} value="${value}" inputmode="decimal"></span>`,
    number: () => html`<input ${shared} value="${value}" inputmode="numeric">`,
    day: () => html`<input type="date" ${shared} value="${value}" min="2000-01-01" max="2099-12-31">`,
    link: () => html`<input ${shared} value="${value}" inputmode="url" autocapitalize="none" spellcheck="false">`,
    email: () => html`<input type="email" ${shared} value="${value}" autocapitalize="none" ${f.fills && html` autocomplete="${f.fills}"`} spellcheck="false">`,
    choice: () => html`<select ${shared}>${f.options.map(o => html`<option value="${o.value}"${String(o.value) === String(value) && html` selected`}>${o.label}</option>`)}</select>`,
    line: () => html`<input ${shared} value="${value}"${f.suggests?.length > 0 && html` list="was-${f.id}"`}>${f.suggests?.length > 0 && html`<datalist id="was-${f.id}">${f.suggests.map(s => html`<option value="${s}"></option>`)}</datalist>`}`,
  }[f.kind || 'line']
  return html`<div class="field${['money', 'number', 'day'].includes(f.kind) && ' field-short'}">
      <label for="box-${f.id}">${f.label}${!f.ask && !f.always && f.kind !== 'choice' && html` <span class="field-note">(if you like)</span>`}</label>
      ${about(f, form)}
      ${drawn()}
    </div>
    `
}

// A second look, before something is saved that may be a slip.
export const sure = (words) => html`<div class="sure">${tick(words, html`name="sure" value="yes"`, false)}</div>`

// The boxes as they were filled in, carried from one page to the next.
export const carried = (fields, typed) => fields.map((f) => {
  const value = typed[f.id]
  if (f.kind === 'facts') return value.map((p, i) => html`<input type="hidden" name="${f.id}-figure-${i + 1}" value="${p.figure}"><input type="hidden" name="${f.id}-words-${i + 1}" value="${p.words}">`)
  if (f.kind === 'tick') return value && html`<input type="hidden" name="${f.id}" value="yes">`
  return html`<input type="hidden" name="${f.id}" value="${value}">`
})
