// What the site does with anything about a visitor: exactly that, and no
// more. When the site comes to do something new, this page says so in the
// same piece of work. The PSA approves the wording before launch.

import { html } from '../html.js'
import { SITE, COLLEGE_PSA_PAGE } from '../site.js'
import { document, eyebrow, titled } from './layout.js'

export function renderPrivacy(view) {
  const { locked, forms, mails, photos, follows } = view
  return document({
    view,
    title: titled('Privacy'),
    description: 'What this site does with anything about you, in plain words.',
    body: html`<section class="band band-purple">
  <div class="wrap page-top">
    <div class="page-words">
      ${eyebrow('Privacy')}
      <h1>What this site knows about you</h1>
      <p class="lede">Very little, and here is all of it.</p>
    </div>
  </div>
</section>
<section class="band band-cream">
  <div class="wrap prose">
    <h2>Who runs it</h2>
    <p>This site belongs to the ${SITE.charity}, registered charity ${SITE.number}.</p>

    <h2>Looking round</h2>
    <p>You do not need an account, and looking round this site puts no cookies on your phone or computer${locked ? ', but for the one described under Before it opens' : ''}. There is no advertising and no tracking service. Its pictures, lettering and everything else on a page come from this site itself, so looking round contacts no other website.</p>
    <p>The sums on this site are done on your own screen. The amount you type, the boxes you tick and the slab you pick are sent nowhere and kept nowhere.</p>
    <p>The site counts how many times its Donate buttons are used in a day. That is a number and nothing else: it cannot tell one person from another.</p>
    <p>The company that runs the site's computers, Railway, sees each visitor's internet address, as any website's does. It is used to deliver the page and to keep the site safe.</p>

${locked && html`
    <h2>Before it opens</h2>
    <p>Until this site opens, it asks for a password. Giving the right one puts a single cookie on your phone or computer, which remembers for 30 days that you gave it. It is the same for everyone, so it cannot tell one person from another. It is not used once the site is open.</p>
`}
${forms && html`
    <h2>Sending us a message</h2>
    <p>What you type in a form on this site goes to the PSA as an email. The PSA uses it to reply to you, and to send you any news you have asked for, and for nothing else. If you write for a business that has given to sport, its name and website may be listed on this site once the College has approved it. The site keeps no copy of what you send: nothing you type in a form is put in its database or its records.</p>
    <p>The email is carried by Resend, a company in the United States that sends email for websites. It keeps a copy for 30 days.</p>
    <p>So that nobody can flood the forms, the site remembers which internet addresses have sent one, for a day at most. That is never written down, and is kept apart from what was sent.</p>
    <p>You can ask the PSA to show you what it holds about you, to put it right, or to delete it.</p>
`}
    <h2>People named here</h2>
    <p>Pupils are shown by their first name and initial only. If you are named on this site, or your child is, and you would rather not be, ask the PSA and the name will be taken off.</p>

${photos && html`
    <h2>Photographs and film</h2>
    <p>A photograph or a film of anyone is shown here under the College's photo consent. Someone from the PSA has said, for each one, that it covers everyone shown, and the site keeps the name of whoever said so, and the day, for as long as it keeps the picture. Whatever else a camera or a phone puts in its files, such as where and when a picture was taken, is taken out before it is kept.</p>
    <p>If you are in one, or your child is, and you would rather not be, ask the PSA and it will be taken down. It leaves every page at once, and every copy the site holds is deleted. Until then they are in the site's own storage at Railway, where nobody else can look at them.</p>
`}
${follows && html`    <h2>The posts from Instagram</h2>
    <p>The PE Department's latest posts are shown here from its public page on Instagram. The site fetches them itself, through a company called Behold, and shows them from here, so looking at them tells Instagram nothing about you. Choosing one takes you to Instagram. A post that is taken down there goes from here too, usually within a day.</p>
`}
    <h2>Giving</h2>
    <p>No money is taken on this site. A Donate button sends you to the PSA's page on JustGiving, which is a different website with its own privacy notice. This site does not tell JustGiving where you came from, and never learns whether you gave, how much, or who you are. JustGiving tells the PSA about gifts made to it, as its own notice explains.</p>

    <h2>Looking after the site</h2>
    <p>The people the PSA has asked to keep this site up to date sign in to do it. The site holds each one's name, email address and when they last signed in, until they are taken off the list. Signing in puts two cookies on their phone or computer. One keeps them signed in, for seven days or until they sign out. The other lasts for six months, and is there so that they can always sign in, however many strangers have tried to. It does not say who they are. A note of who changed what, and when, is kept for twelve months.</p>
    <p>Each chooses a password. What is kept of it is not the password itself, and cannot be turned back into it. So that nobody can go on guessing, the site remembers which email addresses were tried, and from which internet addresses, for a day at most. That is never written down.</p>
${mails && html`    <p>Anyone invited who has no password yet, or has forgotten it, can be sent a link to sign in, and is told by email if their password is changed. Those emails are carried by Resend, a company in the United States, which keeps a copy for 30 days.</p>
`}
    <h2>Links to other places</h2>
    <p>The PE Department's Instagram, the College's website, the Charity Commission's register and the websites of the businesses listed here are other places, with their own notices.</p>

    <h2>Asking about it</h2>
    <p>For any question about privacy, contact the PSA through <a href="${COLLEGE_PSA_PAGE}">its page on the College website</a>. If you are not happy with the answer, you can complain to the Information Commissioner's Office, at <a href="https://ico.org.uk/make-a-complaint/">ico.org.uk</a>.</p>
  </div>
</section>`,
  })
}
