// The guide for whoever looks after the site: a page to read once and
// come back to, and one sheet of paper when it is printed. What is in
// bold is the name of something in the admin, word for word: a test looks
// for each of them on the screens.

import { html } from '../../html.js'
import { screen } from './frame.js'

export const renderGuide = (view) => screen(view, {
  title: 'How to look after the site',
  back: ['/admin', 'Home'],
  about: html`<p>A page to read once and come back to. It prints on one sheet of paper.</p>`,
  body: html`<div class="guide">
<section>
  <h2>Signing in</h2>
  <ul>
    <li>Go to <strong class="guide-at">${view.origin.replace(/^https?:\/\//, '')}/admin</strong>, type your email address and your password, and press <b>Sign in</b>. That phone or computer stays signed in for seven days. On one that is not yours, press <b>Sign out</b> when you have finished.</li>
    <li>The first time, or if you have forgotten your password, press <b>Send me a link</b>. It works once, for fifteen minutes, and then you can choose one.</li>
    <li>If no link comes, look in your junk folder. Then ask an owner which of your addresses was invited.</li>
  </ul>
</section>
<section>
  <h2>Changing something</h2>
  <ul>
    <li>Press <b>Pages</b> and choose one, or press <b>Edit this page</b> at the foot of any page of the site. There is a gold pencil beside whatever you can change.</li>
    <li>Press a pencil, change what it opens, and press <b>Save</b>. What you save is on the site at once, and not before. On a computer the page changes as you type. On a phone, <b>See how it looks first</b> shows you.</li>
    <li>The menu has the same things in lists, for when there are several to do.</li>
    <li>If something is wrong, or you have been signed out, what you typed is still there, with what to do next.</li>
    <li>To take something off for a while, untick the box that shows it. Deleting is for good, and asks first.</li>
  </ul>
</section>
<section>
  <h2>A news story</h2>
  <ul>
    <li>Press <b>Add a news story</b>. Give it a headline, then the story in a sentence or two, then the whole of it. The buttons over the box put in a <b>Heading</b>, a <b>Link</b> or a <b>Photograph</b>.</li>
    <li>Untick <b>Publish it</b> to keep it as a draft. A photograph can go beside it once it has been saved.</li>
  </ul>
</section>
<section>
  <h2>Photographs</h2>
  <ul>
    <li>Add one only if the College's photo consent covers everyone shown. You are asked to say so each time, and your name is kept with it.</li>
    <li>Say what it shows, for someone who cannot see it.</li>
    <li>If anyone asks for one to come down, do it that day: <b>Photographs</b>, choose it, <b>Delete this photograph</b>. It leaves every page at once.</li>
  </ul>
</section>
<section>
  <h2>People's names</h2>
  <ul>
    <li>A pupil is shown by their first name and initial only, such as Ada Q. The site asks you to look again at a name that seems to be whole, but it cannot always tell.</li>
    <li>If someone asks for a name to come off, take it off that day. If it was in a headline, tick <b>Give it a new address, from the headline</b> too.</li>
    <li>Have the agreement of anyone you quote, and of anyone you add to the committee.</li>
  </ul>
</section>
<section>
  <h2>Award winners</h2>
  <ul>
    <li>After the Sports Awards Evening, use <b>Fill in a year at once</b>, or <b>Load a file</b>, which shows you what is in it before anything is added.</li>
  </ul>
</section>
<section class="guide-owners">
  <h2>For owners</h2>
  <p>An owner can do all of that, and these.</p>
  <ul>
    <li><b>Update a total</b>: how much has been raised, and the day that was true. Every sum on the site follows from it.</li>
    <li><b>Business supporters</b>: one is listed only once you have ticked <b>The College has approved it</b>.</li>
    <li><b>The terrace</b>: press a slab and say whose it is. It turns gold when it is marked as paid for, and not before.</li>
    <li><b>Pages</b>: press <b>Hide</b> to take one off the site for a while. It leaves the menu, and so does every link to it.</li>
    <li><b>People</b>: use <b>Invite someone</b> for each new helper, and take someone off the day they leave the committee. Have two owners, so that one can always let the other back in.</li>
    <li><b>The log</b>: who changed what, for the last twelve months.</li>
  </ul>
</section>
</div>`,
})
