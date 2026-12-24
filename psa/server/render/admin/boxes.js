// The boxes of a form in the admin, drawn from what its fields say of
// themselves (../../admin/fields.js), each with its label over it, any
// help under that, and what is wrong with it if something is.
//
// A field that says so (always) is not marked as one that may be left, one
// that says so (needed) must be ticked, and a choice may be drawn with
// every one of its options spelled out (spelled). One that is seldom
// wanted is folded away (folded).
//
// One for paragraphs is written in with buttons where there is a script
// (writing.js). Where there is none, what to type for each is said over it.
//
// A line that may be long is in a box that shows all of it, however many
// lines that takes on a phone (client/desk.js). It is still one line: a
// new line in it is a space by the time it is kept (../../admin/fields.js).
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
import { cell } from '../../admin/fields.js'
import { tick } from '../form.js'

const LONG = 90
const lineOf = (shared, most, value) => (most >= LONG ? html`<textarea class="one-line" rows="1" data-line ${shared}>${value}</textarea>` : html`<input ${shared} value="${value}">`)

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

// Several of the same thing, with the boxes of each together. Those with
// nothing in them yet are folded away, a couple at a time.
const MORE = 2
function rows(f, form) {
  const typed = form.typed[f.id]
  const one = (row, i) => html`<div class="fact fact-row" role="group" aria-label="${f.label}: ${i + 1}">${f.columns.map((c, n) => {
    const shared = html`name="${cell(f, i, c)}" maxlength="${c.most}"`
    return html`
        <label class="field"><span>${c.label}</span>${c.kind ? html`<textarea ${shared} rows="${c.kind === 'lines' ? 3 : 2}">${row[n]}</textarea>` : lineOf(shared, c.most, row[n])}</label>`
  })}
      </div>
      `
  const all = typed.map((row, i) => ({ row, i }))
  const last = all.findLastIndex(({ row }) => row.some(Boolean))
  const free = all.slice(last + 1, last + 1 + MORE)
  return html`<fieldset class="field facts" id="box-${f.id}">
      <legend>${f.label}</legend>
      ${about(f, form)}
      ${all.slice(0, last + 1).map(({ row, i }) => one(row, i))}${free.length > 0 && html`<details class="earlier"><summary>Add another</summary>
      <div class="facts">${free.map(({ row, i }) => one(row, i))}</div></details>`}
    </fieldset>
    `
}

// How a heading, a link and a photograph are typed.
const LINK = 'For a link, write [the words](https://www.example.org).'
const SIGNS = {
  words: `Each new line is a new paragraph. ${LINK}`,
  story: `Each new line is a new paragraph. Start a line with ## to make it a heading. ${LINK} For a photograph between two paragraphs, write [photo 12] on a line of its own, with the number it has under Photographs.`,
}
const signsOf = (f) => f.kind === 'paragraphs' && SIGNS[f.story ? 'story' : 'words']

const about = (f, form) => {
  const wrong = form.errors[f.id] || form.cautions?.[f.id]
  return html`${f.help && html`<p class="field-help" id="help-${f.id}">${f.help}</p>`}${signsOf(f) && html`<p class="field-help" id="signs-${f.id}">${signsOf(f)}</p>`}${wrong && html`
      <p class="field-wrong" id="wrong-${f.id}">${wrong}</p>`}`
}

export const box = (f, form) => (f.folded ? html`<details class="earlier"${form.typed[f.id] && html` open`}><summary>${f.folded}</summary>${drawnBox(f, form)}</details>` : drawnBox(f, form))

function drawnBox(f, form) {
  if (f.kind === 'facts') return pairs(f, form)
  if (f.kind === 'rows') return rows(f, form)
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
  const said = [f.help && `help-${f.id}`, signsOf(f) && `signs-${f.id}`, wrong && `wrong-${f.id}`].filter(Boolean).join(' ')
  const shared = html`id="box-${f.id}" name="${f.id}"${f.ask && html` required`}${f.most && html` maxlength="${f.most}"`}${wrong && html` aria-invalid="true"`}${said && html` aria-describedby="${said}"`}`
  // As tall as what may be put in it, within reason, or as it says.
  const several = html`<textarea ${shared} rows="${f.tall || Math.min(12, Math.max(3, Math.ceil(f.most / 160)))}"${f.kind === 'paragraphs' && html` data-writing="${f.story ? 'story' : 'words'}"`}>${value}</textarea>`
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
    line: () => (f.suggests?.length > 0 ? html`<input ${shared} value="${value}" list="was-${f.id}"><datalist id="was-${f.id}">${f.suggests.map(s => html`<option value="${s}"></option>`)}</datalist>` : lineOf(shared, f.suggests ? 0 : f.most, value)),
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
  if (f.kind === 'rows') return value.map((row, i) => f.columns.map((c, n) => row[n] && html`<input type="hidden" name="${cell(f, i, c)}" value="${row[n]}">`))
  if (f.kind === 'tick') return value && html`<input type="hidden" name="${f.id}" value="yes">`
  return html`<input type="hidden" name="${f.id}" value="${value}">`
})
