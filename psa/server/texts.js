// The passages an admin may change, and the words each starts with.
//
// A page asks for one by its name (content.text). What an admin has
// written is in the texts table and is used in place of these. A passage
// is here once, however many pages show it, and a name that is not here
// is a mistake in the code and says so.
//
//   label    what the admin calls it
//   kind     line, or paragraphs: one to a line, with links (words.js)
//   page     the page it is most seen on, and at, the part of it
//   words    what it starts with. Where that is empty nothing is shown
//            until there is something to say.
//   agreed   for words that are someone's own: why they are changed only
//            with that person's agreement, and what is ticked to say so

const WELCOME = {
  page: 'story',
  at: 'welcome',
  agreed: { why: "These are the Director of Sport's own words, and are used as they were given.", tick: 'The Director of Sport has agreed to this change' },
}

export const TEXTS = {
  'sport.teams': { label: 'How many competitive teams', kind: 'line', page: 'story', words: '69' },
  'sport.acres': { label: 'How many acres', kind: 'line', page: 'story', words: '83' },
  'sport.academies': { label: 'The academies, with commas between', kind: 'line', page: 'story', words: 'football, cricket, netball, tennis' },
  'sport.standing': { label: 'The last of the four key figures', kind: 'line', page: 'story', words: 'Top 25' },
  'sport.standing.words': { label: 'What that figure is', kind: 'line', page: 'story', words: 'Cricketing state school, four years running' },

  'wish.name': { label: 'The wish list, its name', kind: 'line', page: 'projects', at: 'wish', words: 'Flagship matchday facilities' },
  'wish.summary': { label: 'The wish list in a sentence, on the home page', kind: 'line', page: 'home', at: 'raising', words: 'A netball scoreboard, flip scoreboards for rugby and football, and two dugouts.' },
  'wish.words': { label: 'What is said over the wish list', kind: 'paragraphs', page: 'projects', at: 'wish', words: "For indoor netball, 1st XV rugby and 1st XI football. The College's cricket scoreboards are already in good shape." },
  'wish.prices': { label: 'What is said of its prices', kind: 'paragraphs', page: 'projects', at: 'wish', words: 'Prices are indicative and exclude VAT, delivery, installation and artwork. Three formal quotes will be obtained before any PSA bid is submitted.' },

  'news.term': { label: 'Raised this term', kind: 'line', page: 'news', help: 'Such as £1,200. Leave this empty to say nothing of it.', words: '' },

  // The Director of Sport's own, word for word. It changes only when the
  // Director of Sport changes it.
  'welcome.words': {
    ...WELCOME,
    label: "The Director of Sport's welcome, down to the links",
    kind: 'paragraphs',
    words: [
      'Sport is central to life at Wymondham College. It matters just as much to our day pupils as it does to our boarders, and on a matchday you can feel that across the whole site. Teams are warming up, students are supporting each other, parents are on the touchline and everyone is taking pride in representing something bigger than themselves.',
      'As a state boarding school we have a responsibility to make that experience available to every student. Our aim is to inspire a lifelong passion and interest in physical activity and sport, and that sits at the heart of our PE DEAL. We want students to Develop a love of physical education and sport. As a school community we aim to Engage in a wide variety of sports. We want all our students to lead healthy and Active lifestyles. We also want them to leave a proud Legacy and to support the College to improve in all areas.',
      'Those four words shape how we coach and how we expect our students to behave. Responsibility, resilience, respect and gratitude matter. So do compassion, confidence, honesty and willingness. Alongside them we talk about pride, passion and positivity. Pride in the shirt and in your House. Passion to challenge yourself. Positivity when you support a teammate, accept a decision or respond to a setback.',
      'We see the value of those habits far beyond the fixture. Sport teaches discipline and organisation because students have to balance training, matches, prep and rest. It teaches resilience when selection does not go your way or when a game turns against you. It also teaches students to perform under pressure. Those are the same qualities that help in the classroom and in exams. Just as importantly, being part of a team gives students belonging. Friendships form across year groups and Houses, and that sense of identity supports wellbeing throughout their time here.',
      'We are fortunate to have a site of 83 acres and facilities that allow sport to happen every day. We have extensive grass pitches, a floodlit AstroTurf, tennis and netball courts, cricket nets and our pavilion. Indoors we have a swimming pool, sports hall, gym, weights room and squash court. That breadth allows us to field 69 competitive teams and to run academies in football, cricket, netball and tennis.',
      'The standard is high and we make no apology for wanting to compete locally, regionally and nationally. Our teams play on a strong Saturday circuit. At the same time, House sport, swimming, cross country, Sports Day and Wymondham Life clubs mean there is a place for every student, whatever their starting point.',
      'None of this happens by accident. Staff give huge amounts of time, students commit to training and fixtures, and families support us in all weathers. The PSA, parents, Old Wymondhamians and community partners also help us provide equipment and experiences that departmental budgets alone cannot stretch to. Their support turns a good programme into an exceptional one.',
    ].join('\n'),
  },
  'welcome.end': {
    ...WELCOME,
    label: "The end of the Director of Sport's welcome, after the links",
    kind: 'paragraphs',
    words: 'We want our students to leave with memories of fixtures played and friendships made. We also want them to feel they contributed to something that will outlast them. That is what legacy means here. If you are a parent, an Old Wymondhamian or a partner, I invite you to play your part too. Come and watch, support a project, or help us improve the facilities the next generation will use. Every generation leaves its mark on College sport. Thank you for helping us build the next chapter.',
  },
  'welcome.saying': { ...WELCOME, label: 'The line that closes the welcome', kind: 'line', words: 'Play. Belong. Leave a legacy.' },
  'welcome.name': { ...WELCOME, label: 'Who the welcome is from', kind: 'line', words: 'Aaron Marks' },
  'welcome.role': { ...WELCOME, label: 'Their role', kind: 'line', words: 'Director of Sport' },
}
