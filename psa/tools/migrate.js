// npm run migrate: brings the database up to date, adds what the site
// starts with, and lets in the admin's first owner (OWNER_EMAIL). Safe to
// run as often as you like. Railway runs it before each deploy, and if it
// fails the copy already running carries on.

import { createDb } from '../server/db.js'
import { migrate } from '../server/migrate.js'
import { firstOwner } from '../server/admin/people.js'

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set, so there is no database to bring up to date.')
  process.exit(1)
}
const db = createDb({ url: process.env.DATABASE_URL, max: 2 })
try {
  const { done, seeded } = await migrate(db, { log: m => console.log(m) })
  if (!done.length && !seeded.length) console.log('The database was already up to date.')
  if (await firstOwner(db, process.env.OWNER_EMAIL)) console.log('The address in OWNER_EMAIL may now sign in, as an owner.')
} catch (err) {
  console.error(err.message)
  process.exitCode = 1
} finally {
  await db.close()
}
