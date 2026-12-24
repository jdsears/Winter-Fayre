// How a story is kept, and the longer words of a page: as plain words, a
// paragraph to a line. A line that starts with two hashes is a heading. A
// link is written [the words](the address), or is a full https address by
// itself. [photo 12] on a line of its own is the photograph with that
// number. Nothing else means anything.
//
// The pages are drawn from this (server/words.js), and the box with
// buttons that they are written in puts the same together
// (client/writing.js), so the two cannot disagree about what is meant.

const LINK = /\[([^[\]\n]{1,200})\]\(([^\s()]{1,500})\)|https:\/\/[^\s<>"]{1,500}/g
// What ends a sentence is not part of an address in it.
const ENDS = /[.,;:!?)'"\u2019\u201d]+$/

export const linesOf = (text) => String(text ?? '').split(/\r?\n/).map(l => l.trim()).filter(Boolean)

// One line, in runs: { words }, or { words, to } for a link, which is bare
// if it is an address with no words of its own.
export function runsOf(line) {
  const runs = []
  let from = 0
  const add = (run) => { if (run.words) runs.push(run) }
  for (const m of line.matchAll(LINK)) {
    add({ words: line.slice(from, m.index) })
    from = m.index + m[0].length
    if (m[1]) { add({ words: m[1], to: m[2] }); continue }
    const address = m[0].replace(ENDS, '')
    from -= m[0].length - address.length
    add({ words: address, to: address, bare: true })
  }
  add({ words: line.slice(from) })
  return runs
}

// All of it, a part to a line: { kind: 'words', runs }, { kind: 'heading',
// words } or { kind: 'photo', id }.
export const partsOf = (text) => linesOf(text).map((line) => {
  const photo = /^\[photo (\d{1,9})\]$/i.exec(line)
  if (photo) return { kind: 'photo', id: Number(photo[1]) }
  const heading = /^##+\s+(.+)$/.exec(line)
  return heading ? { kind: 'heading', words: heading[1] } : { kind: 'words', runs: runsOf(line) }
})

// And back: the text that would be read as those parts, with a gap between
// them, as a box shows it. A link keeps to what one may be made of.
const LONGEST = { words: 200, to: 500 }
const one = (words) => words.replace(/\s+/g, ' ')
export const canLead = ({ words, to }) => words.trim().length <= LONGEST.words && to.length <= LONGEST.to
function link(run) {
  const [, before, words, after] = /^(\s*)(.*?)(\s*)$/.exec(one(run.words))
  const to = run.to.replace(/[\s()]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`)
  return words && canLead({ words, to }) ? `${before}[${words.replaceAll('[', '(').replaceAll(']', ')')}](${to})${after}` : run.words
}
const WRITTEN = {
  photo: ({ id }) => `[photo ${id}]`,
  heading: ({ words }) => one(words).trim() && `## ${one(words).trim()}`,
  words: ({ runs }) => one(runs.map(run => (run.to && !run.bare ? link(run) : run.words)).join('')).trim(),
}
export const written = (parts) => parts.map(part => WRITTEN[part.kind](part)).filter(Boolean).join('\n\n')
