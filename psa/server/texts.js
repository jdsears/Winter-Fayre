// The words on the pages that an owner may change, and those each starts
// with. They are in parts, a part to a place on a page, and a part is
// changed all together, on one screen of the admin.
//
// A page asks for a part by its name, and for one of its texts by that
// one's own: content.part('home-top')('title'). What an owner has written
// is in the texts table and is used in place of these. A name that is not
// here is a mistake in the code and says so.
//
// What is not here cannot be changed in the admin, and is so on purpose:
// the privacy page, how Gift Aid and tax work, the charity's name and
// number, that funds raised remain PSA funds, what a form asks and what is
// done with it, every sentence that is worked out from the lists, and the
// labels of things: the pages, the buttons, the links and the columns.
//
// A part:
//   label    what the admin calls it
//   page     the page it is on, and at, the place on it
//   about    anything worth knowing before it is changed
//   pencil   what the pencil beside it says, where that is not Words
//   agreed   for words that are someone's own: why they are changed only
//            with that person's agreement, and what is ticked to say so
//   texts    what is in it
// A text:
//   label    what the admin calls it, and help, a sentence more
//   kind     line, or paragraphs: one to a line, with links (words.js), or
//            lines, one thing to each, or rows, several boxes to each
//            (columns), and no more of them than most
//   words    what it starts with. Where that is empty nothing is shown
//            until there is something to say
//   may      that it may be left empty, though it starts with something
//   page     the page it is on, where that is not the one its part is on

import { SITE } from './site.js'

const over = (words) => ({ label: 'The small line over the heading', kind: 'line', most: 60, may: true, words })
const title = (words, more = {}) => ({ label: 'Heading', kind: 'line', most: 90, words, ...more })
const said = (words, more = {}) => ({ label: 'Words', kind: 'paragraphs', may: true, words, ...more })
// What a form says when it has been sent.
const thanks = (words) => ({ label: 'What someone is told once it has gone', kind: 'line', most: 240, help: 'It comes after Thank you.', words })
const NAME = { id: 'name', label: 'Heading', most: 80 }
const WORDS = { id: 'words', label: 'Words', kind: 'words', most: 400 }

export const PARTS = {
  // ---- Home
  'home-top': {
    label: 'At the top',
    page: 'home',
    texts: {
      over: over('Sports fund appeal'),
      title: title('Celebrating PSA support for sport'),
      first: { label: 'The line in gold under it', kind: 'line', words: 'Building on generous PSA support to grow sports funding together.' },
      words: said('This is the permanent home for that story, and an invitation to parents, staff, Old Wymondhamians and local businesses to help write the next chapter.', { help: 'These come after a sentence that says how much the PSA has invested, which is worked out from the projects.' }),
    },
  },
  'home-funded': {
    label: 'What has been funded',
    page: 'home',
    at: 'funded',
    texts: {
      title: title('Already funded by the PSA'),
      words: said('Invested directly in equipment and facilities that players use every week, across sports, for boys and girls, boarding and day.'),
    },
  },
  'home-raising': {
    label: 'What is being raised for',
    page: 'home',
    at: 'raising',
    texts: {
      title: title('Now raising for the next chapter', { help: 'While nothing is being raised for, this says The next chapter.' }),
      pavilion: { label: 'Pave the Pavilion, in a sentence or two', kind: 'line', most: 240, words: 'Buy a slab outside the cricket pavilion and leave your mark. You can register your interest now.' },
    },
  },
  'home-sport': {
    label: 'About sport at the College',
    page: 'home',
    at: 'not-an-extra',
    texts: {
      over: over('Our sporting story'),
      title: title('Sport is not an extra here'),
      words: said("As a state boarding school, sport at Wymondham College is central to every student's life, boarding and day: lessons, fixtures, house identity, friendships, wellbeing and belonging. For boarders it carries on into evenings and weekends."),
      saying: { label: 'The line that closes it', kind: 'line', words: 'Play. Belong. Leave a legacy.' },
    },
  },
  'home-ways': {
    label: 'Ways to help',
    page: 'home',
    at: 'ways',
    about: 'Each is shown only while its page is.',
    texts: {
      member: { label: 'Become a member', kind: 'line', most: 300, words: 'Every parent and member of staff is already a member of the PSA. An annual supporter subscription adds regular, reliable funding for sport.' },
      monthly: { label: 'Give monthly', kind: 'line', most: 300, words: 'Choose £5, £10, £25 or £50 a month. With Gift Aid, every £10 becomes £12.50 for sport.' },
      business: { label: 'Business supporters', kind: 'line', most: 300, words: 'Local businesses can give to College sport and be listed on this site with a link to their website.' },
    },
  },
  'home-double': {
    label: 'Double your support',
    page: 'home',
    at: 'double',
    texts: {
      title: title('Double your support'),
      words: said('Gift Aid, employer matching and sponsor matching can make the same gift worth far more, at no extra cost to you.'),
    },
  },
  'home-instagram': {
    label: 'Instagram',
    page: 'home',
    at: 'fixtures',
    texts: {
      title: title('Follow every fixture'),
      words: { label: 'Words', kind: 'line', most: 240, words: 'Results, team news and matchday photographs from the PE Department.' },
    },
  },

  // ---- Our Sporting Story
  'story-top': {
    label: 'At the top',
    page: 'story',
    about: 'The sentence under the heading is worked out from the key figures.',
    texts: {
      over: over('Our sporting story'),
      title: title('Play. Belong.', { help: 'In white.' }),
      gold: { label: 'The end of the heading', kind: 'line', most: 60, help: 'In gold.', words: 'Leave a legacy.' },
    },
  },
  // The Director of Sport's own, word for word. It changes only when the
  // Director of Sport changes it.
  welcome: {
    label: "The Director of Sport's welcome",
    pencil: 'The welcome',
    page: 'story',
    at: 'welcome',
    agreed: { why: "These are the Director of Sport's own words, and are used as they were given.", tick: 'The Director of Sport has agreed to this change' },
    texts: {
      title: title('Welcome to sport at Wymondham College'),
      words: {
        label: 'The welcome, down to the links',
        kind: 'paragraphs',
        words: [
          'Sport is central to life at Wymondham College. It matters just as much to our day pupils as it does to our boarders, and on a matchday you can feel that across the whole site. Teams are warming up, students are supporting each other, parents are on the touchline and everyone is taking pride in representing something bigger than themselves.',
          'As a state boarding school we have a responsibility to make that experience available to every student. Our aim is to inspire a lifelong passion and interest in physical activity and sport, and that sits at the heart of our PE DEAL. We want students to Develop a love of physical education and sport. As a school community we aim to Engage in a wide variety of sports. We want all our students to lead healthy and Active lifestyles. We also want them to leave a proud Legacy and to support the College to improve in all areas.',
          'Those four words shape how we coach and how we expect our students to behave. Responsibility, resilience, respect and gratitude matter. So do compassion, confidence, honesty and willingness. Alongside them we talk about pride, passion and positivity. Pride in the shirt and in your House. Passion to challenge yourself. Positivity when you support a teammate, accept a decision or respond to a setback.',
          'We see the value of those habits far beyond the fixture. Sport teaches discipline and organisation because students have to balance training, matches, prep and rest. It teaches resilience when selection does not go your way or when a game turns against you. It also teaches students to perform under pressure. Those are the same qualities that help in the classroom and in exams. Just as importantly, being part of a team gives students belonging. Friendships form across year groups and Houses, and that sense of identity supports wellbeing throughout their time here.',
          'We are fortunate to have a site of 83 acres and facilities that allow sport to happen every day. We have extensive grass pitches, a floodlit AstroTurf, tennis and netball courts, cricket nets and our pavilion. Indoors we have a swimming pool, sports hall, gym, weights room and squash court. That breadth allows us to field 70 competitive teams and to run academies in football, cricket, netball and tennis.',
          'The standard is high and we make no apology for wanting to compete locally, regionally and nationally. Our teams play on a strong Saturday circuit. At the same time, House sport, swimming, cross country, Sports Day and Wymondham Life clubs mean there is a place for every student, whatever their starting point.',
          'None of this happens by accident. Staff give huge amounts of time, students commit to training and fixtures, and families support us in all weathers. The PSA, parents, Old Wymondhamians and community partners also help us provide equipment and experiences that departmental budgets alone cannot stretch to. Their support turns a good programme into an exceptional one.',
        ].join('\n'),
      },
      end: {
        label: 'The end of it, after the links',
        kind: 'paragraphs',
        words: 'We want our students to leave with memories of fixtures played and friendships made. We also want them to feel they contributed to something that will outlast them. That is what legacy means here. If you are a parent, an Old Wymondhamian or a partner, I invite you to play your part too. Come and watch, support a project, or help us improve the facilities the next generation will use. Every generation leaves its mark on College sport. Thank you for helping us build the next chapter.',
      },
      saying: { label: 'The line that closes it', kind: 'line', words: 'Play. Belong. Leave a legacy.' },
      name: { label: 'Who it is from', kind: 'line', words: 'Aaron Marks' },
      role: { label: 'Their role', kind: 'line', words: 'Director of Sport' },
    },
  },
  'story-funds': {
    label: 'Funds to give to',
    page: 'story',
    at: 'funds',
    texts: {
      over: over('Play your part'),
      title: title('Funds you can give to today'),
    },
  },
  'story-deal': {
    label: 'The PE DEAL and the values',
    page: 'story',
    at: 'deal',
    texts: {
      over: over('Our values'),
      title: title('The PE DEAL'),
      words: said('To inspire a lifelong passion and interest in physical activity and sport.'),
      deal: {
        label: 'What it stands for',
        help: 'The first letter of each is shown large.',
        kind: 'rows',
        columns: [NAME, WORDS],
        most: 4,
        words: [
          ['Develop', 'We want students to develop a love of physical education and sport.'],
          ['Engage', 'As a school community we aim to engage in a wide variety of sports.'],
          ['Active', 'We want all our students to lead healthy and active lifestyles.'],
          ['Legacy', 'We want students to leave a proud legacy and actively support the College to improve in all areas.'],
        ],
      },
      values: { label: 'The values', kind: 'lines', most: 400, words: ['Responsibility', 'Resilience', 'Respect', 'Gratitude', 'Compassion', 'Confidence', 'Honesty', 'Willingness'] },
      shirt: { label: 'The values in gold', kind: 'lines', most: 200, words: ['Pride', 'Passion', 'Positivity'] },
    },
  },
  sport: {
    label: 'The key figures',
    pencil: 'Key figures',
    page: 'story',
    at: 'terms',
    about: 'They are on several pages, and wherever the site says how many teams or acres there are.',
    texts: {
      teams: { label: 'How many competitive teams', kind: 'line', most: 12, words: '70' },
      acres: { label: 'How many acres', kind: 'line', most: 12, words: '83' },
      academies: { label: 'The academies, with commas between', kind: 'line', words: 'football, cricket, netball, tennis' },
      standing: { label: 'The last of the four figures', kind: 'line', most: 12, words: 'Top 25' },
      about: { label: 'What that figure is', kind: 'line', words: 'Cricketing state school, four years running' },
    },
  },
  'story-terms': {
    label: 'Major sports by term',
    page: 'story',
    at: 'terms',
    texts: {
      over: over('A year of sport'),
      title: title('Major sports by term'),
      terms: {
        label: 'The terms',
        kind: 'rows',
        columns: [{ id: 'term', label: 'Term', most: 40 }, { id: 'boys', label: 'Boys', most: 120 }, { id: 'girls', label: 'Girls', most: 120 }],
        most: 3,
        words: [
          ['Autumn term', 'Rugby, football', 'Football, hockey, netball'],
          ['Spring term', 'Football, rugby 7s', 'Netball, football'],
          ['Summer term', 'Cricket, athletics, tennis', 'Cricket, athletics, tennis'],
        ],
      },
    },
  },
  'story-facilities': {
    label: 'The facilities',
    page: 'story',
    at: 'facilities',
    about: 'Its heading is worked out from the key figures.',
    texts: {
      over: over('Facilities'),
      outdoors: { label: 'Outdoors', kind: 'lines', most: 600, words: ['Extensive grass pitches', 'Floodlit AstroTurf', 'Tennis and netball courts', 'Extensive athletics facilities', 'Cricket nets', 'The pavilion'] },
      indoors: { label: 'Indoors', kind: 'lines', most: 600, words: ['Swimming pool', 'Sports hall', 'Indoor cricket nets', 'Table tennis studio', 'Gym', 'Weights room', 'Squash court'] },
    },
  },
  'story-houses': {
    label: 'House sport and recognition',
    page: 'story',
    at: 'houses',
    texts: {
      over: over('House sport'),
      title: title('Racing for the House Cup'),
      words: said('Each term students represent their Houses competing for the coveted House trophies. All major sports are competed for, along with swimming and cross country, and of course Sports Day. Every result counts towards the House Cup, awarded in the end of term assembly.'),
      day: { label: 'Beside the date of Sports Day', kind: 'line', most: 90, help: 'It is shown while an event called Sports Day is among the events.', words: 'Sports Day, the highlight of the summer' },
      'other-over': { ...over('Recognition'), label: 'The small line over the other heading' },
      'other-title': title('Sports Awards Evening and Colours', { label: 'The other heading' }),
      'other-words': said('At the Sports Awards Evening we name a Player of the Year in each major sport, a Pride, Passion and Positivity Award in each year group, a Community Spirit Award and Team of the Year. Junior and Senior Colours are presented in the end of term assembly.', { label: 'And its words' }),
    },
  },
  'story-voices': {
    label: 'What players and alumni say',
    page: 'story',
    at: 'voices',
    texts: {
      over: over('Players and alumni'),
      title: title('Past, present and future'),
      words: said('Shared with permission, and students are shown by first name and initial only.'),
      link: { label: 'The link at the foot', kind: 'line', most: 120, help: 'It leads to the sporting alumni, and is shown while the page for Old Wymondhamians is.', words: 'Our sporting alumni, from England internationals to elite athletes' },
    },
  },
  'story-join': {
    label: 'Join the story',
    page: 'story',
    at: 'join',
    texts: {
      title: title('Join the story'),
      words: said('Come and watch, support a project, or help improve the facilities the next generation will use.'),
    },
  },

  // ---- Honours and awards
  'awards-top': {
    label: 'At the top',
    page: 'awards',
    about: 'The sentence under the heading says what is on the page, and changes with it.',
    texts: {
      over: over('Honours and awards'),
      title: title('Competing locally, regionally and nationally'),
    },
  },
  'awards-sports': {
    label: 'Our sports',
    page: 'awards',
    at: 'sports',
    texts: {
      over: over('Recent success'),
      title: title('Our sports'),
    },
  },
  'awards-evening': {
    label: 'The Sports Awards Evening',
    page: 'awards',
    at: 'personality',
    about: 'Each heading is the name of the award, as it is among the winners.',
    texts: {
      over: over('Sports Awards Evening'),
      words: said('Awarded in each year group. Winners are shown by first name and initial.'),
      trophies: { label: 'The small line over the trophies', kind: 'line', most: 60, words: 'Trophies' },
      spirit: said('Presented at the Sports Awards Evening, alongside a Pride, Passion and Positivity Award in each year group. Junior and Senior Colours are presented in the end of term assembly.', { label: 'About the Community Spirit award' }),
      support: { label: 'The heading over what a gift does', kind: 'line', most: 90, words: 'Support the awards' },
    },
  },

  // ---- PSA support for sport
  'support-top': {
    label: 'At the top',
    page: 'support',
    texts: {
      over: over('PSA support for sport'),
      title: title('Generosity you can see on every pitch'),
      words: said('Parents, carers, staff and volunteers bring the community together through events and the PSA shop, and the money raised goes straight into equipment and opportunities for players.'),
    },
  },
  'support-how': {
    label: 'How it works',
    page: 'support',
    at: 'how',
    about: 'That everything raised for sport remains PSA funds is always said here.',
    texts: {
      over: over('How it works'),
      title: title('No separate pot'),
      steps: {
        label: 'How it works, step by step',
        kind: 'rows',
        columns: [NAME, WORDS],
        most: 6,
        words: [
          ['Raised by the community', 'Events, the PSA shop, membership, giving and sponsorship.'],
          ['Held by the PSA', 'A registered charity, with trustees overseeing every pound.'],
          ['Agreed with the College', 'Projects chosen with the PE Department and estates team.'],
        ],
      },
      reported: { label: 'Reported back', kind: 'line', most: 240, help: 'The last step. It is shown while the News page is.', words: 'Termly impact updates and thanks on the News page.' },
    },
  },
  'support-thanks': {
    label: 'Thank you',
    page: 'support',
    at: 'thanks',
    texts: {
      title: title('Thank you to every PSA supporter'),
      words: { label: 'Words', kind: 'line', most: 400, help: 'What is being raised for next is added at the end.', words: 'Every raffle ticket, shop purchase, cake and hour volunteered made these projects happen.' },
    },
  },

  // ---- Future projects
  'projects-top': {
    label: 'At the top',
    page: 'projects',
    about: 'The line under the heading is worked out from the projects.',
    texts: {
      over: over('Future projects'),
      title: title('Help us fund the next chapter of school sport'),
    },
  },
  'projects-pavilion': {
    label: 'Pave the Pavilion',
    page: 'projects',
    at: 'pavilion',
    about: 'It is shown only while the page for it is.',
    texts: {
      over: over('Our first named campaign'),
      first: { label: 'The line under its name', kind: 'line', words: 'Buy a slab. Leave your mark.' },
      words: said('Paving outside the cricket pavilion, divided into slabs that families, players, Houses, teams, Old Wymondhamians and businesses can sponsor. Every slab bought turns gold online, and the PSA plans a plaque at the pavilion.'),
    },
  },
  wish: {
    label: 'The wish list',
    pencil: 'Words of the wish list',
    page: 'projects',
    at: 'wish',
    texts: {
      over: over('The wish list'),
      name: { label: 'Its name', kind: 'line', most: 90, words: 'Flagship matchday facilities' },
      words: said("For indoor netball, 1st XV rugby and 1st XI football. The College's cricket scoreboards are already in good shape.", { label: 'What is said over it' }),
      prices: said('Prices are indicative and exclude VAT, delivery, installation and artwork. Three formal quotes will be obtained before any PSA bid is submitted.', { label: 'What is said of its prices' }),
      summary: { label: 'The wish list in a sentence', kind: 'line', most: 240, page: 'home', help: 'For the home page.', words: 'A netball scoreboard, flip scoreboards for rugby and football, and two dugouts.' },
    },
  },
  'projects-ways': {
    label: 'Other ways in',
    pencil: 'Words of the other ways',
    page: 'projects',
    at: 'more',
    texts: {
      business: { label: 'The heading for businesses', kind: 'line', most: 90, words: 'Businesses can fund a project' },
      'business-words': { label: 'And its words', kind: 'line', most: 300, words: 'A local business can give towards any project here and be listed on this site with a link to its website.' },
      smaller: { label: 'The heading over the smaller funds', kind: 'line', most: 90, words: 'Smaller funds' },
    },
  },

  // ---- Pave the Pavilion
  'pavilion-top': {
    label: 'At the top',
    page: 'pavilion',
    texts: {
      over: over('First named campaign'),
      first: { label: 'The line in gold under the heading', kind: 'line', words: 'Buy a slab. Leave your mark.' },
      words: said('The paving outside the cricket pavilion, divided into slabs. Every slab bought turns gold, here and on Instagram, until the whole terrace is complete. Leaving the shirt in a better place, one slab at a time.'),
    },
  },
  'pavilion-terrace': {
    label: 'The terrace',
    page: 'pavilion',
    at: 'terrace',
    about: 'Its heading says how many slabs there are, and how many are gold.',
    texts: {
      over: over('The terrace'),
      note: said('This is an illustration. How the terrace is laid, and how many slabs it has, will be settled before any are sold.', { label: 'The note under it' }),
    },
  },
  'pavilion-levels': {
    label: 'Kinds of slab',
    page: 'pavilion',
    at: 'levels',
    about: 'It is shown once a kind of slab has a price.',
    texts: {
      over: over('Kinds of slab'),
      title: title('Choose your mark'),
      words: said('What each slab will cost, and how whoever buys it is thanked.'),
    },
  },
  'pavilion-mark': {
    label: 'Roll of honour',
    page: 'pavilion',
    at: 'mark',
    texts: {
      over: over('Roll of honour'),
      title: title('A permanent mark'),
      words: said('Slabs are for families, players, Houses, teams, Old Wymondhamians and businesses. Everyone who buys one will be named here, and the PSA plans a plaque at the pavilion.'),
    },
  },
  'pavilion-form': {
    label: 'Beside the form',
    page: 'pavilion',
    at: 'interest',
    texts: {
      title: title('Be the first to hear'),
      words: said('Slabs are not on sale yet. Tell us that you are interested, and the PSA will write to you when they are.'),
      thanks: thanks('Your message is on its way to the PSA, which will write to you when there are slabs to buy.'),
    },
  },

  // ---- Become a member
  'member-top': {
    label: 'At the top',
    page: 'member',
    texts: {
      over: over('Become a member'),
      title: title('You are already one of us'),
      words: said('Every Wymondham College parent, carer and member of staff is automatically a free member of the PSA. A supporter subscription is a simple way to add regular, reliable funding for sport, and it is open to Old Wymondhamians, former parents and friends of the College too.'),
    },
  },
  'member-types': {
    label: 'The subscriptions',
    page: 'member',
    at: 'subscriptions',
    about: 'Their names are also what there is to choose from in the form.',
    texts: {
      title: title('Annual supporter subscriptions'),
      types: {
        label: 'Each subscription',
        kind: 'rows',
        columns: [{ id: 'name', label: 'Name', most: 40 }, { id: 'who', label: 'Who it is for', kind: 'words', most: 240 }, { id: 'has', label: 'What comes with it, one thing to a line', kind: 'lines', most: 400 }],
        most: 6,
        words: [
          ['Individual', 'For parents, staff and friends who want to give a little more each year.', 'Termly impact updates\nYour name on the supporters list'],
          ['Family', 'One subscription for the whole household, ideal for families with several players.', 'Termly impact updates\nYour family name on the supporters list\nSports Day invitation'],
          ['Alumni', 'For Old Wymondhamians who want to stay part of College sport.', 'Alumni news and events\nFixture invitations\nMentoring opportunities'],
          ['Supporter', 'For former parents, grandparents and local friends of the College.', 'Termly impact updates\nFixture invitations'],
        ],
      },
    },
  },
  'member-form': {
    label: 'Beside the form',
    page: 'member',
    at: 'interest',
    texts: {
      title: title('Be the first to hear'),
      words: said('Subscriptions are not open yet. Tell us which would suit you, and the PSA will write to you when they are. It takes a minute.'),
      until: said("Until then, you can [give monthly](/give-monthly), or once, on the PSA's page on JustGiving.", { label: 'How to give until then' }),
      thanks: thanks('Your message is on its way to the PSA, which will write to you when subscriptions open.'),
    },
  },

  // ---- Give monthly
  'monthly-top': {
    label: 'At the top',
    page: 'monthly',
    texts: {
      over: over('Give monthly'),
      title: title('A little every month, a lot for sport'),
      words: said('Regular gifts let the PSA plan ahead and commit to projects with confidence. Choose an amount, add Gift Aid if you can, and see what it adds up to.'),
    },
  },
  'monthly-possible': {
    label: 'What it makes possible',
    page: 'monthly',
    at: 'possible',
    texts: {
      title: title('What regular giving makes possible'),
      five: { label: '£5 a month', kind: 'line', most: 200, words: 'Training equipment that every team uses, every week.' },
      ten: { label: '£10 a month', kind: 'line', most: 200, words: 'A steady contribution towards the current appeal.' },
      'twenty-five': { label: '£25 a month', kind: 'line', most: 200, help: 'What is being raised for now is added at the end.', words: 'A meaningful share of a project' },
      fifty: { label: '£50 a month', kind: 'line', most: 200, words: 'Helps the PSA commit to the next big project sooner.' },
    },
  },
  'monthly-once': {
    label: 'A gift given once',
    page: 'monthly',
    at: 'once',
    texts: {
      over: over('Prefer a one-off gift?'),
      title: title('Every gift counts'),
      words: said("Give any amount, once, on the PSA's sports page on JustGiving."),
    },
  },

  // ---- Events and volunteering
  'events-top': {
    label: 'At the top',
    page: 'events',
    texts: {
      over: over('Events and volunteering'),
      title: title('Where the community comes together'),
      words: said('PSA events already bring families, staff and players together. Come along, lend a hand, and help us welcome new members and supporters at every one.'),
    },
  },
  'events-year': {
    label: 'The year ahead',
    page: 'events',
    at: 'year',
    texts: { title: title('The year ahead') },
  },
  'events-form': {
    label: 'Volunteering',
    page: 'events',
    at: 'volunteer',
    about: 'The name of each way to help is also what there is to tick in the form.',
    texts: {
      title: title('An hour makes a difference'),
      words: said('Pick what suits you. A member of the PSA committee will be in touch before the next event that needs help.'),
      thanks: thanks('Your offer is on its way to the PSA, and a committee member will be in touch.'),
      roles: {
        label: 'Ways to help',
        kind: 'rows',
        columns: [{ id: 'name', label: 'What it is', most: 60 }, WORDS],
        most: 8,
        words: [
          ['Saturday refreshments', 'A morning on the touchline once or twice a term.'],
          ['Sports Day', 'Stalls, refreshments and helping the day run smoothly.'],
          ['PSA events and the shop', 'Including uniform and sports equipment.'],
          ['Photography and stories', 'Capturing the termly update for this site and Instagram.'],
          ['Introductions', 'Opening doors to local businesses and sponsors.'],
        ],
      },
    },
  },

  // ---- Business supporters
  'business-top': {
    label: 'At the top',
    page: 'business',
    texts: {
      over: over('Business supporters'),
      title: title('Local businesses backing College sport'),
      words: { label: 'Words', kind: 'line', most: 400, help: 'These come after a sentence that says how many teams there are.', words: 'Give any amount, to sport as a whole or to a project, and we will list your business on this site with a link to your website.' },
    },
  },
  'business-how': {
    label: 'How it works',
    page: 'business',
    at: 'how',
    texts: {
      title: title('How it works'),
      steps: {
        label: 'Step by step',
        kind: 'rows',
        columns: [NAME, WORDS],
        most: 6,
        words: [
          ['Give any amount', "On the PSA's sports page on JustGiving, as a one-off or regular gift."],
          ['Tell us about it', 'Use the form on this page, so that we know who to thank and what your gift is for.'],
          ['Get listed', 'Your business appears on this page with a link to your website, once approved by the College.'],
        ],
      },
    },
  },
  'business-towards': {
    label: 'Where a gift could go',
    page: 'business',
    at: 'towards',
    texts: {
      over: over('Where your gift could go'),
      title: title('Choose a project, or leave it to us'),
    },
  },
  'business-listed': {
    label: 'Those that are listed',
    page: 'business',
    at: 'supporters',
    about: 'It is shown once there is a business to list.',
    texts: {
      title: title('Our business supporters'),
      words: said('Every supporter is approved by the College before being listed.', { label: 'Words under them' }),
    },
  },
  'business-form': {
    label: 'Beside the form',
    page: 'business',
    at: 'your-gift',
    texts: {
      title: title('Tell us about your gift'),
      words: said('So that we can thank you, and add your listing.'),
      thanks: thanks('Your message is on its way to the PSA, and someone will reply about your listing.'),
    },
  },

  // ---- Double your sponsorship
  'double-top': {
    label: 'At the top',
    page: 'double',
    texts: {
      over: over('Double your sponsorship'),
      title: title('Worth twice as much, at no extra cost to you'),
      words: said('Gift Aid, employer matching, sponsor matching and grant match funding can each add to what you give. Try your own figure.'),
    },
  },
  'double-ways': {
    label: 'Ways to make it go further',
    page: 'double',
    at: 'further',
    about: "What is said of Gift Aid and of an employer's matching is fixed, so that it stays right.",
    texts: {
      title: title('Four ways to make it go further', { label: 'Over the ways' }),
      sponsor: { label: 'Sponsor matching', kind: 'line', most: 240, words: 'A business or major supporter matches gifts to a sport, project or campaign up to an agreed amount.' },
      'sponsor-now': { label: 'Sponsor matching, the line in bold', kind: 'line', most: 80, may: true, help: 'If gifts are being matched at the moment, this is the place to say so.', words: 'Ask us about current matches' },
      grants: { label: 'Grant match funding', kind: 'line', most: 240, words: 'PSA income can unlock external grants that require match funding.' },
      'grants-now': { label: 'Grant match funding, the line in bold', kind: 'line', most: 80, may: true, words: 'Your gift as the key' },
      examples: title('Worked examples', { label: 'Over the examples' }),
    },
  },
  'double-email': {
    label: 'The ready-made email',
    pencil: 'The email',
    page: 'double',
    at: 'ready',
    texts: {
      over: over('Ask your employer'),
      title: title('A ready-made email'),
      subject: { label: 'The subject of the email', kind: 'line', most: 120, words: `Matched giving request for ${SITE.name}` },
      words: {
        label: 'The email',
        kind: 'lines',
        most: 2000,
        help: 'Each new line is a new paragraph.',
        words: [
          'Hello,',
          `I have made a donation to the ${SITE.charity} (registered charity ${SITE.number}) to support sport at the College, a state boarding school in Norfolk.`,
          'Could you let me know whether our matched giving scheme could match my gift, and what information you need from me or from the PSA?',
          'Thank you.',
        ],
      },
    },
  },
  'double-questions': {
    label: 'Questions',
    pencil: 'The questions',
    page: 'double',
    at: 'questions',
    about: 'The two about Gift Aid come first and are fixed.',
    texts: {
      over: over('Questions'),
      title: title('Asked and answered'),
      more: {
        label: 'The other questions',
        kind: 'rows',
        columns: [{ id: 'question', label: 'Question', most: 120 }, { id: 'answer', label: 'Answer', kind: 'words', most: 600 }],
        most: 8,
        words: [
          ['How do I find out if my employer matches?', 'Ask HR or check your staff benefits portal. The email on this page is a good place to start.'],
          ['Can my gift go to a particular sport?', 'Yes. Name the sport or the project in your JustGiving message, so that the PSA can see what you had in mind.'],
        ],
      },
    },
  },

  // ---- Old Wymondhamians
  'alumni-top': {
    label: 'At the top',
    page: 'alumni',
    texts: {
      over: over('Old Wymondhamians'),
      title: title('Once a player, always part of the team'),
      words: said("Old Wymondhamians and former parents carry the College's sporting story out into the world. Share your memories, mentor the next generation, and help today's players have what you had, and more."),
    },
  },
  'alumni-ambassadors': {
    label: 'Ambassadors',
    page: 'alumni',
    at: 'ambassadors',
    texts: {
      over: over('Ambassadors'),
      title: title('Three to five voices for sport'),
      words: said('We are inviting a small group of Old Wymondhamians and former parents to act as ambassadors and advisers, bringing a mix of generations and experience.'),
      profiles: {
        label: 'Who the PSA is looking for',
        kind: 'rows',
        columns: [NAME, WORDS],
        most: 8,
        words: [
          ['A recent leaver', "Close to today's players and fluent on social media."],
          ['An established business alumnus or alumna', 'Opens doors to sponsors and employer matching.'],
          ['An older Old Wymondhamian', 'Memories, history and the long view of College sport.'],
          ['A former parent', 'Knows the PSA and the touchline from the inside.'],
          ['Marketing or fundraising experience', 'Helps shape the story and the campaigns.'],
        ],
      },
    },
  },
  'alumni-means': {
    label: 'What being one means',
    page: 'alumni',
    at: 'means',
    texts: {
      lists: {
        label: 'The lists',
        kind: 'rows',
        columns: [{ id: 'over', label: 'The small line over the heading', most: 60 }, { id: 'title', label: 'Heading', most: 80 }, { id: 'items', label: 'What is in it, one thing to a line', kind: 'lines', most: 800 }],
        most: 3,
        words: [
          ['The role', 'What ambassadors do', 'Test the sporting story\nProvide memories and quotes\nChampion membership and legacy\nHost an annual alumni event\nOpen doors to sponsors'],
          ['Governance', 'Clear lines', 'PSA trustees retain financial oversight\nThe College retains responsibility for sport and safeguarding\nThe College approves every sponsor'],
          ['Recognition', 'Our thanks', 'Fixture invitations\nImpact updates\nSupporter recognition\nNamed funds'],
        ],
      },
    },
  },
  'alumni-list': {
    label: 'Sporting alumni',
    page: 'alumni',
    at: 'alumni',
    texts: {
      over: over('Sporting alumni'),
      title: title('Celebrating excellence'),
      words: said('From England internationals to professional players and elite pathway athletes, our alumni show what is possible when opportunity, coaching and commitment come together.'),
      end: said('If we have missed anyone, please let us know. We would love to celebrate them too.', { label: 'The words after them' }),
    },
  },
  'alumni-form': {
    label: 'Beside the form',
    page: 'alumni',
    at: 'involved',
    texts: {
      title: title('Stay involved'),
      words: said('Tell us when you were at the College and how you would like to help. We will send alumni news and the date of the next sport reunion.'),
      saying: { label: 'The line that closes it', kind: 'line', words: 'Share a memory or a photograph and it could feature on Our Sporting Story.' },
      thanks: thanks('Your message is on its way to the PSA, and someone will reply.'),
    },
  },

  // ---- News and thank you
  'news-top': {
    label: 'At the top',
    page: 'news',
    texts: {
      over: over('News and thank you'),
      title: title('What your support is doing'),
      words: said('One story each term, running totals and thanks to every supporter.'),
      raised: { label: 'Raised this term', kind: 'line', most: 20, help: 'Such as £1,200. Leave this empty to say nothing of it.', words: '' },
    },
  },
  'news-thanks': {
    label: 'With thanks',
    page: 'news',
    at: 'with-thanks',
    texts: {
      over: over('With thanks'),
      title: title('Businesses and supporters'),
      words: { label: 'Words', kind: 'line', most: 400, help: 'That business supporters are thanked by name is added at the end, while the page for them is shown.', words: 'Every parent, carer, member of staff and volunteer who has given to the PSA.' },
    },
  },
  'news-instagram': {
    label: 'Instagram',
    page: 'news',
    at: 'players',
    texts: {
      title: title('Proud of our players today'),
      words: { label: 'Words', kind: 'line', most: 240, words: 'Match reports and photographs from every fixture on the PE Department Instagram.' },
    },
  },

  // ---- About the PSA
  'about-top': {
    label: 'At the top',
    page: 'about',
    texts: {
      over: over('About the PSA'),
      title: title('Parents and staff, working together'),
      words: { label: 'Words', kind: 'line', most: 800, help: 'These come after a sentence with the name and number of the charity.', words: 'Every parent, carer and member of staff is automatically a free member. We bring the community together through events, run the PSA shop including uniform and sports equipment, and fund equipment and opportunities across the College.' },
    },
  },
  'about-how': {
    label: 'How the PSA works',
    page: 'about',
    at: 'works',
    about: 'How funds are allocated comes first, and is fixed.',
    texts: {
      accounts: { label: 'Accounts', kind: 'line', most: 300, words: 'Annual accounts are filed with the Charity Commission and can be viewed on the public register.' },
      governance: { label: 'Governance', kind: 'line', most: 300, words: 'PSA trustees retain financial oversight. The College retains responsibility for sport, safeguarding and sponsor approval.' },
      impact: { label: 'Impact reporting', kind: 'line', most: 300, words: 'A termly update on this site shows what has been raised, what it bought and who to thank.' },
    },
  },
  'about-committee': {
    label: 'The committee',
    page: 'about',
    at: 'committee',
    about: 'It is shown once there is someone on it.',
    texts: {
      over: over('The committee'),
      title: title('Who runs the PSA'),
    },
  },
  'about-form': {
    label: 'Beside the form',
    page: 'about',
    at: 'contact',
    texts: {
      title: title('Contact the PSA'),
      words: said('Questions about giving, sponsorship, volunteering or an idea for a project. A committee member will reply.'),
      thanks: thanks('Your message is on its way to the PSA, and a committee member will reply.'),
    },
  },
}

// Every one of them by the name a page asks for it by: home-top.title.
export const TEXTS = Object.fromEntries(Object.entries(PARTS).flatMap(([part, { texts }]) => Object.entries(texts).map(([id, text]) => [`${part}.${id}`, text])))

// What someone has put one to a line, as a list.
export const linesOf = (words) => words.split('\n').filter(Boolean)

// What is kept of one in the database, which is words and nothing else,
// and the same as a page has it. Several boxes to each are kept as a list,
// and if what is there were ever not one, the page has what it began with.
const listIn = (kept) => { try { const list = JSON.parse(kept); return Array.isArray(list) && list.every(Array.isArray) ? list : null } catch { return null } }
const KINDS = { lines: { keep: list => list.join('\n'), give: linesOf }, rows: { keep: JSON.stringify, give: listIn } }
export const keptAs = ({ kind }, words) => (KINDS[kind] ? KINDS[kind].keep(words) : words)
export const givenAs = ({ kind, words }, kept) => (KINDS[kind] ? KINDS[kind].give(kept) || words : kept)
