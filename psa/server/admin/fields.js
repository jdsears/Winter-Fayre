// The boxes in the admin's forms: how what is typed in one is read,
// tidied and checked, and how what is kept is put back in it.
//
// A field:
//   id        its name in the form, and in the code
//   label     what it asks
//   help      a sentence more, if it needs one
//   kind      one of those below. Without one it is a line of words
//   most      how many letters it may have
//   ask       what to say when it is empty. Without one it may be
//   options   for a choice: [{ value, label }]
//   starts    what a new entry has in it
//   when      that it is asked only of some entries, and is something to be
//             done and not something kept
//
// Reading one gives { value } or { wrong }, and the value is what is kept.

import { tidy } from '../forms.js'
import { pounds } from '../figures.js'
import { httpsOnly } from '../html.js'
import { emailFrom } from './people.js'

// £100 million is more than any fund here will ever want.
const MOST_PENCE = 100 * 1000 * 1000 * 100
export function readPence(text) {
  const m = /^£?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/.exec(text)
  if (!m) return null
  const pence = Number(m[1].replaceAll(',', '')) * 100 + Number((m[2] || '').padEnd(2, '0'))
  return pence <= MOST_PENCE ? pence : null
}

const isDay = (text) => {
  if (!/^20\d\d-\d\d-\d\d$/.test(text)) return false
  const day = new Date(`${text}T00:00:00Z`)
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === text
}

// A web address as someone types it, which is seldom all of it.
function readLink(text) {
  if (/^http:/i.test(text)) return { wrong: 'The site links only to safe addresses, which start with https. Please try this one with https.' }
  const whole = httpsOnly(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`)
  return whole && /^https:\/\/[^/]+\.[^/.]/.test(whole) ? { value: whole } : { wrong: 'That does not look like a web address. It should be like https://www.example.org.' }
}

// How many figures a project may have beside it, each with its words.
export const FACTS = [1, 2, 3, 4]
const readFacts = (f, body) => {
  const pairs = FACTS.map(n => ({ figure: tidy(body?.[`${f.id}-figure-${n}`]), words: tidy(body?.[`${f.id}-words-${n}`]) }))
  if (pairs.some(p => p.figure.length > 12 || p.words.length > 90)) return { typed: pairs, wrong: 'Please keep each figure to 12 letters, and its words to 90.' }
  if (pairs.some(p => Boolean(p.figure) !== Boolean(p.words))) return { typed: pairs, wrong: 'Each figure needs its words, and the words need a figure.' }
  return { typed: pairs, value: pairs.filter(p => p.figure) }
}

const words = (kind) => ({
  read: (f, text) => (text.length > f.most ? { wrong: `Please keep this to ${f.most.toLocaleString('en-GB')} letters or fewer. It has ${text.length.toLocaleString('en-GB')}.` } : { value: text }),
  tidied: typed => tidy(typed, kind),
})
const linesOf = (typed) => tidy(typed, 'words').split('\n').map(l => l.trim()).filter(Boolean)

// Each kind, and what an empty one is kept as.
const KINDS = {
  line: { ...words('line'), empty: '' },
  words: { ...words('words'), empty: '' },
  // One thing to a line, with nothing said by a line with nothing on it.
  lines: { ...words('words'), tidied: typed => linesOf(typed).join('\n'), empty: '' },
  // Several paragraphs. They are kept one to a line, and shown with a gap
  // between them so that they can be told apart.
  paragraphs: { tidied: typed => linesOf(typed).join('\n\n'), read: (f, text) => { const got = words().read(f, text); return got.wrong ? got : { value: linesOf(text).join('\n') } }, show: v => linesOf(v).join('\n\n'), empty: '' },
  money: { empty: null, read: (f, text) => { const value = readPence(text); return value === null ? { wrong: 'That does not look like a sum of money. It should be like 2,500 or 12.50.' } : { value } }, show: v => pounds(v).slice(1) },
  number: { empty: null, read: (f, text) => (/^\d{1,6}$/.test(text) && Number(text) >= f.from && Number(text) <= f.to ? { value: Number(text) } : { wrong: `Please give a whole number from ${f.from} to ${f.to}.` }) },
  day: { empty: null, read: (f, text) => (isDay(text) ? { value: text } : { wrong: 'That is not a day the site knows. Please choose it again.' }) },
  link: { empty: '', read: (f, text) => (text.length > 500 ? { wrong: 'That address is too long.' } : readLink(text)) },
  email: { empty: '', read: (f, text) => { const value = emailFrom(text); return value ? { value } : { wrong: 'That does not look like an email address. Please check it.' } } },
  choice: { empty: null, read: (f, text) => { const one = f.options.find(o => String(o.value) === text); return one ? { value: one.value } : { wrong: 'Please choose one of these.' } } },
}

// What someone sent for one field: { typed, value } or { typed, wrong }.
export function readField(f, body) {
  if (f.kind === 'tick') return { typed: Boolean(body?.[f.id]), value: Boolean(body?.[f.id]) }
  if (f.kind === 'facts') return readFacts(f, body)
  const kind = KINDS[f.kind || 'line']
  const typed = kind.tidied ? kind.tidied(body?.[f.id]) : tidy(body?.[f.id])
  if (!typed) {
    if (f.ask) return { typed, wrong: f.ask }
    // Nothing chosen is a choice only where the list has one for it.
    return { typed, value: f.kind === 'choice' ? f.options.find(o => o.value === '' || o.value === null)?.value ?? kind.empty : kind.empty }
  }
  return { typed, ...kind.read(f, typed) }
}

// What is kept, as it stands in its box.
export function showField(f, value) {
  if (f.kind === 'tick') return Boolean(value)
  if (f.kind === 'facts') return FACTS.map(n => value?.[n - 1] || { figure: '', words: '' })
  if (value === null || value === undefined) return ''
  const { show } = KINDS[f.kind || 'line']
  return show ? show(value) : String(value)
}

// A form's worth of them: what was typed, what is to be kept, and what is
// wrong by field.
export function readAll(fields, body) {
  const [typed, values, errors] = [{}, {}, {}]
  for (const f of fields) {
    const got = readField(f, body)
    typed[f.id] = got.typed
    if (got.wrong) errors[f.id] = got.wrong
    else values[f.id] = got.value
  }
  return { typed, values, errors }
}
export const showAll = (fields, row) => Object.fromEntries(fields.map(f => [f.id, showField(f, row ? row[f.id] : f.starts)]))
// Whether two kept values are the same, for saying what has changed.
export const isSame = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
