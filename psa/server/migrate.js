// Brings the database up to date: each file in migrations/, in order,
// once. Then what the site starts with (seed.js), also once.
//
// Railway runs this before every deploy (npm run migrate). Each file is
// one all-or-nothing change, and what has been done is written down in
// the migrations table, so running it again does nothing. Two copies
// running at the same moment take turns.

import crypto from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { seed } from './seed.js'

const FOLDER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations')
// Any number, so long as nothing else here uses it.
const TURN = 27305701

export function migrationFiles(folder = FOLDER) {
  return readdirSync(folder).filter(f => /^\d{3}_[a-z0-9_]+\.sql$/.test(f)).sort()
}

// Whether the database is as this copy of the site needs it: 'ok', or
// 'behind' when npm run migrate has not been run, or 'away'.
export async function stateOf(db) {
  try {
    const { rows: [{ there }] } = await db.pool.query("select to_regclass('migrations') is not null as there")
    if (!there) return 'behind'
    const run = new Set((await db.rows('select name from migrations')).map(r => r.name))
    return migrationFiles().every(f => run.has(f)) ? 'ok' : 'behind'
  } catch {
    return 'away'
  }
}

export async function migrate(db, { folder = FOLDER, log = () => {} } = {}) {
  const client = await db.pool.connect()
  // Should it drop, whatever is asked of it next says so.
  client.on('error', () => {})
  const done = []
  try {
    await client.query('select pg_advisory_lock($1)', [TURN])
    await client.query('create table if not exists migrations (name text primary key, fingerprint text not null, at timestamptz not null default now())')
    const before = new Map((await client.query('select name, fingerprint from migrations')).rows.map(r => [r.name, r.fingerprint]))
    for (const name of migrationFiles(folder)) {
      const sql = readFileSync(path.join(folder, name), 'utf8')
      const fingerprint = crypto.createHash('sha256').update(sql).digest('hex').slice(0, 16)
      if (before.has(name)) {
        // A file that has been run is history. A change is a new file.
        if (before.get(name) !== fingerprint) throw new Error(`${name} has been changed since it was run. Put the change in a new file.`)
        continue
      }
      await client.query('begin')
      try {
        await client.query(sql)
        await client.query('insert into migrations (name, fingerprint) values ($1, $2)', [name, fingerprint])
        await client.query('commit')
      } catch (err) {
        await client.query('rollback').catch(() => {})
        throw new Error(`${name} could not be run: ${err.message}`)
      }
      done.push(name)
      log(`Done: ${name}`)
    }
    const seeded = await seed(client)
    for (const s of seeded) log(`Added: ${s}`)
    return { done, seeded }
  } finally {
    await client.query('select pg_advisory_unlock($1)', [TURN]).catch(() => {})
    client.release()
  }
}
