// The entries the site starts with, from John's brief of 23 December
// 2026 and the agreed design. They are put in the database once
// (server/seed.js), and from then on they are the admin's to change.
//
// The alumni are adults, listed by the College in full. No one who has
// won an award is here: John loads those himself. Nor is any sum of
// money in a story's words, where it could fall out of step with the
// project it belongs to.

const thousands = (n) => n * 100 * 1000
const lines = (...all) => all.join('\n')

export const PROJECTS = [
  {
    slug: 'football-goals', status: 'funded', name: 'Football goals', amount: thousands(10),
    summary: 'Just bought: portable goals for training, small-sided games and matchdays.',
    details: "Full-sized box goals and a pair of wheeled 9-a-side box goals: for 1st XI matchdays, the growing girls' football programme and the community partnership with Morley Youth Football Club.",
  },
  {
    slug: 'table-tennis-tables', status: 'funded', name: 'New table tennis tables', amount: thousands(8),
    summary: 'Improved training and competition provision.',
    details: 'Improved training and competition provision, used in lessons, clubs and by boarders on evenings and weekends.',
  },
  {
    slug: 'rugby-post-protectors', status: 'funded', name: 'Rugby post protectors', amount: thousands(6),
    summary: 'Safer, better presented pitches for fixtures.',
    details: 'Safer, better presented pitches for fixtures, carrying the College and PSA crests for every visiting team to see.',
  },
  {
    slug: 'cricket-irrigation', status: 'funded', name: 'Cricket irrigation', amount: thousands(5),
    summary: 'Better quality cricket surfaces and preparation.',
    details: 'Better quality cricket surfaces and preparation through the summer term.',
  },
  {
    slug: 'cricket-covers', status: 'raising', name: 'Cricket covers', amount: 250000,
    summary: 'The PSA half of a second set of mobile wicket covers, so two wickets can be covered on a Saturday.',
    details: lines(
      'A second set of mobile wicket covers, three covers with printed logos, so the College can cover two wickets on a Saturday block rather than one.',
      "The PSA is funding half. The other half comes from the College's Cricket Development Fund and academies. Three quotes have been obtained.",
    ),
    facts: [
      { figure: '150+', words: 'boys and girls represented the College at cricket last summer' },
      { figure: '80+', words: 'matches played' },
      { figure: 'Up to 10', words: 'teams' },
      { figure: '5', words: 'matches saved by the existing covers last summer' },
    ],
  },
  {
    slug: 'sports-awards-evening', status: 'raising', name: 'Sports Awards Evening', amount: 50000, button: 'Give to the awards',
    summary: 'Trophies and the evening that celebrates Players of the Year, Team of the Year and Community Spirit.',
  },
  {
    slug: 'sports-day', status: 'raising', name: 'Sports Day', amount: 50000,
    summary: 'Helping the highlight of the summer run brilliantly for every House.',
  },
  {
    slug: 'colours-legacy-fund', status: 'raising', name: 'Colours Legacy Fund', amount: 700, unit: 'a tie', button: 'Fund a tie',
    summary: 'Every £7 funds a Junior or Senior Colours tie, worn with pride long after the final whistle.',
  },
  {
    slug: 'netball-scoreboard', status: 'wish', place: 'Sports hall', name: 'Electronic netball scoreboard', amount: 164900,
    summary: 'Wall-mounted, home and away scores with quarter display, with a Wymondham College header in College colours.',
  },
  {
    slug: 'rugby-scoreboard', status: 'wish', place: '1st XV rugby', name: 'Flip scoreboard', amount: 55000,
    summary: 'Manual home and away flip board on portable ground-spike posts, with the College name and crest.',
  },
  {
    slug: 'football-scoreboard', status: 'wish', place: '1st XI football', name: 'Flip scoreboard', amount: 55000,
    summary: 'Manual home and away flip board on portable ground-spike posts, with the College name and crest.',
  },
  {
    slug: 'dugouts', status: 'wish', place: '1st XI football', name: 'Two wheelable dugouts', amount: 200000,
    summary: 'Heavy-duty eight-seat team shelters with puncture-proof wheels, one for home and one for the visitors.',
  },
]

export const SPORTS = [
  {
    name: 'Rugby', teamCount: 12,
    honours: 'U15 National Bowl Finalists 2025. At Rosslyn Park our teams won 12 of 15 games. U16 and U18 Boys County Cup Winners 2025, and U15 Boys State School County Cup Winners. Teams compete on the Saturday fixture circuit in the East of England and attend Rosslyn Park every year.',
    teams: lines('1st XV', '2nd XV', 'U16 A and B', 'U15 A and B', 'U14 A and B', 'U13 A and B', 'U12 A and B'),
    alumniWords: 'Rugby has a long and proud history at the College, with alumni representing England at senior and age-group level, and playing professionally in England, Australia and Italy.',
    alumni: [
      ['Barrie Corless', 'England senior international, 10 caps'],
      ['Bob Rowell', 'England senior international, 2 caps. 355 appearances for Leicester Tigers'],
      ['George Worth', 'England U20 international, Leicester Tigers and Melbourne Rebels'],
      ['Will Evans', 'England U20 World Cup winner, Leicester Tigers and Harlequins'],
      ['Scott Lyle', 'Scotland Club XV representative, professional in Italy and multiple domestic title winner'],
    ],
  },
  {
    name: 'Football', teamCount: 19,
    honours: "Football Academy. Boys' 1st XI reached the last 16 of the National Cup this year. Norfolk league winners at U16 and U15 boys and U13 girls in 2025/26. U15 girls quarter-finalists in Sisters n Sport 2025. U15, U16 and 1st XI boys and girls were all County Cup finalists in 2025. A tour to Porto is planned.",
    teams: lines('Boys: 1st XI, 2nd XI, U16 A and B, U15 A and B, U14 A and B, U13 A and B, U12 A and B', 'Girls: 1st XI, 2nd XI, U16, U15, U14, U13, U12'),
    alumniWords: 'Alumni progressing through professional academies into senior professional football and international age-group football.',
    alumni: [['Glenn Middleton', 'Scotland U21 international, Rangers, Dundee United and Rochdale']],
  },
  {
    name: 'Cricket', teamCount: 13,
    honours: 'Cricket Academy. One of the Top 25 cricketing state schools in the country for the past four years. State School County Cup winners at boys U12, U13, U15 and U16. In the new Knight-Stokes National Cups the boys reached the last 16 and the girls the last 32. Over 15 students are in the County Programme, and the 1st XIs play the MCC and the Old Boys and Old Girls XI. A tour to Sri Lanka is planned.',
    teams: lines('Boys: 1st XI, 2nd XI, U16, U15, U14, U13, U12', 'Girls: 1st XI, U16, U15, U14, U13, U12'),
    alumniWords: 'County players, academy players and England pathway selections, alongside strong school and club careers.',
    alumni: [
      ['Matthew Taylor', 'England Development Programme, Northamptonshire Academy and Norfolk CCC'],
      ['Emma Thompson', "Norfolk youth representative, Sunrisers Emerging Players Programme and Durham Women's Cricket Academy"],
      ['Justin Edrich', 'Suffolk county cricketer and former Wymondham College cricket captain'],
    ],
  },
  {
    name: 'Netball', teamCount: 11,
    honours: 'Netball Academy. Each team regularly wins its area league. U14, U16 and 1st VII reach the county finals each year and can qualify for regionals, and teams compete on a competitive Saturday circuit.',
    teams: lines('1st VII', '2nd VII', 'U16 A', 'U15 A and B', 'U14 A and B', 'U13 A and B', 'U12 A and B'),
    alumniWords: 'One of our largest participation sports, with teams in every year group and a growing performance pathway.',
    alumni: [['Tara Tillie', 'Northern Ireland Netball Youth International']],
  },
  {
    name: 'Hockey', teamCount: 7,
    honours: 'A busy fixture list against state and private schools, and hugely popular in the senior school.',
    teams: lines('1st XI', '2nd XI', 'U16', 'U15', 'U14', 'U13 A', 'U12 A'),
  },
  {
    name: 'Athletics', teamCount: 4,
    honours: 'Regularly one of the strongest schools in the county, qualifying at each age group for the regional finals of the Track and Field Cup.',
    teams: lines('Junior boys', 'Junior girls', 'Intermediate boys', 'Intermediate girls'),
    alumniWords: 'International cross-country runners and elite marathon talent, from school competitions through to Great Britain representation.',
    alumni: [
      ['Anya Culling', 'Elite marathon runner, third British woman at the London Marathon, 2:34 PB'],
      ['Michael Clark', 'Great Britain U20 cross-country international and European team silver medallist'],
    ],
  },
  {
    name: 'Tennis', teamCount: 4,
    honours: 'Tennis Academy. Teams play a wide range of private and state schools in the Norfolk league.',
    teams: lines('U15 boys', 'U15 girls', 'U13 boys', 'U13 girls'),
  },
]

export const EVENTS = [
  { name: 'Fixture refreshments', happens: 'Most Saturdays', words: 'Teas, coffees and cakes for families and visiting teams.', label: 'Volunteers welcome' },
  // Its date depends on the committee, so an owner publishes it when it is settled.
  { name: 'Pave the Pavilion launch', happens: 'Spring term', words: 'The first slabs turn gold.', label: 'Campaign', leadsTo: 'pavilion', published: false },
  { name: 'Sports Day', happens: '19 June', words: 'The highlight of the summer and the final points towards the House Cup, with PSA refreshments.', label: 'Volunteers welcome' },
  { name: 'Sports Awards Evening', happens: 'Each year', words: 'Players of the Year, Team of the Year and the Community Spirit Award.', label: 'Celebration' },
  { name: 'Old Wymondhamians sport reunion', happens: 'Summer term', words: 'An annual gathering for alumni and former parents around a College fixture.', label: 'Alumni', leadsTo: 'alumni' },
  { name: 'PSA community events', happens: 'Through the year', words: 'The events families already love, now with a welcome desk for new members and givers.', label: 'Tickets' },
]

// The newest first.
export const STORIES = [
  {
    slug: 'sports-fund-appeal', label: 'Termly update', title: 'Sports fund appeal: helping fund the next chapter', leadsTo: 'give',
    summary: 'New football box goals have just been bought, joining rugby post protectors, table tennis tables and cricket irrigation already funded. The PSA is now raising for cricket covers.',
  },
  { slug: 'new-table-tennis-tables', label: 'Thank you', title: 'New table tennis tables', leadsTo: 'support', summary: 'PSA funding has transformed training and competition provision.' },
  { slug: 'safer-rugby-pitches', label: 'Thank you', title: 'Safer rugby pitches', leadsTo: 'support', summary: 'Post protectors for safer, better presented fixtures.' },
  { slug: 'pave-the-pavilion', label: 'First named campaign', title: 'Pave the Pavilion', leadsTo: 'pavilion', summary: 'Slabs outside the cricket pavilion, each one turned gold as it is bought. You can register your interest now.' },
]

// The kinds of slab on the pavilion's terrace, and how whoever buys one is
// thanked. The amounts beside them in the design were only suggestions,
// so there are none here.
export const LEVELS = [
  ['Supporter slab', 'Name on the website roll of honour'],
  ['Family slab', 'Family name on website and plaque'],
  ['Gold slab', 'Prominent plaque recognition'],
  ['Team or House slab', 'Team or House name on plaque'],
  ['Business slab', 'Business name and sponsor recognition'],
]
