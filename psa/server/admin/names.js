// Pupils are shown by a first name and an initial, and never by a whole
// surname (John's brief, at the Director of Sport's asking). A program
// cannot know a pupil from anyone else, so this only says when a name
// looks like a whole one, and whoever is typing is asked to look again.
// It would sooner ask once too often than miss one.

import { KNOWN } from '../instagram.js'

const SHORT = /^\p{Lu}[\p{L}'\u2019-]* (?:Mc|Mac|O['\u2019])?\p{Lu}\.?$/u
const words = (text) => new Set(text.split(/\s+/))
const bare = (word) => word.toLowerCase().replace(/['\u2019]s?$/, '').replace(/[^\p{L}\d-]/gu, '')

// ---- a winner, or whoever said something

// What is said of a team, or of what was won, and is no part of anyone's
// name: "1st XI", "U16 Netball", "Year 7 Girls' Football".
const TEAM = words(`a all at best captain captains club clubs coach college cup for form group house houses in intermediate joint junior juniors mixed morley most of our overall parent parents player players pupil pupils runner runners runners-up school senior seniors shield sixth squad staff student students team teams the trophy up vice vice-captain winner winners wymondham year years youth
boy boys girl girls first second third fourth fifth vii xi xv
athletics badminton basketball country cricket cross equestrian football golf gymnastics hockey netball rounders rowing rugby running sport sports swimming table tennis trampolining volleyball`)
const ofATeam = (word) => /\d/.test(word) || !/\p{L}/u.test(word) || TEAM.has(bare(word))

export function looksWhole(text) {
  // Each of several people, and what stands beside them: "Ada and Bertie",
  // "Netball: Ada, Bertie & Dorian (U16)".
  const parts = String(text || '').split(/\s*(?:[,;:&/+()[\]\n]|\s[-\u2013\u2014]\s|\band\b|\bwith\b)\s*/i)
    .map(part => part.split(/\s+/).filter(word => word && !ofATeam(word))).filter(part => part.length)
  // One name to begin with and one to follow, the other way round.
  if (String(text).includes(',') && parts.length === 2 && parts.every(p => p.length === 1 && /^\p{Lu}\p{L}/u.test(p[0]))) return true
  return parts.some(part => part.length > 1 && !SHORT.test(part.join(' ')) && part.at(-1).replace(/[^\p{L}]/gu, '').length > 1)
}

export const ASK_AGAIN = 'This looks like a whole surname. Pupils are shown by their first name and initial only.'

// ---- something longer: a headline, a story, what a photograph shows

// What may begin with a capital on this site and is not somebody's name,
// besides the words of a caption about a match (../instagram.js). Those
// that are surnames too (Hall, Field, Winter, Morley) are left out: one
// word of "Sports Hall" or "Winter Fayre" is enough to know it by.
const OURS = words(`about after again another any apart appeal association astroturf award awards away because before behind between boarders boarding bonfire boy business can campaign carers charity colours come coming committee community covers department did director do does donate donations dugouts during each easter education electronic even evening every everybody everyone fayre floodlights friends fund funded funding funds get gift girl goals governors great grounds harvest here honours how if into involved irrigation just justgiving legacy let like looking made make many matchday meet meeting member members membership memorial monthly more most much music need needed never newsletter nothing now once only opening other ours parent parents partnership pavilion personality physical pitch pitches please pledge portable principal prize prizes project projects protectors pupil pupils quiz raffle read remember save scoreboard scoreboards see several should since slab slabs so society soon spirit sponsor sponsored sponsorship st staff still stories such supper support supported supporters tables take teacher teachers tell termly terrace there these those though through together town training treasurer trust until update very volunteer volunteering volunteers want watch welcome wheelable where whether which while why without would wymondhamian wymondhamians yarmouth yes yet youth`)
const PLACES = /\b(?:Bury St Edmunds|King['\u2019]s Lynn|Long Stratton)\b/g
const TITLED = /^(?:Mr|Mrs|Ms|Miss|Mx|Dr|Sir|Dame|Lord|Lady|Prof|Professor|Rev|Reverend|Father|Coach)\b/
const could = (word) => /^[^\p{L}]*\p{Lu}[\p{L}'\u2019-]+/u.test(word) && !/\d/.test(word) && !KNOWN.has(bare(word)) && !OURS.has(bare(word))

// Those in a text: two or more words together that begin with capitals,
// none of them known here. Somebody called Mr or Mrs is not a pupil.
export function wholeNamesIn(text) {
  const found = new Set()
  for (const line of String(text || '').replace(PLACES, '.').split('\n')) {
    let run = []
    const end = () => {
      const name = run.join(' ')
      if (run.length > 1 && !SHORT.test(name) && !TITLED.test(name)) found.add(name)
      run = []
    }
    for (const word of line.split(/\s+/)) {
      if (could(word)) run.push(word.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '').replace(/['\u2019]s$/, ''))
      // A stop, a comma or a bracket comes between one and the next.
      if (!could(word) || !/\p{L}$/u.test(word)) end()
    }
    end()
  }
  return [...found]
}

const listOf = (names) => names.slice(0, 3).join(', ')
export const askWhether = (names) => `Is this somebody's whole name: ${listOf(names)}? A pupil is shown by their first name and initial only.`

// For the fields of an entry that are words about something: which of them
// seem to have a whole name that was not in any of them before.
export const newNamesIn = (...ids) => (values, before = null) => {
  const had = new Set(ids.flatMap(id => wholeNamesIn(before?.[id])))
  const found = ids.map(id => [id, wholeNamesIn(values[id]).filter(name => !had.has(name))])
  return Object.fromEntries(found.filter(([, names]) => names.length).map(([id, names]) => [id, askWhether(names)]))
}
