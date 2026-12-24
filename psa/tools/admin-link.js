// npm run admin:link: a link to sign in, for an owner, printed here. It is
// for when the site's email is not working, or is not set up yet. It works
// once, for fifteen minutes, like any other.
//
// Anyone who has the link can sign in with it, so it is only ever printed
// for whoever is at the keyboard.

import { createDb } from '../server/db.js'
import { createPeople, firstOwner } from '../server/admin/people.js'
import { readSettings } from '../server/settings.js'

const settings = readSettings()
if (!settings.databaseUrl) {
  console.error('DATABASE_URL is not set, so there is no list of owners to look in.')
  process.exit(1)
}
const db = createDb({ url: settings.databaseUrl, max: 2 })
try {
  await firstOwner(db, settings.ownerEmail)
  const people = createPeople({ db })
  const owners = (await people.all()).filter(p => p.role === 'owner')
  if (!owners.length) throw new Error('There is no owner yet. Set OWNER_EMAIL to the first one\'s address, and run this again.')
  // Of several, whoever has been in most recently.
  const [who] = owners.sort((a, b) => (b.signedInAt || 0) - (a.signedInAt || 0))
  console.log(`A link for ${who.name}, which works once, for fifteen minutes:\n\n${settings.origin}/admin/enter#${await people.linkFor(who.id)}\n`)
} catch (err) {
  console.error(err.message)
  process.exitCode = 1
} finally {
  await db.close()
}
