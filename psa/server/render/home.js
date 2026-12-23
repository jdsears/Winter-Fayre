// The home page. The amounts, the names and what is said of each project
// come from the database. A band whose page is hidden goes with it, and
// one with nothing in it is left out.

import { html } from '../html.js'
import { SITE } from '../site.js'
import { document, eyebrow, giveLink, instagramLink } from './layout.js'
import { heroArt, sportsRow } from './art.js'
import { pounds, roughly, priceOf, totalOf, inWords } from '../figures.js'

function hero({ content }) {
  const total = totalOf(content.funded)
  const buttons = [['member', 'Join the PSA'], ['monthly', 'Give monthly'], ['story', 'Our story']].filter(([key]) => content.to(key))
  const looks = ['btn-gold', 'btn-line', 'btn-quiet']
  return html`<section class="band band-purple hero">
  ${heroArt}
  <div class="wrap hero-in">
    <div class="hero-words">
      ${eyebrow('Sports fund appeal')}
      <h1>Celebrating PSA support for sport</h1>
      <p class="lede">Building on generous PSA support to grow sports funding together.</p>
      <p class="soft hero-text">${total > 0 ? `In recent years the PSA has invested ${pounds(total)} in sport at Wymondham College. ` : ''}This is the permanent home for that story, and an invitation to parents, staff, Old Wymondhamians and local businesses to help write the next chapter.</p>
      <p class="buttons">${buttons.length
        ? buttons.map(([key, words], i) => html`<a class="btn ${looks[i]}" href="${content.to(key)}">${words}</a>`)
        : giveLink('btn btn-gold', 'Donate on JustGiving')}</p>
    </div>
  </div>
  <div class="wrap">${sportsRow()}</div>
</section>`
}

function funded({ content }) {
  if (!content.funded.length) return ''
  const total = pounds(totalOf(content.funded))
  // The figure counts up once with the script. What a screen reader is
  // told is the figure itself, from the start.
  return html`<section class="band band-cream" aria-labelledby="funded">
  <div class="wrap split">
    <div class="split-side">
      <h2 class="eyebrow" id="funded">Already funded by the PSA</h2>
      <p class="huge"><span class="unseen">${total}</span><span aria-hidden="true" data-count-up>${total}</span></p>
      <p class="narrow">Invested directly in equipment and facilities that players use every week, across sports, for boys and girls, boarding and day.</p>
      ${content.to('support') && html`<p><a class="more" href="${content.to('support')}">See what the PSA has funded</a></p>`}
    </div>
    <ul class="cards cards-two">${content.funded.map(p => html`
      <li class="card rise">
        <p class="card-sum">${priceOf(p)}</p>
        <h3 class="card-name">${p.name}</h3>
        <p class="muted small">${p.summary}</p>
      </li>`)}
    </ul>
  </div>
</section>`
}

function raising({ content }) {
  const cards = []
  // The first of the funds in their order is the current appeal.
  const now = content.raising[0]
  if (now) cards.push({ tag: `Now raising, ${priceOf(now)}`, name: now.name, text: now.summary, to: content.to('projects') })
  if (content.wish.length) {
    cards.push({
      tag: `Wish list, about ${roughly(totalOf(content.wish))}`,
      name: content.text('home.wish.name', 'Flagship matchday facilities'),
      text: content.text('home.wish.text', 'A netball scoreboard, flip scoreboards for rugby and football, and two dugouts.'),
      to: content.to('projects'),
    })
  }
  if (content.to('pavilion')) cards.push({ tag: 'First named campaign', name: 'Pave the Pavilion', text: 'Buy a slab outside the cricket pavilion and leave your mark.', to: content.to('pavilion') })
  if (!cards.length) return ''
  const inside = (c) => html`<span class="tag">${c.tag}</span><span class="deep-name">${c.name}</span><span class="soft small">${c.text}</span>`
  return html`<section class="band band-deep" aria-labelledby="raising">
  <div class="wrap stack">
    <div class="title-row">
      <h2 class="rise" id="raising">Now raising for the next chapter</h2>
      ${content.to('projects') && html`<a class="more more-gold" href="${content.to('projects')}">All future projects</a>`}
    </div>
    <ul class="cards cards-three">${cards.map(c => html`
      <li>${c.to ? html`<a class="deep-card" href="${c.to}">${inside(c)}</a>` : html`<div class="deep-card">${inside(c)}</div>`}</li>`)}
    </ul>
  </div>
</section>`
}

function story({ content }) {
  return html`<section class="band band-cream" aria-labelledby="not-an-extra">
  <div class="wrap halves">
    <div class="column">
      <p class="eyebrow">Our sporting story</p>
      <h2 class="rise" id="not-an-extra">Sport is not an extra here</h2>
    </div>
    <div class="column">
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
      <div class="sum rise"><dt>${pounds(thousand)} with Gift Aid</dt><dd>${pounds(thousand * 1.25)}</dd></div>
      <div class="sum rise"><dt>${pounds(thousand)} matched by an employer</dt><dd>${pounds(thousand * 2)}</dd></div>
    </dl>
    <p><a class="btn btn-purple btn-small" href="${content.to('double')}">See how it works</a></p>
  </div>
</section>`
}

const fixtures = () => html`<section class="band band-purple band-slim" aria-labelledby="fixtures">
  <div class="wrap title-row title-row-middle">
    <div class="fixtures-words">
      <h2 class="rise" id="fixtures">Follow every fixture</h2>
      <p class="soft">Results, team news and matchday photographs from the PE Department.</p>
    </div>
    ${instagramLink('btn btn-line btn-plain', 20)}
  </div>
</section>`

export function renderHome(view) {
  return document({
    view,
    title: `${SITE.name}: supporting sport together`,
    description: 'What the Wymondham College Parent Staff Association has funded in College sport, what it is raising for next, and how to help.',
    body: html`${hero(view)}
${funded(view)}
${raising(view)}
${story(view)}
${ways(view)}
${double(view)}
${fixtures()}`,
  })
}
