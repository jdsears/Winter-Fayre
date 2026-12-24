// The admin: its way in, and what every screen of it asks first.
//
//   /admin            its first screen, or signing in
//   /admin/sign-in    with an email address and a password, or asking for
//                     a link by email
//   /admin/enter      what the link opens: a page with a button, since
//                     programs that check emails open every link in them
//   /admin/password   where someone chooses a password, or changes it
//   /admin/sign-out
//   /admin/log        who changed what and when, for owners
//   /admin/site       every page of the site, whether it is on show, and
//                     each with a pencil beside whatever can be changed
//   and the rest      routes/: totals, words, slabs, people, awards,
//                     photographs, and last every list in lists.js
//
// It has a lock of its own, so it stands outside the preview password.
// Every answer is kept from search engines and never kept by a browser.
// Nothing is changed but by a form from one of these pages, sent by
// someone signed in and carrying the token only their session has, and
// one that is sent twice is taken once (once.js).

import crypto from 'node:crypto'
import express from 'express'
import { connectionOf, createLimit, fromHere, KEEP_OUT } from '../security.js'
import { cookieIn } from '../preview.js'
import { A_DAY } from '../mail.js'
import { createOnce, newOnce } from './once.js'
import { pack, unpack } from './carry.js'
import { createPeople, emailFrom, KEY_LIKE, SESSION_LASTS_MS } from './people.js'
import { createPasswords, TOO_MANY } from './passwords.js'
import { invitation, passwordChanged, signInLink } from './letters.js'
import { latest } from './log.js'
import { fromOf } from './from.js'
import { drawEditing } from './editing.js'
import { OWNERS_ONLY } from './lists.js'
import { MOST_ROWS } from './awards.js'
import { pageByKey } from '../pages.js'
import { whatIsMissing } from './missing.js'
import { fundsNow, gifts, howThingsStand } from './standing.js'
import { readUpload } from './upload.js'
import { renderBack, renderSignIn, renderSent, renderEnter } from '../render/admin/signin.js'
import { renderDesk, renderLog, renderPlain } from '../render/admin/desk.js'
import { renderGuide } from '../render/admin/guide.js'
import { passwordRoutes } from './routes/password.js'
import { totalRoutes } from './routes/totals.js'
import { siteRoutes } from './routes/site.js'
import { wordRoutes } from './routes/words.js'
import { slabRoutes } from './routes/slabs.js'
import { peopleRoutes } from './routes/people.js'
import { awardRoutes } from './routes/awards.js'
import { photoRoutes } from './routes/photos.js'
import { listRoutes } from './routes/lists.js'

const digest = (text) => crypto.createHash('sha256').update(String(text ?? '')).digest()
const same = (a, b) => crypto.timingSafeEqual(digest(a), digest(b))
// The number in an address, or null for anything that is not one.
export const idOf = (text) => (/^[1-9]\d{0,14}$/.test(String(text)) ? Number(text) : null)

// The first part of an address as the routes read it. Any letter of it can
// be written another way (%6cevels is levels) and still lead there.
const firstOf = (path) => { try { return decodeURIComponent(path.split('/').find(Boolean) || '').toLowerCase() } catch { return '' } }

// db, origin, production, secret, mail, passwords, now, log   as in
//           ../app.js
// base      what every page is drawn from
// content   the site as visitors have it, to be read again after a change
// media     the photographs and film (../media/)
// send      puts a page on its way
export function createAdmin({ db, origin, production, secret, mail, passwords = createPasswords(), now, log, base, content, media, send }) {
  const people = createPeople({ db, now })
  const [COOKIE, KNOWN] = ['psa_admin', 'psa_known'].map(name => (production ? `__Host-${name}` : name))
  const cookie = (value, forMs, name = COOKIE) => `${name}=${value}; Path=/; Max-Age=${Math.floor(forMs / 1000)}; HttpOnly; SameSite=Lax${production ? '; Secure' : ''}`
  const sealed = (words) => crypto.createHmac('sha256', secret).update(words).digest('base64url')
  const tokenFor = (who) => sealed(`admin form ${who.mark}`)
  const connection = (req) => connectionOf(req, { behind: production })
  const HOUR = 60 * 60 * 1000
  const DAY = 24 * HOUR

  // A browser that someone has signed in with is known again when they
  // next sign in, by a mark that only this site could have made. It is
  // counted by itself, and not with the others on its connection or with
  // everyone who has guessed at that address or asked for a link to it:
  // whatever they do, nobody is kept out by it, least of all when a
  // photograph has to come down. The mark does not say whose it is.
  const KNOWN_FOR = 180 * DAY
  const markFor = (email) => sealed(`has signed in as ${email}`)
  const marked = (email) => { const mark = markFor(email); return `${mark}.${sealed(`a mark ${mark}`)}` }
  const markIn = (req) => {
    const [mark, seal] = String(cookieIn(req.headers.cookie, KNOWN) || '').split('.')
    return seal && same(seal, sealed(`a mark ${mark}`)) ? mark : null
  }
  const letIn = (res, key, email) => res.set('Set-Cookie', [cookie(key, SESSION_LASTS_MS), cookie(marked(email), KNOWN_FOR, KNOWN)])

  // Thirty tries in ten minutes from one connection: a committee may all
  // be signing in on the same wifi. Then five links in an hour to one
  // address, for each connection that asks. And so many in a day, to one
  // address and to all of them, so that a stranger who knows somebody's
  // address cannot fill their inbox or use up the day's emails.
  const tries = createLimit({ tries: 30, within: HOUR / 6, now })
  const mayTry = (req) => tries.take(markIn(req) || connection(req))
  const links = createLimit({ tries: 5, within: HOUR, now })
  const linksInADay = createLimit({ tries: 10, within: DAY, now })
  // And ten passwords in an hour for one address from each connection, with
  // fifty in a day from all of them. The right one takes its own back.
  // Whoever has run out can still be sent a link.
  const guesses = createLimit({ tries: 10, within: HOUR, now })
  const guessesInADay = createLimit({ tries: 50, within: DAY, now })
  const strangers = createLimit({ tries: A_DAY.strangers, within: DAY, now, full: () => log.warn?.(`${A_DAY.strangers} links to sign in have been sent in a day to browsers that nobody had signed in with before, which is all there may be. Anyone else is sent theirs as ever.`) })

  // How many changes have been made, by anyone (once.js).
  let made = 0
  const isAgain = createOnce({ now, changes: () => made })

  // Who has sent a request, or null. A visitor's browser has no such
  // cookie, and then nothing is asked of the database.
  const whoIs = async (req) => {
    const key = cookieIn(req.headers.cookie, COOKIE)
    return key ? people.whoHas(key) : null
  }

  // A link for someone, on its way to them.
  async function sendLink(who, invitedBy = null) {
    if (!mail) return false
    const link = `${origin}/admin/enter#${await people.linkFor(who.id)}`
    const letter = invitedBy ? invitation({ who, link, origin, by: invitedBy }) : signInLink({ who, link, origin })
    return mail.send({ id: crypto.randomUUID(), to: [who.email], ...letter })
  }

  // The email that says a password has been changed, in case it was not
  // them who changed it.
  const sendChanged = (who) => mail?.send({ id: crypto.randomUUID(), to: [who.email], ...passwordChanged({ who, origin }) })

  // The page of the site that someone is changing something from, if they
  // are, and it is one that has been written.
  const cameFrom = (req) => { const from = fromOf(req.query.from ?? req.body?.from); return from && content.isWritten(from.page) ? from : null }

  // What the screens in routes/ are given to work with.
  const desk = {
    db,
    now,
    content,
    media,
    people,
    passwords,
    sendLink,
    sendChanged,
    hasMail: Boolean(mail),
    // Whether someone signed in may guess again at their own password, or
    // be sent another link.
    mayGuess: (req) => guesses.take(`signed in ${req.who.id}`),
    guessed: (req) => guesses.clear(`signed in ${req.who.id}`),
    mayHaveLink: (req) => links.take(`their own ${req.who.email}`),
    view: (req, more = {}) => ({ ...base, page: null, form: null, who: req.who, at: req.path, from: cameFrom(req), token: req.who && tokenFor(req.who), once: newOnce(), now: now(), ...more }),
    show: (req, res, page, status = 200) => send(req, res, page, { status, keepOut: true, kept: false }),
    // For a form that something longer is written in, with links to pages.
    writing: async req => desk.view(req, { pages: (await content.get()).open }),
    say: (req, res, status, words) => desk.show(req, res, renderPlain(desk.view(req), words), status),
    go: (res, to) => res.redirect(303, to),
    // Where someone goes once something has been done. If a pencil on a
    // page of the site led them to it, back to what they changed there, or
    // to where it would be, and otherwise to its own screen.
    //   at, done, entry   what was done, and to what, for that page to say
    //                     (routes/site.js)
    //   marks             what to look for on it, the best of them first
    //   otherwise         its own screen
    async finish(req, res, { at, done, entry = null, marks, otherwise }) {
      const view = desk.view(req)
      let { from } = view
      if (!from) return desk.go(res, otherwise)
      const site = await content.get()
      // A story's own page moves with it, and goes if it has no words now.
      if (from.story && !site.storyPages.some(s => s.slug === from.story)) {
        const moved = at === 'news' && site.storyPages.find(s => s.id === entry)
        from = fromOf(moved ? `news/${moved.slug}` : 'news')
      }
      const { edit } = drawEditing(view, { site, from })
      const mark = marks.find(m => edit.has(m))
      return desk.go(res, `${from.at}?at=${at}&done=${done}${entry ? `&entry=${entry}` : ''}${mark ? `#${mark}` : ''}`)
    },
    // What to say of something that has just been done, by its kind: each
    // of the routes adds its own. Each is given the request, what was done
    // and what it was done to.
    saidOf: {},
    // Whether what was sent came from a page of this session's own.
    ours: (req) => fromHere(req) && same(req.body?.token, tokenFor(req.who)),
    // Changes something, all of it or none, and shows visitors at once.
    // The site is read again there and then, while the database is known
    // to be answering. It is saved by now, whatever becomes of that.
    async change(work) {
      const out = await db.together(work)
      made += 1
      content.forget()
      await content.get().catch(() => {})
      return out
    },
    // A form with a file in it, once all of it is here: { file, tooLarge },
    // with what was typed in req.body as for any other. It can be minutes
    // on its way, so who sent it is asked again: they may have been taken
    // off the list by then. null when there is no more to do.
    async upload(req, res, { most }) {
      const { fields, ...sent } = await readUpload(req, { most })
      req.body = fields
      req.who = await whoIs(req)
      return await mayGoOn(req, res) && !await isAgain(req, res, sent.file?.bytes) ? sent : null
    },
    // What is said of something saved that is on one page: it is on the
    // site only while that page is.
    async saved(page, words) {
      const { isOpen } = await content.get()
      return isOpen(page) ? words : `Saved. The page ${pageByKey(page).label} is hidden, so it is not on the site.`
    },
    gone: (req, res, back) => desk.say(req, res, 404, { title: 'That is not here any more', words: 'Someone may have deleted it while you had it open.', back }),
    // For a button by itself, where there is nothing typed to be lost.
    button: (work) => async (req, res, next) => {
      if (desk.ours(req)) return work(req, res, next)
      return desk.say(req, res, 403, { title: 'Please try that once more', words: 'That page had been open since before you signed in, so nothing has been changed. Go back to it from here and press the button again.', back: ['/admin', 'Home'] })
    },
  }
  // The one gate, to the admin and to what is an owner's in it. Whoever is
  // turned back has been told so here, and what they had typed goes with
  // them while they sign in.
  async function mayGoOn(req, res) {
    if (!req.who) {
      const reads = req.method === 'GET' || req.method === 'HEAD'
      const packed = reads ? null : pack(req)
      if (reads && req.path !== '/') desk.go(res, '/admin')
      else await desk.show(req, res, renderSignIn(desk.view(req), { said: reads ? null : packed ? 'carried' : 'ended', packed, hasMail: desk.hasMail }), reads ? 200 : 403)
      return false
    }
    if (req.who.role === 'owner' || !OWNERS_ONLY.has(firstOf(req.path))) return true
    await desk.say(req, res, 403, { title: 'That is for owners', words: 'An owner of the site can change it, or can make you one.', back: ['/admin', 'Home'] })
    return false
  }

  const router = express.Router()
  router.use((req, res, next) => {
    res.set('Cache-Control', 'private, no-store').set('X-Robots-Tag', KEEP_OUT).set('Referrer-Policy', 'same-origin')
    next()
  })
  // As many boxes as a year of winners has, with every trophy that a file
  // of them could bring.
  router.use(express.urlencoded({ extended: false, limit: '1mb', parameterLimit: 3 * MOST_ROWS + 100 }))
  router.use(async (req, res, next) => { req.body ??= {}; req.who = await whoIs(req); next() })

  // The link someone was sent, or the end of it, however it was pasted.
  router.get('/enter', (req, res) => desk.show(req, res, renderEnter(desk.view(req))))
  router.post('/enter', async (req, res) => {
    const view = desk.view(req)
    if (!fromHere(req)) return desk.show(req, res, renderEnter(view, 'elsewhere'), 403)
    if (!mayTry(req)) return desk.show(req, res, renderEnter(view, 'wait'), 429)
    const link = String(req.body?.link || '').trim().split('#').at(-1)
    const key = KEY_LIKE.test(link) && await people.begin(link)
    const who = key && await people.whoHas(key)
    if (!who) return desk.show(req, res, renderSignIn(view, { said: 'spent', hasMail: desk.hasMail }), 422)
    letIn(res, key, who.email)
    // They have come by a link because they have no password yet, or have
    // forgotten it, so choosing one is what comes next.
    desk.go(res, '/admin/password')
  })

  // With a password, or for a link. Either way the answer is the same
  // whether or not an address is known, in its words and in how long it
  // takes. For a link it is on its way before anyone has been looked for,
  // and a password is worked out for an address nobody has as it is for
  // any other.
  router.post('/sign-in', async (req, res) => {
    const again = (said, status, more) => desk.show(req, res, renderSignIn(desk.view(req), { said, hasMail: desk.hasMail, ...more }), status)
    if (!fromHere(req)) return again('elsewhere', 403)
    const back = unpack(req.body.carried)
    const packed = back && req.body.carried
    if (packed && req.body.do === 'another') return again('carried', 200, { packed })
    const email = emailFrom(req.body.email)
    if (!email) return again('address', 422, { packed, typed: String(req.body.email || '').slice(0, 254) })
    if (!mayTry(req)) return again('wait', 429, { packed, typed: email })
    const own = markIn(req) === markFor(email)
    if (req.body.do !== 'link') return withPassword(req, res, { email, own, back, again: (said, status) => again(said, status, { packed, typed: email }) })
    await desk.show(req, res, renderSent(desk.view(req), { packed, back }))
    if (!links.take(`${own ? 'their own' : connection(req)} ${email}`) || !(own || linksInADay.take(email))) return
    try {
      const who = await people.byEmail(email)
      if (who && (own || strangers.take('everyone'))) await sendLink(who)
    } catch (err) {
      log.error?.(`A link to sign in could not be made: ${err.code || err.name}`)
    }
  })

  async function withPassword(req, res, { email, own, back, again }) {
    const whose = `${own ? 'their own' : connection(req)} ${email}`
    if (!guesses.take(whose) || !(own || guessesInADay.take(email))) return again('guesses', 429)
    const is = await people.keptOf(email)
    let right
    try {
      right = await passwords.isIt(req.body.password, is?.kept)
    } catch (err) {
      if (err.code !== TOO_MANY) throw err
      return again('busy', 503)
    }
    const key = right && await people.open(is.id, is.kept)
    if (!key) return again('wrong', 422)
    guesses.clear(whose)
    letIn(res, key, is.email)
    // Whoever was signed out with something typed goes back to that.
    return back ? desk.show(req, res, renderBack(desk.view(req), { back })) : desk.go(res, '/admin')
  }

  // Someone who is out already has nothing to be told about it.
  router.post('/sign-out', (req, res, next) => (req.who ? next() : desk.go(res, '/admin')))

  // Nobody goes further without being signed in, or to what is an owner's
  // without being one. And nothing is done twice for being sent twice.
  router.use(async (req, res, next) => { if (await mayGoOn(req, res) && !await isAgain(req, res)) next() })

  router.post('/sign-out', desk.button(async (req, res) => {
    await people.end(req.who.mark)
    res.set('Set-Cookie', cookie('', 0))
    desk.go(res, '/admin')
  }))

  router.get('/', async (req, res) => {
    const owner = req.who.role === 'owner'
    const password = await people.hasPassword(req.who.id)
    const [missing, changes, standing, funds, pressed] = await Promise.all([
      whatIsMissing(db, { owner, who: req.who, password, now: now(), locked: base.locked, forms: base.forms, photos: media.on, follows: base.follows }),
      latest(db, { owner }),
      howThingsStand(db, { now: now() }),
      owner ? fundsNow(db) : [],
      owner ? gifts(db, { now: now() }) : null,
    ])
    await desk.show(req, res, renderDesk(desk.view(req), { missing, changes, standing, funds, gifts: pressed, owner, done: req.query.done === 'password' && password ? 'Your password is saved. From now on, sign in with your email address and that.' : null }))
  })
  router.get('/guide', (req, res) => desk.show(req, res, renderGuide(desk.view(req))))
  router.get('/log', async (req, res) => {
    const before = idOf(req.query.before)
    await desk.show(req, res, renderLog(desk.view(req), { changes: await latest(db, { owner: true, most: 50, before }), before }))
  })

  for (const add of [passwordRoutes, siteRoutes, totalRoutes, wordRoutes, slabRoutes, peopleRoutes, awardRoutes, photoRoutes, listRoutes]) add(router, desk)
  router.use((req, res) => desk.say(req, res, 404, { title: 'There is nothing at this address', words: 'It may have a slip in it. Everything here starts from the first screen.', back: ['/admin', 'Home'] }))

  return { router, whoIs }
}
