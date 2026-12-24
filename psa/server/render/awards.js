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

function evening(awards) {
  const personality = awards.get(PERSONALITY)
  return personality && html`<section class="band band-white" aria-labelledby="personality">
  <div class="wrap stack">
    ${bandHead('personality', { over: 'Sports Awards Evening', title: PERSONALITY, words: html`<p>Awarded in each year group. Winners are shown by first name and initial.</p>` })}
    ${winners(personality)}
  </div>
</section>`
}

function trophies(awards) {
  const players = awards.get(PLAYERS)
  const others = [...awards.values()].filter(a => ![PERSONALITY, PLAYERS, SPIRIT].includes(a.name))
  if (!players && !others.length) return ''
  return html`<section class="band band-cream" aria-label="Trophies">
  <div class="wrap stack">
    ${players && html`${bandHead('players', { over: 'Trophies', title: PLAYERS })}
    ${winners(players)}`}
    ${others.map(award => html`<h3 class="award-name">${award.name}</h3>
    ${winners(award)}`)}
  </div>
</section>`
}

// Given to one winner a year, so its latest stands by itself.
function spirit(awards) {
  const award = awards.get(SPIRIT)
  if (!award) return ''
  return award.rows.map((row, i) => html`<section class="band band-purple" aria-labelledby="spirit-${i}">
  <div class="wrap title-row title-row-middle">
    <div class="fixtures-words spirit-words">
      <p class="eyebrow">${SPIRIT}</p>
      <h2 class="rise" id="spirit-${i}">${row.category}</h2>
      <p class="soft">Presented at the Sports Awards Evening, alongside a Pride, Passion and Positivity Award in each year group. Junior and Senior Colours are presented in the end of term assembly.</p>
    </div>
    <dl class="spirit">${[...row.winners].sort(([a], [b]) => b - a).map(([year, winner]) => html`<div><dt>${year}</dt><dd>${winner}</dd></div>`)}</dl>
  </div>
</section>`)
}

// What a gift to the awards does, from the funds as they stand.
function support({ content }) {
  const evening = content.fund('sports-awards-evening')
  const ties = content.fund('colours-legacy-fund')
  const said = [evening && `${pounds(evening.amount)} funds the Sports Awards Evening`, ties && `${pounds(ties.amount)} funds a Colours tie`].filter(Boolean)
  if (!said.length) return ''
  const funds = whereFundsAre(content)
  return html`<section class="band band-gold band-slim" aria-labelledby="support">
  <div class="wrap title-row title-row-middle">
    <div class="fixtures-words">
      <h2 class="rise" id="support">Support the awards</h2>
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
  const { content } = view
  if (!content.sports.length) return ''
  const { line } = writer(view)
  return html`<section class="band band-cream" aria-labelledby="sports">
  <div class="wrap stack">
    ${bandHead('sports', { over: 'Recent success', title: 'Our sports' })}
    <ul class="cards-packed">${content.sports.map(s => html`
      <li><div class="card sport-card rise">
        <div class="sport-head">${sportDisc(s.name)}<h3 class="sport-name">${s.name}</h3>${s.teamCount > 0 && html`<p class="sport-teams">${s.teamCount} ${s.teamCount === 1 ? 'team' : 'teams'}</p>`}</div>
        <p class="small">${line(s.honours)}</p>
        ${s.teams.length > 0 && html`<ul class="pills" aria-label="${s.name} teams">${s.teams.map(t => html`<li class="pill pill-cream">${t}</li>`)}</ul>`}
      </div></li>`)}
    </ul>
  </div>
</section>`
}

export function renderAwards(view) {
  const { content } = view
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
      over: 'Honours and awards',
      title: 'Competing locally, regionally and nationally',
      words: html`<p class="soft hero-text">Recent success across our major sports, ${awards.size ? 'the teams that make it happen, and the students recognised at the Sports Awards Evening' : 'and the teams that make it happen'}.</p>`,
      beside: picture(view, 'awards', { cls: 'top-picture', sizes: '(min-width: 1000px) 560px, (min-width: 600px) 60vw, 100vw', now: true }),
      below: boxes.length > 0 && html`<ul class="boxes">${boxes.map(([figure, words]) => html`
      <li class="box"><span class="box-figure">${figure}</span> <span>${words}</span></li>`)}
    </ul>`,
    })}
${sports(view)}
${evening(awards)}
${trophies(awards)}
${spirit(awards)}
${support(view)}`,
  })
}
