// Who may change the site, and how they are let in.
//
// There are no passwords. Someone who has been invited types their email
// address and is sent a link, which works once and for fifteen minutes.
// It begins a session, which lasts seven days, or until they sign out or
// are taken off the list, and then ends at once. Neither a link nor a
// session is written down: only a fingerprint of each is.

import crypto from 'node:crypto'
import { EMAIL_LIKE } from '../forms.js'

const MINUTE = 60 * 1000
export const LINK_LASTS_MS = 15 * MINUTE
export const SESSION_LASTS_MS = 7 * 24 * 60 * MINUTE

export const ROLES = [
  { value: 'editor', label: 'Editor', words: 'News, events, photographs, quotes, awards and the committee' },
  { value: 'owner', label: 'Owner', words: 'Everything, including the figures and who may sign in' },
]

// Small letters and figures only, so that no email program takes the end
// of a link for the end of a sentence, and none that look alike.
const LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789'
export const newKey = () => Array.from(crypto.randomBytes(32), b => LETTERS[b & 31]).join('')
export const KEY_LIKE = /^[a-km-np-z2-9]{32}$/
const fingerprint = (key) => crypto.createHash('sha256').update(String(key)).digest('base64url')

export const emailFrom = (typed) => {
  const email = String(typed ?? '').trim().toLowerCase()
  return email.length <= 254 && EMAIL_LIKE.test(email) ? email : null
}

const WHO = 'id, name, email, role, signed_in_at as "signedInAt", changed_at::text as seen'

// What the first owner is called until they have said who they are.
export const FIRST_OWNER = 'The first owner'

// The first owner, from OWNER_EMAIL. Once there is an owner the admin's
// own list says who may sign in, and that setting is not looked at again.
export async function firstOwner(db, typed) {
  const email = emailFrom(typed)
  if (!email) return null
  return db.together(async (q) => {
    await q.rows('lock table admins in share row exclusive mode')
    if (await q.one("select 1 from admins where role = 'owner'")) return null
    return q.one("insert into admins (email, name, role) values ($1, $2, 'owner') on conflict (email) do update set role = 'owner' returning id, email", [email, FIRST_OWNER])
  })
}

export function createPeople({ db, now = () => Date.now() }) {
  const from = (ms = 0) => new Date(now() + ms)
  return {
    all: () => db.rows(`select ${WHO} from admins order by role = 'owner' desc, lower(name), id`),
    one: (id) => db.one(`select ${WHO} from admins where id = $1`, [id]),
    byEmail: (email) => db.one(`select ${WHO} from admins where email = $1`, [email]),

    // A link for someone, to be put in an email and nowhere else.
    async linkFor(id) {
      const key = newKey()
      await db.rows('delete from login_links where ends_at <= $1', [from()])
      await db.rows('insert into login_links (fingerprint, admin_id, ends_at) values ($1, $2, $3)', [fingerprint(key), id, from(LINK_LASTS_MS)])
      return key
    },

    // Uses a link up and begins a session. It is taken away in the same
    // breath as it is looked for, so of two presses only one gets in, and
    // any other link the same person was sent goes with it.
    async begin(link) {
      return db.together(async (q) => {
        const used = await q.one('delete from login_links where fingerprint = $1 and ends_at > $2 returning admin_id as id', [fingerprint(link), from()])
        if (!used) return null
        const key = newKey()
        await q.rows('delete from login_links where admin_id = $1', [used.id])
        await q.rows('delete from sessions where ends_at <= $1', [from()])
        await q.rows('insert into sessions (fingerprint, admin_id, ends_at) values ($1, $2, $3)', [fingerprint(key), used.id, from(SESSION_LASTS_MS)])
        await q.rows('update admins set signed_in_at = $2 where id = $1', [used.id, from()])
        return key
      })
    },

    // Whose session this is, as they are on the list now.
    async whoHas(key) {
      if (!KEY_LIKE.test(String(key ?? ''))) return null
      const mark = fingerprint(key)
      const who = await db.one('select a.id, a.name, a.email, a.role from sessions s join admins a on a.id = s.admin_id where s.fingerprint = $1 and s.ends_at > $2', [mark, from()])
      return who && { ...who, mark }
    },
    end: (mark) => db.rows('delete from sessions where fingerprint = $1', [mark]),
  }
}

// Changing the list of people, inside a change of its own (q). There is
// always an owner: whatever would leave none is refused, and two owners
// taking each other off at the same moment take turns.
export const NO_OWNER = 'no owner'
export const CHANGED = 'changed'
const owners = async (q) => {
  await q.rows('lock table admins in share row exclusive mode')
  return (await q.rows("select id from admins where role = 'owner'")).map(r => r.id)
}

// seen is what the form was drawn from. If someone else has changed them
// since, an older page must not give back what was taken away.
export async function changePerson(q, id, { name, role }, seen) {
  const now = await owners(q)
  const is = await q.one('select id, name, role, changed_at::text as seen from admins where id = $1', [id])
  if (is && is.name === name && is.role === role) return is
  if (is && is.seen !== seen) return CHANGED
  if (role !== 'owner' && now.length === 1 && now[0] === id) return NO_OWNER
  return q.one('update admins set name = $2, role = $3, changed_at = now() where id = $1 returning id', [id, name, role])
}

export async function removePerson(q, id) {
  const now = await owners(q)
  if (now.length === 1 && now[0] === id) return NO_OWNER
  return q.one('delete from admins where id = $1 returning id', [id])
}
