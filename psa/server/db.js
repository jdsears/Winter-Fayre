// The database: Postgres, reached by its address in DATABASE_URL.
//
// Every query is given its values apart from its words ($1, $2), so
// nothing typed by anyone is ever read as SQL.

import pg from 'pg'

// Whole numbers as numbers (every count and sum here is far below where
// that loses anything), and a day as the words the database keeps it in.
pg.types.setTypeParser(pg.types.builtins.INT8, Number)
pg.types.setTypeParser(pg.types.builtins.DATE, v => v)

// How long an answer is waited for. The database itself gives up on
// anything that takes it ten seconds, so one that has said nothing by then
// is not going to: the way to it is broken.
const PATIENCE = 12 * 1000

// schema   the tests give each file of tests a corner of its own
export function createDb({ url, schema = null, max = 8, patience = PATIENCE }) {
  const pool = new pg.Pool({
    connectionString: url,
    max,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    statement_timeout: 10000,
    query_timeout: patience,
    // And should this end of one be gone, with a change half made, the
    // database lets go of what that change was holding.
    idle_in_transaction_session_timeout: 20000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
    ...(schema ? { options: `-c search_path=${schema}` } : {}),
  })
  // A connection that drops while it is idle is replaced by the pool. It
  // must not stop the service, and its address must not reach the logs.
  pool.on('error', () => {})
  return {
    pool,
    async rows(text, values = []) { return (await pool.query(text, values)).rows },
    async one(text, values = []) { return (await pool.query(text, values)).rows[0] || null },
    // Several changes that all happen or none do.
    async together(work) {
      const client = await pool.connect()
      let broken = false
      // One that drops while it is out of the pool says so by itself, and
      // that would stop the service if nobody were listening.
      const dropped = () => { broken = true }
      client.on('error', dropped)
      try {
        await client.query('begin')
        const out = await work({
          rows: async (text, values = []) => (await client.query(text, values)).rows,
          one: async (text, values = []) => (await client.query(text, values)).rows[0] || null,
        })
        await client.query('commit')
        return out
      } catch (err) {
        // A connection that has gone silent, or cannot undo what it began,
        // is not used again. The database undoes it when it is closed.
        broken ||= err.message === 'Query read timeout' || !await client.query('rollback').then(() => true, () => false)
        throw err
      } finally {
        client.off('error', dropped)
        client.release(broken)
      }
    },
    close: () => pool.end(),
  }
}
