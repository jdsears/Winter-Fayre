// The only people named in this folder's tests, in the form the awards
// use: a first name and an initial. Every one is invented. A test
// (tests/repository.test.js) refuses any other name written that way, so
// a real pupil's cannot be committed by mistake.
export const INVENTED = ['Ada Q.', 'Bertie Z.', 'Clementine X.', 'Dorian V.']

const [ADA, BERTIE, CLEMENTINE, DORIAN] = INVENTED

// Winners for four years, some of them with a gap: [award, category,
// detail, the winners in 2023, 2024, 2025 and 2026].
export const YEARS = [2023, 2024, 2025, 2026]
export const AWARDS = [
  ...[7, 8, 9, 10, 11, 12, 13].flatMap(group => [
    ['Sports Personality of the Year', `Year ${group}`, 'Girls', [ADA, CLEMENTINE, ADA, CLEMENTINE]],
    ['Sports Personality of the Year', `Year ${group}`, 'Boys', [BERTIE, DORIAN, BERTIE, DORIAN]],
  ]),
  ['Players of the Year', 'The Long-Invented Trophy', 'Outstanding player of games', [ADA, BERTIE, CLEMENTINE, DORIAN]],
  ['Players of the Year', 'The Newly Invented Cup', "Girls' player of the year", [null, null, ADA, CLEMENTINE]],
  ['Players of the Year', 'The Now and Then Cup', "Boys' player of the year", [BERTIE, DORIAN, null, BERTIE]],
  ['Team of the Year', "Girls' Team of the Year shield", '', ['U19 Netball', 'U14 Hockey', "Year 7 Girls' Football", 'U16 Cricket']],
  ['Community Spirit', 'An Invented Grounds Team Community Spirit Award', '', [null, null, CLEMENTINE, BERTIE]],
]

export const STORY = {
  slug: 'an-invented-story',
  title: 'An invented story, with a title that is as long as they come',
  label: 'Made up',
  summary: 'A summary of something that did not happen.',
  body: [
    'It didn\'t happen, and [the PSA](/about) said so. The [slab grid](/pave-the-pavilion) is another matter.',
    '## Where "nothing" was',
    'More is at https://example.org/a/very/long/address/that-runs-on-without-a-break/for-as-long-as-any-real-one-would, if it is there.',
  ].join('\n\n'),
}

// Businesses: those the College has approved, one it has not, and one
// that has been taken down. What is noted about each is for the admin.
export const NOTED = 'Told us over a cup of tea about a gift of three hundred umbrellas'
export const SUPPORTERS = [
  { name: "Quince & Daughters' Umbrellas", link: 'https://quince.example.org/', approved: true },
  { name: 'The Long-Established Invented Marmalade and Preserving Company of East Anglia', link: 'https://marmalade.example.org/', approved: true },
  { name: 'A Shop With No Website', approved: true },
  { name: 'Waiting to be Approved', link: 'https://waiting.example.org/' },
  { name: 'No Longer Listed', link: 'https://gone.example.org/', approved: true, published: false },
]

// Those who run the PSA, who are grown up and say how they are named.
export const COMMITTEE = [['Leocadia Quince', 'Chair'], ['Peregrine Quill-Penhaligon', 'Treasurer and trustee'], ['Ottoline Penhaligon', '']]

// Slabs of the terrace, by row and column: two that have been paid for,
// one of them with no name to show, and one with a name but not paid for.
export const SLABS = [[2, 4, 'The Quince family', true], [3, 7, '', true], [5, 1, 'Not Paid For Yet', false]]

// Something in every list, so that every part of every page is drawn:
// for the tests, and for the browser check. The names, the sums and the
// words are as long as real ones, so that whatever has to fit is seen to.
export async function fillWithInvented(db) {
  let position = 0
  for (const [award, category, detail, winners] of AWARDS) {
    for (const [i, winner] of winners.entries()) {
      if (winner) await db.rows('insert into awards (year, award, category, detail, winner, position) values ($1, $2, $3, $4, $5, $6)', [YEARS[i], award, category, detail, winner, ++position])
    }
  }
  for (const [speaker, name, words] of [
    ['1st Team captain', ADA, 'We won some and we lost some, and I would not have missed any of it.'],
    ['Parent', DORIAN, "Saturdays on the touchline are the best part of the week, whatever the weather. We have met half the College over a cup of tea, and our daughter has friends in every year because of it."],
    ['Old Wymondhamian', BERTIE, 'I still have the tie.'],
  ]) await db.rows('insert into quotes (speaker, name, words, published) values ($1, $2, $3, true)', [speaker, name, words])
  await db.rows("update projects set raised_pence = 40000, raised_on = '2027-01-12' where slug = 'cricket-covers'")
  await db.rows("update projects set raised_pence = 7000, raised_on = '2027-01-12' where slug = 'colours-legacy-fund'")
  await db.rows("insert into texts (key, value) values ('news-top.raised', '£1,200')")
  for (const [i, [name, role]] of COMMITTEE.entries()) await db.rows('insert into committee (name, role, position) values ($1, $2, $3)', [name, role, i])
  await db.rows("update slab_levels set price_pence = position * 250 where name <> 'Business slab'")
  for (const [i, s] of SUPPORTERS.entries()) await db.rows('insert into supporters (name, link, approved, published, private_note, position) values ($1, $2, $3, $4, $5, $6)', [s.name, s.link || '', Boolean(s.approved), s.published !== false, NOTED, i])
  for (const [row, column, name, paid] of SLABS) await db.rows('update slabs set shown_name = $3, paid = $4 where row_number = $1 and column_number = $2', [row, column, name, paid])
  await db.rows("insert into events (name, on_day, words, label, link, position) values ('An invented quiz night in aid of cricket', '2099-03-14', 'Teams of up to eight, with a supper that was made up too.', 'Tickets', 'https://tickets.example.org/quiz', 99)")
  await db.rows("insert into stories (slug, title, label, summary, body, published_at) values ($1, $2, $3, $4, $5, now())", [STORY.slug, STORY.title, STORY.label, STORY.summary, STORY.body])
}
