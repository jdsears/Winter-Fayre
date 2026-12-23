// npm run migrate: brings the database up to date and adds what the site
// starts with. Safe to run as often as you like. Railway runs it before
// each deploy, and if it fails the copy already running carries on.

import { createDb } from '../server/db.js'
import { migrate } from '../server/migrate.js'

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set, so there is no database to bring up to date.')
  process.exit(1)
}
const db = createDb({ url: process.env.DATABASE_URL, max: 2 })
try {
  const { done, seeded } = await migrate(db, { log: m => console.log(m) })
  if (!done.length && !seeded.length) console.log('The database was already up to date.')
} catch (err) {
  console.error(err.message)
  process.exitCode = 1
} finally {
  await db.close()
}
