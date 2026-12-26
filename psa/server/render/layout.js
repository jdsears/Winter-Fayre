// What every page shares: its head, the header with the menu, and the
// footer. A page hands over its words and gets a whole document back.
//
// view   what every page is drawn from:
//   content   the site as the database has it (server/content.js)
//   assets    the built script and styles, the brand's pictures, and the
//             card for each page
//   origin    the site's full address
//   locked    whether it is still behind the preview password
//   page      the page being drawn (server/pages.js), or null
//   form      the form on it as it stands (server/forms.js), or null
//   forms     whether the site has any forms
//   bar       a bar for the foot of the screen, from the admin, or what
//             makes it once the page has been drawn
//   looking   whether it is only how a change would look (../admin)
//   edit      the pencils of a page that is being edited, or nothing
//             (./admin/pencils.js)

import { html, raw } from '../html.js'
import { typeset } from '../typeset.js'
import { GROUPS } from '../pages.js'
import { SITE, PURPLE, INSTAGRAM } from '../site.js'
import { menuIcon, instagramIcon } from './art.js'
import { CARD_SIZE, cardFor, told } from './cards.js'

export const instagramLink = (cls, size) => html`<a class="${cls}" href="${INSTAGRAM.url}" rel="noopener">${instagramIcon(size)}<span class="handle">${INSTAGRAM.name}</span></a>`

// Every gift goes by way of /give (server/app.js). The browser is asked
// not to say where the visitor was, so JustGiving is not told either.
export const giveLink = (cls, words, fund = null) => html`<a class="${cls}" href="/give${fund ? `/${fund}` : ''}" referrerpolicy="no-referrer">${words}</a>`

// A small gold line and a few words over a page's heading.
export const eyebrow = (words) => words && html`<p class="eyebrow eyebrow-line">${words}</p>`

function head({ view, title, description, desk }) {
  const { assets, origin, page } = view
  const { built, brand, cards } = assets
  const address = `${origin}${page ? page.path : '/'}`
  // A story is a page of the news, and has an address and no more.
  const kind = page && (page.key || 'news')
  // Someone listening to the page hears its title first, so that is where
  // they learn what became of a form they sent.
  const became = view.looking ? 'Not saved yet: ' : view.edit ? 'Editing: ' : view.form?.said ? (view.form.said === 'sent' ? 'Sent: ' : 'Not sent: ') : ''
  return html`<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${became}${title}</title>
${description ? html`<meta name="description" content="${description}">` : ''}
${page ? html`<link rel="canonical" href="${address}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.title}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${address}">
<meta property="og:image" content="${origin}${cards.at[cardFor(kind)]}">
<meta property="og:image:width" content="${CARD_SIZE.width}">
<meta property="og:image:height" content="${CARD_SIZE.height}">
<meta property="og:image:alt" content="${told(kind)}">
<meta property="og:locale" content="en_GB">
<meta name="twitter:card" content="summary_large_image">` : ''}
<meta name="theme-color" content="${PURPLE}">
<meta name="format-detection" content="telephone=no">
<link rel="icon" type="image/png" sizes="96x96" href="${brand.icon.src}">
<link rel="apple-touch-icon" href="${brand.touch.src}">
${built.fonts.map(f => html`<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>
`)}${[...built.styles, ...(desk || view.bar ? built.admin.styles : [])].map(s => html`<link rel="stylesheet" href="${s}">
`)}${[built.script, (desk || view.edit) && built.admin.script].filter(Boolean).map(s => html`<script type="module" src="${s}"></script>`)}
</head>`
}

const shield = (brand, size, cls) => html`<img class="${cls}" src="${brand.shield.src}" width="${size}" height="${size}" alt="">`

// over   whether it lies over the picture at the top of the page
function header(view, over) {
  const { content, assets, page } = view
  const link = (key, label, cls = '') => {
    const to = content.to(key)
    return to && html`<a${raw(cls ? ` class="${cls}"` : '')} href="${to}"${page?.key === key ? raw(' aria-current="page"') : ''}>${label}</a>`
  }
  const groups = GROUPS.map(g => ({ ...g, pages: content.open.filter(p => p.group === g.key) })).filter(g => g.pages.length)
  // With no script, Menu goes to the links at the foot of the page. The
  // script makes it a button that opens the panel under it.
  return html`<header class="top${over ? ' top-over' : ''}" data-top>
  <div class="wrap top-row">
    <a class="home" href="${content.to('home') || '/'}"${page?.key === 'home' ? raw(' aria-current="page"') : ''}>
      <span class="home-shield" data-shield>${shield(assets.brand, 56, 'shield')}</span>
      <span class="home-words"><span class="home-name">${SITE.name}</span><span class="home-line">${SITE.tagline}</span></span>
    </a>
    <nav class="top-nav" aria-label="Main">
      ${link('story', 'Our story', 'top-link')}
      ${link('projects', 'Projects', 'top-link')}
      ${link('business', 'Businesses', 'top-link')}
      ${giveLink('btn btn-gold btn-top', html`<span>Donate<span class="wide-only"> now</span></span>`)}
      <a class="btn btn-quiet btn-menu" href="#every-page" data-menu>${menuIcon}<span data-menu-words>Menu</span></a>
    </nav>
  </div>
  <nav class="menu" id="menu" aria-label="Every page" hidden data-menu-panel>
    <div class="wrap menu-groups">
      ${groups.map(g => html`<div class="menu-group">
        <p class="menu-title">${g.label}</p>
        <ul>${g.pages.map(p => html`<li>${link(p.key, p.label)}</li>`)}</ul>
      </div>
      `)}
    </div>
  </nav>
</header>`
}

// The footer's links in four columns, read down each in turn. The first
// columns take what is left over, as the design has it.
export function inColumns(list, columns = 4) {
  const n = Math.min(columns, list.length)
  const out = []
  let from = 0
  for (let i = 0; i < n; i++) {
    const size = Math.floor(list.length / n) + (i < list.length % n ? 1 : 0)
    out.push(list.slice(from, from + size))
    from += size
  }
  return out
}

function footer(view) {
  const { content, assets, page } = view
  const columns = inColumns(content.open.filter(p => p.group))
  return html`<footer class="foot">
  <div class="wrap foot-in">
    <div class="foot-top">
      <div class="foot-who">
        ${shield(assets.brand, 72, 'foot-shield')}
        <div>
          <p class="foot-name">${SITE.charity}</p>
          <p class="foot-motto">${SITE.motto}</p>
        </div>
      </div>
      <div class="foot-act">
        ${giveLink('btn btn-gold btn-foot', 'Donate on JustGiving')}
        ${instagramLink('btn btn-quiet btn-plain', 18)}
      </div>
    </div>
    <nav class="foot-links" id="every-page" aria-label="Every page, at the foot">
      ${columns.map(list => html`<ul>${list.map(p => html`<li><a href="${p.path}"${page?.key === p.key ? raw(' aria-current="page"') : ''}>${p.label}</a></li>`)}</ul>
      `)}
    </nav>
    <div class="foot-end">
      <p class="foot-charity">${SITE.charity} · Registered charity ${SITE.number}</p>
      <p>Funds raised remain PSA funds, allocated by the PSA as now.</p>
      <p>${content.hasPhotographs ? 'Apart from the photographs, the' : 'The'} pictures of the College and its equipment are illustrations.</p>
      ${content.to('privacy') && html`<p><a href="${content.to('privacy')}"${page?.key === 'privacy' ? raw(' aria-current="page"') : ''}>Privacy</a></p>`}
    </div>
  </div>
</footer>`
}

// title         the words in a browser's tab
// description   one plain sentence, for search engines and shared links
// body          the page's own words
// over          whether the page starts with a picture that goes to the
//               top of the screen, with the header over it
// desk          whether it is one of the admin's own
export function document({ view, title, description = '', body, bare = false, over = false, desk = false }) {
  const bar = typeof view.bar === 'function' ? view.bar() : view.bar
  return typeset(`<!doctype html>\n${html`<html lang="en-GB">
${head({ view, title, description, desk })}
<body${view.edit ? html` class="has-bar editing" data-editing` : bar && html` class="has-bar"`}>
<a class="skip" href="#words">Skip to the page</a>
<div class="site">
${bare ? '' : header(view, over)}
<main id="words" tabindex="-1">
${body}
</main>
${bare ? '' : footer(view)}
</div>
${bar}
</body>
</html>`}\n`)
}

export const titled = (words) => `${words} | ${SITE.title}`
