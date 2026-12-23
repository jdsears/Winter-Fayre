// The pages that have been written, by their key in server/pages.js. A
// page that is not here cannot be reached and is linked to from nowhere,
// whatever its switch says.

import { renderHome } from './home.js'
import { renderStory } from './story.js'
import { renderAwards } from './awards.js'
import { renderSupport } from './support.js'
import { renderProjects } from './projects.js'
import { renderPavilion } from './pavilion.js'
import { renderMember } from './member.js'
import { renderMonthly } from './monthly.js'
import { renderEvents } from './events.js'
import { renderBusiness } from './business.js'
import { renderDouble } from './double.js'
import { renderAlumni } from './alumni.js'
import { renderNews } from './news.js'
import { renderAbout } from './about.js'
import { renderPrivacy } from './privacy.js'

export const RENDER = new Map([
  ['home', renderHome],
  ['story', renderStory],
  ['awards', renderAwards],
  ['support', renderSupport],
  ['projects', renderProjects],
  ['pavilion', renderPavilion],
  ['member', renderMember],
  ['monthly', renderMonthly],
  ['events', renderEvents],
  ['business', renderBusiness],
  ['double', renderDouble],
  ['alumni', renderAlumni],
  ['news', renderNews],
  ['about', renderAbout],
  ['privacy', renderPrivacy],
])
