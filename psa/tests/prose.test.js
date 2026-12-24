// How a story is kept (shared/prose.js), and the addresses that people
// type (shared/links.js). The pages are drawn from the one, and the box
// with buttons puts the same together, so what matters most is that
// neither can change what the other has written.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canLead, partsOf, runsOf, written } from '../shared/prose.js'
import { httpsOnly, readLink } from '../shared/links.js'
import { writer } from '../server/words.js'
import { busyFor } from './support/work.js'

const content = { isAt: to => /^\/(about|news)\b/.test(to), linkTo: to => to, photo: () => null }
const { prose } = writer({ content, origin: 'https://example.org' })
const drawn = (text) => prose(text).map(String).join('').replace(/\s+/g, ' ')

test('a story is read a line at a time: words, headings, links and photographs', () => {
  assert.deepEqual(partsOf('One.\n\n## Two\r\n[Photo 12]\n \nSee [the PSA](/about) at https://example.org/x.'), [
    { kind: 'words', runs: [{ words: 'One.' }] },
    { kind: 'heading', words: 'Two' },
    { kind: 'photo', id: 12 },
    { kind: 'words', runs: [{ words: 'See ' }, { words: 'the PSA', to: '/about' }, { words: ' at ' }, { words: 'https://example.org/x', to: 'https://example.org/x', bare: true }, { words: '.' }] },
  ])
  // A sign that is not all there is only words.
  for (const words of ['##Two', '#', 'See [photo 12] there', '[photo twelve]', '[the PSA]', '(/about)', '[a](b c)', '[]()', 'http://example.org']) assert.deepEqual(partsOf(words), [{ kind: 'words', runs: [{ words }] }], words)
  for (const nothing of ['', ' \n\t\n', null, undefined]) assert.deepEqual(partsOf(nothing), [])
})

test('what is written from what was read draws the same page, whatever was in it', () => {
  // Put together from the signs, halves of them and odd words, always in
  // the same order.
  const bits = ['[', ']', '(', ')', '](', '[the PSA](/about)', '[x](https://example.com/a_(b))', '[y](/news)', '[photo 3]', '\n[photo 4]\n', '\n', '\n\n', '\r\n', '## ', '\n## ', '#', '\n### Three\n', ' ', '  ', '\u00a0', 'words', 'https://example.org/a?b=1&c=2', 'https://example.org/x).', '<b>', '&amp;', '"', "'", '*', '_', '\\', '.', '\u{1f3d1}', 'caf\u00e9']
  let n = 7
  const next = (most) => { n = (n * 48271) % 2147483647; return n % most }
  for (let i = 0; i < 4000; i++) {
    const text = Array.from({ length: 1 + next(14) }, () => bits[next(bits.length)]).join('')
    const again = written(partsOf(text))
    assert.equal(drawn(again), drawn(text), JSON.stringify(text))
    // And having been put together once, it stays as it is.
    assert.equal(written(partsOf(again)), again, JSON.stringify(text))
  }
})

test('a link that is put in is one that can be read again', () => {
  const link = (words, to) => written([{ kind: 'words', runs: [{ words: 'See ' }, { words, to }, { words: ' today.' }] }])
  assert.equal(link('the PSA', '/about'), 'See [the PSA](/about) today.')
  // Brackets, spaces and new lines have a meaning there, so are made into
  // what has none.
  assert.equal(link(' the [big]\n one ', 'https://example.org/a (b)'), 'See [the (big) one](https://example.org/a%20%28b%29) today.')
  for (const [words, to] of [['the [big] one', 'https://example.org/a (b)'], ['x', '/news?a=(1)'], ['a'.repeat(200), `/${'b'.repeat(499)}`]]) {
    const [, run] = runsOf(link(words, to))
    assert.ok(run.to && canLead(run), words)
  }
  // A space that is in one goes beside it.
  assert.equal(written(partsOf('See[ this ](/about)today.')), 'See [this](/about) today.')
  // One that would be too long to be read is left as its words.
  assert.equal(link('a'.repeat(201), '/about'), `See ${'a'.repeat(201)} today.`)
  assert.equal(link('here', `/${'b'.repeat(500)}`), 'See here today.')
  assert.equal(written([{ kind: 'heading', words: ' A\n  heading ' }, { kind: 'words', runs: [{ words: ' \n ' }] }, { kind: 'photo', id: 7 }]), '## A heading\n\n[photo 7]')
})

test('nothing that can be typed keeps the site waiting while it is read', () => {
  for (const bit of ['[', '[a](', '[photo ', '## ', 'https://', 'https://a', '](', ' ', '[a](/b)']) {
    const text = bit.repeat(Math.ceil(60000 / bit.length))
    assert.ok(busyFor(() => written(partsOf(text))) < 400, JSON.stringify(bit))
  }
})

test('an address is taken as people type one, and only if it is a safe one', () => {
  for (const [typed, value] of [['www.example.org', 'https://www.example.org/'], ['example.org/a b', 'https://example.org/a%20b'], ['https://example.org/x?y=1#z', 'https://example.org/x?y=1#z'], ['HTTPS://Example.org', 'https://example.org/'], ['//example.org', 'https://example.org/']]) assert.deepEqual(readLink(typed), { value }, typed)
  assert.match(readLink('http://example.org').wrong, /start with https/)
  for (const typed of ['', 'over there', 'example', 'https://example', 'javascript:alert(1)', 'data:text/html,x', 'mailto:someone@example.org', 'https://someone:secret@example.org', '/about']) assert.match(readLink(typed).wrong || '', /does not look like a web address/, typed)
  for (const not of ['http://example.org', 'javascript:alert(1)', 'example.org', '', null, 'https://a:b@example.org']) assert.equal(httpsOnly(not), null, String(not))
})
