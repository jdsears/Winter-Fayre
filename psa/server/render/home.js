// The home page. The amounts, the names and what is said of each project
// come from the database. A band whose page is hidden goes with it, and
// one with nothing in it is left out.

import { html } from '../html.js'
import { writer } from '../words.js'
import { SITE } from '../site.js'
import { document, giveLink } from './layout.js'
import { duskTop, giveToFund, instagramBand, largeSum, inCase, SLAB } from './parts.js'
import { sportsRow } from './art.js'
import { film, picture, picturesOf, standsAt } from './pictures.js'
import { pounds, roughly, priceOf, totalOf, inWords } from '../figures.js'
import { worth } from '../../shared/giving.js'

function hero(view) {
  const { content, edit } = view
  const says = content.part('home-top')
  const total = totalOf(content.funded)
  const buttons = [['member', 'Join the PSA'], ['monthly', 'Give monthly'], ['story', 'Our story']].filter(([key]) => content.to(key))
  const looks = ['btn-gold', 'btn-line', 'btn-quiet']
  // How much has been invested comes first, in the same paragraph as what
  // is said after it.
  const invested = total > 0 ? `In recent years the PSA has invested ${pounds(total)} in sport at Wymondham College. ` : ''
  const [first, ...rest] = says('words').split('\n')
  const { line, paragraphs } = writer(view)
  return html`<div class="opening">${duskTop(view, {
    shows: ['fields', 'the College fields as the sun goes down: the cricket square, the pavilion with its lights on, a football goal, and trees against the sky.'],
    over: says('over'),
    title: says('title'),
    first: says('first'),
    pencils: edit?.row(edit.words('home-top')),
    more: html`${(invested || first) && html`<p class="soft hero-text">${invested}${line(first)}</p>`}${paragraphs(rest.join('\n'), 'soft hero-text')}
    <p class="buttons">${buttons.length
      ? buttons.map(([key, words], i) => html`<a class="btn ${looks[i]}" href="${content.to(key)}">${words}</a>`)
      : giveLink('btn btn-gold', 'Donate on JustGiving')}</p>`,
  })}
${sportsRow()}</div>`
}

function funded(view) {
  const { content, edit } = view
  if (!content.funded.length) return edit?.none('projects')
  const says = content.part('home-funded')
  const { paragraphs } = writer(view)
  const total = pounds(totalOf(content.funded))
  // The figure counts up once with the script. What a screen reader is
  // told is the figure itself, from the start.
  //
  // Where 3D can be drawn, the script makes a walk round the fields of
  // this (client/walk/index.js): each thing that stands there is a stop,
  // and what is being raised for now is the last. What is only for the
  // walk is not shown without it.
  const now = content.raising[0]
  return html`<section class="band band-cream funded" data-walk aria-labelledby="funded">${edit?.row(edit.words('home-funded'), edit.add('projects'), edit.all('projects'))}
  <div class="stage" data-stage aria-hidden="true"></div>
  <div class="wrap split">
    <div class="split-side" data-stop="hello">
      <h2 class="eyebrow" id="funded">${says('title')}</h2>
      ${largeSum(total, 'huge', html`<span class="unseen">${total}</span><span aria-hidden="true" data-count-up>${total}</span>`)}
      ${paragraphs(says('words'), 'narrow')}
      ${content.to('support') && html`<p class="walk-not"><a class="more" href="${content.to('support')}">See what the PSA has funded</a></p>`}
    </div>
    <ul class="cases">${content.funded.map(p => inCase(view, p, { stop: standsAt(p), sizes: '(min-width: 1000px) 380px, (min-width: 660px) 50vw, 100vw' }))}${now && standsAt(now) && html`
      <li class="case walk-only" data-stop="${standsAt(now)}">
        <div class="case-top"><span class="tag">Now raising</span><p class="case-sum">${priceOf(now)}</p></div>
        <div class="case-words"><h3 class="case-name">${now.name}</h3><p class="soft small">${now.summary}</p></div>
        <div class="case-foot">${giveToFund(now, 'btn-gold')}</div>
      </li>`}${content.to('support') && html`
      <li class="case walk-only" data-stop="give"><p><a class="btn btn-line" href="${content.to('support')}">See what the PSA has funded</a></p></li>`}
    </ul>
  </div>
</section>`
}

function raising(view) {
  const { content, edit } = view
  const says = content.part('home-raising')
  const cards = []
  // The first of the funds in their order is the current appeal.
  const now = content.raising[0]
  if (now) cards.push({ tag: `Now raising, ${priceOf(now)}`, name: now.name, text: now.summary, to: content.to('projects'), shows: picturesOf(now)[0], pencil: edit?.entry('projects', now) })
  if (content.wish.length) {
    cards.push({
      tag: `Wish list, about ${roughly(totalOf(content.wish))}`,
      name: content.text('wish.name'),
      text: content.text('wish.summary'),
      to: content.to('projects'),
      shows: picturesOf(content.wish[0])[0],
      pencil: edit?.part('wish'),
    })
  }
  if (content.to('pavilion')) cards.push({ tag: 'First named campaign', name: 'Pave the Pavilion', text: says('pavilion'), to: content.to('pavilion'), shows: 'slab' })
  if (!cards.length) return ''
  // The whole slab is the link, so what is in it is only spans.
  const inside = (c) => html`<span class="feature-words"><span class="tag">${c.tag}</span><span class="feature-name">${c.name}</span><span class="soft">${c.text}</span></span>${c.shows && html`<span class="feature-shows">${picture(view, c.shows, { sizes: SLAB })}</span>`}`
  return html`<section class="band band-deep" aria-labelledby="raising">${edit?.row(edit.words('home-raising'), edit.add('projects'), edit.way('totals', 'Update a total'))}
  <div class="wrap stack">
    <div class="title-row">
      <h2 class="rise" id="raising">${now ? says('title') : 'The next chapter'}</h2>
      ${content.to('projects') && html`<a class="more more-gold" href="${content.to('projects')}">All future projects</a>`}
    </div>
    <ul class="features">${cards.map(c => html`
      <li class="rise">${c.pencil}${c.to ? html`<a class="feature" href="${c.to}">${inside(c)}</a>` : html`<div class="feature">${inside(c)}</div>`}</li>`)}
    </ul>
  </div>
</section>`
}

function story(view) {
  const { content, edit } = view
  const says = content.part('home-sport')
  const { paragraphs } = writer(view)
  const photo = content.photoAt('home-sport')
  return html`<section class="band band-cream" aria-labelledby="not-an-extra">${edit?.row(edit.words('home-sport'), edit.photo('home-sport'))}
  <div class="wrap story-band">
    ${photo?.film ? film(photo, { cls: 'story-picture' }) : picture(view, photo || 'sports', { cls: 'story-picture', sizes: '(min-width: 1000px) 620px, 100vw' })}
    <div class="column">
      ${says('over') && html`<p class="eyebrow">${says('over')}</p>`}
      <h2 class="rise" id="not-an-extra">${says('title')}</h2>
      ${paragraphs(says('words'))}
      <p class="saying">${says('saying')}</p>
      ${content.to('story') && html`<p><a class="btn btn-purple" href="${content.to('story')}">Read our sporting story</a></p>`}
    </div>
  </div>
</section>`
}

function ways({ content, edit }) {
  const says = content.part('home-ways')
  const cards = [
    { key: 'member', name: 'Become a member', button: 'Join' },
    { key: 'monthly', name: 'Give monthly', button: 'Give monthly' },
    { key: 'business', name: 'Business supporters', button: 'Find out more' },
  ].filter(c => content.to(c.key))
  if (!cards.length) return ''
  return html`<section class="band band-white" aria-labelledby="ways">${edit?.row(edit.words('home-ways'))}
  <div class="wrap stack">
    <h2 class="rise" id="ways">${cards.length === 1 ? 'How to help' : `${inWords(cards.length)} ways to help`}</h2>
    <ul class="cards cards-three cards-ways">${cards.map(c => html`
      <li class="way">
        <h3 class="way-name">${c.name}</h3>
        <p class="muted way-text">${says(c.key)}</p>
        <p><a class="btn btn-purple btn-small" href="${content.to(c.key)}">${c.button}<span class="unseen">: ${c.name}</span></a></p>
      </li>`)}
    </ul>
  </div>
</section>`
}

function double(view) {
  const { content, edit } = view
  if (!content.to('double')) return ''
  const says = content.part('home-double')
  const thousand = 100000
  return html`<section class="band band-gold band-slim" aria-labelledby="double">${edit?.row(edit.words('home-double'))}
  <div class="wrap double">
    <div class="double-words">
      <h2 class="rise" id="double">${says('title')}</h2>
      ${writer(view).paragraphs(says('words'))}
    </div>
    <dl class="sums">
      <div class="sum rise"><dt>${pounds(thousand)} with Gift Aid</dt><dd>${pounds(worth(thousand, { giftAid: true }).total)}</dd></div>
      <div class="sum rise"><dt>${pounds(thousand)} matched by an employer</dt><dd>${pounds(worth(thousand, { matched: true }).total)}</dd></div>
    </dl>
    <p><a class="btn btn-purple btn-small" href="${content.to('double')}">See how it works</a></p>
  </div>
</section>`
}

export function renderHome(view) {
  return document({
    view,
    title: `${SITE.name}: supporting sport together`,
    over: true,
    description: 'What the Wymondham College Parent Staff Association has funded in College sport, what it is raising for next, and how to help.',
    body: html`${hero(view)}
${funded(view)}
${raising(view)}
${story(view)}
${ways(view)}
${double(view)}
${instagramBand(view, 'fixtures', 'home-instagram')}`,
  })
}
