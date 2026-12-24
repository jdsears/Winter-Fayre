// The places on the pages where a photograph can stand, besides those
// beside an entry of a list (admin/lists.js). Until one has a photograph
// it shows the site's own drawing, or closes up as though it were not
// there, and the page must read well either way.
//
//   page    the page it is on, and at, the part of it
//   label   what the admin calls it
//   help    what would suit it
//   without what is there until then
//   shape   how it is cut (SHAPES)
//   film    whether a film may play there
//   own     the photograph of the site's own that is there until then, if
//           it has one (assets/photographs/): its file, what it shows,
//           and what is said under it

export const SHAPES = { wide: 4 / 3, square: 1, broad: 16 / 10 }

export const PLACES = {
  'home-sport': { page: 'home', at: 'not-an-extra', label: 'The home page, beside the words about sport at the College', help: 'A match day at its best. It can be a short film.', without: "The site's own picture is there until then.", shape: 'wide', film: true },
  'story-welcome': { page: 'story', at: 'welcome', label: "Our Sporting Story, beside the Director of Sport's welcome", help: 'The Director of Sport, somewhere on the College fields.', without: 'The welcome stands by itself until then.', shape: 'square' },
  'story-facilities': { page: 'story', at: 'facilities', label: 'Our Sporting Story, beside the facilities', help: 'The floodlit AstroTurf, or the pavilion.', without: 'The facilities are in two lists until then.', shape: 'broad' },
  'events-top': { page: 'events', at: null, label: 'Events, at the top', help: 'Sports Day, or a PSA event.', without: "The site's own picture is there until then.", shape: 'wide' },
  'pavilion-now': {
    page: 'pavilion', at: 'mark', label: 'Pave the Pavilion, beside the roll of honour', help: 'The pavilion as it stands, or the terrace as it is laid.', without: "The site's own photograph of the pavilion is there until then.", shape: 'wide',
    own: { file: 'pavilion-now', words: 'The cricket pavilion: timber walls under a slate roof, a round clock in the gable, white railings at either end, and a narrow strip of paving between it and the grass.', under: 'The pavilion today' },
  },
  'alumni-then': {
    page: 'alumni', at: 'ambassadors', label: 'Old Wymondhamians, beside the ambassadors', help: 'A College team from years past.', without: "The site's own photograph of the pavilion, when its walls were brick, is there until then.", shape: 'wide',
    own: { file: 'pavilion-then', words: 'The cricket pavilion from across the pitch, its walls in brick, with a great tree behind it and a set of blue stumps in front.', under: 'The pavilion when its walls were brick' },
  },
}
// The one place a film plays, as it reads in a sentence.
export const FILM_PLACE = 'on the home page, beside the words about sport at the College'
