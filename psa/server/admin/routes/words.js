// The passages and key figures that are in no list (../../texts.js).

import { TEXTS } from '../../texts.js'
import { readField, readAll, showField } from '../fields.js'
import { note } from '../log.js'
import { supposing } from '../entries.js'
import { asItWouldBe } from '../looking.js'
import { carried } from '../../render/admin/boxes.js'
import { renderWords, renderPassage } from '../../render/admin/words.js'
import { STALE, THEIRS } from './lists.js'

const LONGEST = { line: 160, paragraphs: 20000 }
// The one box of a passage's form. One that starts with something must
// always have something in it, since a sentence is built round it.
const fieldOf = (text) => ({ id: 'words', kind: text.kind, label: text.label, help: text.help || (text.kind === 'line' ? null : 'Each new line is a new paragraph. For a link, write [the words](https://www.example.org).'), most: LONGEST[text.kind], ...(text.words && { ask: 'This cannot be empty. To have the words it began with, press the button below.' }) })

export function wordRoutes(router, desk) {
  const { db } = desk
  const written = async () => new Map((await db.rows('select key, value, changed_at::text as seen from texts')).map(t => [t.key, t]))

  router.get('/words', async (req, res) => {
    const now = await written()
    const passage = Object.hasOwn(TEXTS, req.query.entry || '') && TEXTS[req.query.entry]
    const done = passage && { saved: await desk.saved(passage.page, 'Saved. It is on the site now.'), back: !now.has(req.query.entry) && 'It has the words it began with again.' }[req.query.done]
    await desk.show(req, res, renderWords(desk.view(req), { passages: Object.entries(TEXTS).map(([key, t]) => ({ key, ...t, value: now.get(key)?.value ?? t.words, changed: now.has(key) })), done, entry: req.query.entry }))
  })

  router.param('passage', (req, res, next, key) => {
    if (!Object.hasOwn(TEXTS, key)) return next('route')
    req.passage = { key, text: TEXTS[key], field: fieldOf(TEXTS[key]) }
    next()
  })
  const show = (req, res, form, status) => desk.show(req, res, renderPassage(desk.view(req), { ...req.passage, form }), status)

  router.get('/words/:passage', async (req, res) => {
    const now = (await written()).get(req.passage.key)
    await show(req, res, { typed: { words: showField(req.passage.field, now?.value ?? req.passage.text.words) }, errors: {}, seen: now?.seen || '', changed: Boolean(now) }, 200)
  })

  async function put(q, { key, text }, value, { seen, who }) {
    await q.rows('lock table texts in share row exclusive mode')
    const now = await q.one('select value, changed_at::text as seen from texts where key = $1', [key])
    if (value === (now?.value ?? text.words)) return true
    if ((now?.seen || '') !== seen) return false
    if (value === text.words) await q.rows('delete from texts where key = $1', [key])
    else await q.rows('insert into texts (key, value) values ($1, $2) on conflict (key) do update set value = $2, changed_at = now()', [key, value])
    await note(q, who, `${value === text.words ? 'put back' : 'changed'} ${text.label[0].toLowerCase()}${text.label.slice(1)}`, { owners: true })
    return true
  }

  async function take(req, res, looking) {
    const { key, text, field } = req.passage
    const now = (await written()).get(key)
    const { typed, values, errors } = readAll([field], req.body)
    const form = { typed, errors, seen: String(req.body.seen || ''), changed: Boolean(now) }
    const again = (said = null, status = 422) => show(req, res, { ...form, said }, status)
    if (!desk.ours(req)) return again(STALE, 403)
    if (req.body.do === 'edit') return again(null, 200)
    const back = req.body.do === 'back'
    const value = back ? text.words : values.words
    if (!back && errors.words) return again()
    // Words that are someone's own are changed only with their agreement.
    if (text.agreed && !back && !readField({ id: 'agreed', kind: 'tick' }, req.body).value && value !== (now?.value ?? text.words)) {
      form.asks = true
      return again('This has not been saved yet. Please tick the box to say that these words are agreed.')
    }
    const about = { seen: form.seen, who: req.who }
    if (looking) {
      const site = await supposing(db, async q => (await put(q, req.passage, value, about)) && desk.content.readWith(q))
      if (site) {
        return desk.show(req, res, asItWouldBe(desk.view(req), {
          site, page: text.page, action: `/admin/words/${key}`, seen: form.seen,
          fields: carried([field, { id: 'agreed', kind: 'tick' }], { ...typed, agreed: Boolean(req.body.agreed) }),
        }))
      }
    } else if (await desk.change(q => put(q, req.passage, value, about))) {
      return desk.go(res, `/admin/words?done=${back ? 'back' : 'saved'}&entry=${key}#e-${key.replaceAll('.', '-')}`)
    }
    form.seen = now?.seen || ''
    return again(THEIRS, 409)
  }
  router.post('/words/:passage', (req, res) => take(req, res, false))
  router.post('/words/:passage/look', (req, res) => take(req, res, true))
}
