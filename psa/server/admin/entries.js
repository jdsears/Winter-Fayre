// Reading and changing the entries of any list (lists.js). A change and
// its line in the log are made together or not at all.
//
// The names of tables and columns below come from lists.js and never from
// anyone's typing. What is typed goes in beside the words of a query
// ($1, $2), as everywhere.

import { isSame } from './fields.js'
import { note } from './log.js'

const columnOf = (f) => f.column || f.id.replace(/[A-Z]/g, c => `_${c.toLowerCase()}`)
const columns = (list) => [
  'id', 'changed_at::text as seen',
  ...list.fields.filter(f => f.column !== null).map(f => `${columnOf(f)} as "${f.id}"`),
  ...Object.entries(list.reads || {}).map(([id, sql]) => `${sql} as "${id}"`),
].join(', ')
const made = (list, row) => (row && list.from ? list.from(row) : row)

export const all = async (db, list) => (await db.rows(`select ${columns(list)} from ${list.table} order by ${list.order || 'position, id'}`)).map(r => made(list, r))
export const one = async (db, list, id) => made(list, await db.one(`select ${columns(list)} from ${list.table} where id = $1`, [id]))
export const calls = (list, row) => (list.logged ? list.logged(row) : list.title(row))

// What there is to choose from in its fields, as things are now, and what
// has been typed in them before.
export async function fieldsOf(db, list) {
  const sports = list.fields.some(f => f.id === 'sportId') ? await db.rows('select id, name from sports order by position, id') : []
  return Promise.all(list.fields.map(async f => ({
    ...f,
    ...(f.options && { options: f.options({ sports }) }),
    ...(f.suggests && { suggests: (await db.rows(`select distinct ${columnOf(f)} as word from ${list.table} where ${columnOf(f)} <> '' order by 1 limit 80`)).map(r => r.word) }),
  })))
}

// The address of an entry, made once from its name: a link to it goes on
// working whatever it is called later.
const slugFrom = (text) => text.normalize('NFKD').replace(/[\u0300-\u036f'\u2019]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '') || 'entry'
async function freeSlug(q, table, text) {
  const start = slugFrom(text)
  const taken = new Set((await q.rows(`select slug from ${table} where left(slug, $2) = $1`, [start, start.length])).map(r => r.slug))
  let slug = start
  for (let n = 2; taken.has(slug); n++) slug = `${start}-${n}`
  return slug
}

export const GONE = 'gone'
export const CHANGED = 'changed'

// Saves an entry: a new one, or the one with this id. seen is what the
// form was drawn from. If someone else has saved it since, theirs is not
// written over, and the answer is CHANGED.
export async function save(q, list, { id = null, seen, values, who, now }) {
  const before = id && made(list, await q.one(`select ${columns(list)} from ${list.table} where id = $1 for update`, [id]))
  if (id && !before) return GONE
  if (id && seen !== before.seen) return CHANGED
  const kept = Object.entries(list.keep ? list.keep(values, before, now) : values).map(([key, value]) => { const f = list.fields.find(x => x.id === key); return [f ? columnOf(f) : key, value] })
  if (id) {
    const changed = list.fields.filter(f => !isSame(before[f.id], values[f.id])).map(f => f.label.toLowerCase())
    if (!changed.length) return before
    await q.rows(`update ${list.table} set ${kept.map(([column], i) => `${column} = $${i + 2}`).join(', ')}, changed_at = now() where id = $1`, [id, ...kept.map(([, v]) => v)])
    const after = await one(q, list, id)
    await note(q, who, `changed ${calls(list, after)} in ${list.name}: ${changed.join(', ')}`, { owners: list.owners })
    return after
  }
  if (list.slug) kept.push(['slug', await freeSlug(q, list.table, values[list.slug])])
  const values$ = kept.map((_, i) => `$${i + 1}`)
  // A new one goes last, where the order is the admin's own.
  if (!list.order) { kept.push(['position']); values$.push(`(select coalesce(max(position), 0) + 10 from ${list.table})`) }
  const { id: added } = await q.one(`insert into ${list.table} (${kept.map(([column]) => column).join(', ')}) values (${values$.join(', ')}) returning id`, kept.filter(k => k.length > 1).map(([, v]) => v))
  const after = await one(q, list, added)
  await note(q, who, `added ${calls(list, after)} to ${list.name}`, { owners: list.owners })
  return after
}

export async function remove(q, list, { id, who }) {
  const before = await one(q, list, id)
  if (!before) return GONE
  await q.rows(`delete from ${list.table} where id = $1`, [id])
  await note(q, who, `deleted ${calls(list, before)} from ${list.name}`, { owners: list.owners })
  return before
}

// Moves an entry past the one before it, or after it, in its own part of
// the list, and numbers the whole list afresh.
export async function move(q, list, { id, up, who }) {
  await q.rows(`lock table ${list.table} in share row exclusive mode`)
  const rows = await all(q, list)
  const here = rows.find(r => r.id === id)
  if (!here) return GONE
  const beside = rows.filter(r => !list.group || list.group(r) === list.group(here))
  const other = beside[beside.indexOf(here) + (up ? -1 : 1)]
  if (!other) return here
  const [a, b] = [rows.indexOf(here), rows.indexOf(other)]
  ;[rows[a], rows[b]] = [rows[b], rows[a]]
  await q.rows(`update ${list.table} t set position = n.position from (select unnest($1::bigint[]) as id, unnest($2::integer[]) as position) n where t.id = n.id and t.position <> n.position`, [rows.map(r => r.id), rows.map((_, i) => (i + 1) * 10)])
  await note(q, who, `moved ${calls(list, here)} ${up ? 'up' : 'down'} in ${list.name}`, { owners: list.owners })
  return here
}

// What a change would come to, without making it: the change is made, what
// is wanted is read, and then all of it is undone. So what is shown before
// saving is what saving would show.
const UNDO = Symbol('undo')
export async function supposing(db, work) {
  let out
  try {
    await db.together(async (q) => { out = await work(q); throw UNDO })
  } catch (err) {
    if (err !== UNDO) throw err
  }
  return out
}
