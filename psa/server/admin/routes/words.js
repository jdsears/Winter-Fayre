// The words of the pages that are in no list (../../texts.js). They are
// changed a part of a page at a time, on one screen.

import crypto from 'node:crypto'
import { PARTS, keptAs, givenAs } from '../../texts.js'
import { pageByKey } from '../../pages.js'
import { readAll, showAll } from '../fields.js'
import { note } from '../log.js'
import { supposing } from '../entries.js'
import { asItWouldBe } from '../looking.js'
import { marksOn } from '../editing.js'
import { saidOfWords } from '../said.js'
import { carried } from '../../render/admin/boxes.js'
import { renderWords, renderPart } from '../../render/admin/words.js'
import { STALE, THEIRS } from './lists.js'

const LONGEST = { line: 160, paragraphs: 4000 }
const HELP = { lines: 'One to a line.' }
const EMPTY = 'This cannot be empty. To have the words it began with, press the button below.'
// A few lines more than what a box starts with, and no fewer than three.
const tallFor = (words) => Math.min(12, Math.max(3, words.split('\n').reduce((n, l) => n + Math.ceil(l.length / 80), 1)))
// What is asked about one of the texts. One that starts with something
// must always have something in it, since a page is built round it, unless
// it says that it may be left.
const fieldOf = ([id, text]) => ({
  id,
  kind: text.kind,
  label: text.label,
  help: text.help || HELP[text.kind],
  most: text.most || LONGEST[text.kind],
  columns: text.columns,
  ...(typeof text.words === 'string' && { tall: tallFor(text.words) }),
  ...(text.words.length > 0 && !text.may && { ask: EMPTY }),
})
export const FIELDS = new Map(Object.entries(PARTS).map(([key, { texts }]) => [key, Object.entries(texts).map(fieldOf)]))
// What a box has in it, and that as it is kept.
const boxed = ({ kind }, words) => (kind === 'lines' ? words.join('\n') : words)
const kept = (text, value) => (typeof value === 'string' ? value : keptAs(text, value))
const AGREED = { id: 'agreed', kind: 'tick' }

export function wordRoutes(router, desk) {
  const { db } = desk

  // A part as it stands: what is in each of its boxes, which of them are
  // not as they began, and a mark that is another whenever anyone has
  // changed it since.
  async function standing(q, key) {
    const { texts } = PARTS[key]
    const rows = new Map((await q.rows('select key, value, changed_at::text as seen from texts where key = any($1) order by key', [Object.keys(texts).map(id => `${key}.${id}`)])).map(r => [r.key, r]))
    const values = Object.fromEntries(Object.entries(texts).map(([id, text]) => { const row = rows.get(`${key}.${id}`); return [id, boxed(text, row ? givenAs(text, row.value) : text.words)] }))
    return { values, changed: rows.size > 0, seen: rows.size ? crypto.createHash('sha256').update(JSON.stringify([...rows.values()].map(r => [r.key, r.seen]))).digest('base64url').slice(0, 16) : '' }
  }

  // What is said of a part once it has been saved, for its own screen and
  // for the page it is on (site.js).
  desk.saidOf.words = async (req, done, key) => {
    if (!Object.hasOwn(PARTS, key || '')) return null
    const { page } = PARTS[key]
    const site = await desk.content.get()
    return saidOfWords(done, { changed: (await standing(db, key)).changed, closed: site.isOpen(page) ? null : pageByKey(page), shown: marksOn(desk.view(req), site, page).has(`edit-words-${key}`) })
  }

  router.get('/words', async (req, res) => {
    const { text } = await desk.content.get()
    const { entry, done } = req.query
    const parts = Object.entries(PARTS).map(([key, p]) => {
      const says = Object.fromEntries(Object.keys(p.texts).map(id => [id, [text(`${key}.${id}`)].flat(2).join(' ')]))
      return { key, ...p, heading: says.title || Object.values(says).find(Boolean) || '', says: Object.values(says).join(' ') }
    })
    await desk.show(req, res, renderWords(desk.view(req), { parts, entry, done: await desk.saidOf.words(req, done, entry) }))
  })

  router.param('part', (req, res, next, key) => {
    if (!Object.hasOwn(PARTS, key)) return next('route')
    req.part = { key, part: PARTS[key], fields: FIELDS.get(key) }
    next()
  })
  const show = async (req, res, form, status) => desk.show(req, res, renderPart(await desk.writing(req), { ...req.part, form }), status)

  router.get('/words/:part', async (req, res) => {
    const { values, changed, seen } = await standing(db, req.part.key)
    await show(req, res, { typed: showAll(req.part.fields, values), errors: {}, seen, changed }, 200)
  })

  // Which of them would not be as they are.
  const differ = ({ part: { texts }, fields }, a, b) => fields.filter(({ id }) => kept(texts[id], a[id]) !== kept(texts[id], b[id]))
  async function put(q, one, values, { seen, who, back }) {
    const { key, part } = one
    await q.rows('lock table texts in share row exclusive mode')
    const now = await standing(q, key)
    const changed = differ(one, now.values, values)
    if (!changed.length) return true
    if (now.seen !== seen) return false
    for (const { id } of changed) {
      const text = part.texts[id]
      const words = kept(text, values[id])
      if (words === kept(text, boxed(text, text.words))) await q.rows('delete from texts where key = $1', [`${key}.${id}`])
      else await q.rows('insert into texts (key, value) values ($1, $2) on conflict (key) do update set value = $2, changed_at = now()', [`${key}.${id}`, words])
    }
    await note(q, who, `${back ? 'put back' : 'changed'} the words of ${pageByKey(part.page).label}, ${lower(part.label)}: ${changed.map(f => lower(f.label)).join(', ')}`, { owners: true })
    return true
  }

  async function take(req, res, looking) {
    const { key, part, fields } = req.part
    const live = looking && Boolean(req.body.live)
    const now = await standing(db, key)
    const { typed, values, errors } = readAll(fields, req.body)
    const form = { typed, errors, seen: String(req.body.seen || ''), changed: now.changed }
    const again = (said = null, status = 422) => show(req, res, { ...form, said }, status)
    if (!desk.ours(req)) return again(STALE, 403)
    if (req.body.do === 'edit') return again(null, 200)
    const back = req.body.do === 'back'
    if (!back && Object.keys(errors).length) return again()
    const wanted = back ? Object.fromEntries(Object.entries(part.texts).map(([id, t]) => [id, boxed(t, t.words)])) : values
    // Words that are someone's own are changed only with their agreement.
    // They may be looked at beside the page before that.
    if (part.agreed && !back && !live && !req.body.agreed && differ(req.part, now.values, wanted).length) {
      return again('This has not been saved yet. Please tick the box to say that these words are agreed.')
    }
    const about = { seen: form.seen, who: req.who, back }
    if (looking) {
      const site = await supposing(db, async q => (await put(q, req.part, wanted, about)) && desk.content.readWith(q))
      if (site) {
        return desk.show(req, res, asItWouldBe(desk.view(req), {
          site, page: part.page, action: `/admin/words/${key}`, seen: form.seen, live,
          fields: carried([...fields, AGREED], { ...typed, agreed: Boolean(req.body.agreed) }),
        }))
      }
    } else if (await desk.change(q => put(q, req.part, wanted, about))) {
      return desk.finish(req, res, { at: 'words', done: back ? 'back' : 'saved', entry: key, marks: [`edit-words-${key}`], otherwise: `/admin/words?done=${back ? 'back' : 'saved'}&entry=${key}#e-${key}` })
    }
    form.seen = now.seen
    return again(THEIRS, 409)
  }
  router.post('/words/:part', (req, res) => take(req, res, false))
  router.post('/words/:part/look', (req, res) => take(req, res, true))
}

// A word such as PSA, or a name, keeps its capital.
const lower = (text) => (/^[A-Z][a-z]/.test(text) && !/^(Instagram|Pave)/.test(text) ? text[0].toLowerCase() + text.slice(1) : text)
