// Sums of money, and what is said of them. Money is whole pence
// everywhere, and is turned into words only here.

import { dayAndMonth } from './days.js'

export const pounds = (pence) => {
  const whole = pence % 100 === 0
  return `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`
}

// A rough sum for a wish list: to the nearest fifty pounds.
export const roughly = (pence) => pounds(Math.round(pence / 5000) * 5000)

// What a project costs, as it is written: "£2,500", or "£7 a tie" for a
// fund that is counted by the thing.
export const priceOf = (project) => `${pounds(project.amount)}${project.unit ? ` ${project.unit}` : ''}`

// A sum of whole projects. A fund counted by the thing has no total.
export const totalOf = (projects) => projects.filter(p => !p.unit).reduce((sum, p) => sum + p.amount, 0)

// How a fund is doing, and only when someone has said: an amount raised
// and the day it was true. Otherwise null, and nothing is shown.
export function progressOf(project) {
  if (project.raised === null || project.raised === undefined || !project.raisedOn) return null
  const share = project.unit || !project.amount ? null : Math.min(100, Math.floor((project.raised / project.amount) * 100))
  return { words: `${pounds(project.raised)} raised by ${dayAndMonth(project.raisedOn)}`, share }
}

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
export const inWords = (n) => WORDS[n] ?? n.toLocaleString('en-GB')

// "a, b and c"
export const listed = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`)

// A project's name as it reads inside a sentence. "Cricket covers" is
// "cricket covers" there, and "Sports Day", which is a name, is not: the
// second word tells them apart.
export const inSentence = (name) => (/^\p{Lu}\p{Ll}[\p{Ll}-]*(?:$| [^\p{Lu}])/u.test(name) ? name[0].toLowerCase() + name.slice(1) : name)
