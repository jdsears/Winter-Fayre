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

const academiesOf = (content) => namesIn(content.text('sport.academies'))

function hero(view) {
  const { content, edit } = view
  const says = content.part('story-top')
  const academies = academiesOf(content).length
  return duskTop(view, {
    shows: ['rugby', 'the rugby posts as the sun goes down between them, with a ball ready on its tee.'],
    over: says('over'),
    // Its last words are in gold, and the first two of those stay together.
    title: html`${says('title')} <span class="leaf">${says('gold').replace(' ', '\u00a0')}</span>`,
    pencils: edit?.row(edit.words('story-top'), edit.words('sport')),
    first: html`${content.text('sport.teams')} competitive teams, ${inWords(academies).toLowerCase()} ${academies === 1 ? 'academy' : 'academies'} and ${content.text('sport.acres')} acres of sport, for every student, boarding and day.`,
  })
}

function welcome(view) {
  const { content, edit } = view
  const { paragraphs } = writer(view)
  const says = content.part('welcome')
  const role = says('role')
  const links = [
    [content.to('support'), 'What the PSA has funded'],
    [content.to('alumni'), 'Old Wymondhamians'],
    [content.raising.length ? '#funds' : null, 'Funds you can give to today'],
  ].filter(([to]) => to)
  return html`<section class="band band-cream" aria-labelledby="welcome">${edit?.row(edit.words('welcome'), edit.photo('story-welcome'))}
  <div class="wrap thirds">
    <div class="column">
      ${bandHead('welcome', { over: `A welcome from the ${role}`, title: says('title') })}
      ${picture(view, content.photoAt('story-welcome'), { cls: 'photo-square portrait', sizes: '(min-width: 1000px) 340px, 240px' })}
    </div>
    <div class="welcome letter-paper">
      ${paragraphs(says('words'))}
      ${links.length > 0 && html`<ul class="links-box">${links.map(([to, label]) => html`<li><a class="more" href="${to}">${label}</a></li>`)}</ul>`}
      ${paragraphs(says('end'))}
      <p class="saying saying-large">${says('saying')}</p>
      <p class="sign"><span class="sign-name">${says('name')}</span> <span class="sign-role">${role}</span></p>
    </div>
  </div>
</section>`
}

function funds(view) {
  const { content, edit } = view
  if (!content.raising.length) return edit?.none('projects')
  const says = content.part('story-funds')
  return html`<section class="band band-purple" id="funds" aria-labelledby="funds-title">${edit?.row(edit.words('story-funds'), edit.add('projects'), edit.way('totals', 'Update a total'))}
  <div class="wrap stack">
    ${bandHead('funds-title', { over: says('over'), title: says('title') })}
    <ul class="cases cases-four">${content.raising.map(p => fundCase(view, p))}
    </ul>
  </div>
</section>`
}

function values(view) {
  const { content, edit } = view
  const says = content.part('story-deal')
  return html`<section class="band band-cream" aria-labelledby="deal">${edit?.row(edit.words('story-deal'))}
  <div class="wrap stack">
    ${bandHead('deal', { over: says('over'), title: says('title'), words: writer(view).paragraphs(says('words')) })}
    <ul class="deal">${says('deal').map(([name, text]) => html`
      <li class="deal-part rise">
        <span class="letter" aria-hidden="true">${[...name][0]}</span>
        <h3 class="deal-name">${name}</h3>
        <p class="muted small">${text}</p>
      </li>`)}
    </ul>
    <ul class="pills">${says('values').map(name => html`<li class="pill">${name}</li>`)}${says('shirt').map(name => html`<li class="pill pill-gold">${name}</li>`)}</ul>
  </div>
</section>`
}

function year({ content, edit }) {
  const says = content.part('story-terms')
  const academies = academiesOf(content)
  return html`<section class="band band-white" aria-labelledby="terms">${edit?.row(edit.words('sport'), edit.words('story-terms'))}
  <div class="wrap stack stack-wide">
    ${tiles([
      [content.text('sport.teams'), 'Competitive teams'],
      [content.text('sport.acres'), 'Acres of College site'],
      [academies.length, `Academies: ${academies.join(', ')}`],
      [content.text('sport.standing'), content.text('sport.about')],
    ])}
    ${bandHead('terms', { over: says('over'), title: says('title') })}
    <ul class="terms">${says('terms').map(([term, boys, girls]) => html`
      <li class="term-part rise">
        <h3 class="term">${term}</h3>
        <dl class="term-sports"><dt>Boys</dt><dd>${boys}</dd><dt>Girls</dt><dd>${girls}</dd></dl>
      </li>`)}
    </ul>
  </div>
</section>`
}

function facilities(view) {
  const { content, edit } = view
  const says = content.part('story-facilities')
  const photo = content.photoAt('story-facilities')
  const list = (name, places) => html`<div><h3 class="places-name">${name}</h3><ul class="places">${places.map(p => html`<li>${p}</li>`)}</ul></div>`
  const head = bandHead('facilities', { over: says('over'), title: `${content.text('sport.acres')} acres, sport every day` })
  const lists = html`<div class="twos">${list('Outdoors', says('outdoors'))}${list('Indoors', says('indoors'))}</div>`
  return html`<section class="band band-cream" aria-labelledby="facilities">${edit?.row(edit.words('story-facilities'), edit.photo('story-facilities'))}
  <div class="wrap halves${photo && ' halves-photo'}">
    ${photo ? html`${picture(view, photo, { cls: 'photo-broad', sizes: '(min-width: 1000px) 580px, 100vw' })}<div class="column">${head}${lists}</div>` : html`${head}${lists}`}
  </div>
</section>`
}

function houses(view) {
  const { content, edit } = view
  const says = content.part('story-houses')
  const { paragraphs } = writer(view)
  const day = content.events.find(e => e.name.toLowerCase() === 'sports day')
  return html`<section class="band band-deep" id="houses" aria-label="House sport and recognition">${edit?.row(edit.words('story-houses'))}
  <div class="wrap halves halves-roomy">
    <div class="column">
      ${says('over') && html`<p class="eyebrow">${says('over')}</p>`}
      <h2 class="rise">${says('title')}</h2>
      ${paragraphs(says('words'), 'soft')}
      ${day && whenOf(day) && html`<p class="date-box"><span class="date">${whenOf(day)}</span> <span>${says('day')}</span></p>`}
    </div>
    <div class="column">
      ${says('other-over') && html`<p class="eyebrow">${says('other-over')}</p>`}
      <h2 class="rise">${says('other-title')}</h2>
      ${paragraphs(says('other-words'), 'soft')}
      ${content.to('awards') && html`<p><a class="btn btn-gold" href="${content.to('awards')}">Honours and awards</a></p>`}
    </div>
  </div>
</section>`
}

function voices(view) {
  const { content, edit } = view
  if (!content.quotes.length) return edit?.none('quotes')
  const says = content.part('story-voices')
  return html`<section class="band band-cream" aria-labelledby="voices">${edit?.row(edit.words('story-voices'), edit.add('quotes'), edit.all('quotes'))}
  <div class="wrap stack">
    ${bandHead('voices', { over: says('over'), title: says('title'), words: writer(view).paragraphs(says('words')) })}
    <ul class="cards">${content.quotes.map(q => html`
      <li class="card voice${q.photo ? '' : ' voice-said'} rise">${edit?.entry('quotes', q)}
        ${picture(view, q.photo, { cls: 'voice-photo', sizes: '(min-width: 1000px) 400px, (min-width: 660px) 50vw, 100vw' })}
        <blockquote><p>${q.words}</p></blockquote>
        <p class="voice-who"><span class="sign-name">${q.name}</span> <span class="sign-role">${q.speaker}</span></p>
      </li>`)}
    </ul>
    ${content.to('alumni') && html`<p><a class="more" href="${content.to('alumni')}">${says('link')}</a></p>`}
  </div>
</section>`
}

function impact({ content, edit }) {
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
  return html`<section class="band band-purple" aria-label="What the PSA has made possible">${edit?.row(edit.all('projects'))}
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

function join(view) {
  const { content, edit } = view
  const says = content.part('story-join')
  const buttons = [
    ['member', 'Become a member'], ['monthly', 'Give monthly'], ['business', 'Business supporters'],
    ['events', 'Come to an event'], ['events', 'Volunteer', '#volunteer'],
  ].filter(([key]) => content.to(key))
  return html`<section class="band band-gold" aria-labelledby="join">${edit?.row(edit.words('story-join'))}
  <div class="wrap stack">
    ${bandHead('join', { title: says('title'), words: writer(view).paragraphs(says('words')) })}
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
${values(view)}
${year(view)}
${facilities(view)}
${houses(view)}
${voices(view)}
${impact(view)}
${join(view)}`,
  })
}
