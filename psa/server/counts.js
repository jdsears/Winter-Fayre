// The site's own numbers: how many times something happened in a day.
//
// A name fixed in the code, a day and a total, and nothing else. No
// cookie is set and nothing about a visitor or their device is kept, so
// these are visits and not visitors. The list of machines is the
// arcade's (../../server/counts.js in this repository).

const MACHINE = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|monitor|uptime|curl|wget|headless|python|node-fetch|axios|go-http/i
export const isMachine = (userAgent) => !userAgent || MACHINE.test(String(userAgent))

// The day in the United Kingdom, as the database writes it: 2027-01-12.
const LONDON = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' })
export const londonDay = (ms) => LONDON.format(new Date(ms))

export function createCounts({ db, now = () => Date.now(), log = console }) {
  return {
    // Never held up and never in the way: a visitor is not made to wait
    // for a number, or stopped by one that could not be written.
    add(name) {
      return db.rows('insert into counts (day, name, total) values ($1, $2, 1) on conflict (day, name) do update set total = counts.total + 1', [londonDay(now()), name])
        .catch(err => log.warn?.(`A number was not counted: ${err.code || err.name}`))
    },
  }
}
