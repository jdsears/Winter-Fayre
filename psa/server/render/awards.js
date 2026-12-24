// Honours and awards: each sport's recent success and its teams, and the
// winners at the Sports Awards Evening. The winners are entered in the
// admin, and until there are some the page says nothing of them.

import { html } from '../html.js'
import { writer } from '../words.js'
import { pounds } from '../figures.js'
import { awardsOf, groupsOf, winnerIn } from '../awards.js'
import { document, giveLink, titled } from './layout.js'
import { pageTop, bandHead, namesIn, whereFundsAre } from './parts.js'
import { picture } from './pictures.js'
import { sportIcon } from './art.js'

const PERSONALITY = 'Sports Personality of the Year'
const PLAYERS = 'Players of the Year'
const SPIRIT = 'Community Spirit'

// What the first columns of an award's table are called.
const COLUMNS = { [PERSONALITY]: ['Year group', 'Category'], [PLAYERS]: ['Trophy', 'Award'] }

// One award's winners, a year to a column. On a phone each row is a card
// with its years down the side (client/site.css), and a table drawn that
// way is no longer read out as one unless it says that it is.
function table(award, years, { named }) {
  const rows = award.rows.filter(row => years.some(y => row.winners.has(y)))
  const [first, second] = COLUMNS[award.name] || ['Award', 'Category']
  const detailed = rows.some(row => row.detail)
  return html`<table class="awards" role="table" aria-label="${named}">
      <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">${first}</th>${detailed && html`<th role="columnheader" scope="col">${second}</th>`}${years.map(y => html`<th role="columnheader" scope="col">${y}</th>`)}</tr></thead>
      <tbody role="rowgroup">${rows.map(row => html`
        <tr role="row"><th role="rowheader" scope="row">${row.category}</th>${detailed && html`<td role="cell" class="award-detail">${row.detail}</td>`}${years.map((y) => {
          const { words, won } = winnerIn(row, y)
          return html`<td role="cell" class="winner${won ? '' : ' muted'}" data-year="${y}">${words}</td>`
        })}</tr>`)}
      </tbody>
    </table>`
}

// The latest years, and the ones before them folded away.
function winners(award) {
  const [latest, ...earlier] = groupsOf(award.years)
  return html`${table(award, latest, { named: award.name })}
    ${earlier.length > 0 && html`<details class="earlier">
      <summary>Earlier years</summary>
      <div class="stack">${earlier.map(years => table(award, years, { named: `${award.name}, ${[...new Set([years[0], years.at(-1)])].join(' to ')}` }))}</div>
    </details>`}`
}

// What may be changed among the winners, once a page: beside the first of
// them there is.
const pencils = (edit) => edit?.row(edit.words('awards-evening'), edit.add('awards'), edit.way('awards/year', 'Fill in a year'), edit.all('awards'))

function evening(view, awards) {
  const personality = awards.get(PERSONALITY)
  const says = view.content.part('awards-evening')
  return personality && html`<section class="band band-white" aria-labelledby="personality">${pencils(view.edit)}
  <div class="wrap stack">
    ${bandHead('personality', { over: says('over'), title: PERSONALITY, words: writer(view).paragraphs(says('words')) })}
    ${winners(personality)}
  </div>
</section>`
}

function trophies(view, awards) {
  const players = awards.get(PLAYERS)
  const others = [...awards.values()].filter(a => ![PERSONALITY, PLAYERS, SPIRIT].includes(a.name))
  if (!players && !others.length) return ''
  return html`<section class="band band-cream" aria-label="Trophies">${!awards.has(PERSONALITY) && pencils(view.edit)}
  <div class="wrap stack">
    ${players && html`${bandHead('players', { over: view.content.text('awards-evening.trophies'), title: PLAYERS })}
    ${winners(players)}`}
    ${others.map(award => html`<h3 class="award-name">${award.name}</h3>
    ${winners(award)}`)}
  </div>
</section>`
}

// Given to one winner a year, so its latest stands by itself.
function spirit(view, awards) {
  const award = awards.get(SPIRIT)
  if (!award) return ''
  return award.rows.map((row, i) => html`<section class="band band-purple" aria-labelledby="spirit-${i}">${i === 0 && awards.size === 1 && pencils(view.edit)}
  <div class="wrap title-row title-row-middle">
    <div class="fixtures-words spirit-words">
      <p class="eyebrow">${SPIRIT}</p>
      <h2 class="rise" id="spirit-${i}">${row.category}</h2>
      ${writer(view).paragraphs(view.content.text('awards-evening.spirit'), 'soft')}
    </div>
    <dl class="spirit">${[...row.winners].sort(([a], [b]) => b - a).map(([year, winner]) => html`<div><dt>${year}</dt><dd>${winner}</dd></div>`)}</dl>
  </div>
</section>`)
}

// What a gift to the awards does, from the funds as they stand.
function support({ content, edit }) {
  const evening = content.fund('sports-awards-evening')
  const ties = content.fund('colours-legacy-fund')
  const said = [evening && `${pounds(evening.amount)} funds the Sports Awards Evening`, ties && `${pounds(ties.amount)} funds a Colours tie`].filter(Boolean)
  if (!said.length) return ''
  const funds = whereFundsAre(content)
  return html`<section class="band band-gold band-slim" aria-labelledby="support">${edit?.row(edit.words('awards-evening'), edit.all('projects'))}
  <div class="wrap title-row title-row-middle">
    <div class="fixtures-words">
      <h2 class="rise" id="support">${content.text('awards-evening.support')}</h2>
      <p>${said.join(', and ')}.</p>
    </div>
    <p>${funds ? html`<a class="btn btn-purple" href="${funds}">See the funds</a>` : giveLink('btn btn-purple', 'Donate on JustGiving')}</p>
  </div>
</section>`
}

// A sport's icon in gold, on a disc of the College's purple.
export const sportDisc = (name) => {
  const drawn = sportIcon(name, 28)
  return drawn && html`<span class="disc">${drawn}</span>`
}

function sports(view) {
  const { content, edit } = view
  if (!content.sports.length) return edit?.none('sports')
  const { line } = writer(view)
  const says = content.part('awards-sports')
  return html`<section class="band band-cream" aria-labelledby="sports">${edit?.row(edit.words('awards-sports'), edit.add('sports'), edit.all('sports'))}
  <div class="wrap stack">
    ${bandHead('sports', { over: says('over'), title: says('title') })}
    <ul class="cards-packed">${content.sports.map(s => html`
      <li><div class="card sport-card rise">${edit?.entry('sports', s)}
        <div class="sport-head">${sportDisc(s.name)}<h3 class="sport-name">${s.name}</h3>${s.teamCount > 0 && html`<p class="sport-teams">${s.teamCount} ${s.teamCount === 1 ? 'team' : 'teams'}</p>`}</div>
        <p class="small">${line(s.honours)}</p>
        ${s.teams.length > 0 && html`<ul class="pills" aria-label="${s.name} teams">${s.teams.map(t => html`<li class="pill pill-cream">${t}</li>`)}</ul>`}
      </div></li>`)}
    </ul>
  </div>
</section>`
}

export function renderAwards(view) {
  const { content, edit } = view
  const says = content.part('awards-top')
  const awards = awardsOf(content.awards)
  const academies = namesIn(content.text('sport.academies')).length
  const boxes = [
    [content.text('sport.teams'), 'competitive teams'],
    [academies, academies === 1 ? 'sport academy' : 'sport academies'],
  ].filter(([figure]) => figure)
  return document({
    view,
    title: titled('Honours and awards'),
    description: 'Recent success in sport at Wymondham College, the teams that make it happen, and the winners at the Sports Awards Evening.',
    body: html`${pageTop({
      over: says('over'),
      title: says('title'),
      pencils: edit?.row(edit.words('awards-top'), edit.words('sport')),
      words: html`<p class="soft hero-text">Recent success across our major sports, ${awards.size ? 'the teams that make it happen, and the students recognised at the Sports Awards Evening' : 'and the teams that make it happen'}.</p>`,
      beside: picture(view, 'awards', { cls: 'top-picture', sizes: '(min-width: 1000px) 560px, (min-width: 600px) 60vw, 100vw', now: true }),
      below: boxes.length > 0 && html`<ul class="boxes">${boxes.map(([figure, words]) => html`
      <li class="box"><span class="box-figure">${figure}</span> <span>${words}</span></li>`)}
    </ul>`,
    })}
${sports(view)}
${evening(view, awards)}
${trophies(view, awards)}
${spirit(view, awards)}${!awards.size && edit?.none('awards')}
${support(view)}`,
  })
}
