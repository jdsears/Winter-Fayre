// Starts the site. The settings are in server/settings.js, and the names
// of them all in .env.example.

import { createApp } from './app.js'
import { createDb } from './db.js'
import { createInstagram } from './instagram.js'
import { createBucket } from './media/bucket.js'
import { createMail } from './mail.js'
import { readSettings } from './settings.js'

const settings = readSettings()
for (const p of settings.problems) console.warn(p)
if (!settings.databaseUrl) process.exit(1)

const db = createDb({ url: settings.databaseUrl })
const instagram = settings.feed && createInstagram({ feed: settings.feed })
const app = createApp({
  db,
  origin: settings.origin,
  production: settings.production,
  previewPassword: settings.previewPassword,
  secret: settings.secret,
  mail: createMail({ key: settings.mailKey, from: settings.mailFrom }),
  formsTo: settings.formsTo,
  bucket: settings.bucket && createBucket(settings.bucket),
  instagram,
})
app.media.keepSwept()
if (instagram) instagram.keepFresh()
const server = app.listen(settings.port, (err) => {
  if (err) throw err
  console.log(`The PSA's sport website is listening on port ${settings.port}, at ${settings.origin}`)
  console.log(settings.previewPassword ? 'It is locked: every page asks for the preview password.' : 'It is open to everyone.')
})

// Railway keeps connections to the site open and uses them again. They
// are held here for longer than it holds them, so that it never sends a
// visitor down one that has just been closed.
server.keepAliveTimeout = 75 * 1000
server.headersTimeout = 80 * 1000
// A film on its way from a phone with a poor signal takes several minutes.
server.requestTimeout = 10 * 60 * 1000

// Railway asks a copy to stop when a new one has taken over. Whoever is
// part way through a page is let finish.
function stop() {
  server.close(() => db.close().finally(() => process.exit(0)))
  setTimeout(() => process.exit(0), 8000).unref()
}
process.on('SIGTERM', stop)
process.on('SIGINT', stop)
