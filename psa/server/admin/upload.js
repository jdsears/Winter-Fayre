// A form with a file in it, as it arrives (@fastify/busboy). It is read
// into memory and nowhere else, and no more of it than was asked for.

import Busboy from '@fastify/busboy'

// most   the largest a file may be, in bytes
// Gives { fields, file }, where file is { name, bytes } or null, and
// tooLarge says that it was more than that. One that cannot be read, or
// that stops part of the way through, is refused as the sender's own slip.
export function readUpload(req, { most }) {
  return new Promise((resolve, reject) => {
    let parser = null
    function stop() {
      // Whatever is still to come is let go by, so that the answer arrives.
      if (parser) req.unpipe(parser)
      req.resume()
      reject(Object.assign(new Error('A form that could not be read'), { status: 400 }))
    }
    try {
      parser = new Busboy({ headers: req.headers, limits: { fields: 20, fieldSize: 20000, files: 1, fileSize: most, parts: 25 } })
    } catch { return stop() }
    const fields = {}
    let file = null
    let tooLarge = false
    parser.on('field', (name, value) => { fields[name] = value })
    parser.on('file', (name, stream, filename) => {
      let parts = []
      stream.on('data', (part) => { if (!tooLarge) parts.push(part) })
      stream.on('limit', () => { tooLarge = true; parts = [] })
      stream.on('end', () => { if (filename || parts.length) file = { name: String(filename || ''), bytes: Buffer.concat(parts) } })
      // A file that is cut short is a fault on its own stream as well as
      // on the form's, and a fault that nobody hears stops the service.
      stream.on('error', stop)
    })
    parser.on('finish', () => resolve({ fields, file: tooLarge ? null : file, tooLarge }))
    parser.on('error', stop)
    req.on('error', stop)
    req.on('aborted', stop)
    req.pipe(parser)
  })
}
