// How a change would look: the site's own page, drawn as visitors would
// have it, with a bar at the foot of the screen to save it or go back.
// The change itself has not been made (supposing, in entries.js).

import { drawEditing } from './editing.js'
import { fromOf } from './from.js'
import { pageByKey } from '../pages.js'
import { RENDER } from '../render/index.js'
import { renderNewsStory } from '../render/news.js'
import { lookingBar } from '../render/admin/bar.js'

// site     the site with the change made
// page     the key of the page to show, or { story } for a story's own
// action   where the form it came from is sent
// fields   everything that was typed, to be sent on
// seen     what that form was drawn from
// quiet    whether it would be kept hidden for now
// live     whether it is for the script, which puts it in the page that is
//          being edited while someone is still typing (client/panel.js).
//          Then it is that page, with its pencils
export function asItWouldBe(view, { site, page, action, fields, seen, quiet = false, live = false }) {
  const editing = live && view.from && drawEditing(view, { site, from: (view.from.story && page.story && fromOf(`news/${page.story}`)) || view.from, looking: true })
  if (editing) return editing.page
  const story = page.story && site.stories.find(s => s.slug === page.story)
  const shown = story ? { path: `/news/${story.slug}` } : pageByKey(page.story ? 'news' : page)
  const drawn = { ...view, content: site, page: shown, form: null, looking: true, bar: lookingBar(view, { action, fields, seen, quiet }) }
  return story ? renderNewsStory(drawn, story) : RENDER.get(shown.key)(drawn)
}
