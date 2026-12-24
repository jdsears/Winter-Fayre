// A photograph as it comes from someone's phone, made ready for the site:
// turned the right way up, kept at three widths, and with nothing left in
// its file but the picture. A camera writes into a photograph where and
// when it was taken and on whose phone. None of that is copied.

import sharp from 'sharp'

export const MOST_PHOTO_BYTES = 15 * 1024 * 1024
export const WIDTHS = [480, 960, 1600]
// The largest any phone takes is about this many points. A small file can
// hold a far larger picture than that, made to use up a server's memory.
const MOST_POINTS = 120 * 1000 * 1000
// How many times as wide as it is high one may be, and how many times as
// high as it is wide. A phone's widest view is within these. A longer strip
// would be a thread across a page, or a page by itself.
const STRIP = { wide: 6, high: 3 }

// What is wrong with a file, in words for whoever chose it.
export class Unusable extends Error {}

const starts = (bytes, at, text) => bytes.toString('latin1', at, at + text.length) === text
// What a file is, by what is in it. Its name may say anything.
export function kindOf(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg'
  if (bytes[0] === 0x89 && starts(bytes, 1, 'PNG\r\n\x1a\n')) return 'png'
  if (starts(bytes, 0, 'RIFF') && starts(bytes, 8, 'WEBP')) return 'webp'
  if (starts(bytes, 4, 'ftyp')) return /^(heic|heix|heim|heis|hevc|hevx|mif1|msf1)$/.test(bytes.toString('latin1', 8, 12)) ? 'heic' : 'film'
  return null
}

const NOT_ONE = 'That is not a photograph the site can use. Please choose a JPEG, a PNG or a WebP.'
const HEIC = 'That is a HEIC picture, which the site cannot read. On an iPhone, choose it from your photo library and not from Files, and the phone turns it into one that it can. Or save it as a JPEG first.'
const BROKEN = 'That file is damaged, so it cannot be used. Please try the photograph again, or another one.'

// Where in a picture the eye goes, so that it is still there when a place
// on the site is a different shape. An editor can say otherwise.
async function focusIn(image, { width, height }) {
  const side = 200
  const { info } = await image.clone().resize(side, side, { fit: 'cover', position: sharp.strategy.attention }).toBuffer({ resolveWithObject: true })
  // Said in points of the whole picture, made just large enough to cover
  // the square.
  const scale = side / Math.min(width, height)
  const [x, y] = [info.attentionX / (width * scale), info.attentionY / (height * scale)]
  if (width > height) return x < 0.38 ? 'left' : x > 0.62 ? 'right' : 'middle'
  return y < 0.38 ? 'top' : y > 0.62 ? 'bottom' : 'middle'
}

// One at a time, since each needs a good deal of memory while it is made.
let last = Promise.resolve()
const inTurn = (work) => { const mine = last.then(work); last = mine.catch(() => {}); return mine }

// Gives { width, height, focus, files: [{ width, bytes }] }, or throws
// what is wrong with it.
export const readPhoto = (bytes) => inTurn(async () => {
  const kind = kindOf(bytes)
  if (!kind || kind === 'film') throw new Unusable(NOT_ONE)
  let data
  let info
  try {
    // As the camera says that it was held.
    const { width, height } = (await sharp(bytes, { limitInputPixels: MOST_POINTS }).metadata()).autoOrient
    if (width > height * STRIP.wide || height > width * STRIP.high) throw new Unusable(`That picture is a long strip, ${width > height ? 'too low' : 'too narrow'} to be shown well. Please cut it to a shape more like a photograph, and choose that.`)
    ;({ data, info } = await sharp(bytes, { failOn: 'error', limitInputPixels: MOST_POINTS })
      .autoOrient()
      .resize({ width: WIDTHS.at(-1), withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true }))
  } catch (err) {
    if (err instanceof Unusable) throw err
    if (/pixel limit/i.test(err.message)) throw new Unusable('That picture is too large. Please save a smaller copy of it, about 4,000 pixels across, and choose that.')
    throw new Unusable(kind === 'heic' ? HEIC : BROKEN)
  }
  if (info.width < WIDTHS[0]) throw new Unusable(`That picture is too small to be shown well. It is ${info.width} pixels across, and needs ${WIDTHS[0]} or more.`)
  const whole = sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
  const widths = [...new Set([...WIDTHS.filter(w => w < info.width), info.width])]
  const files = []
  for (const width of widths) files.push({ width, bytes: await whole.clone().resize({ width }).webp({ quality: 78, smartSubsample: true }).toBuffer() })
  return { width: info.width, height: info.height, focus: await focusIn(whole, info), files }
})
