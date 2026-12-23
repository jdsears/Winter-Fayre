// Pages, the script and the styles are sent squeezed, as every browser
// can read them. Railway passes on what the service gives it as it is,
// so this is done here, with what Node itself has.
//
// The built files are squeezed as hard as they go when the site is built
// (vite.config.js). A page is drawn afresh each time, so it is squeezed
// quickly instead.

import zlib from 'node:zlib'
import { promisify } from 'node:util'

const brotli = promisify(zlib.brotliCompress)
const gzip = promisify(zlib.gzip)

// The better of the two ways a browser says it can read, or null.
export function smallest(header) {
  const reads = new Set()
  for (const part of String(header || '').split(',')) {
    const [name, ...rest] = part.trim().toLowerCase().split(';')
    const share = rest.map(r => /^\s*q=([\d.]+)\s*$/.exec(r)).find(Boolean)
    if (!share || Number(share[1]) > 0) reads.add(name.trim())
  }
  return reads.has('br') ? 'br' : reads.has('gzip') ? 'gzip' : null
}

// Below this there is nothing to gain.
const WORTH_IT = 1000

export async function squeeze(text, way) {
  const bytes = Buffer.from(text, 'utf8')
  if (!way || bytes.length < WORTH_IT) return { bytes, way: null }
  const small = way === 'br'
    ? await brotli(bytes, { params: { [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT, [zlib.constants.BROTLI_PARAM_QUALITY]: 5, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: bytes.length } })
    : await gzip(bytes, { level: 6 })
  return { bytes: small, way }
}
