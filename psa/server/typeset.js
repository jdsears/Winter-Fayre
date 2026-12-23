// Apostrophes and speech marks, set as a printer sets them, whoever typed
// the words and on whatever they typed them: a phone turns its own into
// curly ones and most computers do not, and a page with both looks
// careless. A finished page goes through here last. Only the words
// between tags are touched, never a tag, an address or a drawing, and
// never what a visitor has typed in a box of their own.

const IN_A_SENTENCE = /^<\/?(?:a|b|em|i|span|strong)\b/i

export function typeset(page) {
  // The last letter before this one, as a reader sees it: a tag inside a
  // sentence is passed over, and any other starts afresh.
  let before = ' '
  return page.replace(/<textarea\b[\s\S]*?<\/textarea>|<[^>]*>|&#39;|&quot;|'|"|[^<&'"]+|&/g, (piece, at) => {
    if (piece[0] === '<') {
      if (!IN_A_SENTENCE.test(piece)) before = ' '
      return piece
    }
    const single = piece === "'" || piece === '&#39;'
    if (!single && piece !== '"' && piece !== '&quot;') {
      before = piece.at(-1)
      return piece
    }
    const opens = /[\s([{\u2018\u201c]/.test(before)
    // "The class of '99": something left out, not something said.
    const leftOut = single && /^\d\d(?!\d)/.test(page.slice(at + piece.length, at + piece.length + 3))
    before = single ? (opens && !leftOut ? '\u2018' : '\u2019') : (opens ? '\u201c' : '\u201d')
    return before
  })
}
