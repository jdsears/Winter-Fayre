// Every page of the site, in the order the menu and the footer show them.
//
//   key      how the code and the database name it
//   path     its address
//   label    what a link to it says
//   group    which part of the menu it is in
//   starts   whether it is published when the site is first set up. From
//            then on the database says (the pages table), and an owner
//            changes it in the admin.
//
// A page can be reached, and is linked to, only when it is both built
// (server/render) and published. Everything that lists or links to a
// page asks isOpen (server/content.js), so a hidden page leaves the menu,
// the footer, the sitemap and every link at once.

export const GROUPS = [
  { key: 'discover', label: 'Discover' },
  { key: 'involved', label: 'Get involved' },
  { key: 'further', label: 'Make it go further' },
  { key: 'community', label: 'Community' },
]

export const PAGES = [
  { key: 'home', path: '/', label: 'Home', group: 'discover', starts: true },
  { key: 'story', path: '/our-sporting-story', label: 'Our Sporting Story', group: 'discover', starts: true },
  { key: 'awards', path: '/honours-and-awards', label: 'Honours and awards', group: 'discover', starts: true },
  { key: 'support', path: '/psa-support', label: 'PSA support for sport', group: 'discover', starts: true },
  { key: 'projects', path: '/future-projects', label: 'Future projects', group: 'discover', starts: true },
  { key: 'pavilion', path: '/pave-the-pavilion', label: 'Pave the Pavilion', group: 'discover', starts: true },
  { key: 'member', path: '/become-a-member', label: 'Become a member', group: 'involved', starts: true },
  { key: 'monthly', path: '/give-monthly', label: 'Give monthly', group: 'involved', starts: true },
  { key: 'draw', path: '/monthly-draw', label: 'Monthly draw', group: 'involved', starts: false },
  { key: 'events', path: '/events', label: 'Events and volunteering', group: 'involved', starts: true },
  { key: 'business', path: '/business-supporters', label: 'Business supporters', group: 'involved', starts: true },
  { key: 'double', path: '/double-your-support', label: 'Double your sponsorship', group: 'further', starts: true },
  { key: 'tax', path: '/giving-and-tax', label: 'Match sponsorship and inheritance tax', group: 'further', starts: false },
  { key: 'wills', path: '/wills-and-legacy', label: 'Wills and legacy', group: 'further', starts: false },
  { key: 'alumni', path: '/old-wymondhamians', label: 'Old Wymondhamians', group: 'community', starts: true },
  { key: 'news', path: '/news', label: 'News and thank you', group: 'community', starts: true },
  { key: 'about', path: '/about', label: 'About the PSA', group: 'community', starts: true },
  // Not in the menu: linked from the foot of every page.
  { key: 'privacy', path: '/privacy', label: 'Privacy', group: null, starts: true },
]

export const pageByKey = (key) => PAGES.find(p => p.key === key) || null
