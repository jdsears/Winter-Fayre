// Passwords: what is kept of one, whether another is the same, and why
// one would be too easy to guess.
//
// What is kept is what scrypt makes of it, with a salt of its own. It
// takes a good deal of memory and a moment of time, so that somebody with
// a copy of the database could try very few. For the same reason only two
// are worked out here at once. A few more wait their turn and any beyond
// those are turned away, so that a flood of guesses cannot use up what the
// rest of the site needs.

import crypto from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(crypto.scrypt)
// 32 MB and about a quarter of a second for each.
const COST = { N: 2 ** 15, r: 8, p: 3 }
const LONG = 32

export const FEWEST = 12
export const MOST = 200
export const TOO_MANY = 'too many at once'

// The same password, however a phone has written its letters down, and
// without the space that one adds after a word it has suggested.
const asTyped = (text) => String(text ?? '').normalize('NFKC').trim()

const make = (password, salt, { N, r, p }) => scrypt(password, salt, LONG, { N, r, p, maxmem: 256 * N * r })
const written = ({ N, r, p }, salt, made) => ['scrypt', N, r, p, salt.toString('base64url'), made.toString('base64url')].join('$')

export function createPasswords({ atOnce = 2, waiting = 30, cost = COST } = {}) {
  let busy = 0
  const line = []
  async function inTurn(work) {
    if (busy < atOnce) busy += 1
    else if (line.length >= waiting) throw Object.assign(new Error(TOO_MANY), { code: TOO_MANY })
    else await new Promise(resolve => { line.push(resolve) })
    // Whoever is next takes this one's place, and nobody slips in between.
    try { return await work() } finally { const next = line.shift(); if (next) next(); else busy -= 1 }
  }
  // For an address nobody has, or someone with no password: as long to
  // work out as any other, and the same as none.
  const nobodys = written(cost, crypto.randomBytes(16), crypto.randomBytes(LONG))

  return {
    // What to keep of a password.
    async keep(password) {
      const salt = crypto.randomBytes(16)
      return written(cost, salt, await inTurn(() => make(asTyped(password), salt, cost)))
    },
    // Whether this is the password that something was kept of. It takes as
    // long whether or not anything was.
    async isIt(password, kept) {
      const [, N, r, p, salt, hash] = (kept || nobodys).split('$')
      const made = await inTurn(() => make(asTyped(password).slice(0, MOST + 1), Buffer.from(salt, 'base64url'), { N: Number(N), r: Number(r), p: Number(p) }))
      return crypto.timingSafeEqual(made, Buffer.from(hash, 'base64url')) && Boolean(kept)
    },
  }
}

// What a stranger who knows the site would try first, and the examples
// that everyone has read.
const GUESSED = ['wymondham', 'college', 'parentstaffassociation', 'morley', 'norfolk', 'norwich', 'psa', 'sports', 'sport', 'football', 'cricket', 'rugby', 'netball', 'hockey', 'tennis', 'pavilion', 'website', 'password', 'passw', 'letmein', 'welcome', 'admin', 'owner', 'editor', 'iloveyou', 'sunshine', 'princess', 'monkey', 'dragon', 'charlie', 'england', 'correcthorsebatterystaple', 'threerandomwords', 'applenemobiro', 'coffeetrainfish']
const ROWS = ['abcdefghijklmnopqrstuvwxyz', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'].flatMap(row => [row, [...row].reverse().join('')])
// Letters written as the figures and signs that look like them.
const LIKE = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' }

// The letters of a password that are not part of something anyone would
// try, of whatever alphabet.
function ownLetters(password, names) {
  const known = [...names, ...GUESSED].sort((a, b) => b.length - a.length)
  const left = (text) => {
    let letters = text.replace(/[^\p{L}]/gu, '')
    for (const word of known) letters = letters.replaceAll(word, '')
    for (const row of ROWS) {
      for (let from = 0; from + 4 <= row.length; from++) {
        for (let to = row.length; to >= from + 4; to--) letters = letters.replaceAll(row.slice(from, to), '')
      }
    }
    return new Set(letters).size
  }
  const lower = password.toLowerCase()
  return Math.min(left(lower), left(lower.replace(/[013457@$!]/g, c => LIKE[c])))
}

// Why a password will not do, in words for whoever typed it, or null.
// There are no rules about capitals and signs: they make one harder to
// remember and very little harder to guess.
//   who   whose it is to be: { name, email }
export function whyNot(password, { name = '', email = '' } = {}) {
  const typed = asTyped(password)
  if (!typed) return 'Please type a password.'
  if (typed.length < FEWEST) return `That is ${typed.length} letters long. Please make it ${FEWEST} or more.`
  if (typed.length > MOST) return `Please keep it to ${MOST} letters or fewer.`
  const names = `${name} ${email}`.toLowerCase().split(/[^\p{L}]+/u).filter(w => w.length > 2)
  if (ownLetters(typed, names) < 4) return 'That one would be too easy to guess. Three words that have nothing to do with you, the College or each other do well.'
  return null
}
