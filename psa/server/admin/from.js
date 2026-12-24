// The page of the site that someone was editing when they came to a screen
// of the admin (routes/site.js), so that they go back to it from there.
//
// It goes with them by the page's name, in the address and in the forms,
// and never as an address: so it can lead nowhere but to one of these.

import { pageByKey } from '../pages.js'

const STORY = /^news\/([a-z0-9-]{1,120})$/

//   key     how it is written, and at, where it is edited
//   page    the page it is, and story, whose own page that is, if anyone's
//   name    what it is called in a link to it
export function fromOf(text) {
  const key = String(text || '')
  const story = STORY.exec(key)?.[1] || null
  const page = pageByKey(story ? 'news' : key)
  if (!page) return null
  return { key, page: page.key, story, at: `/admin/site/${key}`, name: story ? 'The story' : page.key === 'home' ? 'The home page' : page.label }
}

// An address with that added to it, before anything that says which part of
// the page to go to.
export function withFrom(from, address) {
  if (!from) return address
  const [to, part] = address.split('#')
  return `${to}${to.includes('?') ? '&' : '?'}from=${encodeURIComponent(from.key)}${part ? `#${part}` : ''}`
}
