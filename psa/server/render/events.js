// Events and volunteering: the year ahead, and a form for anyone with an
// hour to give.

import { html } from '../html.js'
import { writer } from '../words.js'
import { whenOf } from '../days.js'
import { pageByKey } from '../pages.js'
import { COLLEGE_PSA_PAGE } from '../site.js'
import { formBand } from './form.js'
import { document, titled } from './layout.js'
import { pageTop } from './parts.js'
import { picture } from './pictures.js'

function year({ content, edit }) {
  if (!content.events.length) return edit?.none('events')
  // Where there is more to read about one: an address of its own, or the
  // page of this site that it is about.
  const more = (e) => {
    if (e.link) return html`<p><a class="more" href="${e.link}" rel="noopener">Find out more<span class="unseen"> about ${e.name}</span></a></p>`
    const to = e.leadsTo && content.to(e.leadsTo)
    return to && html`<p><a class="more" href="${to}">${pageByKey(e.leadsTo).label}</a></p>`
  }
  return html`<section class="band band-cream" aria-labelledby="year">${edit?.row(edit.words('events-year'), edit.add('events'), edit.all('events'))}
  <div class="wrap stack">
    <h2 class="rise" id="year">${content.text('events-year.title')}</h2>
    <ul class="sheet year rise">${content.events.map(e => html`
      <li class="event">${edit?.entry('events', e)}
        <p class="event-when">${whenOf(e)}</p>
        <div class="event-words">
          <h3 class="event-name">${e.name}</h3>
          <p class="muted">${e.words}</p>
          ${more(e)}
        </div>
        ${e.label && html`<p class="pill pill-cream event-label">${e.label}</p>`}
      </li>`)}
    </ul>
  </div>
</section>`
}

export function renderEvents(view) {
  const { content, edit } = view
  const { paragraphs } = writer(view)
  const [top, help] = ['events-top', 'events-form'].map(content.part)
  const roles = html`<ul class="dots dots-roomy">${help('roles').map(([name, words]) => html`
        <li><strong>${name}.</strong> ${words}</li>`)}
      </ul>`
  return document({
    view,
    title: titled('Events and volunteering'),
    description: 'The PSA\'s year of events around sport at Wymondham College, and how an hour of your time can help.',
    body: html`${pageTop({
      over: top('over'),
      title: top('title'),
      words: paragraphs(top('words'), 'soft hero-text'),
      pencils: edit?.row(edit.words('events-top'), edit.photo('events-top')),
      beside: picture(view, content.photoAt('events-top') || 'refreshments', { cls: 'top-picture', sizes: '(min-width: 900px) 480px, 100vw', now: true }),
    })}
${year(view)}
${formBand(view, {
      part: 'events-form',
      words: html`${paragraphs(help('words'), 'soft')}
      ${roles}`,
      without: html`${roles}
      <p><a class="more more-gold" href="${COLLEGE_PSA_PAGE}">The PSA on the College website</a></p>`,
    })}`,
  })
}
