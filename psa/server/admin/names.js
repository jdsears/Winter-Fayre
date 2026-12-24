// Pupils are shown by a first name and an initial, and never by a whole
// surname (../naming.js). This says when a name that is being typed looks
// like a whole one, and whoever is typing is asked to look again. It would
// sooner ask once too often than miss one.

import { SHORT, bare, spaced, wholeNamesIn } from '../naming.js'

const words = (text) => new Set(text.split(/\s+/))

// ---- a winner, or whoever said something

// What is said of a team, or of what was won, and is no part of anyone's
// name: "1st XI", "U16 Netball", "Year 7 Girls' Football".
const TEAM = words(`a all at best captain captains club clubs coach college cup for form group house houses in intermediate joint junior juniors mixed morley most of our overall parent parents player players pupil pupils runner runners runners-up school senior seniors shield sixth squad staff student students team teams the trophy up vice vice-captain winner winners wymondham year years youth
boy boys girl girls first second third fourth fifth vii xi xv
athletics badminton basketball country cricket cross equestrian football golf gymnastics hockey netball rounders rowing rugby running sport sports swimming table tennis trampolining volleyball`)
const ofATeam = (word) => /\d/.test(word) || !/\p{L}/u.test(word) || TEAM.has(bare(word))
// Of those, what is a surname as well, when all that stands before it is
// somebody's first name: "Ada Best". (House is one too, but "Fry House"
// wins more cups than anyone called House.)
const SURNAMES_TOO = words('best cross golf morley parent player senior shield')

export function looksWhole(text) {
  // Each of several people, and what stands beside them: "Ada and Bertie",
  // "Netball: Ada, Bertie & Dorian (U16)".
  const parts = spaced(String(text || '').slice(0, 300)).split(/\s*(?:[,;:&/+()[\]\n]|\s[-\u2013\u2014]\s|\band\b|\bwith\b)\s*/i).map((part) => {
    const all = part.split(/\s+/).filter(Boolean)
    if (all.length === 2 && !ofATeam(all[0]) && SURNAMES_TOO.has(bare(all[1]))) return all
    return all.filter(word => !ofATeam(word))
  }).filter(part => part.length)
  // One name to begin with and one to follow, the other way round.
  if (String(text).includes(',') && parts.length === 2 && parts.every(p => p.length === 1 && /^\p{Lu}\p{L}/u.test(p[0]))) return true
  return parts.some(part => part.length > 1 && !SHORT.test(part.join(' ')) && part.at(-1).replace(/[^\p{L}]/gu, '').length > 1)
}

export const ASK_AGAIN = 'This looks like a whole surname. Pupils are shown by their first name and initial only.'

// ---- something longer: a headline, a story, what a photograph shows

const listOf = (names) => names.slice(0, 3).join(', ')
export const askWhether = (names) => `Is this somebody's whole name: ${listOf(names)}? A pupil is shown by their first name and initial only.`

// For the fields of an entry that are words about something: which of them
// seem to have a whole name that was not in any of them before.
export const newNamesIn = (...ids) => (values, before = null) => {
  const had = new Set(ids.flatMap(id => wholeNamesIn(before?.[id])))
  const found = ids.map(id => [id, wholeNamesIn(values[id]).filter(name => !had.has(name))])
  return Object.fromEntries(found.filter(([, names]) => names.length).map(([id, names]) => [id, askWhether(names)]))
}
