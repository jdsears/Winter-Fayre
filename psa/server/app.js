// The site: its routes, in the order they are tried.
//
//   /health              whether the service is ready, and how its database is
//   /assets, /brand      the built files and the PSA's logo, kept for a year
//   /pictures            and the site's own pictures
//   /cards               and what a link to a page brings with it where it is
//                        shared
//   /robots.txt
//   /admin               the admin, which has a lock of its own (admin/)
//   the lock             everything below asks for the password until launch
//   /sitemap.xml         the pages that are open
//   /media               the photographs and film on those pages (media/)
//   /give, /give/<fund>  counts the tap and sends the visitor to JustGiving
//   the pages            each that is built and published (server/pages.js),
//                        and what is sent from the form on it, if it has one.
//                        Someone signed in to the admin sees a hidden one too,
//                        and has a bar at the foot of each, to edit it
//   /news/<story>        a story with words of its own, while News is open
//   anything else        not found

import express from 'express'
import { PAGES } from './pages.js'
import { JUSTGIVING } from './site.js'
import { createContent } from './content.js'
import { createCounts, isMachine } from './counts.js'
import { stateOf } from './migrate.js'
import { createLimit, pageRules, securityHeaders, KEEP_OUT } from './security.js'
import { createPreview, safeNext } from './preview.js'
import { readBuilt, readBrand, readCards, readPictures } from './assets.js'
import { smallest, squeeze } from './small.js'
import { FORMS, createForms } from './forms.js'
import { createMedia } from './media/index.js'
import { createAdmin } from './admin/index.js'
import { RENDER } from './render/index.js'
import { knownBar } from './render/admin/bar.js'
import { PARTS } from './texts.js'
import { renderNewsStory } from './render/news.js'
import { renderNotFound, renderAway, renderUnread, renderLock } from './render/plain.js'

const A_YEAR = 'public, max-age=31536000, immutable'

// db               the database (server/db.js)
// origin           the site's full address, with no slash at the end
// production       on Railway: HTTPS only, the stricter headers that go
//                  with it, and Railway's word for a visitor's address
// previewPassword  locks the whole site while it is set
// secret           mixed into what the site signs
// mail, formsTo    how an email is sent (server/mail.js), and where what
//                  is sent from a form goes. Without both there are no forms
// bucket           where photographs and film are kept (media/bucket.js).
//                  Without it none can be added
// instagram        the PE Department's latest posts (instagram.js). Without
//                  it the panel that leads to Instagram stands by itself
// passwords        how those of the admin are kept (admin/passwords.js), for
//                  a test that would sooner not wait for them
export function createApp({ db, origin = 'http://localhost:3000', production = false, previewPassword = null, secret = '', mail = null, formsTo = [], bucket = null, instagram = null, passwords = undefined, dist, now = () => Date.now(), log = console }) {
  const app = express()
  app.disable('x-powered-by')
  app.disable('etag')

  const built = readBuilt(dist)
  if (!built.script) log.warn?.('There is no built script or stylesheet in dist. Run npm run build.')
  const brand = readBrand()
  const pictures = readPictures()
  const cards = readCards()
  const assets = { built, brand, pictures, cards }
  const content = createContent({ db, built: new Set(RENDER.keys()), now, log })
  const counts = createCounts({ db, now, log })
  const preview = createPreview({ password: previewPassword, secret, production, now })
  const forms = createForms({ mail, to: formsTo, secret, origin, behind: production, now, log })
  const media = createMedia({ db, bucket, log })
  const rules = pageRules({ production })
  // What every page is drawn from (server/render/layout.js).
  const base = { assets, origin, locked: Boolean(preview), forms: Boolean(forms), mails: Boolean(mail), photos: media.on, posts: () => (instagram ? instagram.posts() : []), follows: Boolean(instagram), page: null, form: null }
  const admin = createAdmin({ db, origin, production, secret, mail, passwords, now, log, base, content, media, send })

  app.use(securityHeaders({ production, locked: Boolean(preview) }))

  // kept   whether a browser may keep a copy to show again
  async function send(req, res, page, { status = 200, keepOut = false, kept = !preview } = {}) {
    const { bytes, way } = await squeeze(page, smallest(req.get('accept-encoding')))
    res.status(status)
    res.set('Content-Security-Policy', rules)
    res.set('Cache-Control', kept ? 'no-cache' : 'private, no-store')
    res.set('Vary', 'Accept-Encoding')
    if (way) res.set('Content-Encoding', way)
    if (keepOut) res.set('X-Robots-Tag', KEEP_OUT)
    res.type('text/html; charset=utf-8').send(bytes)
  }

  // Railway asks this before a new copy takes over from the one running.
  // Until this copy has once been ready the answer is no, so one that
  // cannot reach its database, or whose database has not been brought up
  // to date, never replaces one that works. Railway then goes on asking,
  // and restarts a copy that keeps saying no. So from then on the answer
  // is yes, and says how the database is: a restart would not bring a
  // database back, and would lose the copy of the site being shown.
  let ready = false
  app.get('/health', async (req, res) => {
    let timer
    const slow = new Promise(resolve => { timer = setTimeout(resolve, 2000, 'away') })
    const database = await Promise.race([stateOf(db), slow])
    clearTimeout(timer)
    ready ||= database === 'ok'
    res.status(ready ? 200 : 503).set('Cache-Control', 'no-store').json({ ok: ready, database })
  })

  app.get('/assets/:name', (req, res, next) => {
    const file = built.files.get(req.params.name)
    if (!file) return next()
    res.set('Cache-Control', A_YEAR).type(file.type)
    if (!file.br || !file.gzip) return res.send(file.bytes)
    const way = smallest(req.get('accept-encoding'))
    res.set('Vary', 'Accept-Encoding')
    if (way) res.set('Content-Encoding', way)
    res.send(way ? file[way === 'br' ? 'br' : 'gzip'] : file.bytes)
  })
  app.get('/brand/:name', (req, res, next) => {
    const file = brand.files.get(req.params.name)
    if (!file) return next()
    res.set('Cache-Control', A_YEAR).type(file.type).send(file.bytes)
  })
  app.get('/cards/:name', (req, res, next) => {
    const file = cards.files.get(req.params.name)
    if (!file) return next()
    // These are shown by the places a link is posted.
    res.set('Cross-Origin-Resource-Policy', 'cross-origin')
    res.set('Cache-Control', A_YEAR).type(file.type).send(file.bytes)
  })
  app.get('/pictures/:name', (req, res, next) => {
    const file = pictures.files.get(req.params.name)
    if (!file) return next()
    res.set('Cache-Control', A_YEAR).type(file.type).send(file.bytes)
  })
  app.get('/favicon.ico', (req, res) => {
    res.set('Cache-Control', 'public, max-age=86400').type(brand.icon.type).send(brand.icon.bytes)
  })

  app.get('/robots.txt', (req, res) => {
    res.set('Cache-Control', 'public, max-age=300').type('text/plain')
    res.send(preview ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nDisallow: /admin\nDisallow: /give$\nDisallow: /give/\n\nSitemap: ${origin}/sitemap.xml\n`)
  })

  app.use('/admin', admin.router)

  // Until launch, nothing below this is seen without the password, but by
  // someone signed in to the admin.
  if (preview) {
    app.post('/preview', express.urlencoded({ extended: false, limit: '4kb', parameterLimit: 5 }), async (req, res) => {
      const next = safeNext(req.body?.next)
      const said = preview.try(req)
      if (said !== 'open') return send(req, res, renderLock(base, { next, said }), { status: said === 'wait' ? 429 : 403 })
      res.set('Cache-Control', 'no-store').set('Set-Cookie', preview.cookie)
      res.redirect(303, next)
    })
    app.use(async (req, res, next) => {
      if (preview.isOpenTo(req) || await admin.whoIs(req)) return next()
      await send(req, res, renderLock(base, { next: safeNext(req.path) }), { status: 403 })
    })
  }

  app.get('/sitemap.xml', async (req, res) => {
    const { open, storyPages } = await content.get()
    const paths = [...open, ...storyPages].map(p => p.path)
    res.set('Cache-Control', 'public, max-age=300').type('application/xml')
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `<url><loc>${origin}${p}</loc></url>`).join('\n')}\n</urlset>\n`)
  })

  app.get('/media/:file', media.serving({ content, whoIs: admin.whoIs }))
  if (instagram) app.get('/instagram/:file', instagram.serving)

  // A gift is made on the PSA's page on JustGiving. This counts the tap,
  // under a name the site already knows, and sends the visitor on,
  // telling JustGiving nothing of where they came from. It works with the
  // database away: the gift matters more than the count.
  //
  // What a browser fetches before anyone has asked it to is not a tap, and
  // no more are counted in a minute than a hall full of people would make.
  // Who made them is not looked at, even for that.
  // Nor is anyone's who is signed in, since they will press it to see that
  // it works. Where they are going does not wait for that to be known.
  const taps = createLimit({ tries: 200, within: 60 * 1000, now })
  const isTap = (req) => req.method === 'GET' && !/prefetch|prerender/i.test(`${req.get('sec-purpose')} ${req.get('purpose')} ${req.get('x-moz')}`) && !isMachine(req.get('user-agent'))
  function toJustGiving(req, res, name) {
    res.set('Cache-Control', 'no-store').set('Referrer-Policy', 'no-referrer').set('X-Robots-Tag', KEEP_OUT)
    res.redirect(302, JUSTGIVING)
    if (name && isTap(req) && taps.take('everyone')) known(req).then((who) => { if (!who) counts.add(name) })
  }
  app.get('/give', (req, res) => toJustGiving(req, res, 'give'))
  app.get('/give/:fund', async (req, res, next) => {
    // With nothing to look a fund up in, they are sent on all the same.
    const site = await content.get().catch(() => null)
    const fund = site?.fund(req.params.fund)
    if (site && !fund) return next()
    toJustGiving(req, res, fund && `give:${fund.slug}`)
  })

  // Who is asking, if they are signed in to the admin. A visitor's browser
  // has nothing to say so, and then nothing is asked of the database. With
  // that away, they have the page as a visitor does.
  const known = (req) => admin.whoIs(req).catch(() => null)
  const canBeEdited = new Set([...Object.values(PARTS).map(p => p.page)])

  // A page may have a form on it, which is sent to the page's own address.
  // The answer is the page again, with what there is to say about it.
  const asForm = express.urlencoded({ extended: false, limit: '64kb', parameterLimit: 40 })
  for (const page of PAGES) {
    const hasForm = Boolean(forms && FORMS[page.key])
    app.get(page.path, async (req, res, next) => {
      const site = await content.get()
      const hidden = !site.isOpen(page.key)
      if (hidden && !content.isWritten(page.key)) return next()
      const who = await (hidden ? admin.whoIs(req) : known(req))
      if (hidden && !who) return next()
      const shown = RENDER.get(page.key)({ ...base, content: site, page, form: hasForm && !hidden ? forms.fresh(page.key, site) : null, bar: who && knownBar({ to: canBeEdited.has(page.key) && `/admin/site/${page.key}`, hidden }) })
      await send(req, res, shown, who ? { keepOut: hidden, kept: false } : {})
    })
    if (!hasForm) continue
    app.post(page.path, asForm, async (req, res, next) => {
      const site = await content.get()
      if (!site.isOpen(page.key)) return next()
      const form = await forms.take(page.key, req, site)
      const status = { sent: 200, wait: 429, failed: 503, elsewhere: 403 }[form.said] || 422
      await send(req, res, RENDER.get(page.key)({ ...base, content: site, page, form }), { status, keepOut: true, kept: false })
    })
  }

  app.get('/news/:story', async (req, res, next) => {
    const site = await content.get()
    const story = site.storyPages.find(s => s.slug === req.params.story)
    if (!story) return next()
    const who = await known(req)
    await send(req, res, renderNewsStory({ ...base, content: site, page: story, bar: who && knownBar({ to: `/admin/site/news/${story.slug}`, hidden: false }) }, story), who ? { kept: false } : {})
  })

  app.use(async (req, res) => {
    await send(req, res, renderNotFound({ ...base, content: await content.get() }), { status: 404, keepOut: true })
  })

  // Something went wrong. What is written down is the kind of fault and
  // the page's address without its question mark: never a form, a name or
  // an email address.
  app.use(async (err, req, res, next) => {
    if (res.headersSent) return next(err)
    const theirs = err.status >= 400 && err.status < 500
    if (!theirs) log.error?.(`${req.method} ${req.path} failed: ${err.code || err.name}`)
    await send(req, res, theirs ? renderUnread(base) : renderAway(base), { status: theirs ? err.status : 503, keepOut: true })
  })

  return Object.assign(app, { forgetContent: () => content.forget(), media })
}
