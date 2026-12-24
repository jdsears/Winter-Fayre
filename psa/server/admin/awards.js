// The awards file: a table saved as CSV, with a row for each winner. John
// keeps the file, and it is never in the repository. An owner or an
// editor chooses it on the Award winners screen, is shown what is in it,
// and then adds it.
//
// And a year of winners at once: every trophy there is, with a box for who
// won it.

import crypto from 'node:crypto'
import { tidy } from '../forms.js'
import { note } from './log.js'
import { looksWhole } from './names.js'

const COLUMNS = ['year', 'award', 'category', 'detail', 'winner']
export const MOST_ROWS = 2000
export const MOST_LETTERS = 120

// A CSV file as rows of values. A value may be in speech marks, and may
// then have commas and new lines of its own.
//
// Each letter is looked at once, and the value so far never again, so
// that no file takes longer to read than its length says it should: while
// one is read, everyone else waits.
export function readCsv(text) {
  const rows = [[]]
  let value = ''
  let blank = true
  let quoted = false
  const start = () => { value = ''; blank = true }
  const add = (c) => { value += c; blank &&= !c.trim() }
  const end = () => { rows.at(-1).push(value.trim()); start() }
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { add('"'); i++ } else if (c === '"') quoted = false
      else add(c)
    } else if (c === '"' && blank) { quoted = true; start() } else if (c === ',') end()
    else if (c === '\n') { end(); rows.push([]) } else if (c !== '\r') add(c)
  }
  end()
  return rows.filter(r => r.some(Boolean))
}

// The winners in a file, and what is wrong with it by its line.
export function readWinners(text) {
  const [head = [], ...rows] = readCsv(String(text ?? '').replace(/^\uFEFF/, ''))
  const at = Object.fromEntries(COLUMNS.map(c => [c, head.map(h => h.toLowerCase()).indexOf(c)]))
  const missing = COLUMNS.filter(c => at[c] < 0)
  if (missing.length) return { winners: [], wrong: [`Its first line should name its columns: ${COLUMNS.join(', ')}. It has no ${missing.join(' and no ')}.`] }
  if (!rows.length) return { winners: [], wrong: ['There are no winners in it.'] }
  if (rows.length > MOST_ROWS) return { winners: [], wrong: [`It has more than ${MOST_ROWS.toLocaleString('en-GB')} rows.`] }
  const winners = []
  const wrong = []
  const seen = new Set()
  rows.forEach((row, i) => {
    const line = `Row ${i + 2}`
    const w = Object.fromEntries(COLUMNS.map(c => [c, tidy(row[at[c]])]))
    const year = /^\d{4}$/.test(w.year) ? Number(w.year) : 0
    const key = JSON.stringify([year, w.award, w.category, w.detail])
    if (year < 1950 || year > 2100) wrong.push(`${line} has no year.`)
    else if (!w.award || !w.winner) wrong.push(`${line} has no ${w.award ? 'winner' : 'award'}.`)
    else if (COLUMNS.some(c => w[c].length > MOST_LETTERS)) wrong.push(`${line} has more than ${MOST_LETTERS} letters in one place.`)
    else if (seen.has(key)) wrong.push(`${line} is a second winner of the same award in ${year}.`)
    else winners.push({ ...w, year })
    seen.add(key)
  })
  return { winners, wrong }
}

const keyOf = (w) => JSON.stringify([w.year, w.award, w.category, w.detail])
const there = async (q) => new Map((await q.rows('select id, year, award, category, detail, winner from awards')).map(r => [keyOf(r), r]))

// What adding them would do: how many are new, how many would change, how
// many are there already, and which of those that are not look like whole
// surnames.
export async function weigh(db, winners) {
  const now = await there(db)
  const out = { added: 0, changed: 0, same: 0, whole: [], years: [...new Set(winners.map(w => w.year))].sort() }
  for (const w of winners) {
    const old = now.get(keyOf(w))
    const is = !old ? 'added' : old.winner !== w.winner ? 'changed' : 'same'
    out[is] += 1
    if (is !== 'same' && looksWhole(w.winner)) out.whole.push(w.winner)
  }
  return out
}

// Puts winners in. One that is there already is put right, and nothing is
// taken away but what is asked for (drop).
export async function putIn(q, winners, { who, did, drop = [] }) {
  await q.rows('lock table awards in share row exclusive mode')
  const now = await there(q)
  let { last } = await q.one('select coalesce(max(position), 0) as last from awards')
  let changes = 0
  for (const w of winners) {
    const old = now.get(keyOf(w))
    if (old?.winner === w.winner) continue
    if (old) await q.rows('update awards set winner = $2, changed_at = now() where id = $1', [old.id, w.winner])
    else await q.rows('insert into awards (year, award, category, detail, winner, position) values ($1, $2, $3, $4, $5, $6)', [w.year, w.award, w.category, w.detail, w.winner, last += 10])
    changes += 1
  }
  for (const w of drop) changes += (await q.rows('delete from awards where year = $1 and award = $2 and category = $3 and detail = $4 returning id', [w.year, w.award, w.category, w.detail])).length
  if (changes) await note(q, who, did(changes))
  return changes
}

// Every trophy there is, in the order the page has them, and who won it in
// one year if anyone did (winner), and whether that is kept off the site
// (hidden).
//   key   what says which it is
//   box   and the same as part of the name of its box. A browser that goes
//         back to a page puts what was typed in boxes of the same name, so
//         a box is never named by where it stands in the list
const trophy = (award, category, detail) => { const key = JSON.stringify([award, category, detail]); return { key, box: crypto.createHash('sha256').update(key).digest('hex').slice(0, 16), award, category, detail } }
export async function trophies(db, year) {
  const rows = await db.rows('select year, award, category, detail, winner, published from awards order by position, id')
  const list = new Map()
  for (const r of rows) {
    const it = trophy(r.award, r.category, r.detail)
    if (!list.has(it.key)) list.set(it.key, { ...it, winner: '' })
    if (r.year === year) Object.assign(list.get(it.key), { winner: r.winner, hidden: !r.published })
  }
  // Those of one award together, however they were added.
  return [...Map.groupBy(list.values(), t => t.award).values()].flat()
}

// What was sent from the page of a year: each trophy on it, with what was
// in its box when the page was drawn (was) and what is in it now (winner).
export function readYear(body) {
  const list = new Map()
  for (const [name, value] of Object.entries(body)) {
    if (!name.startsWith('key-')) continue
    let parts = null
    try { parts = JSON.parse(value) } catch {}
    if (!Array.isArray(parts) || parts.length !== 3 || !parts[0] || !parts.every(p => typeof p === 'string' && p.length <= MOST_LETTERS)) continue
    const it = trophy(...parts)
    list.set(it.key, { ...it, was: tidy(body[name.replace('key', 'was')]), winner: tidy(body[name.replace('key', 'winner')]) })
  }
  return [...list.values()]
}

// Saves the boxes that were changed, and leaves the rest alone: the page
// may have been open for an hour, and what the others say may be older
// than what is there. If someone else has changed one of the same boxes
// since, nothing is saved, and the answer is a map from each such trophy to
// who is there now.
export async function saveYear(q, sent, { year, who, did }) {
  await q.rows('lock table awards in share row exclusive mode')
  const now = new Map((await trophies(q, year)).map(t => [t.key, tidy(t.winner)]))
  const changed = sent.filter(t => t.winner !== t.was)
  const theirs = changed.filter(t => ![t.was, t.winner].includes(now.get(t.key) || ''))
  if (theirs.length) return new Map(theirs.map(t => [t.key, now.get(t.key) || '']))
  const of = ({ award, category, detail, winner }) => ({ year, award, category, detail, winner })
  await putIn(q, changed.filter(t => t.winner).map(of), { who, did, drop: changed.filter(t => !t.winner).map(of) })
  return null
}
export const yearsOf = async (db) => (await db.rows('select distinct year from awards order by year desc')).map(r => r.year)

// The order the page has the awards in, and the trophies of each. Moving
// either puts every winner's entry in its new place, whatever the year.
//   what   { award } to move a whole award, or { key } for one trophy of it
export async function moveIn(q, what, up) {
  await q.rows('lock table awards in share row exclusive mode')
  const list = await trophies(q, 0)
  const groups = [...Map.groupBy(list, t => t.award).values()]
  const swap = (all, at) => {
    const to = at + (up ? -1 : 1)
    if (at < 0 || to < 0 || to >= all.length) return false
    ;[all[at], all[to]] = [all[to], all[at]]
    return true
  }
  const group = groups.find(g => (what.award ? g[0].award === what.award : g.some(t => t.key === what.key)))
  if (!group) return null
  const moved = what.award ? swap(groups, groups.indexOf(group)) : swap(group, group.findIndex(t => t.key === what.key))
  if (!moved) return null
  const order = groups.flat()
  await q.rows(
    'update awards a set position = n.position from (select unnest($1::text[]) as award, unnest($2::text[]) as category, unnest($3::text[]) as detail, unnest($4::integer[]) as position) n where a.award = n.award and a.category = n.category and a.detail = n.detail and a.position <> n.position',
    [order.map(t => t.award), order.map(t => t.category), order.map(t => t.detail), order.map((_, i) => (i + 1) * 10)],
  )
  return what.award ? what.award : [group[0].award, ...Object.entries(JSON.parse(what.key)).filter(([i, words]) => i > 0 && words).map(([, words]) => words)].join(', ')
}
