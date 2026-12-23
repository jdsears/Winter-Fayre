// The database: Postgres, reached by its address in DATABASE_URL.
//
// Every query is given its values apart from its words ($1, $2), so
// nothing typed by anyone is ever read as SQL.

import pg from 'pg'

// Whole numbers as numbers (every count and sum here is far below where
// that loses anything), and a day as the words the database keeps it in.
pg.types.setTypeParser(pg.types.builtins.INT8, Number)
pg.types.setTypeParser(pg.types.builtins.DATE, v => v)

// schema   the tests give each file of tests a corner of its own
export function createDb({ url, schema = null, max = 8 }) {
  const pool = new pg.Pool({
    connectionString: url,
    max,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    statement_timeout: 10000,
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
      try {
        await client.query('begin')
        const out = await work({
          rows: async (text, values = []) => (await client.query(text, values)).rows,
          one: async (text, values = []) => (await client.query(text, values)).rows[0] || null,
        })
        await client.query('commit')
        return out
      } catch (err) {
        await client.query('rollback').catch(() => {})
        throw err
      } finally {
        client.release()
      }
    },
    close: () => pool.end(),
  }
}
