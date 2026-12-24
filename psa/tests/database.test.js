// Bringing the database up to date, and what the site starts with
// (server/migrate.js, server/seed.js), against a real Postgres.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { migrate, migrationFiles, stateOf } from '../server/migrate.js'
import { createDb } from '../server/db.js'
import { PAGES } from '../server/pages.js'
import { corner } from './support/site.js'

const fresh = async (t) => (await corner(t)).db

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations')
const folderWith = (files) => {
  const folder = mkdtempSync(path.join(os.tmpdir(), 'psa-sql-'))
  cpSync(HERE, folder, { recursive: true })
  for (const [name, sql] of Object.entries(files)) writeFileSync(path.join(folder, name), sql)
  return { folder, remove: () => rmSync(folder, { recursive: true, force: true }) }
}

test('each file is run once, in order, however often it is asked', async (t) => {
  const db = await fresh(t)
  assert.equal(await stateOf(db), 'behind')
  const first = await migrate(db)
  assert.deepEqual(first.done, migrationFiles())
  assert.ok(first.done.length >= 1)
  assert.equal(await stateOf(db), 'ok')
  assert.deepEqual(await migrate(db), { done: [], seeded: [] })
})

test('two copies starting at the same moment take turns', async (t) => {
  const db = await fresh(t)
  const both = await Promise.all([migrate(db), migrate(db), migrate(db)])
  assert.equal(both.flatMap(b => b.done).length, migrationFiles().length)
  assert.equal((await db.one('select count(*) as n from projects')).n, 12)
})

test('a file that has been run may not be changed afterwards', async (t) => {
  const db = await fresh(t)
  await migrate(db)
  const { folder, remove } = folderWith({ '001_start.sql': 'select 1;' })
  await assert.rejects(migrate(db, { folder }), /has been changed since it was run/)
  remove()
})

test('a file that fails leaves nothing of itself behind', async (t) => {
  const db = await fresh(t)
  const { folder, remove } = folderWith({ '900_broken.sql': 'create table half_done (id int); select * from no_such_table;' })
  await assert.rejects(migrate(db, { folder }), /900_broken\.sql could not be run/)
  remove()
  assert.equal((await db.one("select to_regclass('half_done') as there")).there, null)
  // What came before it stands, and it is tried again the next time.
  assert.deepEqual((await migrate(db)).done, [])
})

test('the site starts with the figures John gave', async (t) => {
  const db = await fresh(t)
  await migrate(db)
  const rows = await db.rows('select name, status, amount_pence, amount_unit from projects order by position')
  const list = (status) => rows.filter(r => r.status === status).map(r => [r.name, r.amount_pence / 100])
  assert.deepEqual(list('funded'), [['Football goals', 10000], ['New table tennis tables', 8000], ['Rugby post protectors', 6000], ['Cricket irrigation', 5000]])
  assert.deepEqual(list('raising'), [['Cricket covers', 2500], ['Sports Awards Evening', 500], ['Sports Day', 500], ['Colours Legacy Fund', 7]])
  assert.equal(rows.find(r => r.name === 'Colours Legacy Fund').amount_unit, 'a tie')
  assert.deepEqual(list('wish').map(([, amount]) => amount), [1649, 550, 550, 2000])
  // Nothing has been said to be raised, so nothing is claimed.
  assert.equal((await db.one('select count(*) as n from projects where raised_pence is not null')).n, 0)
})

test('the site starts with its sports, its alumni, its events and its first stories', async (t) => {
  const db = await fresh(t)
  await migrate(db)
  const count = async (table) => (await db.one(`select count(*) as n from ${table}`)).n
  assert.deepEqual([await count('sports'), await count('alumni'), await count('events'), await count('stories')], [7, 12, 6, 4])
  assert.deepEqual((await db.rows('select name, team_count from sports order by position')).map(s => [s.name, s.team_count]), [['Rugby', 12], ['Football', 19], ['Cricket', 13], ['Netball', 11], ['Hockey', 8], ['Athletics', null], ['Tennis', 4]])
  assert.equal((await db.rows('select title from stories order by published_at desc'))[0].title, 'Sports fund appeal: helping fund the next chapter')
  // No winner, quote, member of the committee or supporter: those are for
  // the PSA to enter, and there are no invented ones to start with. Nor is
  // anyone let into the admin until the settings say who.
  for (const table of ['awards', 'quotes', 'committee', 'supporters', 'texts', 'admins', 'audit_log']) assert.equal(await count(table), 0, table)
  // The kinds of slab are the brief's, and none has a price until the PSA
  // has agreed one.
  assert.deepEqual((await db.rows('select name, price_pence from slab_levels order by position')).map(l => [l.name, l.price_pence]), [['Supporter slab', null], ['Family slab', null], ['Gold slab', null], ['Team or House slab', null], ['Business slab', null]])
  // The terrace is six rows of ten, and not one of them is sold or named.
  assert.deepEqual(await db.one("select count(*) as n, max(row_number) as rows, max(column_number) as columns, count(*) filter (where paid or shown_name <> '') as taken from slabs"), { n: 60, rows: 6, columns: 10, taken: 0 })
  // An event with no date of its own says when it is some other way.
  assert.equal((await db.one("select count(*) as n from events where happens = '' and on_day is null")).n, 0)
})

test('three pages start hidden, and the rest are published', async (t) => {
  const db = await fresh(t)
  await migrate(db)
  const hidden = await db.rows('select key from pages where not published order by key')
  assert.deepEqual(hidden.map(r => r.key), ['draw', 'tax', 'wills'])
  assert.equal((await db.one('select count(*) as n from pages')).n, PAGES.length)
})

test('what someone changes or deletes stays that way', async (t) => {
  const db = await fresh(t)
  await migrate(db)
  await db.rows("update projects set amount_pence = 850000 where slug = 'table-tennis-tables'")
  await db.rows("delete from projects where slug = 'dugouts'")
  await db.rows("update pages set published = false where key = 'about'")
  await db.rows("update pages set published = true where key = 'draw'")
  await migrate(db)
  assert.equal((await db.one("select amount_pence from projects where slug = 'table-tennis-tables'")).amount_pence, 850000)
  assert.equal(await db.one("select id from projects where slug = 'dugouts'"), null)
  const switches = Object.fromEntries((await db.rows("select key, published from pages where key in ('about', 'draw')")).map(r => [r.key, r.published]))
  assert.deepEqual(switches, { about: false, draw: true })
})

test('an amount raised cannot be kept without the day it was true', async (t) => {
  const db = await fresh(t)
  await migrate(db)
  await assert.rejects(db.rows("update projects set raised_pence = 40000 where slug = 'cricket-covers'"), /check/i)
  await db.rows("update projects set raised_pence = 40000, raised_on = '2027-01-12' where slug = 'cricket-covers'")
  // The day comes back as it was typed, whatever the clock of the machine.
  assert.equal((await db.one("select raised_on from projects where slug = 'cricket-covers'")).raised_on, '2027-01-12')
})

test('several changes together all happen, or none do', async (t) => {
  const db = await fresh(t)
  await migrate(db)
  await assert.rejects(db.together(async (t) => {
    await t.rows("delete from projects where status = 'wish'")
    throw new Error('changed my mind')
  }), /changed my mind/)
  assert.equal((await db.one("select count(*) as n from projects where status = 'wish'")).n, 4)
})

test('a database that is not there is said to be away', async () => {
  const db = createDb({ url: 'postgres://psa:psa@127.0.0.1:1/none', max: 1 })
  assert.equal(await stateOf(db), 'away')
  await db.close()
})
