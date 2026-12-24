// What becomes of a photograph and a film when they are added (server/media):
// what is kept of each and what is not, what is refused and in what words,
// and how the storage is asked for things.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { MOST_PHOTO_BYTES, Unusable, WIDTHS, kindOf, readPhoto } from '../server/media/photo.js'
import { MOST_FILM_BYTES, MOST_SECONDS, readFilm } from '../server/media/film.js'
import { Away, createBucket } from '../server/media/bucket.js'
import { newName } from '../server/media/index.js'
import { DATED, HIDDEN, NOTE, aFilm, aPhoto, box } from './support/photos.js'

// What is said to whoever chose a file that will not do.
const refused = (words) => (err) => { assert.ok(err instanceof Unusable, `${err.name}: ${err.message}`); assert.match(err.message, words); return true }

// ---- photographs

test('a photograph is kept at three widths, with nothing left in it but the picture', async () => {
  assert.deepEqual(WIDTHS, [480, 960, 1600])
  for (const kind of ['jpeg', 'png', 'webp']) {
    const chosen = await aPhoto({ kind })
    assert.ok(chosen.includes(HIDDEN[0]) && chosen.includes(HIDDEN[1]), 'something is hidden in it to begin with')
    assert.ok((await sharp(chosen).metadata()).exif, 'and where it was taken')
    const kept = await readPhoto(chosen)
    assert.deepEqual([kept.width, kept.height, kept.files.map(f => f.width)], [1600, 1200, [480, 960, 1600]])
    for (const { width, bytes } of kept.files) {
      const { format, exif, xmp, iptc, icc, orientation, ...is } = await sharp(bytes).metadata()
      assert.deepEqual([format, is.width, is.height], ['webp', width, width * 0.75])
      assert.deepEqual([exif, xmp, iptc, icc, orientation], [undefined, undefined, undefined, undefined, undefined])
      for (const hidden of HIDDEN) assert.ok(!bytes.includes(hidden), hidden)
      // A picture and nothing after it.
      assert.deepEqual([bytes.toString('latin1', 0, 4), bytes.toString('latin1', 8, 12), bytes.readUInt32LE(4) + 8], ['RIFF', 'WEBP', bytes.length])
    }
  }
})

test('one taken with a phone on its side is turned the right way up', async () => {
  // The sun is on the right, and the grass is at the foot.
  const at = async ({ files }, x, y) => [...await sharp(files[0].bytes).extract({ left: x, top: y, width: 1, height: 1 }).raw().toBuffer()]
  for (const turned of [false, true]) {
    const kept = await readPhoto(await aPhoto({ turned }))
    assert.deepEqual([kept.width, kept.height], [1600, 1200], String(turned))
    const [[sun], [, grass, less]] = [await at(kept, 384, 162), await at(kept, 440, 330)]
    assert.ok(sun > 230 && grass > less + 30, String(turned))
  }
})

test('one is never made larger than it was, nor kept if it is too small to be shown well', async () => {
  assert.deepEqual((await readPhoto(await aPhoto({ width: 1000, height: 700 }))).files.map(f => f.width), [480, 960, 1000])
  assert.deepEqual((await readPhoto(await aPhoto({ width: 480, height: 700 }))).files.map(f => f.width), [480])
  await assert.rejects(readPhoto(await aPhoto({ width: 479, height: 700 })), refused(/^That picture is too small to be shown well\. It is 479 pixels across, and needs 480 or more\.$/))
})

test('one that is a long strip is refused, as it was held and not as it lies in its file', async () => {
  for (const [shape, words] of [[{ width: 3500, height: 500 }, /^That picture is a long strip, too low to be shown well\. Please cut it/], [{ width: 600, height: 2000 }, /^That picture is a long strip, too narrow to be shown well/], [{ width: 3500, height: 500, turned: true }, /too low/], [{ width: 600, height: 2000, turned: true }, /too narrow/]]) {
    await assert.rejects(readPhoto(await aPhoto(shape)), refused(words), JSON.stringify(shape))
  }
  // As wide as a phone's widest view, and as high as a screen of one.
  assert.deepEqual((await readPhoto(await aPhoto({ width: 3000, height: 560 }))).files.map(f => f.width), WIDTHS)
  assert.deepEqual((await readPhoto(await aPhoto({ width: 600, height: 1300 }))).files.map(f => f.width), [480, 600])
})

test('it is seen which part of one matters, for a place of another shape', async () => {
  const wide = { width: 1600, height: 700 }
  assert.equal((await readPhoto(await aPhoto({ ...wide, sun: 0.9 }))).focus, 'right')
  assert.equal((await readPhoto(await aPhoto({ ...wide, sun: 0.1 }))).focus, 'left')
  assert.match((await readPhoto(await aPhoto({ width: 700, height: 1600 }))).focus, /^(top|middle|bottom)$/)
})

test('a file is known by what is in it and not by its name, and one that will not do says why', async () => {
  assert.equal(MOST_PHOTO_BYTES, 15 * 1024 * 1024)
  for (const kind of ['jpeg', 'png', 'webp']) assert.equal(kindOf(await aPhoto({ kind, width: 60, height: 40 })), kind)
  const drawing = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900"><image href="/etc/passwd"/></svg>')
  const gif = Buffer.from('GIF89a\x20\x03\x20\x03')
  for (const other of [Buffer.alloc(0), Buffer.from('Not a picture'), drawing, gif, Buffer.from('%PDF-1.7'), aFilm().bytes]) {
    await assert.rejects(readPhoto(other), refused(/^That is not a photograph the site can use\. Please choose a JPEG, a PNG or a WebP\.$/))
  }
  const heic = Buffer.concat([box('ftyp', Buffer.from('heic\0\0\0\0mif1heic')), Buffer.alloc(400)])
  await assert.rejects(readPhoto(heic), refused(/HEIC picture.*choose it from your photo library/))
  const whole = await aPhoto()
  await assert.rejects(readPhoto(whole.subarray(0, whole.length / 2)), refused(/^That file is damaged/))
  await assert.rejects(readPhoto(Buffer.concat([whole.subarray(0, 40), Buffer.alloc(3000, 7)])), refused(/^That file is damaged/))
})

test('a small file with a vast picture in it is refused before it is opened', async () => {
  const vast = await sharp({ create: { width: 15000, height: 9000, channels: 3, background: '#633053' } }).png({ compressionLevel: 9 }).toBuffer()
  assert.ok(vast.length < 1024 * 1024)
  await assert.rejects(readPhoto(vast), refused(/^That picture is too large\. Please save a smaller copy of it/))
  // And the next is read as though it had not been there.
  assert.equal((await readPhoto(await aPhoto())).files.length, 3)
})

// ---- films

// A box somewhere inside a film, by the way to it.
function inside(bytes, ...path) {
  let part = bytes
  for (const type of path) {
    let at = 0
    while (part.toString('latin1', at + 4, at + 8) !== type) { at += part.readUInt32BE(at); assert.ok(at + 8 <= part.length, type) }
    part = part.subarray(at + 8, at + part.readUInt32BE(at))
  }
  return part
}

test('a film is kept with nothing in it but the picture: no sound, and not where, when or on what', () => {
  const chosen = aFilm({ seconds: 4 })
  for (const hidden of [...HIDDEN, NOTE, DATED, chosen.noise]) assert.ok(chosen.bytes.includes(hidden))
  const { bytes, ...is } = readFilm(chosen.bytes)
  assert.deepEqual(is, { seconds: 4, width: 1920, height: 1080 })
  for (const hidden of [...HIDDEN, NOTE, DATED, chosen.noise, 'soun', 'mp4a', 'udta', 'meta', '\u00a9', 'Inv!', 'note']) assert.ok(!bytes.includes(typeof hidden === 'string' ? Buffer.from(hidden, 'latin1') : hidden), String(hidden))
  // The pictures are the same, one after another, and are where it says,
  // each as long as it says.
  assert.ok(bytes.includes(chosen.frames))
  const [table, lengths] = ['stco', 'stsz'].map(type => inside(bytes, 'moov', 'trak', 'mdia', 'minf', 'stbl', type))
  assert.deepEqual([table.readUInt32BE(4), lengths.readUInt32BE(8)], [chosen.pairs.length, 8])
  for (const [i, pair] of chosen.pairs.entries()) {
    const at = table.readUInt32BE(8 + i * 4)
    assert.deepEqual(bytes.subarray(at, at + pair.length), pair)
    assert.equal(lengths.readUInt32BE(12 + i * 8) + lengths.readUInt32BE(16 + i * 8), pair.length)
  }
  // One with nothing beside its pictures is not changed at all.
  assert.ok(readFilm(aFilm({ notes: false }).bytes).bytes.includes(chosen.frames))
})

test('what was cut off a film and is still in it is not taken, but a slow start is', () => {
  const seconds = 10
  for (const shows of [[[3, 7]], [[0, 6]], [[2, 5]], [[0, 3], [6, 4]], [[-1, 10]], [[0.5, 9.5]]]) assert.throws(() => readFilm(aFilm({ seconds, shows }).bytes), refused(/^That film has been shortened, and what was cut off is still inside its file.*Please export it as a new film/), JSON.stringify(shows))
  // All of it, all but a picture or two, all of it after a wait, all of it
  // in two halves, and a list that says nothing.
  for (const shows of [[[0, 10]], [[0.1, 9.9]], [[0, 9.8]], [[-1, 2], [0, 10]], [[0, 5], [5, 5]], [[0, 0]], []]) assert.equal(readFilm(aFilm({ seconds, shows }).bytes).seconds, 10, JSON.stringify(shows))
})

test('a small film cannot say that it is a vast one', () => {
  // The same stretch of it, again and again.
  assert.throws(() => readFilm(aFilm({ repeats: true, pictures: 400 }).bytes), refused(/^That film is damaged/))
  // And a file of nothing but empty boxes is let go of at once.
  const empty = Buffer.concat(Array.from({ length: 5000 }, () => box('free')))
  assert.throws(() => readFilm(empty), refused(/^That film is damaged/))
  // How long it is comes from its pictures, and not from what it says.
  const long = aFilm({ seconds: 42, sound: false }).bytes
  const says = long.indexOf('mdhd') + 4 + 16
  long.writeUInt32BE(4 * 600, says)
  assert.throws(() => readFilm(long), refused(/^That film is 42 seconds long/))
})

test('it can begin to play before all of it has arrived', () => {
  const chosen = aFilm().bytes
  assert.ok(chosen.indexOf('mdat') < chosen.indexOf('moov'), 'a phone writes the pictures first')
  const { bytes } = readFilm(chosen)
  assert.deepEqual([bytes.indexOf('ftyp'), bytes.indexOf('moov') < bytes.indexOf('mdat')], [4, true])
})

test('one taken with a phone on its side keeps its turn', () => {
  const { bytes, width, height } = readFilm(aFilm({ turned: true }).bytes)
  assert.deepEqual([width, height], [1080, 1920])
  assert.deepEqual([...Array(4)].map((_, i) => inside(bytes, 'moov', 'trak', 'tkhd').readInt32BE(40 + i * 4)), [0, 0x10000, 0, -0x10000])
})

test('a film may be half a minute long, in what every phone can play, and is told what is wrong if not', () => {
  assert.deepEqual([MOST_SECONDS, MOST_FILM_BYTES], [30, 60 * 1024 * 1024])
  assert.equal(readFilm(aFilm({ seconds: 30 }).bytes).seconds, 30)
  assert.throws(() => readFilm(aFilm({ seconds: 42 }).bytes), refused(/^That film is 42 seconds long\. Please make one of 30 or fewer\.$/))
  assert.throws(() => readFilm(aFilm({ seconds: 0.4 }).bytes), refused(/^That film is less than a second long/))
  assert.throws(() => readFilm(aFilm({ codec: 'hvc1' }).bytes), refused(/^That film is in HEVC.*Most Compatible/))
  assert.throws(() => readFilm(aFilm({ codec: 'av01' }).bytes), refused(/^That film is of a kind that not every phone can play/))
  assert.throws(() => readFilm(aFilm({ profile: 110 }).bytes), refused(/^That film is of a kind that not every phone can play/))
  assert.throws(() => readFilm(aFilm({ seconds: 0 }).bytes), refused(/^That film is damaged/))
  assert.equal(readFilm(aFilm({ sound: false }).bytes).seconds, 4)
  for (const other of [Buffer.alloc(0), Buffer.from('Not a film at all'), Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1]), aFilm({ said: 'RIFF' }).bytes]) assert.throws(() => readFilm(other), refused(/^That is not a film the site can use/))
  const sounds = aFilm().bytes
  sounds.write('soun', sounds.indexOf('vide'), 'latin1')
  assert.throws(() => readFilm(sounds), refused(/^There is no picture in that film/))
})

test('a damaged film is said to be one, wherever the damage is, and is never more than was sent', () => {
  const { bytes } = aFilm({ turned: true })
  // The same slips every time, so that a failure can be looked into.
  let seed = 23
  const any = (n) => { seed = (seed * 1103515245 + 12345) % 2 ** 31; return seed % n }
  const from = bytes.indexOf('moov') - 4
  let [read, said] = [0, 0]
  for (let i = 0; i < 1500; i++) {
    const slip = Buffer.from(bytes)
    for (let n = 0; n < 3; n++) slip[from + any(bytes.length - from)] = any(256)
    try {
      assert.ok(readFilm(slip).bytes.length <= bytes.length + 200)
      read += 1
    } catch (err) {
      assert.ok(err instanceof Unusable, `${i}: ${err.stack}`)
      said += 1
    }
  }
  assert.ok(read > 100 && said > 100, `${read} read, ${said} refused`)
  for (let cut = 0; cut < bytes.length; cut += 37) assert.throws(() => readFilm(bytes.subarray(0, cut)), Unusable, String(cut))
})

// ---- the storage

const KEYS = { name: 'an-invented-bucket', endpoint: 'https://storage.example.org', region: 'auto', keyId: 'an-invented-id', key: 'an invented secret key' }
// A storage that answers what it is told to, in turn, and keeps what it
// was asked.
function storage(...answers) {
  const asked = []
  const fetch = async (req) => {
    asked.push({ method: req.method, url: req.url, headers: Object.fromEntries(req.headers), body: req.body ? Buffer.from(await req.arrayBuffer()) : null })
    const answer = answers.length > 1 ? answers.shift() : answers[0]
    if (answer instanceof Error) throw answer
    return answer()
  }
  return { asked, bucket: createBucket(KEYS, { fetch, pause: 1 }) }
}

test('the storage is asked in the way it expects, signed, and with its key kept out of what is sent', async () => {
  const { asked, bucket } = storage(() => new Response('its bytes', { status: 200 }))
  await bucket.put('a-480.webp', Buffer.from('a picture'), 'image/webp')
  assert.deepEqual(await bucket.get('a-480.webp'), Buffer.from('its bytes'))
  await bucket.remove('a-480.webp')
  assert.deepEqual(asked.map(a => `${a.method} ${a.url}`), ['PUT', 'GET', 'DELETE'].map(how => `${how} https://an-invented-bucket.storage.example.org/a-480.webp`))
  assert.deepEqual([asked[0].body, asked[0].headers['content-type']], [Buffer.from('a picture'), 'image/webp'])
  for (const a of asked) {
    assert.match(a.headers.authorization, /^AWS4-HMAC-SHA256 Credential=an-invented-id\/\d{8}\/auto\/s3\/aws4_request, SignedHeaders=[a-z0-9;-]+, Signature=[0-9a-f]{64}$/)
    assert.doesNotMatch(JSON.stringify(a.headers), /secret/)
  }
})

test('part of a film is asked for as the visitor asked, and passed on as it arrives', async () => {
  const { asked, bucket } = storage(() => new Response('part', { status: 206, headers: { 'content-length': '4', 'content-range': 'bytes 2-5/90' } }))
  const got = await bucket.open('a.mp4', 'bytes=2-5')
  assert.equal(asked[0].headers.range, 'bytes=2-5')
  assert.deepEqual([got.status, got.length, got.range, await new Response(got.body).text()], [206, '4', 'bytes 2-5/90', 'part'])
  // If there is no such part, what the storage said of that is its own.
  const beyond = await storage(() => new Response('<Error>an invented bucket</Error>', { status: 416, headers: { 'content-range': 'bytes */90', 'content-length': '34' } })).bucket.open('a.mp4', 'bytes=95-')
  assert.deepEqual(beyond, { status: 416, length: null, range: 'bytes */90', body: null })
})

test('what is not there is nothing to worry about, and is not asked for twice', async () => {
  const { asked, bucket } = storage(() => new Response('<Error/>', { status: 404 }))
  assert.equal(await bucket.get('a-480.webp'), null)
  assert.equal(await bucket.open('a.mp4'), null)
  await bucket.remove('a.mp4')
  assert.equal(asked.length, 3)
})

test("a moment's trouble is waited out, and anything longer is said without a word of what it said", async () => {
  const [ok, busy, lost] = [() => new Response('here', { status: 200 }), () => new Response('a secret matter', { status: 503 }), new TypeError('fetch failed for an invented secret key')]
  const soon = storage(busy, lost, ok)
  assert.deepEqual(await soon.bucket.get('a-480.webp'), Buffer.from('here'))
  assert.equal(soon.asked.length, 3)
  for (const [answer, code, times] of [[busy, 'STORAGE_503', 3], [lost, 'STORAGE_AWAY', 3], [Object.assign(new Error('too slow'), { name: 'TimeoutError' }), 'STORAGE_SLOW', 3], [() => new Response('a secret matter', { status: 403 }), 'STORAGE_403', 1]]) {
    const { asked, bucket } = storage(answer)
    await assert.rejects(bucket.put('a-480.webp', Buffer.from('x'), 'image/webp'), (err) => { assert.ok(err instanceof Away); assert.deepEqual([err.code, err.message], [code, 'The storage could not be reached']); return true })
    assert.equal(asked.length, times, code)
  }
})

test('one that never answers is waited for only so long, and longer for a film', async () => {
  const asked = []
  // As fetch does it: what it is told to stop by is given to it, and not
  // to what it is asked for.
  const fetch = (req, { signal } = {}) => new Promise((resolve, reject) => { asked.push(performance.now()); signal?.addEventListener('abort', () => reject(signal.reason)) })
  const given = async (patience, work) => {
    asked.length = 0
    const from = performance.now()
    const bucket = createBucket(KEYS, { fetch, pause: 1, patience })
    let late
    const tooLate = new Promise((resolve) => { late = setTimeout(resolve, 20_000, 'still waiting') })
    const out = await Promise.race([work(bucket).then(() => 'answered', err => err.code), tooLate])
    clearTimeout(late)
    return [out, asked.length, performance.now() - from]
  }
  // Each is given up on long before the other's time would be up, or not
  // until well after it, so that a busy machine makes no difference.
  const HOUR = 60 * 60 * 1000
  for (const [patience, least, works] of [
    [{ short: 30, long: HOUR }, 85, [b => b.get('a-480.webp'), b => b.remove('a.mp4')]],
    [{ short: 1, long: 90 }, 265, [b => b.open('a.mp4'), b => b.put('a.mp4', Buffer.alloc(6e6), 'video/mp4')]],
  ]) for (const work of works) {
    const [out, times, ms] = await given(patience, work)
    assert.deepEqual([out, times], ['STORAGE_SLOW', 3])
    assert.ok(ms >= least, `${Math.round(ms)} ms`)
  }
})

test("no file's name could be guessed", () => {
  const names = new Set(Array.from({ length: 500 }, newName))
  assert.equal(names.size, 500)
  for (const n of names) assert.match(n, /^[a-z2-9]{24}$/)
})
