// Puts what the site starts with (starting.js) in the database.
//
// Each part is added once and written down in the seeds table. After
// that it belongs to the admin: running this again never puts back
// something that was deleted, or undoes something that was changed. To
// start a new part, add one with a new name.

import { PAGES } from './pages.js'
import { PROJECTS, SPORTS, EVENTS, STORIES, LEVELS } from './starting.js'

const PARTS = {
  'projects-1': async (client) => {
    for (const [i, p] of PROJECTS.entries()) {
      await client.query(
        'insert into projects (slug, name, place, summary, details, button, facts, status, amount_pence, amount_unit, position) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
        [p.slug, p.name, p.place || '', p.summary, p.details || '', p.button || '', JSON.stringify(p.facts || []), p.status, p.amount, p.unit || '', (i + 1) * 10],
      )
    }
  },
  'sports-1': async (client) => {
    for (const [i, s] of SPORTS.entries()) {
      const { rows: [{ id }] } = await client.query(
        'insert into sports (name, team_count, honours, teams, alumni_words, position) values ($1, $2, $3, $4, $5, $6) returning id',
        [s.name, s.teamCount ?? null, s.honours, s.teams, s.alumniWords || '', (i + 1) * 10],
      )
      for (const [j, [name, note]] of (s.alumni || []).entries()) {
        await client.query('insert into alumni (sport_id, name, note, position) values ($1, $2, $3, $4)', [id, name, note, (j + 1) * 10])
      }
    }
  },
  'events-1': async (client) => {
    for (const [i, e] of EVENTS.entries()) {
      await client.query(
        'insert into events (name, happens, words, label, leads_to, published, position) values ($1, $2, $3, $4, $5, $6, $7)',
        [e.name, e.happens, e.words, e.label, e.leadsTo || '', e.published ?? true, (i + 1) * 10],
      )
    }
  },
  // The pavilion's terrace, none of it bought: six rows of ten, until the
  // PSA settles how many there are to be.
  'slabs-1': (client) => client.query('insert into slabs (row_number, column_number) select r, c from generate_series(1, 6) r, generate_series(1, 10) c'),
  // The kinds of slab, with no prices: those are the PSA's to agree.
  'slab-levels-1': async (client) => {
    for (const [i, [name, recognition]] of LEVELS.entries()) await client.query('insert into slab_levels (name, recognition, position) values ($1, $2, $3)', [name, recognition, (i + 1) * 10])
  },
  // Each a minute older than the one before, so that they stay in order.
  'stories-1': async (client) => {
    for (const [i, s] of STORIES.entries()) {
      await client.query(
        "insert into stories (slug, title, label, summary, leads_to, published_at) values ($1, $2, $3, $4, $5, now() - $6 * interval '1 minute')",
        [s.slug, s.title, s.label, s.summary, s.leadsTo, i],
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
