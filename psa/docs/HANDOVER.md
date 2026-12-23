# Handover: the Wymondham College PSA sport website

A permanent public website for the Parent Staff Association of Wymondham College, celebrating what it has funded in College sport and leading people to give, join or volunteer. It is being built in this folder, beside the Winter Fayre arcade, as a service of its own. The rules are in `psa/CLAUDE.md`.

This file is in a public repository. Names, inboxes and the reasons behind some decisions are in John's own brief, not here.

## Where it stands

**Phase 1 is built, and the first two parts of phase 2** (23 December 2026): the service, its database, the lock, the design, the header and footer, nine pages, and the forms with their email. The pages are Home, About, Privacy, Our Sporting Story, Honours and awards, PSA support for sport, Future projects, Old Wymondhamians and News, where each story can have a page of its own. The forms are the contact form on About and the one to stay in touch on Old Wymondhamians. **It is not on Railway yet.** Its service cannot be made until the arcade has come off `railway.toml`, which Railway stops reading on 1 January 2027. That is done in Railway's settings, by John, before the file is deleted: see "Railway, in this order" below.

| Phase | Work | State |
| --- | --- | --- |
| 0 | Protect the arcade | Repository side done. Railway side waiting on John |
| 1 | Service, database, preview lock, design system, header and footer, Home, About, Privacy | Built and merged (pull request 23). Waiting for its service on Railway |
| 2 | All other pages, page switches and seed data | Under way. Done: every list in the database and what it starts with, six pages, and the forms. Next: a pass over the look of the whole site (see decision 8), then Events, Give monthly, Double your support, Business supporters, Become a member and Pave the Pavilion. The three hidden pages wait for John (see the end) |
| 3 | Admin: signing in, roles, every list, photographs, the awards import, the log | |
| 4 | Forms, giving links and counts, Instagram, film | The forms and the giving links are done, early, because pages of phase 2 end in a form. Instagram and film are left |
| 5 | Blender models, the 3D story, the terrace, motion | |
| 6 | Launch check | |

## What John has decided

All on 23 December 2026, in his brief.

1. The same repository as the arcade, and a second service beside it in the same Railway environment.
2. It launches on its Railway address. Its own domain comes after the committee signs off.
3. Forms are emailed to the PSA through Resend. The site does not store what people send.
4. A database, with admin logins.
5. The PE Department's Instagram feed, through Behold.
6. The arcade's 3D story reused in the College purple with no snow, and Blender models from the outset, including a 3D terrace for Pave the Pavilion.
7. The session building it may merge its own pull requests once the checks are green.
8. It should look really special and premium. (In his own words, while phase 2 was under way, having seen the first pages.) The agreed design sets the words, the order and the colours, and the finish is to go beyond it.

## Railway, in this order

1. The arcade's settings are copied into its own settings page, and its watch paths set to `**` and then `!/psa/**`.
2. If the arcade's settings show a Config File path, it is cleared.
3. `railway.toml` is deleted by pull request, and `/health` on the arcade is checked for `"kept":"file"`.
4. **Only then is this site's service created.** Railway reads a `railway.toml` at the top of a repository as well as at a service's own root, so a new service made while the arcade's file is still there could be given the arcade's settings.
5. Postgres first, then this site's service: root directory `/psa`, watch path `/psa/**`, and the commands in `psa/CLAUDE.md`. For phase 1 it needs `NODE_ENV` (production), `DATABASE_URL` (by reference to Postgres), `SESSION_SECRET` (a long random value) and `PREVIEW_PASSWORD`. `SITE_ORIGIN` can wait until there is a domain: until then the site uses the address Railway gave it. The storage bucket is needed from phase 3, in a European region, which cannot be changed later.
6. Railway turns on scheduled database backups by itself on its Pro and Enterprise plans only. On any other plan they are switched on by hand, in the database's Backups tab.

## What is built

**The service** (`server/`). Express, with every page drawn on the server.

- **One list of pages** (`server/pages.js`). The menu, the footer, the sitemap and every link ask it. A page is there only when it has been written (`server/render/index.js`) and its switch in the database is on, so the pages of phase 2 will appear in the menu and in the home page's buttons by themselves as each is written. Bands of the home page that lead to a page not yet there are left out until it is.
- **The database** (`migrations/`, `server/migrate.js`, `server/seed.js`). Numbered SQL files, each run once by `npm run migrate`, in turn if two copies start together. A file that has been run may not be changed: the next change is a new file. What the site starts with (`server/starting.js`) is added once and never put back or overwritten, so what an admin changes or deletes stays that way.
- **The lists** the admin will look after: projects, sports, alumni, awards, quotes, events, stories, committee, supporters, slabs, and the few passages an admin may change (`server/texts.js`). Awards, quotes, committee, supporters and slabs start empty, and whatever would show them is left out until there is something to show. The Director of Sport's welcome is one of the passages, and a test holds it to the agreed words.
- **What is about a hidden page goes with it.** An event or a story can be marked as being about a page, and is not shown while that page is hidden. An event with a date goes once the date has passed.
- **What an editor types** (`server/words.js`) is a paragraph to a line, with headings and links and nothing else. A link to a page of this site is drawn only while that page is open. Apostrophes and speech marks are set as a printer sets them on every page, however they were typed (`server/typeset.js`).
- **Award winners** (`server/awards.js`) are drawn as a table with the latest three years side by side, and earlier years folded away below. On a phone each row is a card.
- **If the database goes away** the last copy of the pages goes on being shown, and giving still works. A new copy of the site with no copy to show says so plainly.
- **The health check** says no until the new copy has reached a database that is up to date, so a bad deploy never replaces a good one. After that it always says yes, because Railway restarts a copy that keeps saying no, and a restart would lose the pages being shown. It says how the database is in words: `ok`, `behind` (run `npm run migrate`) or `away`.
- **The lock** (`server/preview.js`). One cookie, the same for everyone, for 30 days. Changing the password shuts everyone out again. Ten tries in ten minutes for one connection, two hundred for everyone.
- **Pages are sent squeezed** by the service itself (`server/small.js`), because Railway does not do it.
- **Giving.** `/give` and `/give/<fund>` count the tap and send the visitor to JustGiving, which is not told where they came from.
- **The forms** (`server/forms.js`, `server/render/form.js`) are written down once each: what they ask, how long each answer may be, and what to say when something is missing. A form is sent to its own page's address and answered with the same page, so it works with no script. Whatever happens, the visitor is told in plain words, and unless it was sent everything they typed is still there.
    - **Sent once.** Someone who presses twice, refreshes, or goes back and presses again sends one email. If Resend takes an email and its answer is lost, trying again does not send a second.
    - **Turned away:** anything from another site; anything sent within three seconds of the form being drawn; anything with something in a box that people cannot see; more than twenty in ten minutes or sixty in a day from one connection, or a hundred in an hour from everyone. A slip in a form is never counted. Someone turned away by mistake is told to press again, and it goes.
    - **No cookie.** Each form carries a stamp, signed by the site, which says when it was drawn.
- **The email** (`server/mail.js`) goes through Resend. Until its three settings are there, no form is shown, the pages lead to the College website instead, and the service names the missing settings as it starts. Resend keeps a copy of an email for 30 days, in the United States, and the privacy page says so.

**The look** (`client/site.css`). Colours are set once at the top and a test refuses one written anywhere else. While the fonts load, one the phone already has is shown at the same width, so nothing jumps. The pages can be printed.

**The checks.** `tests/support/invented.js` can fill every list with invented entries, as long as real ones. The tests and `npm run check` use it to see each page both full and as it is when the site is first set up.

**Measured on 23 December 2026:** the home page is 157 KB on a phone (the budget is 250 before 3D and photographs). Lighthouse on a phone: 100 for performance and 100 for accessibility on every page so far.

**What differs from the design, and why.** The top of the home page has no picture: the design shows the old appeal poster, which is not to be used, and the 3D story takes its place in phase 5. The space for a film or photograph under "Sport is not an extra here" is closed up until there is one. The Instagram pictures come with phase 4. On About, the committee is left out until there are names to show. The privacy page says exactly what the site does today, and grows with it.

On the pages of phase 2, as they are at first:

- **Our Sporting Story** has no portrait or photographs yet, and the quotes from players and parents appear once some are entered. "Join the story" offers only the pages that are open, so today that is giving.
- **Honours and awards** shows each sport's success and teams. The tables of winners appear once John loads the awards file in the admin.
- **Future projects** names no supplier. Its opening line is worked out from the entries, so it says "already funded" and not "already bought".
- **News** leaves out the draw. Its stories hold no sums, so that a figure changed in the admin cannot disagree with one typed in a story. The story about the pavilion waits for the pavilion's page.
- **Old Wymondhamians** says under its form that what is sent is used only to reply, "and to send alumni news if you ask for it", because the form offers that news.

## Found while reading the brief against the design

To be dealt with as each page is built.

- **The monthly draw is mentioned on three pages that go live:** Events, News and Pave the Pavilion. While the draw is hidden those words are left out as well. (Done on News. A test reads every page for them.)
- **Tax wording appears on two pages that go live,** Give Monthly and Double Your Support: relief for higher rate taxpayers, and companies deducting donations. It has had no more checking than the hidden tax page, so those two lines wait for the same check. The plain Gift Aid facts can stay.
- **An answer on Double Your Support promises that a gift will be recorded against a chosen sport.** How named gifts are recorded is still to be settled by the PSA's treasurer, so the answer waits for that.
- **Two sentences send people to a code on the appeal poster,** on Give Monthly and News. The poster asks for something already bought, so they are left out. (Done on News.)
- **The number of teams.** The awards page lists 67 against the 69 stated. Athletics is the one sport with teams and no number beside it, which may be the difference.

## The pavilion, from John's photographs

John sent two photographs of the cricket pavilion on 23 December 2026, with no one in them. They are not in this repository: photographs reach the site through the admin and its bucket (phase 3). This is what they show, for the 3D terrace in phase 5.

- One long, low building of a single storey, with a dark slate roof running its whole length.
- In the middle of the front, a small gable faced in timber boards, with a large round clock in it: white face, black rim.
- Along the front, from the left: a door, a door with a glass panel beside it, two windows of three lights each under the gable, a door with a glass panel beside it, a door. Doors, windows and frames are white, and the doors are glazed.
- A white post stands towards each end of the front, holding up the roof over a covered corner.
- A single strip of pale paving runs along the front, level with the mown grass, which comes right up to it. Tall trees stand close behind.
- The cricket square is out in front. Its stumps are dark blue.

**The two do not agree about the walls.** In one they are honey coloured timber boards, with white railings of turned spindles round the two covered corners. In the other they are brown brick, with no railings to be seen. John has been asked which is how it stands today. The model follows his answer, and is still called an artist's impression, because the new paving has not been laid.

## Waiting on John

- The Railway steps above.
- **The site's email,** which can be done at any time after the service exists. In Resend: verify a domain (a part of one John already runs in Cloudflare will do until the PSA has its own, and Resend adds the records to Cloudflare by itself when asked), then make a key that may only send. In Railway: `RESEND_API_KEY`, `MAIL_FROM` (an address at that domain) and `FORMS_TO` (the PSA's inbox). A free Resend account sends 100 emails a day.
- Which photograph shows the pavilion as it stands today, and whether both may be shown on the site.
- Whether the repository should be made private before the hidden pages' words are committed. It is public today, so their words could be read by anyone from the day they are pushed, whatever the site itself shows.
- Whether the arcade's own appeal, which still names the box goals among the things being raised for, should be brought up to date.
- Everything in the brief's list for before launch.
