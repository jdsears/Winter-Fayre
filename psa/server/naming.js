// What may be somebody's whole name, in words that are about something
// else: a story, what a photograph shows, a caption from Instagram.
//
// Pupils are shown by a first name and an initial, and never by a whole
// surname (John's brief, at the Director of Sport's asking). A program
// cannot know a pupil from anyone else, or a name from any other word that
// begins with a capital. So this is careful rather than right: whatever
// begins with one and is not known here may be part of a name.

const words = (text) => new Set(text.split(/\s+/))

// Words that begin with a capital on this site, or in a caption about a
// match, and are not somebody's name. Those that are surnames too (Hall,
// Field, Winter, Morley, Will, West) are left out: one word of "Sports
// Hall" or "Winter Fayre" is enough to know it by.
const KNOWN = words(`a an and are as at be but by for from has have he her his in is it its me my not of on or our out she so that the their them they this to too up us was we well were what when who with you your
all back both boys brilliant captain captains college come congratulations country day days district done fantastic final finals first fixture fixtures follow form full girls go going half home house huge last league lots luck lost lower massive match matches mixed more national new next norfolk norwich off old open over pe photos played player players prep proud psa race regional report result results round school schools score second semi sixth some squad student students suffolk super team teams term thank thanks third today tomorrow tournament trophy under upper vs weekend win winners winning won wymondham year
athletics badminton basketball cricket cup equestrian football futsal golf gymnastics hockey netball rounders rowing rugby running sport sporting sports swimming tennis trampolining volleyball
monday tuesday wednesday thursday friday saturday sunday january february july september october november december march april june august christmas ii iii iv xi xv vii
about activity after again another any apart appeal association astroturf award awards away because before behind between boarders boarding bonfire boy business can campaign carers celebration charity colours coming committee community covers department did director do does donate donations dugouts during each easter education electronic even evening every everybody everyone fayre floodlights friends fund funded funding funds get gift girl goals governors great grounds harvest here honours how if into involved irrigation just justgiving legacy let level levels like looking made make many matchday meet meeting member members membership memorial monthly most much music need needed never newsletter nothing now once only opening other ours parent parents partnership personality physical pitch pitches please pledge portable presentation principal prize prizes project projects protectors pupil pupils pavilion quiz raffle read remember save scoreboard scoreboards see several should since slab slabs society soon speech spirit sponsor sponsored sponsorship st staff still stories such supper support supported supporters tables take teacher teachers tell termly terrace there these those though through together town training treasurer trust until update very volunteer volunteering volunteers want watch welcome wheelable where whether which while why without would wymondhamian wymondhamians yarmouth yes yet youth`)

// Of those, what is somebody's name as well, and may be the other half of
// one that is not known: "Ada Day", "April Quill".
const NAMES_TOO = words('april day june')
// And more of them, where it costs little to be wrong.
const NAMES_AT_A_PINCH = words('april august christmas day house june luck march norfolk player proud suffolk')

// Several words together that are nobody.
const TOGETHER = /\b(?:Bury St Edmunds|King['\u2019]s Lynn|Long Stratton|(?:Armistice|Boxing|Careers|Family|Father['\u2019]s|Field|Founders?['\u2019]?s?|Fun|Induction|Inset|Leavers?['\u2019]?s?|May|Mother['\u2019]s|Non-Uniform|Remembrance|Taster|Transition|Valentine['\u2019]s|Wellbeing|World Book) Day)\b/g
// Nobody's name is as long as this, and nothing longer is looked into.
const LONGEST = 60
const TITLED = /^(?:Mr|Mrs|Ms|Miss|Mx|Dr|Sir|Dame|Lord|Lady|Prof|Professor|Rev|Reverend|Father|Coach)\b/
// A first name and an initial, which is how a pupil is shown.
export const SHORT = /^\p{Lu}[\p{L}'\u2019-]* (?:Mc|Mac|O['\u2019])?\p{Lu}\.?$/u

export const bare = (word) => word.toLowerCase().replace(/[^\p{L}\d]+$/u, '').replace(/['\u2019]s$/, '').replace(/[^\p{L}\d-]/gu, '')
// An initial may be written with no space after it: "O.Penhaligon".
export const spaced = (text) => text.replace(/(?<!\p{L})(\p{Lu}\.)(?=\p{Lu})/gu, '$1 ')

// What a word may be of a name: 'name', 'initial', or 'either' for one
// that is known here and a name too. null for a word that is neither.
function partOf(word, either) {
  if (word.length > LONGEST || /\d/.test(word) || !/^[^\p{L}]*\p{Lu}/u.test(word)) return null
  if (/^[^\p{L}]*\p{L}[^\p{L}]*$/u.test(word)) return 'initial'
  if (either.has(bare(word))) return 'either'
  return KNOWN.has(bare(word)) ? null : 'name'
}

// Those in a text, for whoever is typing it to look at again: two or more
// such words together, one of them at least not known here. Somebody
// called Mr or Mrs is not a pupil.
export function wholeNamesIn(text) {
  const found = new Set()
  for (const line of spaced(String(text || '').replace(TOGETHER, '.')).split('\n')) {
    const all = line.split(/\s+/)
    let run = []
    const end = () => {
      const name = run.map(r => r.word).join(' ')
      if (run.length > 1 && run.some(r => r.part === 'name') && !SHORT.test(name) && !TITLED.test(name)) found.add(name)
      run = []
    }
    all.forEach((word, i) => {
      // "A Fine Day" is not somebody called A. Fine, as "A Quill scored" is.
      const part = /^[^\p{L}]*[AI]$/u.test(word) && /\p{L}$/u.test(all[i + 1] || '') && /^\p{Lu}/u.test(all[i + 2] || '') ? null : partOf(word, NAMES_TOO)
      if (part) run.push({ part, word: word.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '').replace(/['\u2019]s$/, '') })
      // A stop, a comma or a bracket comes between one name and the next,
      // but for the stop of an initial that a name begins with.
      const begins = part === 'initial' && word.endsWith('.') && run.slice(-3).every(r => r.part === 'initial')
      if (!part || !(begins || /\p{L}$/u.test(word))) end()
    })
    end()
  }
  return [...found]
}

// Whether a text may have one in it, where there is nobody to ask and it
// is simply not used if so. This sees one in any two such words side by
// side, whatever stands between them, and in two words of small letters
// where a name is likely to come: "well done to ottoline penhaligon".
const LEADS = words('by captain congrats congratulations done from goalkeeper keeper player scorer scorers to')
export function mayName(text) {
  const all = String(text || '').replace(TOGETHER, ' 0 ').split(/[^\p{L}\p{N}'\u2019]+/u).filter(Boolean)
  const parts = all.map(word => partOf(word, NAMES_AT_A_PINCH))
  const small = (word = '') => /^\p{Ll}/u.test(word) && !/\d/.test(word) && !KNOWN.has(bare(word))
  return all.some((word, i) => {
    const [one, two, three] = parts.slice(i, i + 3)
    // "Ada Q, Bertie Z" is two people, and neither is there in full.
    const isShort = one === 'initial' && parts[i - 1] === 'name' && three === 'initial'
    if (one && !isShort && (two === 'name' || (two === 'either' && one === 'name'))) return true
    return LEADS.has(bare(word)) && small(all[i + 1]) && small(all[i + 2])
  })
}
