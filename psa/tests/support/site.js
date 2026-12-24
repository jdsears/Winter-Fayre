// A copy of the site for a file of tests: a corner of a real Postgres
// database of its own, brought up to date as Railway would, and the site
// listening on a free port. Everything it logs is kept, so that a test
// can say what must not be there.
//
// Everything started here is stopped, and its corner of the database taken
// away, as soon as the test that asked for it is over (t, the test), or
// at the end of the file when it is shared. That happens whether the
// test passed or not.
//
// The database is the one in TEST_DATABASE_URL. Without one these tests
// fail, and do not pass over it: a check that was skipped is not a check.

import crypto from 'node:crypto'
import { after } from 'node:test'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { createApp } from '../../server/app.js'
import { createDb } from '../../server/db.js'
import { migrate } from '../../server/migrate.js'

export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgres://psa:psa@127.0.0.1:5432/psa_test'

const shared = []
after(async () => { for (const stop of shared.reverse()) await stop() })
const tidy = (t, stop) => { if (t) t.after(stop); else shared.push(stop) }

// An empty corner of the database, and how to be rid of it.
export async function corner(t = null) {
  const schema = `t_${crypto.randomBytes(6).toString('hex')}`
  const whole = createDb({ url: TEST_DATABASE_URL, max: 1 })
  try {
    await whole.rows(`create schema ${schema}`)
  } catch (err) {
    await whole.close()
    throw new Error(`These tests need a Postgres database to run against, in TEST_DATABASE_URL: ${err.code || err.message}`)
  }
  const db = createDb({ url: TEST_DATABASE_URL, schema, max: 3 })
  let there = true
  async function remove() {
    if (!there) return
    there = false
    await db.close().catch(() => {})
    await whole.rows(`drop schema ${schema} cascade`)
    await whole.close()
  }
  tidy(t, remove)
  return { db, remove }
}

// A build in miniature, so that these tests need no real one.
export function smallBuild() {
  const dist = mkdtempSync(path.join(os.tmpdir(), 'psa-dist-'))
  mkdirSync(path.join(dist, '.vite'))
  mkdirSync(path.join(dist, 'assets'))
  writeFileSync(path.join(dist, '.vite', 'manifest.json'), JSON.stringify({
    'client/admin.js': { file: 'assets/admin-abc123.js', isEntry: true, css: ['assets/admin-abc123.css'] },
    'client/main.js': { file: 'assets/site-abc123.js', isEntry: true, css: ['assets/site-abc123.css'] },
  }))
  const words = { 'site-abc123.js': '/* the script */'.repeat(100), 'site-abc123.css': '/* the styles */'.repeat(100), 'admin-abc123.js': '/* the admin */'.repeat(100), 'admin-abc123.css': '/* its styles */'.repeat(100) }
  for (const [name, text] of Object.entries(words)) {
    writeFileSync(path.join(dist, 'assets', name), text)
    writeFileSync(path.join(dist, 'assets', `${name}.br`), zlib.brotliCompressSync(text))
    writeFileSync(path.join(dist, 'assets', `${name}.gz`), zlib.gzipSync(text))
  }
  writeFileSync(path.join(dist, 'assets', 'barlow-400-abc123.woff2'), 'a font')
  return { dist, words, remove: () => rmSync(dist, { recursive: true, force: true }) }
}

// options are createApp's own. A test may hand over a corner it has
// already filled.
export async function startSite({ t = null, at = null, ...options } = {}) {
  const own = at || await corner(t)
  await migrate(own.db)
  const build = smallBuild()
  const logged = []
  const write = (...words) => { logged.push(words.join(' ')) }
  const app = createApp({ db: own.db, dist: build.dist, log: { log: write, warn: write, error: write }, ...options })
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}`
  let running = true
  async function stop() {
    if (!running) return
    running = false
    server.close()
    server.closeAllConnections()
    build.remove()
    await own.remove()
  }
  tidy(t, stop)
  return {
    base,
    app,
    db: own.db,
    logged,
    words: build.words,
    // What a visitor's browser would get, without following anywhere.
    get: (to, { headers = {}, ...rest } = {}) => fetch(base + to, { redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0 (a test)', ...headers }, ...rest }),
    async page(to) { return (await this.get(to)).text() },
    stop,
  }
}

// The words someone would read on a page, without its markup.
export function wordsOf(page) {
  return page
    .replace(/<(script|style|svg)[^>]*>[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&pound;/g, '£').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, ' ').trim()
}
