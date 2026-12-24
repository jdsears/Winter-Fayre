// The files a page needs: the built script and styles (Vite's, in dist/),
// the PSA's logo and shield (assets/brand/), the site's own pictures
// (assets/pictures/) and photographs (assets/photographs/), and the cards
// that links to it bring with them (assets/cards/). Each is served by a
// name with a piece of its own
// fingerprint in it, so a browser may keep it for a year and a change is
// always a new name. They are small, so all of them are held in memory.

import crypto from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CARDS } from './render/cards.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const TYPES = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
}
export const typeOf = (name) => TYPES[path.extname(name)] || null

// The fonts worth asking for at once: the heading at the top of a page,
// and the words under it.
const EARLY = ['barlow-condensed-800', 'barlow-400']

// The built script, its styles and fonts, and the admin's own. Before a
// build there are none, and the pages still read.
export function readBuilt(dist = path.join(ROOT, 'dist')) {
  const files = new Map()
  const manifest = path.join(dist, '.vite', 'manifest.json')
  const nothing = { files, script: null, styles: [], fonts: [], admin: { script: null, styles: [] } }
  if (!existsSync(manifest)) return nothing
  const entries = JSON.parse(readFileSync(manifest, 'utf8'))
  const [main, admin] = ['client/main.js', 'client/admin.js'].map(name => entries[name])
  if (!main) return nothing
  const folder = path.join(dist, 'assets')
  const names = readdirSync(folder)
  const squeezed = (name) => (names.includes(name) ? readFileSync(path.join(folder, name)) : null)
  for (const name of names) {
    const type = typeOf(name)
    if (type) files.set(name, { type, bytes: readFileSync(path.join(folder, name)), br: squeezed(`${name}.br`), gzip: squeezed(`${name}.gz`) })
  }
  const parts = (entry) => ({ script: entry ? `/${entry.file}` : null, styles: (entry?.css || []).map(f => `/${f}`) })
  return {
    files,
    ...parts(main),
    admin: parts(admin),
    fonts: EARLY.map(n => names.find(f => f.startsWith(`${n}-`) && f.endsWith('.woff2'))).filter(Boolean).map(f => `/assets/${f}`),
  }
}

// The logo and shield as supplied, on their own purple. The sizes are
// written here so that a page keeps their room before they arrive.
const BRAND = {
  shield: { file: 'shield.webp', width: 216, height: 216 },
  logo340: { file: 'logo-340.webp', width: 340, height: 283 },
  logo680: { file: 'logo-680.webp', width: 680, height: 565 },
  logo960: { file: 'logo-960.webp', width: 960, height: 798 },
  icon: { file: 'icon.png', width: 96, height: 96 },
  touch: { file: 'touch-icon.png', width: 180, height: 180 },
}

// A file as it is kept, and the name it is asked for by.
function kept(folder, file) {
  const bytes = readFileSync(path.join(folder, file))
  const mark = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 10)
  const ext = path.extname(file)
  return { name: `${path.basename(file, ext)}.${mark}${ext}`, made: { bytes, type: typeOf(file) } }
}

export function readBrand(folder = path.join(ROOT, 'assets', 'brand')) {
  const files = new Map()
  const brand = {}
  for (const [key, { file, width, height }] of Object.entries(BRAND)) {
    const { name, made } = kept(folder, file)
    files.set(name, made)
    brand[key] = { src: `/brand/${name}`, width, height, ...made }
  }
  return { files, ...brand }
}

// The card for each page that has one, by the page's name, and the small
// copy of it.
export function readCards(folder = path.join(ROOT, 'assets', 'cards')) {
  const files = new Map()
  const [at, small] = [{}, {}]
  for (const key of Object.keys(CARDS)) {
    for (const [into, file] of [[at, `${key}.jpg`], [small, `small/${key}.webp`]]) {
      const { name, made } = kept(folder, file)
      files.set(name, made)
      into[key] = `/cards/${name}`
    }
  }
  return { files, at, small }
}

// How large a WebP picture is, as the file itself says.
export function sizeOf(bytes) {
  const kind = bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 16)
  if (kind === 'WEBPVP8X') return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 }
  if (kind === 'WEBPVP8 ') return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff }
  throw new Error('Not a WebP picture this can read.')
}

// The site's own pictures and photographs, by name. Each is there at a few
// widths, which its files are named for: goals-480.webp and goals-960.webp.
// The widest is last.
export function readPictures(folders = ['pictures', 'photographs'].map(f => path.join(ROOT, 'assets', f))) {
  const files = new Map()
  const pictures = new Map()
  for (const folder of folders) {
    for (const file of readdirSync(folder)) {
      const named = /^([a-z]+(?:-[a-z]+)*)-\d+\.webp$/.exec(file)
      if (!named) continue
      const { name, made } = kept(folder, file)
      files.set(name, made)
      if (!pictures.has(named[1])) pictures.set(named[1], [])
      pictures.get(named[1]).push({ src: `/pictures/${name}`, ...sizeOf(made.bytes) })
    }
  }
  for (const sizes of pictures.values()) sizes.sort((a, b) => a.width - b.width)
  return { files, get: name => pictures.get(name) || null, names: [...pictures.keys()] }
}
