// A stand-in for Behold, which reads an Instagram account and gives a list
// of its posts (server/instagram.js): no test or check ever asks the real
// one. The posts and all that they say are invented, and their pictures
// are drawn here (photos.js).

import { INSTAGRAM } from '../../server/site.js'
import { aPhoto } from './photos.js'

export const FEED = 'https://feeds.behold.so/AnInventedFeed00000'

// What Behold says of a post, as its documents have it.
//   id      its number, from which its addresses are made
export const aPost = ({ id = 1, caption = 'A fine afternoon on the AstroTurf.', when = '2026-12-12T15:04:05+0000', film = false, ...more } = {}) => ({
  id: String(17850000000000000 + id),
  timestamp: when,
  permalink: `https://www.instagram.com/${film ? 'reel' : 'p'}/Invented${id}/`,
  mediaType: film ? 'VIDEO' : 'IMAGE',
  ...(film && { isReel: true, thumbnailUrl: 'https://scontent.cdninstagram.com/v/a-still.jpg' }),
  mediaUrl: `https://scontent.cdninstagram.com/v/invented-${id}.jpg`,
  sizes: Object.fromEntries([['small', 400], ['medium', 700], ['large', 1000], ['full', 2000]].map(([size, width]) => [size, { width, height: width, mediaUrl: `https://behold.pictures/an-invented-account/post-${id}.jpg?class=${size}` }])),
  caption,
  prunedCaption: caption.replace(/\s*#\S+/g, ''),
  hashtags: [],
  mentions: [],
  likeCount: 40,
  commentsCount: 2,
  colorPalette: { dominant: '99,48,83' },
  visibility: 'visible',
  ...more,
})

// Six of them, as different from one another as they come.
export const SIX = [
  aPost({ id: 1, caption: 'What a morning for our U14 netballers, who won all four of their matches at the district tournament. Thank you to every parent who came to cheer them on in the rain! \u{1f3d0}\u{1f389} #teamwork #psa' }),
  aPost({ id: 2, caption: 'New tables, new season.', film: true, when: '2026-12-11T12:00:00+0000' }),
  aPost({ id: 3, caption: '', when: '2026-12-09T12:00:00+0000' }),
  aPost({ id: 4, caption: 'Player of the match: Ottoline Featherstonehaugh!', when: '2026-12-08T12:00:00+0000' }),
  aPost({ id: 5, caption: 'Saturday\u2019s fixtures <b>are up</b> & "ready"', when: '2026-12-04T12:00:00+0000' }),
  aPost({ id: 6, caption: 'Cross country in the mud.', altText: 'Runners coming over a hill in the mist.', when: '2026-12-02T12:00:00+0000' }),
]

// posts   what the list has in it
// works   whether it answers
// asked   every address it has been asked for
// says    answers with this instead, for one that goes wrong: the address
//         and how to answer
export function standInBehold(posts = SIX) {
  const box = { posts, works: true, asked: [], says: new Map(), list: () => ({ username: INSTAGRAM.name.slice(1), biography: 'Invented', followersCount: 12, posts: box.posts }) }
  box.ask = async (address, { signal, redirect, headers } = {}) => {
    box.asked.push(address)
    box.how = { signal, redirect, headers }
    if (!box.works) throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNREFUSED' } })
    if (box.says.has(address)) return box.says.get(address)()
    if (address === FEED) return Response.json(box.list())
    const [, n] = /^https:\/\/behold\.pictures\/an-invented-account\/post-(\d+)\.jpg/.exec(address) || []
    if (!n) return new Response('', { status: 404 })
    return new Response(await aPhoto({ width: 1000, height: n % 2 ? 1000 : 1250, sun: (n % 5) / 6 + 0.1, sky: ['#7a4f86', '#8a5570', '#5d4f80', '#6b4a7c'][n % 4] }), { headers: { 'content-type': 'image/jpeg' } })
  }
  return box
}
