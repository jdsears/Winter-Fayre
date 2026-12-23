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

// When an event is, in its own words if it has them ("Most Saturdays"),
// and otherwise its date.
export const whenOf = (event) => event.happens || (event.onDay ? dayAndMonth(event.onDay) : '')
