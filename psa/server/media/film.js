// A short film as it comes from a phone or an editor, written out again
// with nothing in it but the picture. The sound goes, since a film plays
// silently here, and so does whatever else a phone puts in: where and
// when it was taken, and on what.
//
// A film's file is boxes inside boxes, each with its length and four
// letters for what it is (ISO 14496-12, and Apple's QuickTime before it).
// The pictures themselves are copied as they are, in the same pieces. The
// boxes that say where the pieces are go first, so that it can begin to
// play before all of it has arrived. Only the boxes named below are
// copied, so anything this has never heard of is left behind.

import { Unusable } from './photo.js'

export const MOST_FILM_BYTES = 60 * 1024 * 1024
export const MOST_SECONDS = 30

const NOT_ONE = 'That is not a film the site can use. Please choose an MP4, or a film straight from a phone.'
const BROKEN = 'That film is damaged, or is in pieces that the site cannot put together. Please save it again as an MP4, and try that.'
const HEVC = 'That film is in HEVC, which many phones and computers cannot play. Please save it as an MP4 in H.264. On an iPhone, choose Settings, Camera, Formats, Most Compatible before filming.'
const OTHER = 'That film is of a kind that not every phone can play. Please save it as an MP4 in H.264, and try that.'

// The boxes in a stretch of a file, one after another.
function boxesIn(buf, from = 0, to = buf.length) {
  const out = []
  let at = from
  while (at + 8 <= to) {
    let size = buf.readUInt32BE(at)
    let head = 8
    if (size === 1) {
      if (at + 16 > to) throw new Unusable(BROKEN)
      size = Number(buf.readBigUInt64BE(at + 8))
      head = 16
    } else if (size === 0) size = to - at
    if (size < head || at + size > to) throw new Unusable(BROKEN)
    out.push({ type: buf.toString('latin1', at + 4, at + 8), whole: buf.subarray(at, at + size), body: buf.subarray(at + head, at + size) })
    at += size
  }
  return out
}
const find = (list, type) => list.find(b => b.type === type) || null
// One that has to be there, by the way to it from box to box.
function inside(body, ...path) {
  let list = boxesIn(body)
  let box = null
  for (const type of path) {
    box = find(list, type)
    if (!box) throw new Unusable(BROKEN)
    list = type === path.at(-1) ? [] : boxesIn(box.body)
  }
  return box
}

const u32 = (...numbers) => { const b = Buffer.alloc(numbers.length * 4); numbers.forEach((n, i) => b.writeUInt32BE(n, i * 4)); return b }
function box(type, ...parts) {
  const body = Buffer.concat(parts)
  return Buffer.concat([u32(body.length + 8), Buffer.from(type, 'latin1'), body])
}

// A box that begins with the days it was made and changed on, without
// them.
function undated(body) {
  const out = Buffer.from(body)
  out.fill(0, 4, out[0] === 1 ? 20 : 12)
  return out
}
// How many ticks to a second, and how many ticks there are.
const timesOf = (body) => (body[0] === 1 ? { scale: body.readUInt32BE(20), length: Number(body.readBigUInt64BE(24)) } : { scale: body.readUInt32BE(12), length: body.readUInt32BE(16) })

// The rows of a table: how many there are, and then each.
function rowsOf(body, wide, most) {
  const n = body.readUInt32BE(4)
  if (n > most || 8 + n * wide * 4 > body.length) throw new Unusable(BROKEN)
  return Array.from({ length: n }, (_, i) => Array.from({ length: wide }, (_, j) => body.readUInt32BE(8 + (i * wide + j) * 4)))
}
// More pictures than thirty seconds could hold.
const MOST_PICTURES = 20000

// Where each piece of the picture is in the file, and how long it is.
function piecesOf(stbl, size) {
  const list = boxesIn(stbl)
  const [stsz, stsc] = [find(list, 'stsz'), find(list, 'stsc')]
  const [near, far] = [find(list, 'stco'), find(list, 'co64')]
  if (!stsz || !stsc || !(near || far)) throw new Unusable(BROKEN)
  const every = stsz.body.readUInt32BE(4)
  const count = stsz.body.readUInt32BE(8)
  if (!count || count > MOST_PICTURES || (!every && 12 + count * 4 > stsz.body.length)) throw new Unusable(BROKEN)
  const lengthOf = (i) => (every || stsz.body.readUInt32BE(12 + i * 4))
  const starts = near ? rowsOf(near.body, 1, MOST_PICTURES).map(([at]) => at) : rowsOf(far.body, 2, MOST_PICTURES).map(([high, low]) => high * 2 ** 32 + low)
  const runs = rowsOf(stsc.body, 3, MOST_PICTURES)
  const pieces = []
  let picture = 0
  let run = -1
  for (const [i, from] of starts.entries()) {
    while (run + 1 < runs.length && runs[run + 1][0] <= i + 1) run += 1
    if (run < 0) throw new Unusable(BROKEN)
    let length = 0
    for (let n = 0; n < runs[run][1]; n++) {
      if (picture >= count) throw new Unusable(BROKEN)
      length += lengthOf(picture++)
    }
    if (from + length > size) throw new Unusable(BROKEN)
    pieces.push({ from, length })
  }
  if (picture !== count) throw new Unusable(BROKEN)
  return pieces
}

// What the picture is made with: H.264, in one of the ways that every
// phone and browser can play. Whatever is said beside that is left out.
function codecOf(stsd) {
  const kinds = boxesIn(stsd.subarray(8))
  if (kinds.some(k => /^(hvc1|hev1|dvh1|dvhe)$/.test(k.type))) throw new Unusable(HEVC)
  if (kinds.length !== 1 || !/^avc[13]$/.test(kinds[0].type)) throw new Unusable(OTHER)
  const { type, body } = kinds[0]
  const parts = boxesIn(body, 78)
  const how = find(parts, 'avcC')
  if (!how) throw new Unusable(BROKEN)
  if (![66, 77, 88, 100].includes(how.body[1])) throw new Unusable(OTHER)
  // The mark of whoever made it, and its name in thirty two letters.
  const said = Buffer.from(body.subarray(0, 78))
  said.fill(0, 8, 24)
  said.fill(0, 42, 74)
  const kept = parts.filter(p => ['avcC', 'colr', 'pasp'].includes(p.type)).map(p => p.whole)
  return { width: body.readUInt16BE(24), height: body.readUInt16BE(26), stsd: box('stsd', u32(0, 1), box(type, said, ...kept)) }
}

function rewrite(bytes) {
  // What each kind of film begins with.
  if (!/^(ftyp|moov|mdat|wide|free|skip)$/.test(bytes.toString('latin1', 4, 8))) throw new Unusable(NOT_ONE)
  const moov = find(boxesIn(bytes), 'moov')
  if (!moov) throw new Unusable(BROKEN)
  const parts = boxesIn(moov.body)
  if (!find(parts, 'mvhd') || find(parts, 'mvex') || find(parts, 'cmov')) throw new Unusable(BROKEN)
  const track = parts.filter(b => b.type === 'trak').find(b => inside(b.body, 'mdia', 'hdlr').body.toString('latin1', 8, 12) === 'vide')
  if (!track) throw new Unusable('There is no picture in that film. Please choose another.')

  const mdhd = inside(track.body, 'mdia', 'mdhd').body
  const { scale, length } = timesOf(mdhd)
  const seconds = length / scale
  if (!(seconds > 0)) throw new Unusable(BROKEN)
  // Half a second over is a thumb that was slow to press stop.
  if (seconds > MOST_SECONDS + 0.5) throw new Unusable(`That film is ${Math.round(seconds)} seconds long. Please cut it to ${MOST_SECONDS} or fewer.`)

  const stbl = inside(track.body, 'mdia', 'minf', 'stbl').body
  const tables = boxesIn(stbl)
  const { stsd, width, height } = codecOf(inside(stbl, 'stsd').body)
  const pieces = piecesOf(stbl, bytes.length)
  const tkhd = undated(inside(track.body, 'tkhd').body)
  // Whether the phone was held on its side, so that wide is really tall.
  const matrix = tkhd[0] === 1 ? 52 : 40
  const turned = tkhd.readInt32BE(matrix) === 0

  const ftyp = box('ftyp', Buffer.from('isom', 'latin1'), u32(512), Buffer.from('isomiso2avc1mp41', 'latin1'))
  const edits = find(boxesIn(track.body), 'edts')
  // The same boxes, with where the pieces are to be. How long they come to
  // does not depend on that, so they are made twice.
  const made = (first) => {
    let at = first
    const places = pieces.map((p) => { const here = at; at += p.length; return here })
    return box('moov',
      box('mvhd', undated(find(parts, 'mvhd').body)),
      box('trak',
        box('tkhd', tkhd),
        ...(edits ? [box('edts', inside(edits.body, 'elst').whole)] : []),
        box('mdia',
          box('mdhd', undated(mdhd)),
          box('hdlr', u32(0, 0), Buffer.from('vide', 'latin1'), u32(0, 0, 0), Buffer.from('Picture\0', 'latin1')),
          box('minf',
            box('vmhd', u32(1, 0, 0)),
            box('dinf', box('dref', u32(0, 1), box('url ', u32(1)))),
            box('stbl', stsd, ...tables.filter(t => ['stts', 'ctts', 'cslg', 'stss', 'stsc', 'stsz'].includes(t.type)).map(t => t.whole), box('stco', u32(0, places.length), u32(...places)))))))
  }
  const before = ftyp.length + made(0).length + 8
  const all = pieces.reduce((n, p) => n + p.length, 0)
  const out = Buffer.concat([ftyp, made(before), u32(all + 8), Buffer.from('mdat', 'latin1'), ...pieces.map(p => bytes.subarray(p.from, p.from + p.length))])
  return { bytes: out, seconds: Math.round(seconds * 10) / 10, width: turned ? height : width, height: turned ? width : height }
}

// Gives { bytes, seconds, width, height }, or throws what is wrong with it.
export function readFilm(bytes) {
  try {
    return rewrite(bytes)
  } catch (err) {
    // A number that led outside the file.
    if (err instanceof RangeError) throw new Unusable(BROKEN)
    throw err
  }
}
