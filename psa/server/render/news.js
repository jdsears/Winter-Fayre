// News and thank you: the figures as they stand, the stories, and thanks.
// Each story with words of its own has a page of its own.

import { html } from '../html.js'
import { writer } from '../words.js'
import { dayOf, fullDay } from '../days.js'
import { pounds, totalOf } from '../figures.js'
import { document, eyebrow, giveLink, titled } from './layout.js'
import { pageTop, instagramBand, slab, caseOf } from './parts.js'
import { picture, pictureFor } from './pictures.js'

function figures({ content }) {
  const total = totalOf(content.funded)
  return [
    total > 0 && ['Recently invested in sport', pounds(total)],
    content.funded.length > 0 && ['Projects funded', content.funded.length],
    content.raising.length > 0 && ['Funds you can give to', content.raising.length],
    content.text('news-top.raised') && ['Raised this term', content.text('news-top.raised')],
  ].filter(Boolean)
}

// Where a story leads. The story's name goes with it for anyone hearing
// the links one after another.
function lead(story, looks = 'more more-gold') {
  if (!story.path) return ''
  const named = html`<span class="unseen">: ${story.title}</span>`
  return html`<p>${story.path === '/give' ? giveLink(looks, html`Give to the appeal${named}`) : html`<a class="${looks}" href="${story.path}">Read more${named}</a>`}</p>`
}

function stories(view) {
  const { edit } = view
  const [first, ...rest] = view.content.stories
  if (!first) return edit?.none('news')
  return html`<section class="band band-cream" aria-label="Stories">${edit?.row(edit.add('news'), edit.all('news'))}
  <div class="wrap stack stack-close">
    <article class="rise">${slab(view, {
      shows: [pictureFor(first)].filter(Boolean),
      pencil: edit?.entry('news', first),
      words: html`
        ${first.label && html`<p class="badge">${first.label}</p>`}
        <h2 class="feature-name">${first.title}</h2>
        <p class="soft">${first.summary}</p>
        ${lead(first, 'btn btn-gold')}
      `,
    })}</article>
    ${rest.length > 0 && html`<ul class="cases cases-news">${rest.map(s => caseOf(view, {
      top: s.label && html`<p class="badge">${s.label}</p>`,
      shows: pictureFor(s),
      sizes: '(min-width: 1000px) 560px, (min-width: 760px) 50vw, 100vw',
      name: s.title,
      words: s.summary,
      foot: lead(s),
      pencil: edit?.entry('news', s),
    }))}
    </ul>`}
  </div>
</section>`
}

export function renderNews(view) {
  const { content, edit } = view
  const [top, thanks] = ['news-top', 'news-thanks'].map(content.part)
  const boxes = figures(view)
  const business = content.to('business')
  return document({
    view,
    title: titled('News and thank you'),
    description: 'What support for sport at Wymondham College is doing: a story each term, running totals, and thanks to every supporter.',
    body: html`${pageTop({
      over: top('over'),
      title: top('title'),
      words: writer(view).paragraphs(top('words'), 'soft hero-text'),
      pencils: edit?.row(edit.words('news-top')),
      below: boxes.length > 0 && html`<dl class="totals">${boxes.map(([words, figure]) => html`<div class="total-panel"><dt>${words}</dt><dd>${figure}</dd></div>`)}</dl>`,
    })}
${stories(view)}
<section class="band band-white" aria-labelledby="with-thanks">${edit?.row(edit.words('news-thanks'))}
  <div class="wrap">
    <div class="column">
      ${thanks('over') && html`<p class="eyebrow">${thanks('over')}</p>`}
      <h2 class="rise" id="with-thanks">${thanks('title')}</h2>
      <p class="muted">${thanks('words')}${business ? ' Business supporters are thanked by name, with a link to their website.' : ''}</p>
      ${business && html`<p><a class="more" href="${business}">Business supporters</a></p>`}
    </div>
  </div>
</section>
${instagramBand(view, 'players', 'news-instagram')}`,
  })
}

// A story on a page of its own.
export function renderNewsStory(view, story) {
  const { edit } = view
  const { prose } = writer(view)
  return document({
    view,
    title: titled(story.title),
    description: story.summary,
    body: html`<section class="band band-purple${story.photo && ' band-over'}">
  <div class="wrap page-top">
    <div class="page-words">
      ${eyebrow(story.label || 'News and thank you')}
      <h1 class="story-heading">${story.title}</h1>
      <p class="soft"><time datetime="${dayOf(story.at)}">${fullDay(dayOf(story.at))}</time></p>
    </div>
  </div>
</section>
<section class="band band-white" aria-label="The story">${edit?.row(edit.story(story), edit.photoOf('news', story))}
  <div class="wrap">
    ${picture(view, story.photo, { cls: 'story-photo', sizes: '(min-width: 1000px) 960px, 100vw', now: true })}
    <div class="prose">
      ${story.summary && html`<p class="prose-first">${story.summary}</p>`}
      ${prose(story.body)}
    </div>
    <p class="back"><a class="more" href="${view.content.to('news')}">All news and thanks</a></p>
  </div>
</section>`,
  })
}
