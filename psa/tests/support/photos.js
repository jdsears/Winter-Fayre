// Photographs and a film for the tests, drawn here from plain shapes and
// numbers: nobody is in any of them, and none is a file in the repository.
// Each carries what a phone hides in its own, so that a test can show that
// it does not stay there.

import sharp from 'sharp'
import { addFilm, addPhoto } from '../../server/admin/photographs.js'
import { createMedia } from '../../server/media/index.js'

// What is hidden in them: nowhere near anywhere, on nobody's phone.
export const HIDDEN = ['Invented Telephone 9', "Ottoline's phone", '+52.5680+001.1160', '2026:12:23']

// A field under a sky with a sun to one side of it, as a camera would
// write it.
//   kind    jpeg, png or webp
//   turned  as a phone held on its side does it: the picture lying down,
//           and a note of which way is up
export async function aPhoto({ width = 2000, height = 1500, kind = 'jpeg', turned = false, sun = 0.8, sky = '#7a4f86' } = {}) {
  const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="${sky}"/>
    <circle cx="${width * sun}" cy="${height * 0.45}" r="${height * 0.09}" fill="#ffe9b0"/>
    <rect y="${height * 0.66}" width="100%" height="${height * 0.34}" fill="#3f6a35"/>
    <path d="M${width * 0.3} ${height}L${width * 0.45} ${height * 0.66}h${width * 0.06}L${width * 0.5} ${height}z" fill="#c9b27a"/>
  </svg>`
  let picture = sharp(Buffer.from(drawing)).flatten({ background: sky })
  if (turned) picture = sharp(await picture.rotate(270).png().toBuffer())
  return picture.withMetadata({ orientation: turned ? 6 : 1 }).withExif({
    IFD0: { Make: 'Invented', Model: HIDDEN[0], Artist: HIDDEN[1] },
    IFD2: { DateTimeOriginal: `${HIDDEN[3]} 09:30:00` },
    IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '52/1 34/1 5/1', GPSLongitudeRef: 'E', GPSLongitude: '1/1 6/1 57/1' },
  }).toFormat(kind).toBuffer()
}

// ---- a film

const u16 = (...n) => { const b = Buffer.alloc(n.length * 2); n.forEach((v, i) => b.writeUInt16BE(v, i * 2)); return b }
const u32 = (...n) => { const b = Buffer.alloc(n.length * 4); n.forEach((v, i) => b.writeUInt32BE(v, i * 4)); return b }
const text = (s) => Buffer.from(s, 'latin1')
export function box(type, ...parts) {
  const body = Buffer.concat(parts)
  return Buffer.concat([u32(body.length + 8), text(type), body])
}
// 9 in the morning on 23 December 2026, as these files count: in seconds
// since 1904.
const WHEN = 3881466000
export const DATED = u32(WHEN)
const SQUARE = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000]
const QUARTER = [0, 0x10000, 0, 0xffff0000, 0, 0, 0, 0, 0x40000000]

// A unit of a picture: its length, what it is, and what is in it.
const unit = (kind, what) => Buffer.concat([u32(what.length + 1), Buffer.from([0x60 | kind]), text(what)])
// What a camera may write beside a picture, unseen.
export const NOTE = `the place ${HIDDEN[2]} and the time`

// The pictures in it, each a run of one letter, two to a piece and with a
// piece of sound after each, as a phone writes them. No browser could play
// it: what is tested is what is kept, what is left out, and where.
//   codec    what it is made with
//   said     the four letters its first box begins with
//   notes    whether there are any beside its pictures
//   shows    the parts of it to show, each [from, how long] in seconds, as
//            when it has been cut short and not made again
//   repeats  whether every piece is said to be the first one
export function aFilm({ seconds = 4, pictures = 8, codec = 'avc1', turned = false, sound = true, said = 'ftyp', profile = 100, notes = true, shows = null, repeats = false } = {}) {
  const frames = Array.from({ length: pictures }, (_, i) => unit(i ? 1 : 5, String.fromCharCode(65 + (i % 26)).repeat(20 + (i % 9))))
  const written = notes ? frames.map((frame, i) => Buffer.concat([...(i ? [] : [unit(9, 'x')]), unit(6, NOTE), frame])) : frames
  const inPairs = list => Array.from({ length: Math.ceil(pictures / 2) }, (_, i) => Buffer.concat(list.slice(i * 2, i * 2 + 2)))
  const pairs = inPairs(written)
  const noise = text('(this is the sound of it)')
  const first = box(said, text('qt  '), u32(0), text('qt  '))
  const starts = { picture: [], sound: [] }
  let at = first.length + 8
  const pieces = pairs.flatMap((pair) => {
    starts.picture.push(repeats ? first.length + 8 : at)
    starts.sound.push(at + pair.length)
    at += pair.length + noise.length
    return [pair, noise]
  })
  const track = (handler, matrix, entry, sizes, perPiece, from) => box('trak',
    box('tkhd', u32(1, WHEN, WHEN, 1, 0, seconds * 600, 0, 0), u16(0, 0, 0, 0), u32(...matrix, 1920 * 65536, 1080 * 65536)),
    ...(shows ? [box('edts', box('elst', u32(0, shows.length, ...shows.flatMap(([start, long]) => [long * 600, start < 0 ? 0xffffffff : start * 600, 0x10000]))))] : []),
    box('mdia',
      box('mdhd', u32(0, WHEN, WHEN, 600, seconds * 600, 0)),
      box('hdlr', u32(0, 0), text(handler), u32(0, 0, 0), text(`${HIDDEN[0]}\0`)),
      box('minf',
        handler === 'vide' ? box('vmhd', u32(1, 0, 0)) : box('smhd', u32(0, 0)),
        box('stbl',
          box('stsd', u32(0, 1), entry),
          box('stts', u32(0, 1, sizes.length, (seconds * 600) / sizes.length)),
          box('stsc', u32(0, 1, 1, perPiece, 1)),
          box('stsz', u32(0, 0, sizes.length, ...sizes)),
          box('stco', u32(0, from.length, ...from))))))
  const maker = Buffer.alloc(32)
  maker.write(HIDDEN[0], 1, 'latin1')
  const picture = box(codec, u32(0), u16(0, 1), text('Inv!'), u32(0, 0, 0), u16(1920, 1080), u32(0x480000, 0x480000, 0), u16(1), maker, u16(24, 0xffff),
    box('avcC', Buffer.from([1, profile, 0, 40, 255, 224, 0]), text('how it is made')), box('note', text(HIDDEN[1])))
  const moov = box('moov',
    box('mvhd', u32(0, WHEN, WHEN, 600, seconds * 600, 0x10000), u16(0x100, 0), u32(0, 0, ...SQUARE, 0, 0, 0, 0, 0, 0, 3)),
    ...(sound ? [track('soun', SQUARE, box('mp4a', u32(0), u16(0, 1), u32(0, 0), u16(2, 16, 0, 0), u32(48000 * 65536 % 2 ** 32)), pairs.map(() => noise.length), 1, starts.sound)] : []),
    track('vide', turned ? QUARTER : SQUARE, picture, written.map(f => f.length), 2, starts.picture),
    box('udta', box('\u00a9xyz', u16(HIDDEN[2].length, 0x15c7), text(HIDDEN[2])), box('\u00a9mak', text('Invented')), box('\u00a9nam', text(HIDDEN[1]))),
    box('meta', text(`com.apple.quicktime.location.ISO6709 ${HIDDEN[2]} ${HIDDEN[3]}`)))
  return { bytes: Buffer.concat([first, box('mdat', ...pieces), moov]), frames: Buffer.concat(frames), pairs: inPairs(frames), noise }
}

// ---- on the pages

const WHO = { id: null, name: 'Peregrine Quill', role: 'editor' }
// What each shows, its size, and where the light in it is.
const ALBUM = [
  { width: 2000, height: 1500, words: 'Two hockey teams shake hands on the AstroTurf as the sun goes down behind the floodlights, with the pavilion a long way off.' },
  { width: 1500, height: 2000, sun: 0.5, sky: '#6b4a7c', words: 'Someone in a College coat by the touchline.' },
  { width: 2400, height: 1200, sun: 0.2, sky: '#8a5570', words: 'The pavilion from the far side of the cricket square.' },
  { width: 700, height: 500, sun: 0.6, sky: '#5d4f80', words: 'A scoreboard.' },
]

// A photograph in every place there is for one, and beside something in
// every list that may have them, some with one and some without: put
// there as the admin does it. The first is in the most places, has a film,
// and is between two paragraphs of a story besides. It is run after
// fillWithInvented (invented.js), and gives the numbers they were given.
export async function fillWithPhotographs({ db, bucket }) {
  const desk = { media: createMedia({ db, bucket }), change: db.together }
  const ids = []
  for (const { words, ...how } of ALBUM) ids.push(await addPhoto(desk, { bytes: await aPhoto(how), words, who: WHO }))
  const [match, coat, pavilion, board] = ids
  await addFilm(desk, { id: match, bytes: aFilm().bytes, who: WHO })
  for (const [key, id] of Object.entries({ 'home-sport': match, 'story-welcome': coat, 'story-facilities': pavilion, 'events-top': match, 'alumni-then': coat })) await db.rows('insert into places (key, photograph_id) values ($1, $2)', [key, id])
  for (const [slug, id] of [['table-tennis-tables', match], ['cricket-covers', pavilion], ['colours-legacy-fund', coat]]) await db.rows('update projects set photograph_id = $2 where slug = $1', [slug, id])
  for (const [speaker, id] of [['Parent', coat], ['Old Wymondhamian', board]]) await db.rows('update quotes set photograph_id = $2 where speaker = $1', [speaker, id])
  for (const [role, id] of [['Chair', coat], ['Treasurer and trustee', match]]) await db.rows('update committee set photograph_id = $2 where role = $1', [role, id])
  await db.rows("update stories set photograph_id = $1, body = body || $2 where slug = 'an-invented-story'", [pavilion, `\n\n[photo ${match}]\n\nAnd so to tea.`])
  await db.rows("insert into stories (slug, title, summary, photograph_id, published_at) values ('one-with-no-page', 'One with a scoreboard', 'It has no page of its own.', $1, now() - interval '9 days')", [board])
  await db.rows("insert into stories (slug, title, summary, body, published_at) values ('one-with-no-photograph', 'One with no photograph', '', 'Nothing was seen.', now() - interval '12 days')")
  return { match, coat, pavilion, board }
}
