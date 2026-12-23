// What the site starts with, from John's brief and the agreed design.
//
// Each part is added once and written down in the seeds table. After
// that it belongs to the admin: running this again never puts back
// something that was deleted, or undoes something that was changed. To
// start a new part, add one with a new name.
//
// No one who has won an award is here. John loads those himself.

import { PAGES } from './pages.js'

const thousands = (n) => n * 100 * 1000
const PROJECTS = [
  { slug: 'football-box-goals', status: 'funded', name: 'Football box goals', amount: thousands(10), summary: 'Just bought: portable goals for training, small-sided games and matchdays.' },
  { slug: 'table-tennis-tables', status: 'funded', name: 'New table tennis tables', amount: thousands(8), summary: 'Improved training and competition provision.' },
  { slug: 'rugby-post-protectors', status: 'funded', name: 'Rugby post protectors', amount: thousands(6), summary: 'Safer, better presented pitches for fixtures.' },
  { slug: 'cricket-irrigation', status: 'funded', name: 'Cricket irrigation', amount: thousands(5), summary: 'Better quality cricket surfaces and preparation.' },
  { slug: 'cricket-covers', status: 'raising', name: 'Cricket covers', amount: 250000, summary: 'A second set of mobile wicket covers, so two wickets can be covered on a Saturday.' },
  { slug: 'sports-awards-evening', status: 'raising', name: 'Sports Awards Evening', amount: 50000, summary: 'Trophies and the evening that celebrates Players of the Year, Team of the Year and Community Spirit.' },
  { slug: 'sports-day', status: 'raising', name: 'Sports Day', amount: 50000, summary: 'Helping the highlight of the summer run brilliantly for every House.' },
  { slug: 'colours-legacy-fund', status: 'raising', name: 'Colours Legacy Fund', amount: 700, unit: 'a tie', summary: 'Every £7 funds a Junior or Senior Colours tie, worn with pride long after the final whistle.' },
  { slug: 'netball-scoreboard', status: 'wish', place: 'Sports hall', name: 'Electronic netball scoreboard', amount: 164900, summary: 'Wall-mounted, home and away scores with quarter display, with a Wymondham College header in College colours.' },
  { slug: 'rugby-scoreboard', status: 'wish', place: '1st XV rugby', name: 'Flip scoreboard', amount: 55000, summary: 'Manual home and away flip board on portable ground-spike posts, with the College name and crest.' },
  { slug: 'football-scoreboard', status: 'wish', place: '1st XI football', name: 'Flip scoreboard', amount: 55000, summary: 'Manual home and away flip board on portable ground-spike posts, with the College name and crest.' },
  { slug: 'dugouts', status: 'wish', place: '1st XI football', name: 'Two wheelable dugouts', amount: 200000, summary: 'Heavy-duty eight-seat team shelters with puncture-proof wheels, one for home and one for the visitors.' },
]

const PARTS = {
  'projects-1': async (client) => {
    for (const [i, p] of PROJECTS.entries()) {
      await client.query(
        'insert into projects (slug, name, place, summary, status, amount_pence, amount_unit, position) values ($1, $2, $3, $4, $5, $6, $7, $8)',
        [p.slug, p.name, p.place || '', p.summary, p.status, p.amount, p.unit || '', (i + 1) * 10],
      )
    }
  },
}

export async function seed(client) {
  const added = []
  // Each page's switch. A page added to the code later gets its own here,
  // and one already there keeps whatever an owner has chosen.
  for (const p of PAGES) {
    const { rowCount } = await client.query('insert into pages (key, published) values ($1, $2) on conflict (key) do nothing', [p.key, p.starts])
    if (rowCount) added.push(`page switch: ${p.key}`)
  }
  for (const [name, add] of Object.entries(PARTS)) {
    await client.query('begin')
    try {
      const { rowCount } = await client.query('insert into seeds (name) values ($1) on conflict (name) do nothing', [name])
      if (rowCount) {
        await add(client)
        added.push(name)
      }
      await client.query('commit')
    } catch (err) {
      await client.query('rollback')
      throw new Error(`What the site starts with (${name}) could not be added: ${err.message}`)
    }
  }
  return added
}
