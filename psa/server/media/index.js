// The photographs and film on the site: how their files get into the
// bucket and out of it again, and how a visitor is given one.
//
// A file in the bucket that no photograph claims is written down as loose
// before it is put there, and before the photograph it belonged to is let
// go. Whatever goes wrong in between, sweep() finds it and deletes it. So
// a photograph someone asked to have taken down is gone from the pages at
// once, and from the bucket as soon as the bucket can be reached.

import crypto from 'node:crypto'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

// A name that nobody could guess, for a photograph's files or a film's.
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789'
export const newName = () => Array.from(crypto.randomBytes(24), n => LETTERS[n % LETTERS.length]).join('')

export const fileOf = (photo, width) => `${photo.name}-${width}.webp`
const filesOf = (photo) => [...photo.widths.map(w => fileOf(photo, w)), ...(photo.film ? [`${photo.film}.mp4`] : [])]
const PICTURE = /^([a-z0-9]{20,40})-(\d{3,4})\.webp$/
const FILM = /^([a-z0-9]{20,40})\.mp4$/

// The pictures asked for most lately, so that a rush of visitors is one
// question to the bucket. No more is held than this.
const MOST_HELD = 48 * 1024 * 1024
function createShelf() {
  const held = new Map()
  let size = 0
  const drop = (file) => { size -= held.get(file)?.length || 0; held.delete(file) }
  return {
    take(file) { const bytes = held.get(file); if (bytes) { held.delete(file); held.set(file, bytes) } return bytes || null },
    put(file, bytes) {
      drop(file)
      held.set(file, bytes)
      size += bytes.length
      for (const oldest of held.keys()) { if (size <= MOST_HELD) break; drop(oldest) }
    },
    drop,
  }
}

// What a photograph's row is read as, wherever it is read.
export const PHOTO = 'id, name, words, width, height, widths, focus, film, film_seconds::float as seconds'

// waits   how long someone who has deleted something is kept for the
//         storage to say that it is gone from there too
export function createMedia({ db, bucket = null, log = console, waits = 10 * 1000 }) {
  const shelf = createShelf()
  const asking = new Map()
  let gone = false

  // One picture's bytes, or null.
  async function bytesOf(file) {
    const held = shelf.take(file)
    if (held) return held
    if (!asking.has(file)) asking.set(file, bucket.get(file).then((bytes) => { if (bytes) shelf.put(file, bytes); return bytes }).finally(() => asking.delete(file)))
    return asking.get(file)
  }

  const media = {
    on: Boolean(bucket),

    // Puts files in the bucket: [{ name, bytes, type }]. They are loose
    // until claim() says whose they are, and have an hour for it.
    async bringIn(files) {
      await db.rows("insert into loose_files (name, clear_after) select unnest($1::text[]), now() + interval '1 hour' on conflict (name) do nothing", [files.map(f => f.name)])
      for (const f of files) await bucket.put(f.name, f.bytes, f.type)
    },
    // Within the change that writes down whose they are.
    claim: (q, names) => q.rows('delete from loose_files where name = any($1)', [names]),
    // Within the change that lets go of a photograph, or of its film.
    async letGo(q, photo, { filmOnly = false } = {}) {
      const names = filmOnly ? [`${photo.film}.mp4`] : filesOf(photo)
      for (const name of names) shelf.drop(name)
      await q.rows('insert into loose_files (name, clear_after) select unnest($1::text[]), now() on conflict (name) do update set clear_after = now()', [names])
    },
    // Deletes what is loose and past its time. Says how many are left
    // that should have gone. If the storage will not have one of them it
    // goes on to the next, and if it does not answer at all it stops there.
    async sweep() {
      const due = (await db.rows('select name from loose_files where clear_after <= now()')).map(f => f.name)
      if (!bucket) return due.length
      let left = 0
      for (const [i, name] of due.entries()) {
        try {
          await bucket.remove(name)
          await db.rows('delete from loose_files where name = $1', [name])
        } catch (err) {
          const refused = /^STORAGE_4(?!29)\d\d$/.test(err.code)
          left += refused ? 1 : due.length - i
          log.error?.(`${refused ? 'A file is' : 'Files are'} still to be deleted from the storage, and will be tried again: ${err.code || err.name}`)
          if (!refused) break
        }
      }
      return left
    },
    // The same for someone who has just let go of something and is waiting:
    // whether its files are gone as well. By now it is off every page, so
    // nothing that goes wrong here is a fault of what they did.
    async clear() {
      let timer
      const late = new Promise((resolve) => { timer = setTimeout(resolve, waits, null) })
      try {
        return await Promise.race([media.sweep(), late]) === 0
      } catch (err) {
        log.error?.(`The storage could not be tidied: ${err.code || err.name}`)
        return false
      } finally {
        clearTimeout(timer)
      }
    },
    // Again every hour, for as long as the service runs.
    keepSwept() {
      const go = () => media.sweep().catch(err => log.error?.(`The storage could not be tidied: ${err.code || err.name}`))
      go()
      const timer = setInterval(go, 60 * 60 * 1000).unref()
      return () => clearInterval(timer)
    },

    // Gives a visitor a file, if it is of something on a page they may
    // see, and a film only if it plays there. Someone signed in to the
    // admin may have any that is here.
    //   content   the site as visitors have it
    //   whoIs     who has sent a request, if they are signed in
    serving: ({ content, whoIs }) => async (req, res, next) => {
      const [, name, width] = PICTURE.exec(req.params.file) || FILM.exec(req.params.file) || []
      if (!bucket || !name) return next()
      const film = width === undefined
      const isIt = (p) => p && (film ? p.film === name : p.name === name && p.widths.includes(Number(width)))
      const site = await content.get()
      let photo = film && !site.films.includes(name) ? null : site.photographs.find(isIt)
      if (!photo && await whoIs(req)) photo = await db.one(`select ${PHOTO} from photographs where ${film ? 'film' : 'name'} = $1`, [name])
      if (!isIt(photo)) return next()
      // Kept by the visitor's own browser for an hour and by nothing on the
      // way, and out of what search engines list.
      res.set('Cache-Control', 'private, max-age=3600').set('X-Robots-Tag', 'noindex')
      try {
        if (!film) {
          const bytes = await bytesOf(req.params.file)
          if (!bytes) return lost(res, next)
          return res.type('image/webp').send(bytes)
        }
        const asked = req.get('range')
        const got = await bucket.open(req.params.file, /^bytes=(\d+-\d*|-\d+)$/.test(asked || '') ? asked : null)
        if (!got) return lost(res, next)
        res.status(got.status).set('Accept-Ranges', 'bytes')
        if (got.range) res.set('Content-Range', got.range)
        if (got.status === 416) return res.set('Cache-Control', 'no-store').end()
        res.type('video/mp4')
        if (got.length) res.set('Content-Length', got.length)
        if (req.method === 'HEAD' || !got.body) { await got.body?.cancel(); return res.end() }
        // Someone who goes away part of the way through is no fault.
        await pipeline(Readable.fromWeb(got.body), res).catch(() => res.destroy())
      } catch (err) {
        if (!gone) log.error?.(`${film ? 'A film' : 'A photograph'} could not be fetched from the storage: ${err.code || err.name}`)
        gone = true
        setTimeout(() => { gone = false }, 60 * 1000).unref()
        if (res.headersSent) return res.destroy()
        res.set('Cache-Control', 'no-store').status(503).end()
      }
    },
  }
  const lost = (res, next) => { res.removeHeader('Cache-Control'); return next() }
  return media
}
