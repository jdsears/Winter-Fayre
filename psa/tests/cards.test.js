// The cards that links to the site bring with them where they are shared
// (assets/cards/, server/render/cards.js): one for each page that is open
// from the start, that says what the page is called, and is light enough
// for a message.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { readPictures } from '../server/assets.js'
import { PAGES, pageByKey } from '../server/pages.js'
import { SITE } from '../server/site.js'
import { CARDS, CARD_SIZE, SMALL_CARD, cardFor, told, wordsOn } from '../server/render/cards.js'

const FOLDER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/cards')

test('each page in the menu has a card of its own, and one that starts hidden has none', () => {
  assert.deepEqual(Object.keys(CARDS).sort(), PAGES.filter(p => p.starts && p.group).map(p => p.key).sort())
  assert.deepEqual(readdirSync(FOLDER).sort(), [...Object.keys(CARDS).map(k => `${k}.jpg`), 'small'].sort())
  assert.deepEqual(readdirSync(path.join(FOLDER, 'small')).sort(), Object.keys(CARDS).map(k => `${k}.webp`).sort())
  for (const p of PAGES) assert.equal(cardFor(p.key), CARDS[p.key] ? p.key : 'home', p.key)
  for (const odd of ['constructor', '__proto__', undefined, null]) assert.equal(cardFor(odd), 'home')
})

test('a card says what its page is called', async () => {
  for (const [key, card] of Object.entries(CARDS)) {
    assert.equal(wordsOn(card), key === 'home' ? SITE.tagline : pageByKey(key).label, key)
    // As it was drawn, and not only as it is in the list.
    const { exif } = await sharp(path.join(FOLDER, `${key}.jpg`)).metadata()
    assert.ok(exif.includes(`${wordsOn(card)}\0`), `${key}: run node tools/cards.mjs ${key}`)
    assert.ok(told(key).includes(wordsOn(card)) && told(key).includes(card.of), key)
  }
})

test('it is over one of the site\'s own pictures, and no figure is on it', () => {
  const pictures = readPictures()
  for (const [key, card] of Object.entries(CARDS)) {
    assert.ok(pictures.get(card.view ? `${card.view}-wide` : card.shows), key)
    assert.doesNotMatch(wordsOn(card), /[\d£]/, key)
  }
})

test('it is the size it is said to be, and light enough for a message', async () => {
  for (const key of Object.keys(CARDS)) {
    const bytes = readFileSync(path.join(FOLDER, `${key}.jpg`))
    const { width, height, format } = await sharp(bytes).metadata()
    assert.deepEqual([format, width, height], ['jpeg', CARD_SIZE.width, CARD_SIZE.height], key)
    assert.ok(bytes.length < 200 * 1024, `${key} is ${Math.round(bytes.length / 1024)} KB`)
  }
})

test('there is a small copy of each for the admin, and it is of the same picture', async () => {
  for (const key of Object.keys(CARDS)) {
    const [large, bytes] = [readFileSync(path.join(FOLDER, `${key}.jpg`)), readFileSync(path.join(FOLDER, 'small', `${key}.webp`))]
    const { width, height, format } = await sharp(bytes).metadata()
    assert.deepEqual([format, width, height], ['webp', SMALL_CARD.width, SMALL_CARD.height], key)
    assert.ok(bytes.length < 20 * 1024, `${key} is ${Math.round(bytes.length / 1024)} KB`)
    // Drawn small enough, the two are as good as alike.
    const [a, b] = await Promise.all([large, bytes].map(from => sharp(from).resize(48, 25, { fit: 'fill' }).removeAlpha().raw().toBuffer()))
    const apart = a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length
    assert.ok(apart < 10, `${key}: run node tools/cards.mjs ${key}`)
  }
})
