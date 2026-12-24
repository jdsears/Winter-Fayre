// The switches of the pages, each a button that says what it will do.

import { html } from '../../html.js'
import { screen, tokenIn } from './frame.js'

export const renderPages = (view, { groups, done }) => screen(view, {
  title: 'Pages',
  back: ['/admin', 'Admin'],
  first: html`<p class="soft desk-about">A hidden page leaves the menu and every link to it goes too. You can still look at it while you are signed in.</p>`,
  body: groups.map(([name, pages]) => html`<section class="desk-list" aria-label="${name}">
  <h2 class="desk-under">${name}</h2>
  <ul class="entries">${pages.map(p => html`
    <li class="entry entry-switch" id="p-${p.key}" tabindex="-1">
      <span class="entry-words"><span class="entry-name">${p.written ? html`<a href="${p.path}">${p.label}</a>` : p.label}</span>
        <span class="entry-note">${!p.written ? 'Not written yet' : p.always ? 'Always on show' : p.shown ? 'On show' : 'Hidden'}</span></span>
      ${p.written && !p.always && html`<form method="post" action="/admin/pages">${tokenIn(view)}<input type="hidden" name="page" value="${p.key}"><button class="btn btn-outline btn-small" name="do" value="${p.shown ? 'hide' : 'show'}">${p.shown ? 'Hide it' : 'Show it'}<span class="unseen">: ${p.label}</span></button></form>`}
      ${done?.key === p.key && html`<p class="entry-done" role="status">${done.words}</p>`}
    </li>`)}
  </ul>
</section>
`),
})
