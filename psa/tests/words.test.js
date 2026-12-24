// What an editor types, made into a page (server/words.js), and the
// marks a printer would use (server/typeset.js).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { writer } from '../server/words.js'
import { typeset } from '../server/typeset.js'

// A site with two pages open, About and News.
const content = { isAt: (to) => ['/about', '/news'].includes(to.split(/[?#]/)[0]), linkTo: to => to }
const write = writer({ content, origin: 'https://example.org' })
const page = (made) => made.map(String).join('\n')

test('a line is a paragraph, and two hashes make a heading', () => {
  assert.equal(page(write.prose('One.\n\n## Two\r\nThree.\n   \n')), '<p>One.</p>\n<h2>Two</h2>\n<p>Three.</p>')
  assert.equal(page(write.paragraphs('One.\nTwo.', 'soft')), '<p class="soft">One.</p>\n<p class="soft">Two.</p>')
  // Only a page that is mostly words has headings inside it.
  assert.equal(page(write.paragraphs('## One')), '<p>## One</p>')
  for (const nothing of ['', '  \n ', null, undefined]) assert.deepEqual(write.prose(nothing), [])
})

test('a link is drawn to an https address, written out or by itself', () => {
  assert.equal(page(write.prose('See [the register](https://example.com/a?b=1&c=2).')), '<p>See <a href="https://example.com/a?b=1&amp;c=2" rel="noopener">the register</a>.</p>')
  assert.equal(page(write.prose('At https://www.example.com/fixtures/, today.')), '<p>At <a href="https://www.example.com/fixtures/" rel="noopener">example.com/fixtures</a>, today.</p>')
})

test('a link to a page of this site is drawn only while the page is open', () => {
  for (const to of ['/about', '/about#contact', 'https://example.org/about']) assert.match(page(write.prose(`Read [this](${to}).`)), /<a href="\/about(#contact)?">this<\/a>/, to)
  for (const to of ['/monthly-draw', 'https://example.org/monthly-draw', '//elsewhere.example/about', '/admin']) assert.equal(page(write.prose(`Read [this](${to}).`)), '<p>Read this.</p>', to)
  // An address that only begins like this site's own is another site's.
  assert.match(page(write.prose('[this](https://example.org.elsewhere.example/about)')), /href="https:\/\/example\.org\.elsewhere\.example\/about" rel/)
})

test('nothing typed can be anything but words', () => {
  for (const to of ['javascript:alert(1)', 'http://example.com', 'data:text/html,x', 'https://user:pass@example.com', 'mailto:someone']) {
    assert.doesNotMatch(page(write.prose(`[this](${to})`)), /<a/, to)
  }
  const made = page(write.prose('<script>alert(1)</script>\n## <b>x</b>\n[<i>y</i>](https://example.com/"onclick="z)\nhttps://example.com/"><script>'))
  assert.doesNotMatch(made, /<script|<b>|<i>|"onclick/)
})

test('apostrophes and speech marks are set as a printer sets them', () => {
  assert.equal(typeset("<p>The College's 1st XI&#39;s ground</p>"), '<p>The College\u2019s 1st XI\u2019s ground</p>')
  assert.equal(typeset('<p>"Play", she said. (&quot;Belong.&quot;)</p>'), '<p>\u201cPlay\u201d, she said. (\u201cBelong.\u201d)</p>')
  assert.equal(typeset("<p>'Play' in '26, in '99 and since</p>"), '<p>\u2018Play\u2019 in \u201926, in \u201999 and since</p>')
  // A tag in the middle of a sentence is not the end of a word, and a new paragraph is.
  assert.equal(typeset("<p><b>PSA</b>'s <a href='/x'>\"words\"</a>\"</p><p>'New'</p>"), "<p><b>PSA</b>\u2019s <a href='/x'>\u201cwords\u201d</a>\u201d</p><p>\u2018New\u2019</p>")
  // What is already right is left alone, and so is what someone has typed in a box.
  assert.equal(typeset('<p>It\u2019s &amp; &lt;b&gt;</p><textarea name="m">it\'s "mine"</textarea>'), '<p>It\u2019s &amp; &lt;b&gt;</p><textarea name="m">it\'s "mine"</textarea>')
  assert.equal(typeset('<img alt="the PSA\'s logo" title=\'"\'>'), '<img alt="the PSA\'s logo" title=\'"\'>')
})
