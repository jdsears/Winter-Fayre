// A form with a file in it, as it arrives (@fastify/busboy). It is read
// into memory and nowhere else, and no more of it than was asked for.

import Busboy from '@fastify/busboy'

// most   the largest a file may be, in bytes
// Gives { fields, file }, where file is { name, bytes } or null, and
// tooLarge says that it was more than that.
export function readUpload(req, { most }) {
  return new Promise((resolve, reject) => {
    let parser
    const wrong = () => { const err = new Error('A form that could not be read'); err.status = 400; return err }
    try {
      parser = new Busboy({ headers: req.headers, limits: { fields: 20, fieldSize: 20000, files: 1, fileSize: most, parts: 25 } })
    } catch { return reject(wrong()) }
    const fields = {}
    let file = null
    let tooLarge = false
    parser.on('field', (name, value) => { fields[name] = value })
    parser.on('file', (name, stream, filename) => {
      const parts = []
      stream.on('data', part => parts.push(part))
      stream.on('limit', () => { tooLarge = true })
      stream.on('end', () => { if (filename || parts.length) file = { name: String(filename || ''), bytes: Buffer.concat(parts) } })
    })
    parser.on('finish', () => resolve({ fields, file: tooLarge ? null : file, tooLarge }))
    parser.on('error', () => reject(wrong()))
    req.on('aborted', () => reject(wrong()))
    req.pipe(parser)
  })
}
