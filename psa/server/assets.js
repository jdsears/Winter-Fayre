// The files a page needs: the built script and styles (Vite's, in dist/)
// and the PSA's logo and shield (assets/brand/). Each is served by a
// name with a piece of its own fingerprint in it, so a browser may keep
// it for a year and a change is always a new name. They are small, so
// all of them are held in memory.

import crypto from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const TYPES = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
}
export const typeOf = (name) => TYPES[path.extname(name)] || null

// The fonts worth asking for at once: the heading at the top of a page,
// and the words under it.
const EARLY = ['barlow-condensed-800', 'barlow-400']

// The built script, its styles and fonts. Before a build there are none,
// and the pages still read.
export function readBuilt(dist = path.join(ROOT, 'dist')) {
  const files = new Map()
  const manifest = path.join(dist, '.vite', 'manifest.json')
  const nothing = { files, script: null, styles: [], fonts: [] }
  if (!existsSync(manifest)) return nothing
  const main = Object.values(JSON.parse(readFileSync(manifest, 'utf8'))).find(e => e.isEntry)
  if (!main) return nothing
  const folder = path.join(dist, 'assets')
  const names = readdirSync(folder)
  const squeezed = (name) => (names.includes(name) ? readFileSync(path.join(folder, name)) : null)
  for (const name of names) {
    const type = typeOf(name)
    if (type) files.set(name, { type, bytes: readFileSync(path.join(folder, name)), br: squeezed(`${name}.br`), gzip: squeezed(`${name}.gz`) })
  }
  return {
    files,
    script: `/${main.file}`,
    styles: (main.css || []).map(f => `/${f}`),
    fonts: EARLY.map(n => names.find(f => f.startsWith(`${n}-`) && f.endsWith('.woff2'))).filter(Boolean).map(f => `/assets/${f}`),
  }
}

// The logo and shield as supplied, on their own purple. The sizes are
// written here so that a page keeps their room before they arrive.
const BRAND = {
  shield: { file: 'shield.webp', width: 216, height: 216 },
  logo340: { file: 'logo-340.webp', width: 340, height: 283 },
  logo680: { file: 'logo-680.webp', width: 680, height: 565 },
  icon: { file: 'icon.png', width: 96, height: 96 },
  touch: { file: 'touch-icon.png', width: 180, height: 180 },
  share: { file: 'share.jpg', width: 1200, height: 630 },
}

export function readBrand(folder = path.join(ROOT, 'assets', 'brand')) {
  const files = new Map()
  const brand = {}
  for (const [key, { file, width, height }] of Object.entries(BRAND)) {
    const bytes = readFileSync(path.join(folder, file))
    const mark = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 10)
    const ext = path.extname(file)
    const name = `${path.basename(file, ext)}.${mark}${ext}`
    const made = { bytes, type: typeOf(file) }
    files.set(name, made)
    brand[key] = { src: `/brand/${name}`, width, height, ...made }
  }
  return { files, ...brand }
}
