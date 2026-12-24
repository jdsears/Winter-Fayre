// Pupils are shown by a first name and an initial, and never by a whole
// surname (John's brief, at the Director of Sport's asking). A program
// cannot know a pupil from anyone else, so this only says when a name
// looks like a whole one, and whoever is typing is asked to look again.

const SHORT = /^\p{Lu}[\p{L}'\u2019-]* (?:Mc|Mac|O['\u2019])?\p{Lu}\.?$/u
// A team is not a person: "1st XI", "U16 Netball", "Year 7 Girls' Football".
const TEAM = /\d|\b(?:x[iv]+|vii|team|teams|house|squad|year|boys|girls|mixed|senior|junior|club|group|staff|football|rugby|cricket|netball|hockey|tennis|athletics|swimming)\b/i

// Each of several people: "Ada and Bertie", "Ada, Bertie & Dorian".
const each = (text) => String(text || '').split(/\s*(?:,|&|\/|\band\b)\s*/i).filter(Boolean)

export function looksWhole(text) {
  if (TEAM.test(String(text || ''))) return false
  return each(text).some((name) => {
    const words = name.trim().split(/\s+/)
    if (words.length < 2 || SHORT.test(name.trim())) return false
    const last = words.at(-1).replace(/[^\p{L}]/gu, '')
    return last.length > 1 && /^\p{Lu}/u.test(last)
  })
}

export const ASK_AGAIN = 'This looks like a whole surname. Pupils are shown by their first name and initial only.'
