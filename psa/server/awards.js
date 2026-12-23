// The awards as a page shows them. The database has one entry for each
// winner. A page wants a table: the trophies or the year groups down the
// side, and the years across.

// How many years stand side by side. Older ones go in tables of their own.
const ACROSS = 3

// entries   as content.js reads them, in the order an admin has put them
// Gives back each award once, by its name, with its rows and its years,
// the latest years first in line.
export function awardsOf(entries) {
  const awards = new Map()
  for (const e of entries) {
    if (!awards.has(e.award)) awards.set(e.award, { name: e.award, rows: new Map(), years: new Set() })
    const award = awards.get(e.award)
    award.years.add(e.year)
    const key = JSON.stringify([e.category, e.detail])
    if (!award.rows.has(key)) award.rows.set(key, { category: e.category, detail: e.detail, winners: new Map() })
    award.rows.get(key).winners.set(e.year, e.winner)
  }
  return new Map([...awards.values()].map(a => [a.name, { name: a.name, rows: [...a.rows.values()], years: [...a.years].sort((x, y) => x - y) }]))
}

// The years in groups to stand side by side: [[2025, 2026, 2027], [2024]].
export function groupsOf(years) {
  const out = []
  for (let end = years.length; end > 0; end -= ACROSS) out.push(years.slice(Math.max(0, end - ACROSS), end))
  return out
}

// What to say of one row in one year. Before its first winner a trophy
// was yet to be given, and after that a year may have none.
export function winnerIn(row, year) {
  const winner = row.winners.get(year)
  if (winner) return { words: winner, won: true }
  return { words: year < Math.min(...row.winners.keys()) ? 'New award' : 'Not awarded', won: false }
}
