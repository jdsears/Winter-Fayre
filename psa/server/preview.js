// The lock on the whole site until it is launched.
//
// While PREVIEW_PASSWORD is set, every page asks for it. A right answer
// sets one cookie, so that the committee can look round. The cookie's
// value is made from the password and says nothing of who gave it: it is
// the same for everyone, and stops working when the password is changed.
// Taking PREVIEW_PASSWORD away is the launch, and then there is no lock,
// no cookie and nothing here is used.

import crypto from 'node:crypto'
import { connectionOf, createLimit, fromHere } from './security.js'

export const COOKIE = 'psa_preview'
export const REMEMBERED_FOR_S = 30 * 24 * 60 * 60

const digest = (...parts) => crypto.createHash('sha256').update(parts.join('\0')).digest()
const same = (a, b) => crypto.timingSafeEqual(digest(a), digest(b))

// One cookie's value from the header a browser sends.
export function cookieIn(header, name) {
  for (const part of String(header || '').split(';')) {
    const at = part.indexOf('=')
    if (at > 0 && part.slice(0, at).trim() === name) return part.slice(at + 1).trim()
  }
  return null
}

// Where to go after the password: a page of this site and nowhere else.
export function safeNext(value) {
  const path = String(value || '')
  if (!/^\/[A-Za-z0-9/_-]{0,200}$/.test(path) || path.startsWith('//')) return '/'
  return path
}

export function createPreview({ password, secret = '', production = false, now = () => Date.now() }) {
  if (!password) return null
  const pass = digest('psa preview', secret, password).toString('base64url')
  // Ten tries in ten minutes for one connection, and two hundred for everyone.
  const each = createLimit({ tries: 10, within: 10 * 60 * 1000, now })
  const all = createLimit({ tries: 200, within: 10 * 60 * 1000, now })
  return {
    isOpenTo: (req) => {
      const given = cookieIn(req.headers.cookie, COOKIE)
      return Boolean(given) && same(given, pass)
    },
    // 'open', 'wrong', 'wait' or 'elsewhere' (not sent from this site).
    try(req) {
      if (!fromHere(req)) return 'elsewhere'
      const connection = connectionOf(req, { behind: production })
      if (!each.take(connection) || !all.take('everyone')) return 'wait'
      const given = typeof req.body?.password === 'string' ? req.body.password : ''
      if (!same(given.trim(), password.trim())) return 'wrong'
      each.clear(connection)
      return 'open'
    },
    cookie: `${COOKIE}=${pass}; Path=/; Max-Age=${REMEMBERED_FOR_S}; HttpOnly; SameSite=Lax${production ? '; Secure' : ''}`,
  }
}
