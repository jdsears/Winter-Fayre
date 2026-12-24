// What an editor has typed, made into a page.
//
// It is plain words, a paragraph to a line. A line that starts with two
// hashes is a heading. A link is written [the words](the address), or is
// a full https address by itself. In a story, [photo 12] on a line of its
// own is the photograph with that number. Nothing else means anything:
// markup comes out as the characters it is made of.
//
// A link to a page of this site is drawn only while that page is open.
// When it is hidden the words stay and the link goes, whether it was
// typed as /news or as the whole address.

import { html, httpsOnly } from './html.js'
import { picture } from './render/pictures.js'

const LINK = /\[([^[\]\n]{1,200})\]\(([^\s()]{1,500})\)|https:\/\/[^\s<>"]{1,500}/g
// What ends a sentence is not part of an address in it.
const ENDS = /[.,;:!?)'"\u2019\u201d]+$/

// view   what every page is drawn from (server/render/layout.js)
export function writer(view) {
  const { content, origin } = view
  function link(words, address) {
    const here = address.startsWith(`${origin}/`) || address === origin ? address.slice(origin.length) || '/' : address
    if (here.startsWith('/')) return content.isAt(here) ? html`<a href="${here}">${words}</a>` : html`${words}`
    const to = httpsOnly(address)
    return to ? html`<a href="${to}" rel="noopener">${words}</a>` : html`${words}`
  }

  // One line, with its links.
  function line(text) {
    const out = []
    let from = 0
    for (const m of text.matchAll(LINK)) {
      out.push(text.slice(from, m.index))
      from = m.index + m[0].length
      if (m[1]) { out.push(link(m[1], m[2])); continue }
      const address = m[0].replace(ENDS, '')
      from -= m[0].length - address.length
      out.push(link(address.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, ''), address))
    }
    out.push(text.slice(from))
    return out
  }

  const linesOf = (text) => String(text ?? '').split(/\r?\n/).map(l => l.trim()).filter(Boolean)

  return {
    line,
    // Each line as a paragraph, all looking the one way (cls).
    paragraphs: (text, cls = null) => linesOf(text).map(l => (cls ? html`<p class="${cls}">${line(l)}</p>` : html`<p>${line(l)}</p>`)),
    // The same with headings, for a page that is mostly words.
    prose: (text) => linesOf(text).map((l) => {
      const photo = /^\[photo (\d{1,9})\]$/i.exec(l)
      // One that has been deleted leaves nothing behind it.
      if (photo) return picture(view, content.photo(Number(photo[1])), { cls: 'prose-photo', sizes: '(min-width: 800px) 760px, 100vw' })
      const heading = /^##+\s+(.+)$/.exec(l)
      return heading ? html`<h2>${heading[1]}</h2>` : html`<p>${line(l)}</p>`
    }),
  }
}
