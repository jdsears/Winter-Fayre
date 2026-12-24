// The home page. The amounts, the names and what is said of each project
// come from the database. A band whose page is hidden goes with it, and
// one with nothing in it is left out.

import { html } from '../html.js'
import { SITE } from '../site.js'
import { document, giveLink } from './layout.js'
import { duskTop, giveToFund, instagramBand, largeSum, inCase, SLAB } from './parts.js'
import { sportsRow } from './art.js'
import { film, picture, picturesOf, standsAt } from './pictures.js'
import { pounds, roughly, priceOf, totalOf, inWords } from '../figures.js'
import { worth } from '../../shared/giving.js'

function hero(view) {
  const { content } = view
  const total = totalOf(content.funded)
  const buttons = [['member', 'Join the PSA'], ['monthly', 'Give monthly'], ['story', 'Our story']].filter(([key]) => content.to(key))
  const looks = ['btn-gold', 'btn-line', 'btn-quiet']
  return html`<div class="opening">${duskTop(view, {
    shows: ['fields', 'the College fields as the sun goes down: the cricket square, the pavilion with its lights on, a football goal, and trees against the sky.'],
    over: 'Sports fund appeal',
    title: 'Celebrating PSA support for sport',
    first: 'Building on generous PSA support to grow sports funding together.',
    more: html`<p class="soft hero-text">${total > 0 ? `In recent years the PSA has invested ${pounds(total)} in sport at Wymondham College. ` : ''}This is the permanent home for that story, and an invitation to parents, staff, Old Wymondhamians and local businesses to help write the next chapter.</p>
    <p class="buttons">${buttons.length
      ? buttons.map(([key, words], i) => html`<a class="btn ${looks[i]}" href="${content.to(key)}">${words}</a>`)
      : giveLink('btn btn-gold', 'Donate on JustGiving')}</p>`,
  })}
${sportsRow()}</div>`
}

function funded(view) {
  const { content } = view
  if (!content.funded.length) return ''
  const total = pounds(totalOf(content.funded))
  // The figure counts up once with the script. What a screen reader is
  // told is the figure itself, from the start.
  //
  // Where 3D can be drawn, the script makes a walk round the fields of
  // this (client/walk/index.js): each thing that stands there is a stop,
  // and what is being raised for now is the last. What is only for the
  // walk is not shown without it.
  const now = content.raising[0]
  return html`<section class="band band-cream funded" data-walk aria-labelledby="funded">
  <div class="stage" data-stage aria-hidden="true"></div>
  <div class="wrap split">
    <div class="split-side" data-stop="hello">
      <h2 class="eyebrow" id="funded">Already funded by the PSA</h2>
      ${largeSum(total, 'huge', html`<span class="unseen">${total}</span><span aria-hidden="true" data-count-up>${total}</span>`)}
      <p class="narrow">Invested directly in equipment and facilities that players use every week, across sports, for boys and girls, boarding and day.</p>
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
  const { content } = view
  const cards = []
  // The first of the funds in their order is the current appeal.
  const now = content.raising[0]
  if (now) cards.push({ tag: `Now raising, ${priceOf(now)}`, name: now.name, text: now.summary, to: content.to('projects'), shows: picturesOf(now)[0] })
  if (content.wish.length) {
    cards.push({
      tag: `Wish list, about ${roughly(totalOf(content.wish))}`,
      name: content.text('wish.name'),
      text: content.text('wish.summary'),
      to: content.to('projects'),
      shows: picturesOf(content.wish[0])[0],
    })
  }
  if (content.to('pavilion')) cards.push({ tag: 'First named campaign', name: 'Pave the Pavilion', text: 'Buy a slab outside the cricket pavilion and leave your mark. You can register your interest now.', to: content.to('pavilion'), shows: 'slab' })
  if (!cards.length) return ''
  // The whole slab is the link, so what is in it is only spans.
  const inside = (c) => html`<span class="feature-words"><span class="tag">${c.tag}</span><span class="feature-name">${c.name}</span><span class="soft">${c.text}</span></span>${c.shows && html`<span class="feature-shows">${picture(view, c.shows, { sizes: SLAB })}</span>`}`
  return html`<section class="band band-deep" aria-labelledby="raising">
  <div class="wrap stack">
    <div class="title-row">
      <h2 class="rise" id="raising">${now ? 'Now raising for the next chapter' : 'The next chapter'}</h2>
      ${content.to('projects') && html`<a class="more more-gold" href="${content.to('projects')}">All future projects</a>`}
    </div>
    <ul class="features">${cards.map(c => html`
      <li class="rise">${c.to ? html`<a class="feature" href="${c.to}">${inside(c)}</a>` : html`<div class="feature">${inside(c)}</div>`}</li>`)}
    </ul>
  </div>
</section>`
}

function story(view) {
  const { content } = view
  const photo = content.photoAt('home-sport')
  return html`<section class="band band-cream" aria-labelledby="not-an-extra">
  <div class="wrap story-band">
    ${photo?.film ? film(photo, { cls: 'story-picture' }) : picture(view, photo || 'sports', { cls: 'story-picture', sizes: '(min-width: 1000px) 620px, 100vw' })}
    <div class="column">
      <p class="eyebrow">Our sporting story</p>
      <h2 class="rise" id="not-an-extra">Sport is not an extra here</h2>
      <p>As a state boarding school, sport at Wymondham College is central to every student's life, boarding and day: lessons, fixtures, house identity, friendships, wellbeing and belonging. For boarders it carries on into evenings and weekends.</p>
      <p class="saying">Play. Belong. Leave a legacy.</p>
      ${content.to('story') && html`<p><a class="btn btn-purple" href="${content.to('story')}">Read our sporting story</a></p>`}
    </div>
  </div>
</section>`
}

function ways({ content }) {
  const cards = [
    { key: 'member', name: 'Become a member', text: 'Every parent and member of staff is already a member of the PSA. An annual supporter subscription adds regular, reliable funding for sport.', button: 'Join' },
    { key: 'monthly', name: 'Give monthly', text: 'Choose £5, £10, £25 or £50 a month. With Gift Aid, every £10 becomes £12.50 for sport.', button: 'Give monthly' },
    { key: 'business', name: 'Business supporters', text: 'Local businesses can give to College sport and be listed on this site with a link to their website.', button: 'Find out more' },
  ].filter(c => content.to(c.key))
  if (!cards.length) return ''
  return html`<section class="band band-white" aria-labelledby="ways">
  <div class="wrap stack">
    <h2 class="rise" id="ways">${cards.length === 1 ? 'How to help' : `${inWords(cards.length)} ways to help`}</h2>
    <ul class="cards cards-three cards-ways">${cards.map(c => html`
      <li class="way">
        <h3 class="way-name">${c.name}</h3>
        <p class="muted way-text">${c.text}</p>
        <p><a class="btn btn-purple btn-small" href="${content.to(c.key)}">${c.button}<span class="unseen">: ${c.name}</span></a></p>
      </li>`)}
    </ul>
  </div>
</section>`
}

function double({ content }) {
  if (!content.to('double')) return ''
  const thousand = 100000
  return html`<section class="band band-gold band-slim" aria-labelledby="double">
  <div class="wrap double">
    <div class="double-words">
      <h2 class="rise" id="double">Double your support</h2>
      <p>Gift Aid, employer matching and sponsor matching can make the same gift worth far more, at no extra cost to you.</p>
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
${instagramBand(view, 'fixtures', 'Follow every fixture', 'Results, team news and matchday photographs from the PE Department.')}`,
  })
}
