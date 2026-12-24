// The pages and the rest of the site's addresses (server/app.js),
// against a real database.

import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import zlib from 'node:zlib'
import { request } from 'node:http'
import { PAGES, pageByKey } from '../server/pages.js'
import { RENDER } from '../server/render/index.js'
import { cardFor } from '../server/render/cards.js'
import { JUSTGIVING } from '../server/site.js'
import { KEPT_FOR_MS } from '../server/content.js'
import { SPORTS } from '../server/starting.js'
import { PARTS, TEXTS, keptAs } from '../server/texts.js'
import { corner, startSite, wordsOf } from './support/site.js'
import { fillWithInvented, AWARDS, INVENTED, NOTED, SLABS, STORY, SUPPORTERS } from './support/invented.js'

// The site as it is first set up, and one with something in every list.
let site
let full
before(async () => {
  site = await startSite({ origin: 'https://example.org' })
  full = await startSite({ origin: 'https://example.org' })
  await fillWithInvented(full.db)
  full.app.forgetContent()
})

// The pages that are written so far and published from the start.
const OPEN = PAGES.filter(p => RENDER.has(p.key) && p.starts)
const STORY_PATH = `/news/${STORY.slug}`
// Every page there is to see, on each of those two.
const EVERY = () => [...OPEN.map(p => [site, p.path]), ...OPEN.map(p => [full, p.path]), [full, STORY_PATH]]
const change = async (at, sql, values) => { await at.db.rows(sql, values); at.app.forgetContent() }
const linksIn = (page) => [...page.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map(m => m[1].replace(/&amp;/g, '&'))

test('every page is listed once, under one address', () => {
  for (const field of ['key', 'path', 'label']) assert.equal(new Set(PAGES.map(p => p[field])).size, PAGES.length, field)
  for (const p of PAGES) assert.match(p.path, /^\/([a-z0-9]+(-[a-z0-9]+)*)?$/)
  for (const key of RENDER.keys()) assert.ok(pageByKey(key), key)
})

test('each open page is a whole page, whatever a browser is allowed to run', async () => {
  for (const [at, path] of EVERY()) {
    const p = { path }
    const res = await at.get(p.path)
    assert.equal(res.status, 200, p.path)
    assert.equal(res.headers.get('content-type'), 'text/html; charset=utf-8')
    const page = await res.text()
    assert.match(page, /^<!doctype html>\n<html lang="en-GB">/)
    assert.equal(page.match(/<h1[\s>]/g).length, 1, `${p.path} has one main heading`)
    assert.equal(page.match(/<main /g).length, 1)
    // A story's title is as long as its writer makes it.
    assert.match(page, path === STORY_PATH ? /<title>An invented story[^<]*<\/title>/ : /<title>[^<]{10,75}<\/title>/)
    assert.match(page, /<meta name="description" content="[^"]{40,180}">/, `${p.path} says what it is`)
    assert.ok(page.includes(`<link rel="canonical" href="https://example.org${p.path}">`))
    assert.ok(page.includes('<a class="skip" href="#words">'))
    // Nothing the site's own rules would refuse.
    assert.doesNotMatch(page, /\sstyle=|<style|\son[a-z]+=|javascript:/i, p.path)
    for (const [, attributes, inside] of page.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) { assert.match(attributes, /src="\/assets\//); assert.equal(inside, '') }
    // Headings go down one step at a time.
    let last = 0
    for (const [, level] of page.matchAll(/<h([1-6])[\s>]/g)) { assert.ok(Number(level) <= last + 1, `${p.path}: h${level} after h${last}`); last = Number(level) }
    // Pictures keep their room, and say what they are or that they are only decoration.
    for (const [img] of page.matchAll(/<img\b[^>]*>/g)) for (const need of [/\salt="/, /\swidth="\d+"/, /\sheight="\d+"/]) assert.match(img, need)
    const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])
    assert.equal(new Set(ids).size, ids.length, `${p.path}: every id once`)
    for (const [, id] of page.matchAll(/\s(?:aria-labelledby|aria-describedby|aria-controls)="([^"]+)"/g)) assert.ok(ids.includes(id), `${p.path}: ${id} is there`)
  }
})

test('the browser rules allow this site and nothing else', async (t) => {
  const res = await site.get('/')
  const rules = Object.fromEntries(res.headers.get('content-security-policy').split('; ').map(r => [r.split(' ')[0], r.split(' ').slice(1).join(' ')]))
  assert.equal(rules['default-src'], "'none'")
  for (const kind of ['script-src', 'style-src', 'img-src', 'font-src', 'connect-src', 'media-src', 'form-action']) assert.equal(rules[kind], "'self'", kind)
  for (const kind of ['frame-ancestors', 'object-src', 'base-uri', 'script-src-attr', 'style-src-attr']) assert.equal(rules[kind], "'none'", kind)
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(res.headers.get('x-powered-by'), null)
  assert.equal(res.headers.get('set-cookie'), null)
  assert.equal(res.headers.get('strict-transport-security'), null)
  const live = await startSite({ t, production: true })
  assert.match((await live.get('/')).headers.get('strict-transport-security'), /max-age=\d{7,}/)
})

test('once open, the site can be found, and says where its pages are', async () => {
  assert.equal((await site.get('/')).headers.get('x-robots-tag'), null)
  const robots = await site.page('/robots.txt')
  assert.match(robots, /Sitemap: https:\/\/example\.org\/sitemap\.xml/)
  assert.doesNotMatch(robots, /Disallow: \/$/m)
  const listed = [...(await site.page('/sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
  assert.deepEqual(listed, OPEN.map(p => `https://example.org${p.path}`))
  // A story with a page of its own is listed too.
  assert.ok((await full.page('/sitemap.xml')).includes(`<loc>https://example.org${STORY_PATH}</loc>`))
})

test('every link leads somewhere', async () => {
  const idsOf = (page) => new Set([...page.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))
  for (const start of [site, full]) {
    const seen = new Map()
    const answer = async (path) => {
      if (!seen.has(path)) { const res = await start.get(path); seen.set(path, { status: res.status, ids: idsOf(await res.text()) }) }
      return seen.get(path)
    }
    for (const from of [...EVERY().filter(([at]) => at === start).map(([, path]) => path), '/nothing-here']) {
      for (const link of linksIn(await start.page(from))) {
        if (!/^[/#]/.test(link)) { assert.match(link, /^(https:\/\/[a-z.-]+\/|mailto:\?subject=)/, `${from} links to ${link}`); continue }
        const [path, id] = link.split('#')
        const { status, ids } = await answer(path || from)
        assert.ok([200, 302].includes(status) || (from === '/nothing-here' && !path), `${from} links to ${link}`)
        // And where it names a place on a page, the place is there.
        if (id) assert.ok(ids.has(id), `${from} links to ${link}, and there is no ${id}`)
      }
    }
    assert.ok(seen.has('/give'))
  }
})

test('a hidden page is not there, and nothing anywhere leads to it', async (t) => {
  // Those that start hidden, and those not written yet, whatever their switch.
  for (const p of PAGES.filter(q => !OPEN.includes(q))) assert.equal((await site.get(p.path)).status, 404, p.path)
  const at = await startSite({ t, origin: 'https://example.org' })
  await fillWithInvented(at.db)
  const leadTo = async (path) => {
    const from = [...OPEN.map(p => p.path).filter(p => p !== path), ...(path === '/news' ? [] : [STORY_PATH]), '/nothing-here']
    const pages = await Promise.all(from.map(async p => [p, linksIn(await at.page(p)).map(l => l.split('#')[0])]))
    const map = [...(await at.page('/sitemap.xml')).matchAll(/<loc>https:\/\/example\.org([^<]*)<\/loc>/g)].map(m => m[1])
    return [...pages, ['/sitemap.xml', map]].filter(([, links]) => links.includes(path)).map(([p]) => p)
  }
  // Each in turn, but the home page, whose switch the admin does not offer.
  for (const p of OPEN.filter(q => q.key !== 'home')) {
    assert.ok((await leadTo(p.path)).length > OPEN.length, `${p.path} is linked to while it is open`)
    await change(at, 'update pages set published = false where key = $1', [p.key])
    assert.equal((await at.get(p.path)).status, 404, p.path)
    assert.deepEqual(await leadTo(p.path), [], `${p.path} is hidden`)
    // Everything else is still whole.
    for (const q of OPEN.filter(o => o !== p)) assert.equal((await at.get(q.path)).status, 200, `${q.path} while ${p.path} is hidden`)
    await change(at, 'update pages set published = true where key = $1', [p.key])
    assert.equal((await at.get(p.path)).status, 200, p.path)
  }
})

test('while the draw is hidden no page speaks of one', async () => {
  // The PSA's thanks for what its events have raised, which is not the draw.
  const thanks = 'Every raffle ticket, shop purchase, cake and hour volunteered made these projects happen.'
  assert.ok(wordsOf(await site.page('/psa-support')).includes(thanks))
  for (const [at, path] of EVERY()) assert.doesNotMatch(wordsOf(await at.page(path)).replace(thanks, ''), /\b(draws?|lottery|raffles?|jackpot|winning)\b/i, path)
})

test('no page has unfinished wording, a dash, or an exclamation mark', async () => {
  for (const [at, p] of [...EVERY(), [site, '/nothing-here']]) {
    const words = wordsOf(await at.page(p))
    assert.doesNotMatch(words, /to be updated|will appear here|to be confirmed|\btb[ac]\b|quote to come|placeholder|lorem|coming soon|in the live site|\bsample\b/i, p)
    // Nor a value that was not there when the page was drawn.
    assert.doesNotMatch(words, /\bundefined\b|\bnull\b|\bNaN\b|\[object/, p)
    assert.doesNotMatch(words, /[\u2012-\u2015]|\s-\s/, p)
    assert.doesNotMatch(words, /!/, p)
  }
})

test('totals are worked out from the entries', async (t) => {
  const at = await startSite({ t })
  assert.match(wordsOf(await at.page('/')), /invested £29,000 in sport/)
  await change(at, "update projects set amount_pence = 850000 where slug = 'table-tennis-tables'")
  await change(at, "update projects set amount_pence = 500000 where slug = 'rugby-post-protectors'")
  const words = wordsOf(await at.page('/'))
  assert.match(words, /invested £28,500 in sport/)
  assert.doesNotMatch(words, /29,000/)
  assert.match(words, /Wish list, about £4,750/)
  assert.match(words, /Now raising, £2,500 Cricket covers/)
})

test('a list with nothing in it is left out, and the page closes up', async (t) => {
  const at = await startSite({ t })
  await change(at, 'delete from projects')
  const page = await at.page('/')
  assert.doesNotMatch(wordsOf(page), /£0|Already funded|Now raising|Wish list|In recent years/)
  assert.match(wordsOf(page), /This is the permanent home for that story/)
  // Nor is there an empty list, or a space where words should be, on any page.
  for (const table of ['alumni', 'sports', 'events', 'stories', 'slabs', 'supporters']) await change(at, `delete from ${table}`)
  await change(at, "insert into texts (key, value) values ('welcome.words', '')")
  for (const p of OPEN) {
    const bare = await at.page(p.path)
    assert.doesNotMatch(bare, /<(ul|ol|dl|table|tbody|p|h[1-6]|a|section)\b[^>]*>\s*<\/\1>/, p.path)
    assert.doesNotMatch(wordsOf(bare), /£0|£NaN|\bNo projects?\b/, p.path)
    assert.equal((await at.get(p.path)).status, 200)
  }
})

test('markup typed into any field comes out as plain text', async (t) => {
  const at = await startSite({ t })
  const planted = '<img src=x onerror=alert(1)><script>alert(2)</script>"\'><b>'
  await change(at, "update projects set name = left($1, 120), summary = $1, place = $1, amount_unit = case when slug = 'colours-legacy-fund' then $1 else '' end", [planted])
  await fillWithInvented(at.db)
  await change(at, 'update projects set details = $1, button = $1, facts = $2', [planted, JSON.stringify([{ figure: planted, words: planted }])])
  await change(at, "delete from texts")
  for (const [key, text] of Object.entries(TEXTS)) await change(at, 'insert into texts (key, value) values ($1, $2)', [key, keptAs(text, text.kind === 'rows' ? [text.columns.map(() => planted), text.columns.map(() => planted)] : text.kind === 'lines' ? [planted] : planted)])
  await change(at, 'update sports set name = left(position || $1, 60), honours = $1, teams = $1, alumni_words = $1', [planted])
  await change(at, 'update alumni set name = $1, note = $1', [planted])
  await change(at, 'update awards set award = $1 where award = $2', [planted, 'Team of the Year'])
  await change(at, 'update awards set winner = $1, category = category || $1, detail = detail || $1', [planted])
  await change(at, 'update quotes set name = $1, speaker = $1, words = $1', [planted])
  await change(at, "update events set name = 'Sports Day', happens = $1, words = $1, label = $1", [planted])
  await change(at, "update events set link = 'https://example.org/' || $1 where link <> ''", [planted])
  await change(at, "update supporters set name = $1, link = 'https://example.org/' || $1", [planted])
  await change(at, 'update slabs set shown_name = $1, paid = true', [planted])
  await change(at, 'update stories set title = $1, label = $1, summary = $1, body = case when body = $2 then $2 else $1 end', [planted, ''])
  for (const path of [...OPEN.map(p => p.path), STORY_PATH]) {
    const res = await at.get(path)
    assert.equal(res.status, 200, path)
    const page = await res.text()
    assert.doesNotMatch(page, /<img src=x|<script>|<b>|\sonerror=(?!alert\(1\)&gt;)/, path)
  }
  for (const path of ['/', '/our-sporting-story', '/honours-and-awards', '/old-wymondhamians', '/news', '/events', '/business-supporters', '/pave-the-pavilion', STORY_PATH]) assert.ok((await at.page(path)).includes('&lt;img src=x onerror=alert(1)&gt;&lt;script&gt;'), path)
})

test('a gift goes to the PSA\'s page on JustGiving, counted, with nothing said of the visitor', async (t) => {
  const at = await startSite({ t })
  const total = async (name) => (await at.db.one('select total from counts where name = $1', [name]))?.total ?? 0
  const res = await at.get('/give')
  assert.equal(res.status, 302)
  assert.equal(res.headers.get('location'), JUSTGIVING)
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer')
  assert.match(res.headers.get('cache-control'), /no-store/)
  assert.equal((await at.get('/give/cricket-covers')).headers.get('location'), JUSTGIVING)
  await at.get('/give/cricket-covers')
  // The count is written after the visitor has gone, so it is given a moment.
  for (let i = 0; i < 50 && await total('give:cricket-covers') < 2; i++) await new Promise(r => setTimeout(r, 20))
  assert.equal(await total('give'), 1)
  assert.equal(await total('give:cricket-covers'), 2)
  // A day, a name from the code and a number: that is all there is.
  assert.deepEqual(Object.keys(await at.db.one('select * from counts limit 1')).sort(), ['day', 'name', 'total'])
  // Only a fund that is being raised for, and never a name from outside.
  for (const to of ['/give/football-goals', '/give/evil', '/give/https:%2F%2Felsewhere.example', '/give/%3Cscript%3E']) assert.equal((await at.get(to)).status, 404, to)
  // A machine is sent on like anyone else, and not counted.
  assert.equal((await at.get('/give', { headers: { 'user-agent': 'WhatsApp/2.0' } })).status, 302)
  // So is a browser that fetches what might be asked for next, or asks
  // only whether there is anything there.
  for (const headers of [{ 'sec-purpose': 'prefetch' }, { 'sec-purpose': 'prefetch;prerender' }, { purpose: 'prefetch' }, { 'x-moz': 'prefetch' }]) assert.equal((await at.get('/give', { headers })).status, 302)
  assert.equal((await at.get('/give', { method: 'HEAD' })).status, 302)
  await new Promise(r => setTimeout(r, 60))
  assert.equal(await total('give'), 1)
  assert.equal((await at.db.one('select count(*) as n from counts')).n, 2)
  // No page's button goes anywhere but by this address, and beside each
  // that is for one fund is what to do about it.
  for (const [where, path] of EVERY()) {
    const page = await where.page(path)
    assert.ok(!linksIn(page).some(to => /justgiving/i.test(to)), path)
    assert.equal(page.match(/href="\/give\/[a-z-]+"/g)?.length ?? 0, page.match(/Please name the fund in your JustGiving message\./g)?.length ?? 0, path)
  }
  assert.equal(linksIn(await site.page('/our-sporting-story')).filter(to => to.startsWith('/give/')).length, 4)
})

test('how a fund is doing is shown once someone has said, and not before', async () => {
  for (const path of ['/our-sporting-story', '/future-projects']) {
    assert.doesNotMatch(await site.page(path), /<progress|raised by/, path)
    const page = await full.page(path)
    assert.match(page, /<progress class="bar" max="100" value="16" aria-label="Cricket covers, raised so far"><\/progress>/, path)
    assert.match(wordsOf(page), /£400 raised by 12 January/, path)
  }
  // A fund counted by the thing has words and no bar.
  const story = await full.page('/our-sporting-story')
  assert.match(wordsOf(story), /£70 raised by 12 January/)
  assert.equal(story.match(/<progress/g).length, 1)
})

test('winners are shown as they were entered, and nothing is said of them until then', async () => {
  const before = wordsOf(await site.page('/honours-and-awards'))
  assert.doesNotMatch(before, /Personality|Players of the Year|Trophy|Community Spirit|Awarded/)
  assert.match(before, /Rugby 12 teams U15 National Bowl Finalists 2025/)
  const page = await full.page('/honours-and-awards')
  const tables = [...page.matchAll(/<table[^>]*aria-label="([^"]*)"[^>]*>([\s\S]*?)<\/table>/g)].map(([, name, inside]) => ({
    name,
    head: [...inside.matchAll(/role="columnheader"[^>]*>([^<]*)</g)].map(m => m[1]),
    rows: [...inside.matchAll(/<tr role="row"><th role="rowheader"([\s\S]*?)<\/tr>/g)].map(([row]) => [...row.matchAll(/<t[hd]\b[^>]*>([^<]*)</g)].map(m => m[1].replace(/\u2019/g, "'"))),
  }))
  assert.deepEqual(tables.map(x => [x.name, x.rows.length]), [
    ['Sports Personality of the Year', 14], ['Sports Personality of the Year, 2023', 14],
    ['Players of the Year', 3], ['Players of the Year, 2023', 2],
    ['Team of the Year', 1], ['Team of the Year, 2023', 1],
  ])
  assert.deepEqual(tables[0].head, ['Year group', 'Category', '2024', '2025', '2026'])
  assert.deepEqual(tables[2].head, ['Trophy', 'Award', '2024', '2025', '2026'])
  assert.deepEqual(tables[4].head, ['Award', '2024', '2025', '2026'])
  // Each winner, in the column of their own year and nowhere else.
  for (const [award, category, detail, winners] of AWARDS.filter(a => a[0] !== 'Community Spirit')) {
    const row = tables.find(x => x.name === award).rows.find(r => r[0] === category && (!detail || r[1] === detail))
    winners.slice(1).forEach((w, i) => { const said = row.at(i - 3); if (w) assert.equal(said, w); else assert.match(said, /^(New award|Not awarded)$/) })
  }
  assert.match(wordsOf(page), /Community Spirit An Invented Grounds Team Community Spirit Award .* 2026 Bertie Z\. 2025 Clementine X\./)
})

test('quotes come with who said them, and the space closes up without any', async () => {
  assert.doesNotMatch(wordsOf(await site.page('/our-sporting-story')), /Past, present and future/)
  const words = wordsOf(await full.page('/our-sporting-story'))
  assert.match(words, /Past, present and future/)
  for (const name of [INVENTED[0], INVENTED[1], INVENTED[3]]) assert.ok(words.includes(name))
})

test("the Director of Sport's welcome is the agreed one, word for word", async () => {
  // A fingerprint of it, taken from the agreed design, with 70 teams in
  // it and not 69, as John asked on 24 December 2026. If the words are to
  // change again, the Director of Sport changes them, in the admin.
  const words = ['welcome.words', 'welcome.end', 'welcome.saying', 'welcome.name', 'welcome.role'].map(k => TEXTS[k].words).join('\n')
  assert.equal(createHash('sha256').update(words).digest('hex'), 'a15824c9908f0f7065cf0816eb4d48ede78b8b6afbe37e01fe3fd5c9c8ea46ee')
  const page = wordsOf(await site.page('/our-sporting-story'))
  for (const line of words.split('\n')) assert.ok(page.includes(line), line.slice(0, 40))
})

test('a link an editor types is drawn while it leads to a page that is open, and not otherwise', async (t) => {
  const at = await startSite({ t, origin: 'https://example.org' })
  await fillWithInvented(at.db)
  const typed = ['/about', '/about/', '/about#contact', '/', '/give', '/give/sports-day', STORY_PATH, 'https://example.org/news']
  const not = ['/monthly-draw', '/admin', '/give/football-goals', '/give/nothing', '/news/nothing', '/aboutus']
  await change(at, "insert into texts (key, value) values ('wish.words', $1)", [[...typed, ...not].map((to, i) => `[number ${i}](${to})`).join('\n')])
  const page = await at.page('/future-projects')
  for (const [i, to] of typed.entries()) assert.match(page, new RegExp(`<a href="[^"]+"[^>]*>number ${i}</a>`), to)
  for (const [i, to] of not.entries()) assert.match(page, new RegExp(`<p[^>]*>number ${typed.length + i}</p>`), to)
})

test('all the words an owner may change are on the page they are said to be on', async (t) => {
  // With its forms, since some of them are beside one.
  const at = await startSite({ t, mail: { send: async () => true }, formsTo: ['psa@example.org'] })
  await fillWithInvented(at.db)
  // Something of its own in each box, and all of them looked for.
  let n = 0
  const mark = () => `mark${String(n += 1).padStart(4, '0')}`
  const marks = new Map()
  for (const [key, text] of Object.entries(TEXTS)) {
    const words = text.kind === 'rows' ? [text.columns.map(mark), text.columns.map(mark)] : text.kind === 'lines' ? [mark(), mark()] : mark()
    marks.set(key, [words].flat(2))
    await at.db.rows('insert into texts (key, value) values ($1, $2) on conflict (key) do update set value = $2', [key, keptAs(text, words)])
  }
  at.app.forgetContent()
  const pages = Object.fromEntries(await Promise.all(OPEN.map(async p => [p.key, await at.page(p.path)])))
  // What a form says once it has gone is looked for in forms.test.js.
  const missing = [...marks].filter(([key]) => !key.endsWith('-form.thanks')).filter(([key, words]) => !words.every(w => pages[TEXTS[key].page || PARTS[key.split('.')[0]].page].includes(w))).map(([key]) => key)
  assert.deepEqual(missing, [])
})

test('the site begins with as many teams as its lists of them come to', () => {
  // "U15 A and B" is two of them, and "Girls: U15" is one.
  const listed = (sport) => sport.teams.split('\n').flatMap(l => l.replace(/^(Boys|Girls):/, '').split(',')).reduce((n, team) => n + (/ and /.test(team) ? 2 : 1), 0)
  for (const sport of SPORTS) assert.equal(listed(sport), sport.teamCount, sport.name)
  assert.equal(TEXTS['sport.teams'].words, String(SPORTS.reduce((n, sport) => n + sport.teamCount, 0)))
})

test('what an admin writes takes the place of what the site began with', async (t) => {
  const at = await startSite({ t })
  await change(at, "insert into texts (key, value) values ('sport.teams', '71'), ('sport.academies', 'football, netball'), ('wish.name', 'Something else')")
  assert.match(wordsOf(await at.page('/honours-and-awards')), /71 competitive teams 2 sport academies/)
  assert.match(wordsOf(await at.page('/our-sporting-story')), /71 competitive teams, two academies and 83 acres/)
  assert.match(wordsOf(await at.page('/our-sporting-story')), /71 Competitive teams 83 Acres of College site 2 Academies: football, netball/)
  for (const path of ['/', '/future-projects', '/our-sporting-story']) assert.match(wordsOf(await at.page(path)), /Something else/i, path)
})

test('a story has a page of its own when it has more to say, and only while News is open', async (t) => {
  const page = await full.page(STORY_PATH)
  assert.match(wordsOf(page), /An invented story.* It didn't happen, and the PSA said so\. The slab grid is another matter\. Where "nothing" was More is at example\.org\/a\/very\/long/)
  assert.ok(linksIn(page).includes('/about'))
  assert.match(page, /<link rel="canonical" href="https:\/\/example\.org\/news\/an-invented-story">/)
  // Those the site starts with are a few words each, and lead to a page that is there.
  const listed = linksIn(await site.page('/news')).filter(to => to.startsWith('/news/'))
  assert.deepEqual(listed, [])
  for (const { slug } of await site.db.rows('select slug from stories')) assert.equal((await site.get(`/news/${slug}`)).status, 404, slug)
  const at = await startSite({ t, origin: 'https://example.org' })
  await fillWithInvented(at.db)
  await change(at, "insert into stories (slug, title, body, published_at) values ('a-draft', 'A draft', 'x', null), ('tomorrow', 'Tomorrow', 'x', now() + interval '1 day')")
  const news = await at.page('/news')
  assert.ok(linksIn(news).includes(STORY_PATH))
  assert.doesNotMatch(wordsOf(news), /A draft|Tomorrow/)
  for (const slug of ['a-draft', 'tomorrow', 'nothing', '%27']) assert.equal((await at.get(`/news/${slug}`)).status, 404, slug)
  await change(at, "update pages set published = false where key = 'news'")
  assert.equal((await at.get(STORY_PATH)).status, 404)
  assert.ok(!(await at.page('/sitemap.xml')).includes(STORY_PATH))
})

test('a story or an event about a hidden page goes with the page', async (t) => {
  const at = await startSite({ t })
  assert.match(wordsOf(await at.page('/news')), /New table tennis tables/)
  await change(at, "update pages set published = false where key = 'support'")
  assert.doesNotMatch(wordsOf(await at.page('/news')), /New table tennis tables|Safer rugby pitches/)
  for (const path of ['/news', '/', '/future-projects', '/our-sporting-story']) assert.match(wordsOf(await at.page(path)), /Pave the Pavilion/, path)
  await change(at, "update pages set published = false where key = 'pavilion'")
  for (const path of ['/news', '/', '/future-projects', '/our-sporting-story']) assert.doesNotMatch(wordsOf(await at.page(path)), /Pave the Pavilion|slab/i, path)
  assert.match(wordsOf(await at.page('/our-sporting-story')), /19 June Sports Day, the highlight of the summer/)
  await change(at, "update events set leads_to = 'support' where name = 'Sports Day'")
  assert.doesNotMatch(wordsOf(await at.page('/our-sporting-story')), /19 June/)
})

test('an event that is over is no longer spoken of', async (t) => {
  let clock = Date.parse('2027-06-19T22:30:00Z') // half past eleven at night in the UK
  const at = await startSite({ t, now: () => clock })
  await change(at, "update events set happens = '', on_day = '2027-06-19' where name = 'Sports Day'")
  assert.match(wordsOf(await at.page('/our-sporting-story')), /19 June Sports Day/)
  clock += 60 * 60 * 1000
  assert.doesNotMatch(wordsOf(await at.page('/our-sporting-story')), /19 June/)
})

test('an event says when it is and where there is more about it', async () => {
  const page = await full.page('/events')
  assert.match(wordsOf(page), /14 March An invented quiz night in aid of cricket .* Find out more about An invented quiz night in aid of cricket Tickets/)
  assert.match(page, /<a class="more" href="https:\/\/tickets\.example\.org\/quiz" rel="noopener">/)
  assert.match(page, /<a class="more" href="\/old-wymondhamians">Old Wymondhamians<\/a>/)
  // Nothing on the first page anyone sees is waiting to be written.
  assert.doesNotMatch(wordsOf(await site.page('/events')), /find out more|dates and ticket/i)
})

test('a business is listed once the College has approved it, by its name and a link and nothing else', async () => {
  assert.doesNotMatch(wordsOf(await site.page('/business-supporters')), /Our business supporters|approved by the College before/)
  const page = await full.page('/business-supporters')
  const list = /<h2[^>]*id="supporters">[\s\S]*?<ul[^>]*>([\s\S]*?)<\/ul>/.exec(page)[1]
  assert.deepEqual(wordsOf(list.replace(/<\/li>/g, ' | ')).split(' | ').map(s => s.replace(/ ?\|$/, '')).filter(Boolean), SUPPORTERS.filter(s => s.approved && s.published !== false).map(s => s.name))
  assert.deepEqual([...list.matchAll(/<a\b[^>]*>/g)].map(m => m[0]), ['https://quince.example.org/', 'https://marmalade.example.org/'].map(to => `<a class="plaque-name" href="${to}" rel="sponsored noopener">`))
  // Who is waiting, who has gone, and what is noted about any of them is nowhere.
  for (const [at, path] of EVERY()) {
    const all = await at.page(path)
    for (const hidden of ['Waiting to be Approved', 'waiting.example', 'No Longer Listed', 'gone.example', NOTED, 'umbrellas</']) assert.ok(!all.includes(hidden), `${hidden} on ${path}`)
  }
})

test('the terrace is as the database has it, and a slab is gold once it has been paid for', async () => {
  const slabsOf = (page) => [...page.matchAll(/<button class="slab([^"]*)" type="button" data-slab="([^"]*)"([^>]*) disabled>([\s\S]*?)<\/button>/g)].map(([, look, name, more, inside]) => ({ gold: look === ' slab-gold', name, more: more.trim(), words: wordsOf(inside) }))
  const first = slabsOf(await site.page('/pave-the-pavilion'))
  assert.equal(first.length, 60)
  for (const s of first) {
    assert.deepEqual([s.gold, s.more.endsWith(' aria-pressed="false"')], [false, true], s.name)
    // Where it lies, for the picture in 3D to find it by.
    const [, row, column] = /^data-row="(\d+)" data-column="(\d+)"/.exec(s.more)
    assert.equal(s.name, `Row ${row}, slab ${column}`)
  }
  assert.equal(new Set(first.map(s => s.words)).size, 60, 'each is told from the rest by someone listening')
  assert.equal(first[13].words, 'Row 2, slab 4')
  const before = wordsOf(await site.page('/pave-the-pavilion'))
  assert.match(before, /60 slabs, waiting for gold/)
  assert.doesNotMatch(before, /\b0 of|slabs gold|of 60/)
  assert.match(before, /This is an illustration\. How the terrace is laid, and how many slabs it has, will be settled before any are sold\./)

  const page = await full.page('/pave-the-pavilion')
  const gold = slabsOf(page).filter(s => s.gold)
  assert.deepEqual(gold.map(s => [s.name, s.words]), [['Row 2, slab 4', 'Row 2, slab 4 , gold: The Quince family'], ['Row 3, slab 7', 'Row 3, slab 7 , gold']])
  assert.match(wordsOf(page), /2 of 60 slabs gold/)
  assert.match(page, /<progress class="bar" max="60" value="2" aria-label="Slabs that are gold"><\/progress>/)
  assert.match(page, /<ul class="roll"><li>The Quince family<\/li><\/ul>/)
  for (const [, , name, paid] of SLABS) if (!paid) assert.ok(!page.includes(name), name)
})

test('nothing is priced that the PSA has not put a price on, or said to be on sale', async () => {
  for (const [at, path] of [[site, '/become-a-member'], [full, '/become-a-member'], [site, '/pave-the-pavilion']]) assert.doesNotMatch(wordsOf(await at.page(path)), /£|\bpence\b|\bcosts?\b/, path)
  // Once it has, those kinds are shown and one with no price is still not.
  const priced = wordsOf(await full.page('/pave-the-pavilion'))
  assert.match(priced, /What each slab will cost, and how whoever buys it is thanked\. Supporter slab Name on the website roll of honour £25 Family slab Family name on website and plaque £50 Gold slab Prominent plaque recognition £75 Team or House slab Team or House name on plaque £100/)
  assert.doesNotMatch(priced, /Business slab/)
  assert.match(wordsOf(await site.page('/pave-the-pavilion')), /Slabs are not on sale yet\./)
  assert.match(wordsOf(await site.page('/become-a-member')), /Subscriptions are not open yet\./)
})

test('a page with a calculator is whole before anyone touches it, and says to choose again on JustGiving', async () => {
  const monthly = wordsOf(await site.page('/give-monthly'))
  assert.match(monthly, /Sport receives each month £12\.50 Over a year £150 Give monthly on JustGiving Choose monthly on JustGiving and enter £10 \./)
  for (const [gift, year] of [['£5', '£75'], ['£10', '£150'], ['£25', '£375'], ['£50', '£750']]) assert.ok(monthly.includes(`${gift} a month ${year} a year with Gift Aid`), gift)
  const double = wordsOf(await site.page('/double-your-support'))
  assert.match(double, /Your gift £100 Gift Aid £25 Employer £100 Sport receives £225/)
  assert.match(double, /You give With Gift Aid Employer matched Both £10 £12\.50 £20 £22\.50 £100 £125 £200 £225 £1,000 £1,250 £2,000 £2,250/)
  // The ready-made email says who the gift was to, and nothing of who is asking.
  const [mailto] = linksIn(await site.page('/double-your-support')).filter(to => to.startsWith('mailto:'))
  const email = new URL(mailto)
  assert.equal(email.pathname, '')
  assert.equal(email.searchParams.get('subject'), 'Matched giving request for Wymondham College PSA')
  assert.match(email.searchParams.get('body'), /^Hello,\r\n\r\nI have made a donation to the Wymondham College Parent Staff Association \(registered charity 273057\) .*\r\n\r\nThank you\.$/s)
})

test('what John decided about the cricket covers', async () => {
  const words = wordsOf(await site.page('/future-projects'))
  assert.match(words, /Three quotes have been obtained\./)
  assert.match(words, /Up to 10 teams/)
  assert.doesNotMatch(words, /supplier|at most/i)
  assert.match(words, /Now raising £2,500 for cricket covers, with football goals already funded\./)
  assert.match(words, /Indicative total about £4,750/)
})

test('nobody who holds a button down can make the count of gifts mean nothing', async (t) => {
  let clock = Date.parse('2027-02-01T10:00:00Z')
  const at = await startSite({ t, now: () => clock })
  const total = async () => (await at.db.one("select total from counts where name = 'give'"))?.total ?? 0
  const press = async (times) => { for (let i = 0; i < times; i += 50) for (const res of await Promise.all(Array.from({ length: 50 }, () => at.get('/give')))) assert.equal(res.headers.get('location'), JUSTGIVING) }
  await press(500)
  for (let i = 0; i < 50 && await total() < 200; i++) await new Promise(r => setTimeout(r, 20))
  await new Promise(r => setTimeout(r, 60))
  assert.equal(await total(), 200)
  clock += 60 * 1000
  await press(50)
  for (let i = 0; i < 50 && await total() < 250; i++) await new Promise(r => setTimeout(r, 20))
  assert.equal(await total(), 250)
})

test('if the database goes away the last copy is shown, and giving still works', async (t) => {
  const at = await corner(t)
  let clock = 0
  const s = await startSite({ t, at, now: () => clock })
  assert.equal((await s.get('/health')).status, 200)
  assert.equal((await s.get('/')).status, 200)
  await at.db.close()
  clock += KEPT_FOR_MS * 3
  const res = await s.get('/')
  assert.equal(res.status, 200)
  assert.match(wordsOf(await res.text()), /£29,000/)
  assert.equal((await s.get('/give')).status, 302)
  // Railway restarts a copy that says it is unwell, which would lose the
  // copy being shown. So it says it is well, and how the database is.
  const health = await s.get('/health')
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { ok: true, database: 'away' })
  assert.ok(s.logged.some(l => /last copy is being shown/.test(l)))
  assert.doesNotMatch(s.logged.join('\n'), /postgres:|psa:psa|127\.0\.0\.1/)
})

test('a new copy with no database says so, and never replaces one that works', async (t) => {
  const at = await corner(t)
  const s = await startSite({ t, at })
  await at.db.close()
  const health = await s.get('/health')
  assert.equal(health.status, 503)
  assert.deepEqual(await health.json(), { ok: false, database: 'away' })
  const res = await s.get('/about')
  assert.equal(res.status, 503)
  assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow')
  const page = await res.text()
  assert.match(wordsOf(page), /Back in a moment/)
  assert.ok(linksIn(page).includes('/give'))
  // Nor is there anywhere to look a fund up, and a gift matters more.
  for (const to of ['/give', '/give/cricket-covers', '/give/anything']) assert.equal((await s.get(to)).headers.get('location'), JUSTGIVING, to)
})

test('a new copy whose database has not been brought up to date never takes over', async (t) => {
  const at = await corner(t)
  const s = await startSite({ t, at })
  await at.db.rows("delete from migrations where name = '001_start.sql'")
  const health = await s.get('/health')
  assert.equal(health.status, 503)
  assert.deepEqual(await health.json(), { ok: false, database: 'behind' })
})

test('a crowd arriving at once is one question to the database', async (t) => {
  const at = await corner(t)
  const s = await startSite({ t, at })
  let asked = 0
  const rows = at.db.rows
  at.db.rows = (...a) => { asked += 1; return rows(...a) }
  await s.get('/')
  const byOne = asked
  s.app.forgetContent()
  await Promise.all(Array.from({ length: 40 }, () => s.get('/')))
  assert.ok(byOne > 0)
  assert.equal(asked, byOne * 2)
})

test('an address with nothing at it says so, and is kept out of search engines', async () => {
  for (const to of ['/nothing-here', '/about/more', '/admins', '/wp-login.php', '/.env', '/server/app.js']) {
    const res = await site.get(to)
    assert.equal(res.status, 404, to)
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow')
    assert.match(wordsOf(await res.text()), /There is nothing at this address/)
  }
  assert.equal((await site.get('/', { method: 'POST' })).status, 404)
})

test('an address that makes no sense gets a plain answer', async () => {
  const res = await site.get('/give/%E0%A4%A')
  assert.equal(res.status, 400)
  assert.match(wordsOf(await res.text()), /could not make sense of that/)
  assert.ok(!site.logged.some(l => /failed/.test(l)))
})

// fetch would unsqueeze what it is given, so this asks plainly.
const ask = (to, headers) => new Promise((resolve, reject) => {
  request(site.base + to, { headers }, (res) => {
    const parts = []
    res.on('data', d => parts.push(d)).on('end', () => resolve({ headers: res.headers, status: res.statusCode, body: Buffer.concat(parts) }))
  }).on('error', reject).end()
})

test('pages and the built files are sent squeezed to a browser that can read them', async () => {
  const plain = await ask('/', {})
  assert.equal(plain.headers['content-encoding'], undefined)
  for (const [header, way, open] of [['gzip, deflate, br, zstd', 'br', zlib.brotliDecompressSync], ['gzip', 'gzip', zlib.gunzipSync], ['br;q=0, gzip;q=0.5', 'gzip', zlib.gunzipSync]]) {
    const page = await ask('/', { 'accept-encoding': header })
    assert.equal(page.headers['content-encoding'], way)
    assert.equal(page.headers.vary, 'Accept-Encoding')
    assert.equal(open(page.body).toString(), plain.body.toString())
    assert.ok(page.body.length < plain.body.length / 2)
    const script = await ask('/assets/site-abc123.js', { 'accept-encoding': header })
    assert.equal(script.headers['content-encoding'], way)
    assert.equal(open(script.body).toString(), site.words['site-abc123.js'])
  }
  assert.equal((await ask('/', { 'accept-encoding': 'br;q=0, gzip;q=0' })).headers['content-encoding'], undefined)
})

test('only the files the site made are served, and a browser may keep them', async () => {
  const page = await site.page('/')
  const files = [...new Set([...page.matchAll(/"(\/(?:assets|brand)\/[^"]+)"/g)].map(m => m[1]))]
  assert.ok(files.length >= 5)
  for (const to of files) {
    const res = await site.get(to)
    assert.equal(res.status, 200, to)
    assert.equal(res.headers.get('cache-control'), 'public, max-age=31536000, immutable', to)
    assert.match(res.headers.get('content-security-policy'), /^default-src 'none'/)
  }
  assert.equal((await site.get('/favicon.ico')).headers.get('content-type'), 'image/png')
  for (const to of ['/assets/site-abc123.js.br', '/assets/manifest.json', '/assets/..%2F..%2Fpackage.json', '/assets/%2Fetc%2Fpasswd', '/brand/shield.webp', '/brand/..%2F..%2F.env.example', '/.vite/manifest.json']) assert.equal((await site.get(to)).status, 404, to)
})

test('a link that is shared has words of its own, and the card for its page', async () => {
  for (const p of [...OPEN, { key: 'news', path: STORY_PATH }]) {
    const page = await full.page(p.path)
    const [, card, key] = /property="og:image" content="https:\/\/example\.org(\/cards\/([a-z]+)\.[0-9a-f]{10}\.jpg)"/.exec(page) || []
    assert.equal(key, cardFor(p.key), p.path)
    const res = await site.get(card)
    assert.equal(res.status, 200, p.path)
    assert.equal(res.headers.get('content-type'), 'image/jpeg')
    assert.equal(res.headers.get('cache-control'), 'public, max-age=31536000, immutable')
    // It is shown inside other sites. The rest of what is kept here is not.
    assert.equal(res.headers.get('cross-origin-resource-policy'), 'cross-origin')
    assert.ok(page.includes(`<meta property="og:url" content="https://example.org${p.path}">`))
  }
  for (const to of ['/cards/home.jpg', '/cards/draw.jpg', '/cards/..%2F..%2Fpackage.json']) assert.equal((await site.get(to)).status, 404, to)
  const [shield] = /\/brand\/shield\.[0-9a-f]{10}\.webp/.exec(await site.page('/'))
  assert.equal((await site.get(shield)).headers.get('cross-origin-resource-policy'), 'same-origin')
})
