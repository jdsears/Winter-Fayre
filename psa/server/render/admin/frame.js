// What every screen of the admin shares: a bar with the way back to the
// start of it and the way out to the site, and a heading. The people who
// use it are volunteers with a phone in one hand, so there is one thing
// to do on a screen and it says what it is.
//
// view   as for any page (../layout.js), and:
//   who      who is signed in, or null
//   token    what each change must carry (../../admin/index.js)
//   once     the number of this page's forms (../../admin/once.js)

import { html } from '../../html.js'
import { typeset } from '../../typeset.js'
import { PURPLE } from '../../site.js'
import { chevron } from './icons.js'

// title    the heading, and the words in the browser's tab
// back     where one step back is: [address, words]
// first    what stands under the heading, on the purple
export function screen(view, { title, back = null, first = null, body, tab = title }) {
  const { assets: { built, brand }, who } = view
  return typeset(`<!doctype html>\n${html`<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${tab} | Admin</title>
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="${PURPLE}">
<meta name="format-detection" content="telephone=no">
<link rel="icon" type="image/png" sizes="96x96" href="${brand.icon.src}">
<link rel="apple-touch-icon" href="${brand.touch.src}">
${built.fonts.map(f => html`<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>
`)}${[...built.styles, ...built.admin.styles].map(s => html`<link rel="stylesheet" href="${s}">
`)}${built.admin.script && html`<script type="module" src="${built.admin.script}"></script>`}
</head>
<body class="desk">
<a class="skip" href="#words">Skip to the page</a>
<header class="desk-top">
  <div class="desk-row">
    <a class="desk-home" href="/admin"><img class="desk-shield" src="${brand.shield.src}" width="44" height="44" alt=""><span class="desk-name">The PSA sport website <span class="desk-part">Admin</span></span></a>
    ${who && html`<a class="btn btn-quiet btn-plain desk-out" href="/">See the site</a>`}
  </div>
</header>
<main id="words" tabindex="-1">
<div class="desk-head">
  <div class="desk-row desk-heads">
    ${back && html`<p><a class="more more-gold desk-back" href="${back[0]}">${chevron}${back[1]}</a></p>`}
    <h1 class="desk-title">${title}</h1>
    ${first}
  </div>
</div>
<div class="desk-row desk-in">
${body}
</div>
</main>
${who && html`<footer class="desk-foot">
  <div class="desk-row desk-ends">
    <p class="small">You are signed in as ${who.name}.</p>
    <a class="more" href="/admin/guide">How to look after the site</a>
    <form method="post" action="/admin/sign-out">${tokenIn(view)}<button class="btn btn-outline btn-small" type="submit">Sign out</button></form>
  </div>
</footer>`}
</body>
</html>`}\n`)
}

export const tokenIn = (view) => html`<input type="hidden" name="token" value="${view.token}"><input type="hidden" name="once" value="${view.once}">`

// What has just been done, said once.
export const doneBox = (words, id = 'said') => words && html`<p class="done" id="${id}" role="status" tabindex="-1">${words}</p>`

// What went wrong, or needs a second look.
export const saidBox = (words) => words && html`<p class="form-said" id="said" role="alert" tabindex="-1">${words}</p>`

// A way on to something, as large as a thumb: its name, what else there
// is to say of it, and a word or two where something is not as usual.
//   shows   a small picture to start it with, if it has one
export const way = ({ to, name, words = null, state = null, id = null, done = null, shows = null }) => html`
    <li class="entry"${id && html` id="${id}" tabindex="-1"`}>
      <a class="entry-to${shows && ' entry-shows'}" href="${to}">
        ${shows}<span class="entry-words"><span class="entry-name">${name}</span>${words && html` <span class="entry-note">${words}</span>`}</span>
        ${state && html`<span class="entry-state">${state}</span>`}
        ${chevron}
      </a>
      ${done && html`<p class="entry-done" role="status">${done}</p>`}
    </li>`
export const ways = (list) => html`<ul class="entries">${list}
  </ul>`
