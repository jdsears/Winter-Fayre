// The forms: what each asks, and what is done with what is sent.
//
// It goes to the PSA as one plain email (mail.js), and nowhere else. None
// of it is written to the database or to the log, and a visitor is
// thanked only once the email has been taken. If it has not, they are
// told, and everything they typed is still in front of them.
//
// A page has one form at most, so a form is known by its page's key.
//
// A visitor is never asked to prove anything. What is turned away:
//   a form sent from another site;
//   one without this site's stamp. A stamp is put in each form as it is
//     drawn. It says when that was and nothing of who asked, and does the
//     work of a cookie without being one;
//   one sent within three seconds of being drawn, or with something in
//     the box that only a machine would find;
//   too many from one connection, or too many altogether.

import crypto from 'node:crypto'
import { A_DAY } from './mail.js'
import { connectionOf, createLimit, fromHere } from './security.js'

const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE
const TOO_QUICK = 3000

const NAME = { id: 'name', label: 'Name', fills: 'name', most: 100, ask: 'Please give your name.' }
const EMAIL = { id: 'email', kind: 'email', label: 'Email', fills: 'email', most: 254, ask: 'Please give your email address, so that the PSA can reply.' }

// Each form:
//   name      what the PSA sees in the email's subject
//   at        the part of its page that it is in
//   fields    what it asks (below)
//   heads     the field that the email's subject ends with, if it is not
//             the sender's name
//   button    what its button says
//   thanks    what a visitor is told once it has gone
//   use       what is done with it, if it is more than replying
// Each field:
//   kind      line (the usual), email, words (several lines), choice (one
//             of a list) or ticks (as many of a list as someone likes)
//   options   the list: or what makes it, from the site as it is now
//   fills     what a phone may fill in by itself, in a browser's words
//   keys      which keys a phone puts up for it, if not the usual ones
//   most      how many letters it may have
//   ask       what to say when it is empty. Without one it may be.
export const FORMS = {
  events: {
    name: 'Volunteering',
    at: 'volunteer',
    fields: [
      NAME,
      EMAIL,
      { id: 'help', kind: 'ticks', label: 'I could help with', options: ['Saturday refreshments', 'Sports Day', 'PSA events and the shop', 'Photography and stories', 'Introductions to businesses and sponsors'] },
    ],
    button: 'Count me in',
    thanks: 'Your offer is on its way to the PSA, and a committee member will be in touch.',
  },
  member: {
    name: 'Supporter subscriptions',
    at: 'interest',
    fields: [
      { ...NAME, label: 'Full name' },
      EMAIL,
      { id: 'subscription', kind: 'choice', label: 'The subscription for me', options: ['Individual', 'Family', 'Alumni', 'Supporter'] },
      { id: 'connection', kind: 'choice', label: 'My connection to the College', options: ['Current parent or carer', 'Staff', 'Old Wymondhamian', 'Former parent', 'Local business or friend'] },
    ],
    button: 'Register my interest',
    thanks: 'Your message is on its way to the PSA, which will write to you when subscriptions open.',
    use: 'We use this only to write to you about subscriptions.',
  },
  business: {
    name: 'Business supporters',
    at: 'your-gift',
    fields: [
      { id: 'business', label: 'Business name', fills: 'organization', most: 160, ask: 'Please give the name of your business.' },
      { id: 'web', label: 'Website address for your listing', fills: 'url', keys: 'url', most: 300 },
      { ...NAME, label: 'Contact name' },
      EMAIL,
      {
        id: 'towards',
        kind: 'choice',
        label: 'Your gift is for',
        options: ({ raising, wish, text, to }) => [...new Set(['Sport as a whole', ...raising.map(p => p.name), wish.length && text('wish.name'), to('pavilion') && 'Pave the Pavilion'].filter(Boolean))],
      },
    ],
    heads: 'business',
    button: 'Send',
    thanks: 'Your message is on its way to the PSA, and someone will reply about your listing.',
    use: 'We use this only to reply to you, and for your listing on this site.',
  },
  pavilion: {
    name: 'Pave the Pavilion',
    at: 'interest',
    fields: [
      NAME,
      EMAIL,
      { id: 'slab', kind: 'choice', label: 'My slab would be for', options: ['My family', 'A player, past or present', 'A team or a House', 'Old Wymondhamians', 'A business', 'I have not decided'] },
    ],
    button: 'Tell me when it opens',
    thanks: 'Your message is on its way to the PSA, which will write to you when there are slabs to buy.',
    use: 'We use this only to write to you about Pave the Pavilion.',
  },
  alumni: {
    name: 'Old Wymondhamians',
    at: 'involved',
    fields: [
      NAME,
      EMAIL,
      { id: 'years', label: 'Years at the College, or as a parent', most: 100 },
      { id: 'wish', kind: 'choice', label: 'I would like to', options: ['Receive alumni news', 'Tell you about a sporting alumnus', 'Share a memory or photograph', 'Mentor a student', 'Become an ambassador', 'Talk about sponsorship or a named fund'] },
    ],
    button: 'Keep me in touch',
    thanks: 'Your message is on its way to the PSA, and someone will reply.',
    use: 'We use this only to reply to you, and to send alumni news if you ask for it.',
  },
  about: {
    name: 'Contact the PSA',
    at: 'contact',
    fields: [
      NAME,
      EMAIL,
      { id: 'message', kind: 'words', label: 'Message', most: 5000, ask: 'Please write your message.' },
    ],
    button: 'Send message',
    thanks: 'Your message is on its way to the PSA, and a committee member will reply.',
  },
}

// A page's form, with whatever there is to choose from as the site is now.
export const formOf = (page, content) => ({ ...FORMS[page], fields: FORMS[page].fields.map(f => (typeof f.options === 'function' ? { ...f, options: f.options(content) } : f)) })

// The box that only a machine would find.
export const TRAP = 'leave_empty'

// Letters that cannot be seen, some of which turn the words round them
// about. Tabs and new lines are kept.
const UNSEEN = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b\u202a-\u202e\u2060-\u2069\ufeff]/g
export function tidy(value, kind) {
  const words = (typeof value === 'string' ? value : '').normalize('NFC').replace(/\r\n?|[\u2028\u2029]/g, '\n').replace(UNSEEN, '')
  return kind === 'words' ? words.trim() : words.replace(/\s+/g, ' ').trim()
}

// One address and never two, in the letters a browser allows.
export const EMAIL_LIKE = /^[\w!#$%&'*+/=?^`{|}~-]+(?:\.[\w!#$%&'*+/=?^`{|}~-]+)*@(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z][a-z\d-]{0,61}[a-z\d]$/i

function wrongWith(f, value) {
  if (f.kind === 'ticks') return null
  if (f.kind === 'choice') return f.options.includes(value) ? null : 'Please choose one of these.'
  if (!value) return f.ask || null
  if (value.length > f.most) return `Please keep this to ${f.most.toLocaleString('en-GB')} letters or fewer.`
  if (f.kind === 'email' && !EMAIL_LIKE.test(value)) return 'That does not look like an email address. It should be like name@example.org.'
  return null
}

// What someone typed, tidied, and what is wrong with it by field. Of what
// is ticked, only what there was to tick is read.
export function readForm(form, body) {
  const values = {}
  const errors = {}
  for (const f of form.fields) {
    const given = body?.[f.id]
    values[f.id] = f.kind === 'ticks' ? f.options.filter(o => [given].flat().includes(o)) : tidy(given, f.kind)
    const wrong = wrongWith(f, values[f.id])
    if (wrong) errors[f.id] = wrong
  }
  return { values, errors }
}

// The email, as the PSA reads it. It does not say when: an email carries
// its own date, and one tried a second time must be the same to the letter
// for Resend to see that it has had it already.
export function emailOf(form, values, address) {
  const said = form.fields.map((f) => {
    if (f.kind === 'ticks') return `${f.label}: ${values[f.id].join(', ') || 'Nothing ticked'}`
    const value = values[f.id] || 'Nothing typed'
    return f.kind === 'words' ? `\n${f.label}:\n${value}` : `${f.label}: ${value}`
  })
  return {
    subject: `${form.name}: ${values[form.heads || 'name']}`,
    text: `${form.name}, from the PSA's sport website\n\n${said.join('\n')}\n\nSent from ${address}\nReply to this email and it goes to the address above.\n`,
  }
}

// mail     sends an email (mail.js), or null when the site has none
// to       where the forms go, as a list of addresses
// secret   what the stamps are made with
// behind   whether Railway's word for a visitor's address is to be believed
export function createForms({ mail, to, secret, origin, behind = false, now = () => Date.now(), log = console }) {
  if (!mail || !to?.length) return null
  // With no secret set, one that lasts until the site next starts.
  const key = secret || crypto.randomBytes(32)
  const sign = (...parts) => crypto.createHmac('sha256', key).update(JSON.stringify(parts)).digest('base64url')
  // Many people may share one connection: everyone at an event on the
  // College's wifi, for one. A slip in a form is never counted. All of
  // them together may use only their share of a day's emails (mail.js).
  const each = createLimit({ tries: 20, within: 10 * MINUTE, now })
  const eachDay = createLimit({ tries: 40, within: DAY, now })
  const all = createLimit({ tries: A_DAY.forms, within: DAY, now, full: () => log.warn?.(`The forms have sent ${A_DAY.forms} messages in a day, which is all they may. Visitors are asked to try again later.`) })

  const stamp = (page, at = now(), salt = crypto.randomBytes(9).toString('base64url')) => [at.toString(36), salt, sign('stamp', page, at, salt)].join('.')
  // How long ago a stamp was made for this form, or null if it was not.
  function ageOf(page, value) {
    const [at, salt] = String(value || '').split('.')
    const made = parseInt(at, 36)
    if (!Number.isSafeInteger(made) || !salt) return null
    const right = Buffer.from(stamp(page, made, salt))
    const given = Buffer.from(String(value))
    return right.length === given.length && crypto.timingSafeEqual(right, given) ? now() - made : null
  }

  // What has gone, by a mark made from its stamp and its words together.
  // Someone who presses twice, or goes back and presses again, sends one
  // email and is thanked for the one that went.
  const gone = new Map()
  function once(mark, work) {
    const t = now()
    if (gone.size > 2000) for (const [k, g] of gone) if (t - g.at > DAY) gone.delete(k)
    if (!gone.has(mark)) gone.set(mark, { at: t, sent: work().then((sent) => { if (!sent) gone.delete(mark); return sent }) })
    return gone.get(mark).sent
  }

  return {
    // A form as a page first draws it. content is the site as it is now.
    fresh: (page, content) => ({ ...formOf(page, content), stamp: stamp(page), said: null, values: {}, errors: {} }),

    // Takes what was sent, and gives back the form as the page should now
    // draw it. said is:
    //   sent        it has gone
    //   check       something in it needs putting right (errors)
    //   again       it only needs its button pressing once more
    //   wait        too many have come
    //   failed      the email could not be sent
    //   elsewhere   it did not come from this site, so nothing of it is kept
    async take(page, req, content) {
      const form = formOf(page, content)
      if (!fromHere(req)) return { ...this.fresh(page, content), said: 'elsewhere' }

      const { values, errors } = readForm(form, req.body)
      const given = req.body?.stamp
      const age = ageOf(page, given)
      const stamped = age !== null && age >= 0 && age <= DAY
      // A page left open overnight has a new stamp, and one that need not
      // wait its three seconds.
      const kept = stamped ? given : stamp(page, age === null ? now() : now() - TOO_QUICK)
      const answer = (said) => ({ ...form, stamp: kept, said, values, errors })
      if (Object.keys(errors).length) return answer('check')
      if (!stamped || age < TOO_QUICK || req.body[TRAP]) return answer('again')

      const mark = sign('sent', page, given, values)
      if (!gone.has(mark)) {
        const connection = connectionOf(req, { behind })
        if (!each.take(connection) || !eachDay.take(connection) || !all.take('everyone')) return answer('wait')
      }
      const sent = await once(mark, () => mail.send({ id: mark, to, replyTo: values.email, ...emailOf(form, values, `${origin}${req.path}`) }))
      return answer(sent ? 'sent' : 'failed')
    },
  }
}
