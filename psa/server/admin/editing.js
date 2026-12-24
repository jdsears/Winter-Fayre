// The site's own pages with a pencil beside whatever can be changed on
// them, for someone signed in.
//
// They are drawn by the same code as a visitor's are, from the same
// words, so what is seen here is the site. What is different is said in
// two places and nowhere else: the pencils (../render/admin/pencils.js),
// and the links between the pages, which lead to the same page here.

import { PAGES, pageByKey } from '../pages.js'
import { FORMS, formOf } from '../forms.js'
import { RENDER } from '../render/index.js'
import { renderNewsStory } from '../render/news.js'
import { pencilsFor } from '../render/admin/pencils.js'
import { fromOf } from './from.js'

// Where an address of the site is edited, or that address itself if it is
// not a page, as /give is not.
function here(address) {
  if (!address) return address
  const [, path, rest] = /^([^?#]*)(.*)$/.exec(address)
  const bare = path.replace(/(.)\/$/, '$1')
  const key = PAGES.find(p => p.path === bare)?.key || (bare.startsWith('/news/') ? bare.slice(1) : null)
  return key ? `/admin/site/${key}${rest}` : address
}
const withPath = (one) => ({ ...one, path: here(one.path) })
const forEditing = (site) => ({ ...site, to: key => here(site.to(key)), linkTo: here, open: site.open.map(withPath), stories: site.stories.map(withPath) })

// view   as every screen of the admin has it (index.js)
// site   the site as visitors have it, or as it would be
// from   which page (from.js)
// more   anything else the page is drawn from. The bar at its foot may ask
//        for the pencils, which are known by then
//
// Gives { page, edit }: the page, and the pencils that are on it. null for
// a story that has no page of its own.
export function drawEditing(view, { site, from, bar = () => null, ...more }) {
  const story = from.story && site.storyPages.find(s => s.slug === from.story)
  if (from.story && !story) return null
  const page = story ? { path: story.path } : pageByKey(from.page)
  const content = forEditing(site)
  const form = view.forms && FORMS[page.key] ? { ...formOf(page.key, content), said: null, values: {}, errors: {} } : null
  const edit = pencilsFor({ owner: view.who.role === 'owner', photos: view.photos, from })
  const drawn = { ...view, content, page, form, edit, bar: () => bar(edit), ...more }
  return { page: story ? renderNewsStory(drawn, story) : RENDER.get(page.key)(drawn), edit }
}

// Which of a page's marks are on it as things are (../render/admin/pencils.js):
// a part of it that has nothing to show has none.
export const marksOn = (view, site, key) => drawEditing(view, { site, from: fromOf(key) })?.edit || new Set()
