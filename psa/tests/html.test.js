// Words made safe for a page (server/html.js).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { html, raw } from '../server/html.js'
import { httpsOnly } from '../shared/links.js'

test('whatever is put into a page comes out as plain text', () => {
  const planted = `<script>alert('x')</script> & "more"`
  assert.equal(String(html`<p>${planted}</p>`), '<p>&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt; &amp; &quot;more&quot;</p>')
  assert.equal(String(html`<a title="${'" onclick="x'}">y</a>`), '<a title="&quot; onclick=&quot;x">y</a>')
  // Something that looks like the site's own markup, but is not.
  assert.equal(String(html`<p>${{ text: '<b>no</b>', toString: () => '<b>no</b>' }}</p>`), '<p>&lt;b&gt;no&lt;/b&gt;</p>')
})

test('markup made here is kept as it is, inside other markup and in lists', () => {
  const items = ['a', '<b>'].map(x => html`<li>${x}</li>`)
  assert.equal(String(html`<ul>${items}</ul>`), '<ul><li>a</li><li>&lt;b&gt;</li></ul>')
  assert.equal(String(html`<p>${raw('<svg></svg>')}</p>`), '<p><svg></svg></p>')
})

test('nothing at all is written for a value that is not there', () => {
  assert.equal(String(html`<p>${null}${undefined}${false}${true}</p>`), '<p></p>')
  assert.equal(String(html`<p>${0}</p>`), '<p>0</p>')
})

test('only a full https address may be linked to', () => {
  assert.equal(httpsOnly('https://example.org/a?b=c'), 'https://example.org/a?b=c')
  for (const bad of ['http://example.org', 'javascript:alert(1)', 'data:text/html,x', '//example.org', 'example.org', 'https://user:pass@example.org', '', null, undefined]) {
    assert.equal(httpsOnly(bad), null, String(bad))
  }
})
