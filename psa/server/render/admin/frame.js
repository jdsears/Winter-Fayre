// What every screen of the admin shares: the menu, the way back to where
// it was come to from, the way out to the site, and a heading. The people
// who use it are volunteers with a phone in one hand, so there is one
// thing to do on a screen and it says what it is.
//
// view   as for any page (../layout.js), and:
//   who      who is signed in
//   at       the address of the screen, after /admin
//   from     the page of the site it was come to from, if it was from one
//            (../../admin/from.js)
//   token    what each change must carry (../../admin/index.js)
//   once     the number of this page's forms (../../admin/once.js)

import { html } from '../../html.js'
import { typeset } from '../../typeset.js'
import { PURPLE } from '../../site.js'
import { withFrom } from '../../admin/from.js'
import { chevron, eye } from './icons.js'
import { menu, tabs } from './menu.js'

// The way back may be to something with a long name, and has half of a
// phone's width.
const brief = (words) => (words.length > 34 ? `${words.slice(0, 32).replace(/\s\S*$/, '')}...` : words)

// One step back from a screen that a pencil on a page may have led to, and
// an address that has to remember that it did.
export const backTo = ({ from }, otherwise) => (from ? [from.at, from.name] : otherwise)
export const on = ({ from }, address) => withFrom(from, address)

// title    the heading, and the words in the browser's tab
// back     where one step back is: [address, words]
// about    what stands under the heading, and does, the buttons beside it
// over     a picture for them to lie over
// saves    whether it has a form with a bar to save it (saveBar). On a phone
//          that takes the place of the links along the foot of the screen
export function screen(view, { title, back = null, about = null, does = null, over = null, body, tab = title, saves = false }) {
  const { assets: { built, brand } } = view
  return typeset(`<!doctype html>\n${html`<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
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
<body class="desk${saves && ' desk-saves'}">
<a class="skip" href="#words" data-behind>Skip to the page</a>
${menu(view, { at: view.at, who: view.who, token: tokenIn({ ...view, from: null }) })}
<div class="desk-page" data-behind>
<header class="desk-top">
  <div class="desk-row desk-bar">
    ${back ? html`<a class="desk-back" href="${back[0]}">${chevron}<span>${brief(back[1])}</span></a>` : html`<a class="desk-home" href="/admin"><img class="desk-shield" src="${brand.shield.src}" width="44" height="44" alt=""><span class="desk-name">The PSA sport website <span class="desk-part">Admin</span></span></a>`}
    <a class="desk-out" href="/">${eye}<span>See the site</span></a>
  </div>
</header>
<main id="words" tabindex="-1">
<div class="desk-row desk-head${over && ' desk-hello'}">
  ${over}<div class="desk-heads"><h1 class="desk-title">${title}</h1>${about && html`
    <div class="desk-about">${about}</div>`}</div>
  ${does && html`<p class="buttons desk-does">${does}</p>`}
</div>
<div class="desk-row desk-in">
${body}
</div>
</main>
</div>
${!saves && tabs(view.at)}
</body>
</html>`}\n`)
}

// What every form carries: that it is from this session's own page, that it
// is to be taken once, and the page of the site to go back to.
export const tokenIn = (view) => html`<input type="hidden" name="token" value="${view.token}"><input type="hidden" name="once" value="${view.once}">${view.from && html`<input type="hidden" name="from" value="${view.from.key}">`}`

// What has just been done, said once.
export const doneBox = (words, id = 'said') => words && html`<p class="desk-done" id="${id}" role="status" tabindex="-1">${words}</p>`

// What went wrong, or needs a second look.
export const saidBox = (words) => words && html`<p class="form-said" id="said" role="alert" tabindex="-1">${words}</p>`

// How something stands: a gold light and a word where it is on the site, or
// what it is that is not as usual about it.
export const standing = (state, isOn = true, words = 'On the site') => (state ? html`<span class="entry-state">${state}</span>` : isOn && html`<span class="entry-state entry-on"><span>${words}</span></span>`)

// The buttons of a form. They stay at the foot of the screen while the form
// is on it, so that nobody has to go and look for Save.
//   stands   how it stands now: what keeps it off the site, or '' if it is
//            on it, or null if there is nothing to say
export const saveBar = (buttons, stands = null) => html`<div class="desk-save"><p class="save-words">${stands === null ? 'Nothing is changed until you save it.' : standing(stands, true)}</p>${buttons}</div>`

// A way on to something, as large as a thumb: its name, what else there
// is to say of it, and a word or two of how it stands.
//   shows   what it starts with, if anything (marks.js)
//   says    what else it may be found by (lists.js)
//   state   what is not as usual about it, and isOn, that it is on the site
export const way = ({ to, name, words = null, says = null, state = null, isOn = false, id = null, done = null, shows = null }) => html`
    <li class="entry"${id && html` id="${id}" tabindex="-1"`}${says && html` data-says="${says}"`}>
      <a class="entry-to${shows && ' entry-shows'}${state && ' entry-told'}" href="${to}">
        ${shows}<span class="entry-words"><span class="entry-name">${name}</span>${words && html` <span class="entry-note">${words}</span>`}</span>
        ${standing(state, isOn)}
        ${chevron}
      </a>
      ${done && html`<p class="entry-done" role="status">${done}</p>`}
    </li>`
export const ways = (list) => html`<ul class="entries">${list}
  </ul>`
