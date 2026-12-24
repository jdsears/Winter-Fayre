// The admin, for a test: the site with a stand-in for its email, people
// on its list, and a browser for each that is signed in as they would be.

import { createPasswords } from '../../server/admin/passwords.js'
import { startSite } from './site.js'
import { boxesOf, standInMail } from './forms.js'

export const OWNER = { name: 'Leocadia Quince', email: 'leocadia@example.org', role: 'owner' }
export const EDITOR = { name: 'Peregrine Quill', email: 'peregrine.quill@example.org', role: 'editor' }

// Passwords as the site keeps them, but quickly made: what makes them slow
// to guess would make these tests slow to run.
const quick = () => createPasswords({ cost: { N: 2 ** 10, r: 8, p: 1 } })

// What the first screen says to someone who is signed in.
export const greets = (name) => new RegExp(`Good (?:morning|afternoon|evening), ${name}`)

// The link in a letter, and the key at the end of it.
export const linkIn = (letter) => /https?:\/\/\S+\/admin\/enter#\S+/.exec(letter.text)?.[0] || null
export const keyIn = (letter) => linkIn(letter)?.split('#')[1] || null

export async function startAdmin({ t = null, people = [OWNER, EDITOR], ...options } = {}) {
  const box = standInMail()
  const site = await startSite({ t, mail: box.mail, formsTo: ['psa@example.org'], secret: 'a secret of the tests', passwords: quick(), ...options })
  for (const p of people) await site.db.rows('insert into admins (name, email, role) values ($1, $2, $3)', [p.name, p.email, p.role])

  // Sends boxes to an address as a browser on this site would.
  const post = (to, boxes, headers = {}) => site.get(to, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', 'sec-fetch-site': 'same-origin', ...headers },
    body: new URLSearchParams(Object.entries(boxes).flatMap(([name, value]) => [value].flat().map(v => [name, v]))).toString(),
  })
  // A letter is sent once the answer is on its way, so it is waited for.
  async function letterTo(email) {
    for (let i = 0; i < 100; i++) {
      const letter = box.tried.findLast(l => l.to.includes(email))
      if (letter) return letter
      await new Promise(resolve => { setTimeout(resolve, 10) })
    }
    return null
  }
  const cookiesOf = (res) => res.headers.getSetCookie().map(c => c.split(';')[0])
  const cookieOf = (res) => cookiesOf(res)[0] || null

  // Someone signed in, from asking for a link to pressing Sign in, in a
  // browser that nobody has signed in with before.
  async function signIn({ email }) {
    box.tried.length = 0
    await post('/admin/sign-in', { email, do: 'link' })
    const res = await post('/admin/enter', { link: linkIn(await letterTo(email)) })
    return browser(...cookiesOf(res))
  }

  // A browser with this cookie, and the mark by which it is known again.
  function browser(cookie, known = '') {
    const own = {
      cookie,
      known,
      get: (to, options = {}) => site.get(to, { ...options, headers: { cookie, ...options.headers } }),
      page: async to => (await own.get(to)).text(),
      post: (to, boxes, headers = {}) => post(to, boxes, { cookie, ...headers }),
      // Fills in the form at an address and presses one of its buttons.
      async fill(at, boxes = {}, { press = 'save', to = at, which } = {}) {
        const there = boxesOf(await own.page(at), which)
        if (!there) throw new Error(`There is no form at ${at}`)
        const res = await own.post(to, { ...there, do: press, ...boxes })
        return { res, status: res.status, to: res.headers.get('location'), page: await res.text() }
      },
      // What sending from an address needs besides what is typed.
      token: async (at = '/admin') => /name="token" value="([^"]+)"/.exec(await own.page(at))[1],
    }
    return own
  }
  return Object.assign(site, { box, post, letterTo, cookieOf, signIn, browser })
}

// Everything the database holds that an admin could change, as words, to
// show that nothing has been.
export async function holds(db) {
  const tables = ['admins', 'passwords', 'pages', 'texts', 'projects', 'sports', 'alumni', 'awards', 'committee', 'quotes', 'events', 'stories', 'supporters', 'slab_levels', 'slabs', 'photographs', 'places', 'loose_files', 'audit_log']
  const out = {}
  for (const t of tables) out[t] = (await db.one(`select md5(coalesce(string_agg(x::text, '|' order by x::text), '')) as mark from ${t} x`)).mark
  return out
}

// A form with a file in it, as a browser would send one.
export function withFile(fields, name, content, type = 'text/csv') {
  const form = new FormData()
  for (const [k, v] of Object.entries(fields)) form.append(k, v)
  if (name !== null) form.append('file', new Blob([content], { type }), name)
  return form
}
