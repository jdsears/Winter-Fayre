// Days, as the UK has them, and as they are written.

const LONDON = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' })

// The day it is in the UK at a moment, as the database writes one:
// "2027-01-12". Days written so are in order when sorted as words.
export const dayOf = (moment) => LONDON.format(new Date(moment))

const written = (options) => {
  const words = new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' })
  return (day) => {
    const [y, m, d] = String(day).split('-').map(Number)
    return words.format(new Date(Date.UTC(y, m - 1, d)))
  }
}
// From a day as the database writes it: "12 January", and "12 January 2027".
export const dayAndMonth = written({ day: 'numeric', month: 'long' })
export const fullDay = written({ day: 'numeric', month: 'long', year: 'numeric' })

// And as short as it can be, for the corner of something: "12 Jan".
export const shortDay = written({ day: 'numeric', month: 'short' })
// So many days after a day, or before it.
export const daysAfter = (day, many) => new Date(Date.parse(`${day}T00:00:00Z`) + many * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

const CLOCK = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' })

// What someone in the UK would say it is, of a moment.
export function partOfDay(moment) {
  const hour = Number(CLOCK.format(new Date(moment)).slice(0, 2))
  return hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'
}

// A moment, as someone would say it: "today at 14:05", "12 January at
// 09:30", with the year once it is not this one.
export function momentOf(moment, now) {
  const [day, today, yesterday] = [moment, now, now - 24 * 60 * 60 * 1000].map(dayOf)
  const said = day === today ? 'today' : day === yesterday ? 'yesterday' : day.slice(0, 4) === today.slice(0, 4) ? dayAndMonth(day) : fullDay(day)
  return `${said} at ${CLOCK.format(new Date(moment))}`
}

// When an event is, in its own words if it has them ("Most Saturdays"),
// and otherwise its date.
export const whenOf = (event) => event.happens || (event.onDay ? dayAndMonth(event.onDay) : '')
