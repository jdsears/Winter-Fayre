// Reading and changing the entries of any list (lists.js). A change and
// its line in the log are made together or not at all.
//
// The names of tables and columns below come from lists.js and never from
// anyone's typing. What is typed goes in beside the words of a query
// ($1, $2), as everywhere.

import { isSame } from './fields.js'
import { note } from './log.js'
import { slugFrom } from './slugs.js'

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

// What is asked about an entry, or about a new one: with what there is to
// choose from as things are now, and what has been typed before.
export async function fieldsOf(db, list, row = null, now = Date.now()) {
  const sports = list.fields.some(f => f.id === 'sportId') ? await db.rows('select id, name from sports order by position, id') : []
  return Promise.all(list.fields.filter(f => !f.when || (row && f.when(row, now))).map(async f => ({
    ...f,
    ...(typeof f.help === 'function' && { help: f.help(row) }),
    ...(f.options && { options: f.options({ sports }) }),
    ...(f.suggests && { suggests: (await db.rows(`select distinct ${columnOf(f)} as word from ${list.table} where ${columnOf(f)} <> '' order by 1 limit 80`)).map(r => r.word) }),
  })))
}

// An address made from what an entry is called, that no other has.
async function freeSlug(q, table, text, own = 0) {
  const start = slugFrom(text)
  const taken = new Set((await q.rows(`select slug from ${table} where left(slug, $2) = $1 and id <> $3`, [start, start.length, own])).map(r => r.slug))
  let slug = start
  for (let n = 2; taken.has(slug); n++) slug = `${start}-${n}`
  return slug
}

export const GONE = 'gone'
export const CHANGED = 'changed'

// Saves an entry: a new one, or the one with this id. seen is what the
// form was drawn from. If someone else has saved it since, theirs is not
// written over, and the answer is CHANGED, unless it is just as this one
// would have it.
export async function save(q, list, { id = null, seen, values, who, now }) {
  // Two people adding something of the same name at once take turns, so
  // that each has an address of its own.
  if (list.slug) await q.rows(`lock table ${list.table} in share row exclusive mode`)
  const before = id && made(list, await q.one(`select ${columns(list)} from ${list.table} where id = $1 for update`, [id]))
  if (id && !before) return GONE
  const changed = id ? list.fields.filter(f => !f.when && !isSame(before[f.id], values[f.id])).map(f => f.label.toLowerCase()) : []
  if (id && seen !== before.seen) return changed.length || list.moves?.(before, values, now) ? CHANGED : before
  const kept = Object.entries(list.keep ? list.keep(values, before, now) : values).map(([key, value]) => { const f = list.fields.find(x => x.id === key); return [f ? columnOf(f) : key, value] })
  if (id) {
    if (list.moves?.(before, values, now)) {
      const slug = await freeSlug(q, list.table, values[list.slug], id)
      if (slug !== before.slug) { kept.push(['slug', slug]); changed.push('its address') }
    }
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
