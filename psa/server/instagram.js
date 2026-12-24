// The PE Department's latest posts on Instagram, by way of Behold
// (https://behold.so/docs/json-feeds), which reads the account and gives
// a list of its posts.
//
// The list is asked for once an hour. The pictures are fetched as well,
// made small and shown from here, so no visitor's browser asks any other
// site for anything. Both are kept in memory and nowhere else. Each good
// list takes the place of the one before, so a post taken down on
// Instagram leaves here, picture and all, as soon as Behold has seen that
// it is gone. If the list cannot be had the last good one stays, though
// not for ever: a post that ought to have gone may be in it.

import crypto from 'node:crypto'
import sharp from 'sharp'
import { dayOf, fullDay } from './days.js'
import { kindOf } from './media/photo.js'
import { INSTAGRAM } from './site.js'

const HOUR = 60 * 60 * 1000
const SHOWN = 6
const SIDE = 480
const PATIENCE_MS = 10 * 1000
const MOST_LIST_BYTES = 1024 * 1024
const MOST_PICTURE_BYTES = 6 * 1024 * 1024
const MOST_POINTS = 40 * 1000 * 1000
// How long the last good list is shown with no other to follow it.
const KEPT_MS = 3 * 24 * HOUR
// When to ask again while there is nothing to show yet. Behold's free plan
// gives 1,200 lists a month, and once an hour is 744 at most.
const SOON = [1, 5, 20].map(minutes => minutes * 60 * 1000)

// Where a feed is, where Behold keeps the pictures, and where a post is.
// Nothing is fetched from anywhere but the first two, and nobody is sent
// anywhere but the third.
export const isFeed = (address) => /^https:\/\/feeds\.behold\.so\/[a-z0-9]{8,40}$/i.test(address)
const isPicture = (address) => isAt(address, /^(?:[a-z0-9-]+\.)?behold\.pictures$/)
const isPost = (address) => isAt(address, /^(?:www\.)?instagram\.com$/)
function isAt(address, host) {
  if (typeof address !== 'string' || address.length > 2000 || !URL.canParse(address)) return false
  const at = new URL(address)
  return at.protocol === 'https:' && host.test(at.hostname) && !at.port && !at.username && !at.password && at.pathname.length > 1
}

// ---- what a post says

// Words that begin with a capital in a caption about a match, and are not
// a person's name or part of one. (May, Will and West are, so they are
// left out.)
export const KNOWN = new Set(`a an and are as at be but by for from has have he her his in is it its me my not of on or our out she so that the their them they this to too up us was we well were what when who with you your
all back both boys brilliant captain captains college come congratulations country day days district done fantastic final finals first fixture fixtures follow form full girls half home house huge last league lots luck lost lower massive match matches mixed more national new next norfolk norwich old open over pe photos played player players prep proud psa regional report result results round school schools score second semi sixth some squad student students suffolk super team teams term thank thanks third today tomorrow tournament trophy under upper vs weekend winners winning won wymondham year
athletics badminton basketball cricket cup equestrian football futsal golf gymnastics hockey netball rounders rowing rugby running sport sporting sports swimming tennis trampolining volleyball
monday tuesday wednesday thursday friday saturday sunday january february july september october november december christmas ii iii iv xi xv vii`.split(/\s+/))
const could = (word = '') => /^[^\p{L}]*\p{Lu}[\p{L}'\u2019-]+/u.test(word) && !/\d/.test(word) && !KNOWN.has(word.toLowerCase().replace(/['\u2019]s\b/, '').replace(/[^\p{L}-]/gu, ''))
// Whether a caption may have somebody's whole name in it: two words next
// to each other that begin with capitals, neither of them known here. It
// is careful rather than right. Pupils are never named in full on this
// site, whatever is written elsewhere.
export function mayName(text) {
  const words = text.split(/\s+/)
  return words.some((word, i) => could(word) && /\p{L}$/u.test(word) && could(words[i + 1]))
}

const MOST_LETTERS = 120
const PICTURES = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1f3fb}-\u{1f3ff}\u200d\ufe0f\u20e3]/gu
const plain = (text) => text.slice(0, 5000).replace(/[#@][\p{L}\p{N}_.]+/gu, ' ').replace(PICTURES, ' ').replace(/\s+/g, ' ').replace(/ ([.,!?])/g, '$1').trim()
const short = (text) => (text.length > MOST_LETTERS ? `${text.slice(0, MOST_LETTERS).replace(/\s+\S*$/, '').replace(/[\s.,;:!?-]+$/, '')}\u2026` : text)
// What a post is said to be, for anyone who cannot see it: what the PE
// Department has said that it shows, or its caption, as far as either goes
// in a breath, or else the day it was posted.
export function wordsOf({ said, film, day }) {
  const text = said.filter(words => typeof words === 'string').map(plain).find(words => /\p{L}{2}/u.test(words) && !mayName(words))
  if (!text) return `${film ? 'A film' : 'A post'} from ${day ? fullDay(day) : 'the PE Department'}`
  return `${film ? 'A film: ' : ''}${short(text)}`
}

// ---- what Behold gives

class Refused extends Error {
  constructor(code) { super('Behold did not give what was asked for'); this.code = code }
}

// The posts in a list that this site can show. A list that is not one, or
// is of some other account, is a fault: it is not the same as no posts.
export function readFeed(list) {
  if (!Array.isArray(list?.posts)) throw new Refused('NOT_A_LIST')
  if (list.username && `@${String(list.username).toLowerCase()}` !== INSTAGRAM.name) throw new Refused('ANOTHER_ACCOUNT')
  return list.posts.flatMap((post) => {
    const { large, medium, full, small } = post?.sizes || {}
    const picture = [large, medium, full, small].map(size => size?.mediaUrl).find(isPicture)
    if (!picture || !isPost(post.permalink) || (post.visibility && post.visibility !== 'visible')) return []
    // Behold writes the time as 2026-12-12T09:30:00+0000.
    const when = Date.parse(String(post.timestamp).replace(/([+-]\d\d)(\d\d)$/, '$1:$2'))
    const film = post.mediaType === 'VIDEO'
    return [{ link: post.permalink, picture, film, words: wordsOf({ said: [post.altText, post.prunedCaption, post.caption], film, day: Number.isNaN(when) ? null : dayOf(when) }) }]
  }).slice(0, SHOWN)
}

// feed   the address of the list, from Behold (settings.js)
export function createInstagram({ feed, now = () => Date.now(), log = console, ask = fetch }) {
  let shown = { posts: [], pictures: new Map(), at: -Infinity }
  let away = false

  // What is at an address, as long as it is no larger than it should be.
  async function fetched(address, accept, most) {
    const res = await ask(address, { headers: { 'Accept': accept, 'User-Agent': 'website/1.0' }, redirect: 'error', signal: AbortSignal.timeout(PATIENCE_MS) })
    if (!res.ok || !res.body) { await res.body?.cancel(); throw new Refused(res.status) }
    const parts = []
    let size = 0
    for await (const part of res.body) {
      size += part.length
      if (size > most) throw new Refused('TOO_LARGE')
      parts.push(part)
    }
    return Buffer.concat(parts)
  }

  // A post with its picture: square and small, and with nothing in the
  // file but the picture. One that is here already is not fetched again.
  async function withPicture({ picture, ...post }) {
    const name = crypto.createHash('sha256').update(new URL(picture).pathname).digest('hex').slice(0, 24)
    let bytes = shown.pictures.get(name)
    if (!bytes) {
      const sent = await fetched(picture, 'image/*', MOST_PICTURE_BYTES)
      if (!['jpeg', 'png', 'webp'].includes(kindOf(sent))) throw new Refused('NOT_A_PICTURE')
      bytes = await sharp(sent, { limitInputPixels: MOST_POINTS }).autoOrient().resize(SIDE, SIDE, { fit: 'cover' }).flatten({ background: '#ffffff' }).webp({ quality: 74, smartSubsample: true }).toBuffer()
    }
    return { ...post, name, side: SIDE, bytes }
  }

  // Asks for the list, and shows it once its pictures are here too. A post
  // whose picture will not come is left out. Says whether there was a list.
  async function refresh() {
    try {
      const list = JSON.parse((await fetched(feed, 'application/json', MOST_LIST_BYTES)).toString('utf8'))
      const all = (await Promise.allSettled(readFeed(list).map(withPicture))).flatMap(({ value }) => value || [])
      // They stand two by two on a phone, where an odd one leaves a gap.
      const posts = all.slice(0, all.length - (all.length % 2))
      shown = { posts: posts.map(({ bytes, ...post }) => post), pictures: new Map(posts.map(p => [p.name, p.bytes])), at: now() }
      away = false
      return true
    } catch (err) {
      // Said once, and not every hour until it comes back.
      if (!away) log.error?.(`The Instagram posts could not be fetched: ${err.code || err.cause?.code || err.name}`)
      away = true
      return false
    }
  }
  const posts = () => (now() - shown.at < KEPT_MS ? shown.posts : [])

  return {
    refresh,
    posts,
    // Now, and then every hour until it is told to stop.
    keepFresh() {
      let timer
      let tries = 0
      const again = async () => {
        const wait = await refresh() || shown.posts.length || tries >= SOON.length ? HOUR : SOON[tries++]
        if (timer !== null) timer = setTimeout(again, wait).unref()
      }
      again()
      return () => { clearTimeout(timer); timer = null }
    },
    // Gives a visitor the picture of a post that is being shown.
    serving(req, res, next) {
      const [, name] = /^([0-9a-f]{24})\.webp$/.exec(req.params.file) || []
      if (!posts().some(p => p.name === name)) return next()
      res.set('Cache-Control', 'private, max-age=3600').set('X-Robots-Tag', 'noindex').type('image/webp').send(shown.pictures.get(name))
    },
  }
}
