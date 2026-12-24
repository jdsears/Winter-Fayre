// Our Sporting Story: the Director of Sport's welcome, the funds that can
// be given to, the College's values, its year of sport and what the PSA
// has made possible.

import { html } from '../html.js'
import { writer } from '../words.js'
import { whenOf } from '../days.js'
import { pounds, priceOf, totalOf, inWords, inSentence, listed } from '../figures.js'
import { document, giveLink, titled } from './layout.js'
import { duskTop, bandHead, tiles, fundCase, largeSum, namesIn } from './parts.js'
import { picture } from './pictures.js'

const DEAL = [
  ['D', 'Develop', 'We want students to develop a love of physical education and sport.'],
  ['E', 'Engage', 'As a school community we aim to engage in a wide variety of sports.'],
  ['A', 'Active', 'We want all our students to lead healthy and active lifestyles.'],
  ['L', 'Legacy', 'We want students to leave a proud legacy and actively support the College to improve in all areas.'],
]
const VALUES = ['Responsibility', 'Resilience', 'Respect', 'Gratitude', 'Compassion', 'Confidence', 'Honesty', 'Willingness']
const IN_THE_SHIRT = ['Pride', 'Passion', 'Positivity']
const TERMS = [
  ['Autumn term', 'Rugby, football', 'Football, hockey, netball'],
  ['Spring term', 'Football, rugby 7s', 'Netball, football'],
  ['Summer term', 'Cricket, athletics, tennis', 'Cricket, athletics, tennis'],
]
const OUTDOORS = ['Extensive grass pitches', 'Floodlit AstroTurf', 'Tennis and netball courts', 'Cricket nets', 'The pavilion']
const INDOORS = ['Swimming pool', 'Sports hall', 'Gym', 'Weights room', 'Squash court']

const academiesOf = (content) => namesIn(content.text('sport.academies'))

function hero(view) {
  const { content } = view
  const academies = academiesOf(content).length
  return duskTop(view, {
    shows: ['rugby', 'the rugby posts as the sun goes down between them, with a ball ready on its tee.'],
    over: 'Our sporting story',
    title: html`Play. Belong. <span class="leaf">Leave&nbsp;a legacy.</span>`,
    first: html`${content.text('sport.teams')} competitive teams, ${inWords(academies).toLowerCase()} ${academies === 1 ? 'academy' : 'academies'} and ${content.text('sport.acres')} acres of sport, for every student, boarding and day.`,
  })
}

function welcome(view) {
  const { content } = view
  const { paragraphs } = writer(view)
  const words = paragraphs(content.text('welcome.words'))
  if (!words.length) return ''
  const role = content.text('welcome.role')
  const links = [
    [content.to('support'), 'What the PSA has funded'],
    [content.to('alumni'), 'Old Wymondhamians'],
    [content.raising.length ? '#funds' : null, 'Funds you can give to today'],
  ].filter(([to]) => to)
  return html`<section class="band band-cream" aria-labelledby="welcome">
  <div class="wrap thirds">
    <div class="column">
      ${bandHead('welcome', { over: `A welcome from the ${role}`, title: 'Welcome to sport at Wymondham College' })}
      ${picture(view, content.photoAt('story-welcome'), { cls: 'photo-square portrait', sizes: '(min-width: 1000px) 340px, 240px' })}
    </div>
    <div class="welcome letter-paper">
      ${words}
      ${links.length > 0 && html`<ul class="links-box">${links.map(([to, label]) => html`<li><a class="more" href="${to}">${label}</a></li>`)}</ul>`}
      ${paragraphs(content.text('welcome.end'))}
      <p class="saying saying-large">${content.text('welcome.saying')}</p>
      <p class="sign"><span class="sign-name">${content.text('welcome.name')}</span> <span class="sign-role">${role}</span></p>
    </div>
  </div>
</section>`
}

function funds(view) {
  const { content } = view
  if (!content.raising.length) return ''
  return html`<section class="band band-purple" id="funds" aria-labelledby="funds-title">
  <div class="wrap stack">
    ${bandHead('funds-title', { over: 'Play your part', title: 'Funds you can give to today' })}
    <ul class="cases cases-four">${content.raising.map(p => fundCase(view, p))}
    </ul>
  </div>
</section>`
}

const values = () => html`<section class="band band-cream" aria-labelledby="deal">
  <div class="wrap stack">
    ${bandHead('deal', { over: 'Our values', title: 'The PE DEAL', words: html`<p>To inspire a lifelong passion and interest in physical activity and sport.</p>` })}
    <ul class="deal">${DEAL.map(([letter, name, text]) => html`
      <li class="deal-part rise">
        <span class="letter" aria-hidden="true">${letter}</span>
        <h3 class="deal-name">${name}</h3>
        <p class="muted small">${text}</p>
      </li>`)}
    </ul>
    <ul class="pills">${VALUES.map(name => html`<li class="pill">${name}</li>`)}${IN_THE_SHIRT.map(name => html`<li class="pill pill-gold">${name}</li>`)}</ul>
  </div>
</section>`

function year({ content }) {
  const academies = academiesOf(content)
  return html`<section class="band band-white" aria-labelledby="terms">
  <div class="wrap stack stack-wide">
    ${tiles([
      [content.text('sport.teams'), 'Competitive teams'],
      [content.text('sport.acres'), 'Acres of College site'],
      [academies.length, `Academies: ${academies.join(', ')}`],
      [content.text('sport.standing'), content.text('sport.standing.words')],
    ])}
    ${bandHead('terms', { over: 'A year of sport', title: 'Major sports by term' })}
    <ul class="terms">${TERMS.map(([term, boys, girls]) => html`
      <li class="term-part rise">
        <h3 class="term">${term}</h3>
        <dl class="term-sports"><dt>Boys</dt><dd>${boys}</dd><dt>Girls</dt><dd>${girls}</dd></dl>
      </li>`)}
    </ul>
  </div>
</section>`
}

function facilities(view) {
  const { content } = view
  const photo = content.photoAt('story-facilities')
  const list = (name, places) => html`<div><h3 class="places-name">${name}</h3><ul class="places">${places.map(p => html`<li>${p}</li>`)}</ul></div>`
  const head = bandHead('facilities', { over: 'Facilities', title: `${content.text('sport.acres')} acres, sport every day` })
  const lists = html`<div class="twos">${list('Outdoors', OUTDOORS)}${list('Indoors', INDOORS)}</div>`
  return html`<section class="band band-cream" aria-labelledby="facilities">
  <div class="wrap halves${photo && ' halves-photo'}">
    ${photo ? html`${picture(view, photo, { cls: 'photo-broad', sizes: '(min-width: 1000px) 580px, 100vw' })}<div class="column">${head}${lists}</div>` : html`${head}${lists}`}
  </div>
</section>`
}

function houses({ content }) {
  const day = content.events.find(e => e.name.toLowerCase() === 'sports day')
  return html`<section class="band band-deep" aria-label="House sport and recognition">
  <div class="wrap halves halves-roomy">
    <div class="column">
      <p class="eyebrow">House sport</p>
      <h2 class="rise">Racing for the House Cup</h2>
      <p class="soft">Each term students represent their Houses competing for the coveted House trophies. All major sports are competed for, along with swimming and cross country, and of course Sports Day. Every result counts towards the House Cup, awarded in the end of term assembly.</p>
      ${day && whenOf(day) && html`<p class="date-box"><span class="date">${whenOf(day)}</span> <span>Sports Day, the highlight of the summer</span></p>`}
    </div>
    <div class="column">
      <p class="eyebrow">Recognition</p>
      <h2 class="rise">Sports Awards Evening and Colours</h2>
      <p class="soft">At the Sports Awards Evening we name a Player of the Year in each major sport, a Pride, Passion and Positivity Award in each year group, a Community Spirit Award and Team of the Year. Junior and Senior Colours are presented in the end of term assembly.</p>
      ${content.to('awards') && html`<p><a class="btn btn-gold" href="${content.to('awards')}">Honours and awards</a></p>`}
    </div>
  </div>
</section>`
}

function voices(view) {
  const { content } = view
  if (!content.quotes.length) return ''
  return html`<section class="band band-cream" aria-labelledby="voices">
  <div class="wrap stack">
    ${bandHead('voices', { over: 'Players and alumni', title: 'Past, present and future', words: html`<p>Shared with permission, and students are shown by first name and initial only.</p>` })}
    <ul class="cards">${content.quotes.map(q => html`
      <li class="card voice${q.photo ? '' : ' voice-said'} rise">
        ${picture(view, q.photo, { cls: 'voice-photo', sizes: '(min-width: 1000px) 400px, (min-width: 660px) 50vw, 100vw' })}
        <blockquote><p>${q.words}</p></blockquote>
        <p class="voice-who"><span class="sign-name">${q.name}</span> <span class="sign-role">${q.speaker}</span></p>
      </li>`)}
    </ul>
    ${content.to('alumni') && html`<p><a class="more" href="${content.to('alumni')}">Our sporting alumni, from England internationals to elite athletes</a></p>`}
  </div>
</section>`
}

function impact({ content }) {
  const now = content.raising[0]
  const wish = content.wish.length ? content.text('wish.name') : null
  const pavilion = content.to('pavilion') ? 'Pave the Pavilion' : null
  const moments = [
    ...content.funded.map(p => ({ name: p.name, note: `${priceOf(p)}, PSA funded`, done: true })),
    ...(now ? [{ name: now.name, note: `Now raising, ${priceOf(now)}` }] : []),
    ...(wish || pavilion ? [{ name: listed([wish, pavilion].filter(Boolean)), note: 'Next' }] : []),
  ]
  if (!moments.length) return ''
  const total = totalOf(content.funded)
  const toCome = [now?.name, wish].filter(Boolean).map(inSentence)
  return html`<section class="band band-purple" aria-label="What the PSA has made possible">
  <div class="wrap halves halves-roomy">
    <div class="column">
      ${total > 0 && html`<h2 class="eyebrow">PSA impact</h2>
      ${largeSum(pounds(total), 'huge')}
      <p class="soft">Recent PSA investment in sport${toCome.length ? `, with ${listed(toCome)} to come` : ''}.</p>`}
      ${content.to('support') && html`<p><a class="more more-gold" href="${content.to('support')}">The full story of PSA support</a></p>`}
    </div>
    <div>
      <h2 class="eyebrow">Timeline of key moments</h2>
      <ol class="moments">${moments.map(m => html`
        <li class="moment${m.done ? ' moment-done' : ''}"><span class="moment-name">${m.name}</span> <span class="moment-note">${m.note}</span></li>`)}
      </ol>
    </div>
  </div>
</section>`
}

function join({ content }) {
  const buttons = [
    ['member', 'Become a member'], ['monthly', 'Give monthly'], ['business', 'Business supporters'],
    ['events', 'Come to an event'], ['events', 'Volunteer', '#volunteer'],
  ].filter(([key]) => content.to(key))
  return html`<section class="band band-gold" aria-labelledby="join">
  <div class="wrap stack">
    ${bandHead('join', { title: 'Join the story', words: html`<p>Come and watch, support a project, or help improve the facilities the next generation will use.</p>` })}
    <p class="buttons">${buttons.length
      ? buttons.map(([key, words, at = '']) => html`<a class="btn btn-purple btn-small" href="${content.to(key)}${at}">${words}</a>`)
      : giveLink('btn btn-purple btn-small', 'Donate on JustGiving')}</p>
  </div>
</section>`
}

export function renderStory(view) {
  return document({
    view,
    title: titled('Our Sporting Story'),
    description: 'Sport at Wymondham College: a welcome from the Director of Sport, the PE DEAL, the year of sport, and the funds you can give to today.',
    over: true,
    body: html`${hero(view)}
${welcome(view)}
${funds(view)}
${values()}
${year(view)}
${facilities(view)}
${houses(view)}
${voices(view)}
${impact(view)}
${join(view)}`,
  })
}
