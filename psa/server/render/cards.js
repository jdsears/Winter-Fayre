// The card a link to a page brings with it where it is shared, in a
// message or a post: the page's name over one of the site's own pictures
// (pictures.js). Each is a file in assets/cards, drawn from this list by
// tools/cards.mjs, which is run again when a page's name changes here.
//
//   words   what is written on it, a line at a time, the last in gold leaf.
//           It is the page's own name (server/pages.js) on all but the
//           home page
//   high    whether they are up in the sky, clear of what is below
//   view    a view of the College fields in the evening, right across it
//   shows   or one of the things on their bases, beside the words
//   of      what the picture is of, for someone who is listening
//
// Nothing that can change without a new card is on one: no figure, and
// nothing an editor types. A photograph is never on one either, since the
// places a link is posted keep a copy, which nobody here can take back. A
// page that is not in the list has the home page's.

import { SITE } from '../site.js'

const EVENING = 'the College fields as the sun goes down'
export const CARDS = {
  home: { words: ['Supporting', 'sport', 'together'], view: 'fields', of: EVENING },
  story: { words: ['Our', 'Sporting Story'], view: 'rugby', of: 'rugby posts at sunset, with a ball on its tee' },
  awards: { words: ['Honours', 'and awards'], shows: 'awards', of: 'three gold cups' },
  support: { words: ['PSA support', 'for sport'], shows: 'goals', of: 'a football goal' },
  projects: { words: ['Future', 'projects'], shows: 'covers', of: 'covers over a cricket wicket' },
  pavilion: { words: ['Pave the', 'Pavilion'], view: 'terrace', of: 'the cricket pavilion in the evening, with a terrace in front of it' },
  member: { words: ['Become', 'a member'], shows: 'sports', of: 'the balls, bat and stick of the College\'s sports' },
  monthly: { words: ['Give', 'monthly'], view: 'fields', of: EVENING },
  events: { words: ['Events and', 'volunteering'], shows: 'refreshments', of: 'tea and cakes under bunting' },
  business: { words: ['Business', 'supporters'], shows: 'netball-board', of: 'a scoreboard in a sports hall' },
  double: { words: ['Double your', 'sponsorship'], view: 'fields', of: EVENING },
  alumni: { words: ['Old', 'Wymondhamians'], high: true, view: 'pavilion', of: 'the cricket pavilion in the last of the light' },
  news: { words: ['News and', 'thank you'], shows: 'tables', of: 'table tennis tables' },
  about: { words: ['About', 'the PSA'], view: 'fields', of: EVENING },
}
export const CARD_SIZE = { width: 1200, height: 630 }
// And a small copy of each, for the admin's picture of the page.
export const SMALL_CARD = { width: 480, height: 252 }

export const wordsOn = (card) => card.words.join(' ')
export const cardFor = (key) => (Object.hasOwn(CARDS, key) ? key : 'home')
export const told = (key) => `${SITE.name}: ${wordsOn(CARDS[cardFor(key)])}. An illustration of ${CARDS[cardFor(key)].of}.`
