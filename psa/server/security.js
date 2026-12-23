// The browser rules every answer carries. From the arcade's
// (../../server/security.js in this repository), with two differences:
// a form may be sent to this site, and search engines are turned away
// only while the site is locked, not for good.
//
// A page loads only what comes from this site. There is no inline
// script and no inline style, so none is allowed. No other site may put
// a page in a frame.

import { isIP } from 'node:net'

export function pageRules({ production = false } = {}) {
  const rules = {
    'default-src': "'none'",
    'base-uri': "'none'",
    'connect-src': "'self'",
    'font-src': "'self'",
    'form-action': "'self'",
    'frame-ancestors': "'none'",
    'img-src': "'self'",
    'manifest-src': "'self'",
    'media-src': "'self'",
    'object-src': "'none'",
    'script-src': "'self'",
    'script-src-attr': "'none'",
    'style-src': "'self'",
    'style-src-attr': "'none'",
  }
  const text = Object.entries(rules).map(([k, v]) => `${k} ${v}`)
  if (production) text.push('upgrade-insecure-requests')
  return text.join('; ')
}

// For anything that is not a page: nothing in it may run or be framed.
export const RESOURCE_RULES = "default-src 'none'; frame-ancestors 'none'; sandbox"

export const KEEP_OUT = 'noindex, nofollow'

// locked   whether the site is still behind the preview password
export function securityHeaders({ production = false, locked = false } = {}) {
  return (req, res, next) => {
    res.set('Content-Security-Policy', RESOURCE_RULES)
    res.set('X-Content-Type-Options', 'nosniff')
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin')
    res.set('X-Frame-Options', 'DENY')
    res.set('Cross-Origin-Opener-Policy', 'same-origin')
    res.set('Cross-Origin-Resource-Policy', 'same-origin')
    res.set('Origin-Agent-Cluster', '?1')
    res.set('X-Permitted-Cross-Domain-Policies', 'none')
    res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()')
    if (locked) res.set('X-Robots-Tag', KEEP_OUT)
    // This site's own address, over HTTPS for six months.
    if (production) res.set('Strict-Transport-Security', 'max-age=15552000')
    next()
  }
}

// Whether a form was sent from one of this site's own pages. A browser
// says where a form comes from and a page cannot make it lie, so another
// site cannot send one in a visitor's name. Every browser of the last few
// years says it outright (Sec-Fetch-Site). An older one names the page's
// address, which is held against the address it was sent to.
export function fromHere(req) {
  const site = req.get('sec-fetch-site')
  if (site) return site === 'same-origin'
  try {
    const { host } = new URL(req.get('origin'))
    return host === req.get('host') || host === req.get('x-forwarded-host')
  } catch {
    return false
  }
}

// Which connection a request came over, so that a limit can count it.
// Railway puts the visitor's own address in X-Real-IP. That is believed
// only there (behind), because anywhere else a visitor could write it.
export function connectionOf(req, { behind = false } = {}) {
  const real = behind ? String(req.get('x-real-ip') || '').trim() : ''
  return isIP(real) ? real : req.socket.remoteAddress || 'unknown'
}

// How many tries someone may have in a while, by a key that is kept in
// memory only, never written down, and forgotten when the while is over.
export function createLimit({ tries, within, most = 20000, now = () => Date.now() }) {
  // The oldest first.
  const seen = new Map()
  let due = null
  function forget() {
    clearTimeout(due)
    due = null
    const t = now()
    for (const [key, { from }] of seen) {
      if (t - from < within) {
        due = setTimeout(forget, from + within - t).unref()
        return
      }
      seen.delete(key)
    }
  }
  return {
    // True while there is a try left, and uses it.
    take(key) {
      const t = now()
      const entry = seen.get(key)
      if (!entry || t - entry.from >= within) {
        seen.delete(key)
        // A flood of new keys must not fill the memory.
        if (seen.size >= most) forget()
        if (seen.size >= most) return false
        seen.set(key, { from: t, used: 1 })
        if (!due) forget()
        return true
      }
      entry.used += 1
      return entry.used <= tries
    },
    clear(key) { seen.delete(key) },
    get size() { return seen.size },
  }
}
