// What an editor has written, made into a page. It is kept as plain words
// with a few signs in them (../shared/prose.js): a heading, a link and, in
// a story, a photograph. Markup comes out as the characters it is made of.
//
// A link to a page of this site is drawn only while that page is open.
// When it is hidden the words stay and the link goes, whether it was
// typed as /news or as the whole address.

import { html } from './html.js'
import { httpsOnly } from '../shared/links.js'
import { linesOf, partsOf, runsOf } from '../shared/prose.js'
import { picture } from './render/pictures.js'

// view   what every page is drawn from (server/render/layout.js)
export function writer(view) {
  const { content, origin } = view
  function link(words, address) {
    const here = address.startsWith(`${origin}/`) || address === origin ? address.slice(origin.length) || '/' : address
    if (here.startsWith('/')) return content.isAt(here) ? html`<a href="${content.linkTo(here)}">${words}</a>` : html`${words}`
    const to = httpsOnly(address)
    return to ? html`<a href="${to}" rel="noopener">${words}</a>` : html`${words}`
  }

  // One line, with its links. An address by itself is said as people say one.
  const drawn = (runs) => runs.map(({ words, to, bare }) => (to ? link(bare ? to.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '') : words, to) : words))
  const line = (text) => drawn(runsOf(text))

  const PART = {
    // One that has been deleted leaves nothing behind it.
    photo: ({ id }) => picture(view, content.photo(id), { cls: 'prose-photo', sizes: '(min-width: 800px) 760px, 100vw' }),
    heading: ({ words }) => html`<h2>${words}</h2>`,
    words: ({ runs }) => html`<p>${drawn(runs)}</p>`,
  }

  return {
    line,
    // Each line as a paragraph, all looking the one way (cls).
    paragraphs: (text, cls = null) => linesOf(text).map(l => (cls ? html`<p class="${cls}">${line(l)}</p>` : html`<p>${line(l)}</p>`)),
    // The same with headings and photographs, for a page that is mostly words.
    prose: text => partsOf(text).map(part => PART[part.kind](part)),
  }
}
