// A stand-in for the storage bucket (server/media/bucket.js), which keeps
// what it is given in memory: no test or check ever reaches a real one.

import { Away } from '../../server/media/bucket.js'

// held    what is in it, by name: { bytes, type }
// works   whether it answers. While it does not, everything is refused
export function standInBucket() {
  const box = { held: new Map(), works: true, asked: [] }
  const answer = (what, file) => { box.asked.push(`${what} ${file}`); if (!box.works) throw new Away('SLOW') }
  box.bucket = {
    async put(file, bytes, type) { answer('put', file); box.held.set(file, { bytes: Buffer.from(bytes), type }) },
    async get(file) { answer('get', file); return box.held.get(file)?.bytes || null },
    // As a real one answers for part of a file: 206 and which part it is.
    async open(file, range = null) {
      answer('open', file)
      const bytes = box.held.get(file)?.bytes
      if (!bytes) return null
      const stream = part => new Blob([part]).stream()
      const m = range && /^bytes=(\d*)-(\d*)$/.exec(range)
      if (!m) return { status: 200, length: String(bytes.length), range: null, body: stream(bytes) }
      const from = m[1] === '' ? Math.max(0, bytes.length - Number(m[2])) : Number(m[1])
      const to = m[1] === '' || m[2] === '' ? bytes.length - 1 : Math.min(Number(m[2]), bytes.length - 1)
      if (from >= bytes.length || from > to) return { status: 416, length: null, range: `bytes */${bytes.length}`, body: null }
      return { status: 206, length: String(to - from + 1), range: `bytes ${from}-${to}/${bytes.length}`, body: stream(bytes.subarray(from, to + 1)) }
    },
    async remove(file) { answer('remove', file); box.held.delete(file) },
  }
  return box
}
