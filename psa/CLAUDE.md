# CLAUDE.md: the Wymondham College PSA sport website

**Read `docs/HANDOVER.md` first.** It says what is built, what John has decided, what is left and who it is waiting on. This file holds the rules.

These rules govern the folder `psa/` and nothing else. The rest of the repository is the Winter Fayre Sports Arcade, governed by `../CLAUDE.md`. **The arcade must keep working exactly as it does.** Its rules on no names, no photographs, no cookies and no database are not this site's rules. Its rules on plain English, British spelling, no dashes, no exclamation marks and no model identifiers are, and its test of them (`../tests/rules.test.js`) reads this folder too.

## What this is

A permanent public website for the Wymondham College Parent Staff Association (PSA), registered charity 273057. It celebrates what the PSA has funded in College sport, tells the College's sporting story, and leads people to give, join or volunteer. PSA committee members keep it up to date through an admin area. It runs as a second service beside the arcade, in the same Railway project and environment.

John asked for it with a written brief and an agreed design, page by page (23 December 2026). Both are his and are kept out of this repository: the design carries pupils' names. If you do not have them, ask John for the pack. Match the design.

Not in this build: taking payments, online subscriptions, a working monthly draw, buying slabs online, and sponsorship packages. Every gift is made on the PSA's JustGiving page.

## What may never be in this repository

The repository is public. Anything committed can be read by anyone, launched or not.

- Nothing that names a pupil, anywhere: code, seeds, tests, screenshots, commit messages, pull requests. Award winners are loaded by John in the admin, never seeded from here. Tests use the invented names in `tests/support/invented.js`.
- No file from the design pack. Its logo and shield may be used, converted to WebP.
- No secret, no real enquiry and no email address of the PSA or of any person. Setting names go in `.env.example`, empty.
- No partner, supplier or club that John has not said may be named.
- Before a push, if you have the awards file, run `node tools/names.mjs <path to it>`. It says whether any winner's name is in the repository or its new commit messages, and never prints a name.

## How it is built

Node 22, Express, pages drawn on the server, Vite for the page script, three.js for 3D: the arcade's approach, copied where it helps and noted where it came from.

- **Nothing here may import from outside `psa/`.** Railway is given this folder alone. A test checks it.
- Every page is complete with no script. The script adds the menu, calculators, motion and 3D.
- `server/pages.js` is the one list of pages. A page can be reached, and is linked to, only when it is both written (`server/render/index.js`) and published (its switch in the database). Never write a link to a page without asking `content.to(key)`: a hidden page must leave the menu, the footer, the sitemap and every link at once.
- Pages are written with the `html` tag (`server/html.js`), which escapes whatever is put into them. `raw()` is for the site's own fixed drawings and nothing else.
- The database changes only by a new numbered file in `migrations/`. One that has been run is never edited: a test and `npm run migrate` both refuse it. What the site starts with is in `server/starting.js`, added once and never put back.
- **What the PSA says on its pages is in `server/texts.js`,** in parts, one for each part of a page. A page asks for them by name (`content.part`), so an owner can change any of them, and a new sentence goes there and not in the page. What is fixed, and why, is said at the head of that file: such as how tax works, that funds remain PSA funds, and what a button says. A total that can be worked out from the entries is never typed into one.
- What an editor types is drawn by `server/words.js` and never as markup. Write straight apostrophes and speech marks in the code: `server/typeset.js` sets the printed ones.
- Colours are set once, at the top of `client/site.css`. A test refuses a colour written anywhere else.

```
shared/       what the server and the page script both read: giving.js the sums of the calculators,
              prose.js how a story is kept, links.js the addresses that people type
server/       index.js starts it, app.js has the routes, pages.js the list of pages, content.js reads the
              database (a few seconds' copy, and the last good one if it goes away), texts.js the words
              of every page, words.js and typeset.js what an editor typed made into a page,
              figures.js the money, days.js the dates, awards.js the winners in tables, forms.js what the
              forms ask and what becomes of what is sent, mail.js the site's email, migrate.js,
              seed.js and starting.js the database and what it starts with, preview.js the lock,
              security.js the browser rules and limits, counts.js the anonymous totals, assets.js and
              small.js the files and how they are sent, places.js where on the pages a photograph can
              stand, naming.js what may be somebody's whole name in words about something else,
              instagram.js the PE Department's latest posts, render/ the pages (parts.js has what they share, form.js draws a form)
              media/ the photographs and film: photo.js and film.js read what is sent, bucket.js is the
              storage, index.js puts them in it, takes them out and gives them to visitors
              admin/ the admin: index.js its way in and its gate, people.js who may sign in, lists.js
              every list it looks after, entries.js how an entry is saved, fields.js the boxes and what
              is typed in them, passwords.js what is kept of a password and which are too easy,
              log.js, letters.js, looking.js a change seen before it is saved, editing.js a page
              with its pencils, from.js the page that someone is changing it from, said.js what is
              said once something is done, standing.js how each thing stands, for the first
              screen, missing.js what the site is waiting for,
              photographs.js what each one is beside, awards.js the winners and their file,
              upload.js a file that is sent, names.js what looks like a whole name, slugs.js a
              story's address, once.js a form taken once, carry.js what was typed by someone who
              had been signed out, routes/ its screens' addresses; and render/admin/ the screens
              themselves: frame.js has what they share, menu.js the menu, marks.js what each row
              of a list starts with, pencils.js what is beside whatever can be changed on a page,
              bar.js the bar at the foot of the site's pages, icons.js the drawings
client/       site.css and main.js: the menu, the figure that counts up, headings and cards that rise;
              give.js the calculators, slabs.js the terrace's buttons, film.js the film on the home
              page; stage.js what a picture in 3D is drawn on, walk/ the walk round the fields on the
              home page (evening.js and ground.js are its light and its turf), terrace/ the pavilion's
              terrace; fonts/ with their licences; admin.css, admin.js, desk.js, panel.js (the form
              beside the page) and writing.js (the box a story is written in) are the admin's own,
              and no visitor is sent them
migrations/   the database, one numbered file at a time
assets/       brand/ the logo and shield, photographs/ the two of the pavilion that John has said may be
              shown, pictures/ the fields and the equipment at each size they are
              shown, walk/ the model and the paintings of the walk, 3d/ the Blender scripts that make
              all of those (its README.md says how), cards/ what a link to each page brings with it
              where it is shared
tests/        node:test against a real Postgres, and a word search of the whole repository;
              support/invented.js fills every list with invented entries, for the tests and the check;
              support/forms.js has a stand-in for the email: no test or check ever sends one;
              support/admin.js signs invented people in to the admin, as they would do it themselves;
              support/bucket.js has a stand-in for the storage, and support/photos.js draws
              photographs and a film: no picture of anyone, or of anywhere, is a file here;
              support/behold.js has a stand-in for the list of posts from Instagram;
              support/seen.js works out where in a 3D picture a thing should be
tools/        check.mjs (npm run check), migrate.js, admin-link.js, names.mjs (see above), cards.mjs
              (draws assets/cards)
```

```bash
npm install
npm run dev          # build, bring the database up to date, serve on http://localhost:3000
npm test             # the server's tests, then the page script's
npm run check        # build, then every page in a real browser from 320 to 1440 wide
                     # (CHECK_ONLY=forms,used runs a few parts of it while something is put right)
npm run migrate      # bring the database in DATABASE_URL up to date
npm run admin:link   # print a link for an owner to sign in with, for when the email does not work
```

The tests and the check need a Postgres database to make a corner of, in `TEST_DATABASE_URL` (by default `psa_test` on this machine, user and password `psa`). Without one they fail, and never skip. The check uses the Playwright installed on the machine.

- Agreed dependencies: `express`, `vite`, `three`, `pg`, `sharp`, an S3 client for the bucket and a multipart upload parser, with `vitest` for tests. Resend and Behold are called with plain `fetch`. Ask John before adding any other dependency or any paid service.
- Fonts are served from the site itself with their licence files: Barlow 400, 500, 600 and 700, Barlow Condensed 700 and 800, Lora 500 italic.
- Every picture, film, 3D model and font is listed in `ASSETS.md` with its source, licence and date. A test checks it.

### Railway

- The service: this repository, root directory `/psa`, watch path `/psa/**`, build `npm run build`, pre-deploy `npm run migrate`, start `npm start`, health check `/health`. These are set in the service's own settings page. There is no `railway.toml` here and there must not be one: Railway has retired it.
- Never use `railway config apply`: it deletes whatever its file leaves out.
- Postgres over the private network, with scheduled backups on, and one backup restored into a separate database before launch to prove it works.
- A private storage bucket in a European region for photographs and film. The site fetches files and serves them from its own address.
- Settings: `SITE_ORIGIN`, `NODE_ENV`, `DATABASE_URL`, `BUCKET_*`, `SESSION_SECRET`, `OWNER_EMAIL`, `RESEND_API_KEY`, `MAIL_FROM`, `FORMS_TO`, `LEGACY_TO`, `BEHOLD_FEED_URL`, `PREVIEW_PASSWORD`. Never ask John to paste a value into the chat.

### Locked until launch

While `PREVIEW_PASSWORD` is set, every page asks for it, every page is `noindex` and `robots.txt` turns search engines away. `/health` stays open. The admin has a lock of its own and does not ask for the password as well, and someone signed in to it sees the site without. Removing the variable is the launch, and only John does it.

## Pages

| Address | On launch |
| --- | --- |
| `/` | Live |
| `/our-sporting-story` | Live |
| `/honours-and-awards` | Live |
| `/psa-support` | Live |
| `/future-projects` | Live |
| `/pave-the-pavilion` | Register interest only |
| `/become-a-member` | Register interest only |
| `/give-monthly` | Live |
| `/monthly-draw` | Hidden |
| `/events` | Live |
| `/business-supporters` | Live |
| `/double-your-support` | Live |
| `/giving-and-tax` | Hidden |
| `/wills-and-legacy` | Hidden |
| `/old-wymondhamians` | Live |
| `/news` and `/news/<story>` | Live |
| `/about` | Live |
| `/privacy` | Live |

Each page has a published switch in the admin. A hidden page answers "not found", and disappears from the menu, the footer, the sitemap and every link. So do words elsewhere that promote it: while the monthly draw is hidden, no page mentions a draw. Someone signed in to the admin can still see a hidden page.

Where the live site differs from the design:

1. **No made up data.** No sample slabs, names or totals. Until its campaign opens, Pave the Pavilion explains the idea, shows an empty terrace and offers a form to register interest. The checks the committee is making stay off the public page.
2. **No unfinished wording in public.** Nothing that says "to be updated" or "in the live site this would". An empty photograph, quote, committee member, supporter list or total is left out and the layout closes up. The admin lists what is missing.
3. **Membership** shows its four types without prices. Its form registers interest, with no Gift Aid declaration.
4. **The old appeal poster and the values banner are not used.** The 3D story takes the poster's place, and the values are built in the page.
5. **Cricket covers:** three quotes have been obtained. Never name a supplier. Write "up to 10 teams".
6. **Partner clubs:** Morley Youth Football Club may be named. No other club, until John says it is confirmed.
7. **Business supporters** get a listing and a link marked `rel="sponsored noopener"`, and nothing else.
8. **The Director of Sport's welcome is used word for word.** Do not edit it. One thing in it has been changed, at John's word (24 December 2026): it says 70 teams, as the rest of the site does, and not 69.

## Figures

Figures live in the database, in whole pence, and are edited in the admin. Totals and percentages are worked out from the entries, never typed a second time. A progress bar shows only when an admin has entered an amount raised and a date, written as "£400 raised by 12 January". JustGiving gives one total for its whole page: do not guess how it divides between funds, and do not read the page automatically.

## Admin

At `/admin`, `noindex` and never cached. The people using it are volunteers on phones, so it is calm and obvious. John asked for it to be protected by a password, to look great, and to be intuitive and easy to use (24 December 2026). It is for this site alone: the arcade has none, and he does not want one there.

- **Signing in** is by invitation, with an email address and a password of one's own. The first time, and for whoever has forgotten theirs, there is an emailed link: 15 minutes, used once, and then a password can be chosen. Opening the link shows a Sign in button, because email scanners open links and would use it up. The answer is the same, and takes as long, whether or not an address is known. Attempts are limited by address and by connection. Only a hash of each link and session is stored, and only what scrypt makes of a password (`passwords.js`). The session cookie is `HttpOnly`, `Secure`, `SameSite=Lax`, 7 days, and ends at once on signing out or being removed. A second one, for 180 days, marks a browser that someone has signed in with, so that strangers cannot use up the links or the tries of anyone who has. It says nothing of whose it is and lets nobody in. Every change carries a cross-site request token. `npm run admin:link` prints a link for an owner if email fails.
- **A password** is 12 letters or more, and not one that a stranger who knows the site would try first. It is never put in a page, in the log or in an email, not even to be put right, and nobody can look one up: an owner can only have a new link sent. Changing one asks for the one there is, unless someone came in by a link in the last hour, ends every other session of theirs, and tells them by email. (The brief said "no passwords to manage". John's later words replace that, and the link is still there for anyone who would rather have it.)
- **Two roles.** An owner does everything, including people, page switches, slabs and figures. The last owner cannot be removed. An editor has news, events, photographs, quotes, awards and committee.
- Deleting asks first. There is a preview before publishing. News takes plain paragraphs, headings, links and photographs, never raw HTML. The log says who changed what and when, for 12 months.
- **Photographs:** JPEG, PNG and WebP. (HEIC is not taken: `sharp` is built without it, and an iPhone sends a JPEG where it is not asked for.) The real file type is checked. 15 MB for a picture, 60 MB for film. They are turned the right way up, **stripped of all hidden data including location**, and stored as WebP at 480, 960 and 1600 wide. Alt text is required, and so is a tick that the College's photo consent covers everyone shown, kept with who ticked it and when. Deleting one removes every size from the bucket and the pages at once.
- **Film:** MP4 in H.264, up to 30 seconds, silent, with range requests so that it plays on an iPhone. It is written out again with nothing in it but the picture. One that a phone has cut shorter is refused with what to do, because what was cut off is still inside it.
- **Pupils** are shown by first name and initial only. An editor is asked about a name that looks whole, in awards, quotes, news, events and what a photograph shows. Alumni are adults, listed by the College in full.

How it is made, and what a change to it must keep:

- **A screen is `screen()`** (`server/render/admin/frame.js`): the menu, one heading, the way back, and for a form its bar with Save on it (`saveBar`, and `saves`). It goes in the menu (`MENU`, `menu.js`) and in the check (`deskScreens`). There is one look, in `client/admin.css`: use the cards, rows, marks and tiles that are there before making another.
- **It says how things stand.** A row, a form's bar and a tile each say whether something is on the site and what keeps it off, in words, with the gold light only for what is on show.
- **The bars at the foot of a screen,** the menu's few on a phone and Save on a form, stay in sight while the page moves under them. They take less than a quarter of the screen, and whatever is come to with a keyboard stands clear of them. The check measures both.
- **A list is one entry in `LISTS`** (`server/admin/lists.js`) and a table in `migrations/`. Its screens, its pencils, its saving, its log and its tests are all made from that. Words and key figures come from `server/texts.js` in the same way.
- **The site is changed on its own pages.** `/admin/site/<page>` (`editing.js`) is the page as visitors have it, drawn by the same code, with a pencil beside whatever can be changed. A page draws its pencils only while it is being edited (`view.edit`), so for visitors nothing is drawn or worked out, and a test holds the two to the same words. A new part of a page, or a new list on one, has its pencil. Each has a mark once on its page, says in its address which page it is on (`from`), and leads back to that mark when it is done. `from` is a page's name and never an address, so nobody can be led elsewhere by it.
- **Pressing a pencil opens the same form as anywhere else,** on a screen of its own, or beside the page where there is a script (`client/panel.js`). The panel holds no form of its own and knows nothing of what is in it: it fetches the screen, sends the form where the form says, and puts what comes back in its place. As someone types it asks how the page would look (`live`) and changes only what is different. So nothing has to be made twice, and what is right without the script is right with it.
- **A story is kept as plain words with a few signs:** `## ` for a heading, `[words](address)`, `[photo 12]`. One file reads it for the page and for the box with buttons (`shared/prose.js`), and a test proves that neither can change what the other has written. The box (`client/writing.js`) only ever writes into the plain one under it, which is what is sent, and what is pasted is read for its words, headings and safe links and nothing else. A new kind of thing in a story goes in that file first.
- **What is an owner's is behind one gate** (`OWNERS_ONLY` and `mayGoOn`, `server/admin/index.js`), by the first part of its address, before any route is reached. That part is read as the routes read it, however it was spelled: `/admin/%6cevels` is `/admin/levels`. A new screen for owners goes in it.
- **Every change** asks `desk.ours(req)` first, or is a `desk.button`, and is made by `desk.change` with its line in the log beside it, so that neither is ever there without the other. Visitors see it at once.
- **A form is taken once.** Its page gives it a number (`once`, in `tokenIn`), and a second press is led to where the first was (`once.js`). That holds only until something is changed: then it is a new press, from an older page, and does what its button says. What adds something, or moves it along by one, is never done twice, so its address ends in `/new`, `/add` or `/move`. A form with a file in it is read by `desk.upload`, which asks again who sent it when all of it is here: that can be minutes later, and they may have been taken off the list.
- **The log says which parts were changed and never what they said.** That may have been a pupil's name, taken off because someone asked.
- **Never say that something is on the site unless it is,** nor that it is off it. `whyNot` and `hiddenWith` know why it is not. What a page says has been done comes to it in its address, which may be opened again a week later: look at how things are before saying it.
- **Nothing typed is lost.** Whatever goes wrong, the form comes back as it was with what to do in plain words. Two people cannot write over each other unseen: a form carries when it was drawn from (`seen`), and a year of winners what was in each of its boxes. Someone who was signed out as they saved takes what they typed with them while they sign in (`carry.js`), inside the page and nowhere else.
- **A whole name is asked about, and never refused** (`names.js`, and `../naming.js` for words about something else), since it may be right. It would sooner ask once too often than miss one, but it must never ask about a name written as it should be, or people will learn to tick without looking. A new box that a pupil's name could be typed in asks too (`newNamesIn`), and is not asked about again for what was in it already.
- **A story's address** is made from its headline and does not change once the story has been out, so that a link to it goes on working. A name taken out of the headline would still be in it, so there is a tick to give it a new one (`slugs.js`).
- **Looking first is the site's own page,** drawn from the change made and then undone (`supposing`), and never a copy of how a page looks.
- **A photograph is the consent behind it.** None is added without the tick, a visitor is given one only while it is on a page they can open (`photographs` in `server/content.js`) and a film only while it plays there (`films`), and deleting one is never an owner's alone. Its files are written down as loose before they are put in the storage and before they are let go of (`loose_files`), so that whatever goes wrong in between they are found and deleted. A new place for one is an entry in `server/places.js`, or `photo` on a list, and the page must read well without it.
- It works with no script. The script opens the menu over the page and a pencil's form beside it, gives a story's box its buttons, finds something in a long list, shows a password as it is typed, asks before someone leaves with something typed and not saved, and fills in the link that was sent.
- **The guide** (`server/render/admin/guide.js`, at `/admin/guide`) tells a volunteer how to use all of this on one sheet of paper. If a screen, a button or what someone may do changes, it changes in the same piece of work.

## Forms and email

- Each form sends one plain email to `FORMS_TO` through Resend, with the visitor's address as the reply address and the form's name in the subject.
- A form is an entry in `FORMS` (`server/forms.js`) and a `formBand` on its page. Nothing else is needed for it to be sent, limited, checked and tested. While the site has no email there is no form, and the page must read well without one.
- **Nothing from a form is written to the database or the logs.** If the email cannot be sent, the page says so, keeps what was typed and offers another try. Never show a thank you for a message that was not sent.
- A hidden trap field, a minimum time, rate limits, length limits and a cross-site token. No outside captcha.
- **Resend's free plan sends a hundred emails a day,** and then nobody could sign in. So the forms, and links asked for by strangers, each have a share of the day (`A_DAY`, `server/mail.js`). Anything new that sends an email has to fit in what is left.
- **A limit counts lines and not addresses** (`connectionOf`, `server/security.js`): one home has more IPv6 addresses than could ever be counted.
- Under each form: "We use this only to reply to you", with a link to the privacy page. If a form is for more than that, it says what (`use`).

## Giving

- Every Give button goes to the site's own `/give` or `/give/<fund>`, which adds one to an anonymous daily total and sends the visitor to the PSA's page on JustGiving. Only known fund names are accepted. Whatever is wrong, the visitor is sent on: the gift matters more than the count.
- Beside a fund's button: "Please name the fund in your JustGiving message." On Give Monthly: "Choose monthly on JustGiving and enter £10." Nothing may suggest that a choice carries over.
- Calculators work on the page and send nothing. They read sensibly with an empty, negative or very large figure.

## Instagram

The server fetches the Behold feed once an hour, keeps the last good copy, and fetches the pictures too, so visitors' browsers contact no other site. It fetches only from the configured feed and Behold's own picture hosts, with time and size limits. A post removed on Instagram goes at the next successful fetch, pictures included. Six posts, each linking to Instagram, with a short caption as alt text. With no feed, the panel stands without the grid.

- The list and the pictures are kept in memory (`server/instagram.js`), and nowhere else: neither the database nor the storage ever holds one. A list that cannot be had leaves the last good one, for three days at most.
- **Captions are written elsewhere, by people who do not have this site's rules.** One that may name somebody in full is not repeated: the post is called by its date. Nothing else that Behold says of a post is shown.
- A list of any other account is refused.

## Look, motion and 3D

The look is **golden hour on the College fields, with the finish of an honours board**: the evening views at the tops of pages, each project on a base with a gold rim like a medal, large figures in gold leaf. John asked for it to be "really special and premium" (23 December 2026). The agreed design sets the words, their order and the colours; the finish may go beyond it. New pages are built in the same style, from what is in `server/render/parts.js`.

- Colours, set once: purple `#633053`, deep `#4d2341`, footer `#45213b`, raised panel `#6e3a5e`, gold `#d6b36a`, pale gold `#e8cf95`, cream `#f7f3ee`, muted text `#574454`. **Gold is for text on purple only.** On white or cream it cannot be read.
- The logo and shield are shown as supplied, on their own purple. Do not redraw or recolour them. The one exception is in the pictures of the rugby posts: the shield on the protectors is white on blue, and slate on their white heads, because the College's real ones are printed so (John's photograph, 26 December 2026).
- **The pictures** (`assets/pictures/`, `server/render/pictures.js`) are illustrations made in Blender, and the foot of every page says so. None may look like, or be described as, a photograph of a real event, and nobody is in any of them. An evening view carries "An artist's impression of" in its alt text. `assets/3d/README.md` holds what must stay true of them: one scale on each base, the College's own things in their own colours, the fields laid out as they are, and no maker's name, league's mark or union's mark.
- **The photographs John sends are to work from.** None goes on the site or into the repository unless he has said that one may, and never one with a pupil in it but through the admin. He has said so of the two of the pavilion (24 December 2026), which nobody is in: they are `assets/photographs/`. Each stands in its place on a page (`own`, in `server/places.js`) until the PSA puts another there in the admin, and has a few words under it, because one shows brick walls and the pavilion is timber today.
- On an evening sky stand only the line over the heading and the heading itself. On a phone everything else is below the picture. `npm run check` measures words against what is really behind them.
- Gold leaf (`.leaf`) is for figures, and for a heading's last words. It takes no `text-shadow`: a browser draws that over the gold and dulls it.
- **The card a shared link brings** (`server/render/cards.js`) is the page's name over one of the site's own pictures. If a page is renamed, `node tools/cards.mjs` draws it again, and a test fails until it has been. No figure goes on one, nothing an editor types, and no photograph: the places a link is posted keep a copy that nobody here can take back. A page that starts hidden has the home page's.
- WCAG 2.2 AA: visible focus, a skip link, labelled fields, one main heading a page, tables with proper headers.
- Animate only `transform` and `opacity`. Never take over scrolling. No sound anywhere.
- **The home page's 3D story** is a walk round the College fields (`client/walk/`), and began as the arcade's (`client/story/`). Its words are the cards of what the PSA has funded: the page has them once, whole and with no script, and where 3D can be drawn the script makes each one a stop on the walk, with the fields pinned above the words on a phone and beside them on a wide screen. The words are the story and are never covered, nothing on the screen moves when it begins, and drawing eases off on a slow phone. If it stops working the cards come back, with the visitor still at the same one. The setting is a summer evening on the College fields in purple dusk and gold light: no snow, Christmas trees, snowmen, presents, stars or fayre boards. Captions and amounts come from the database.
- **Neither it nor the terrace is begun** with reduced motion or data saving, in a browser that would draw 3D slowly, on a screen under 480 high, or for someone sent to a place further down the page. Nothing of either is fetched until someone has begun to scroll and it is near.
- **Nor is it begun where any of it is on the screen already,** so the first screen of both pages fills the screen, up to 1600 pixels high on a wide one (`.opening`, `.hero-tall`). When the home page's did not, an iPad held upright and a very large monitor never had the walk.
- **The tables are indoors,** in the College's own table tennis studio, which is in a building far to the left of the pavilion (John, 26 December 2026). The camera travels there across the fields and in at a window, and comes back past the pavilion (`flight`, in `plan.js`). After one flick of a finger that takes a second and a half, and no less (`keepUp`), and the page has more room on either side of the tables' words for it to be seen in. The room is a scene of its own (`client/walk/studio.js`; `indoors` and `viewIn` in `plan.js`): only one of the two is drawn at a time, and the picture is dark whenever it changes.
- **The room and the building are paintings,** laid back on plain shapes from the one place each was painted from (`studio.js`, `hall.js`). For the room that is where the camera is at the tables' stop: move the camera there, or a wall, and it has to be painted again (`assets/3d/README.md`). A test proves that nothing unpainted is ever seen of it, and another that the way there and back goes through no building and no tree.
- **A project stands on the fields** if its picture is one of `STANDS` (`server/render/pictures.js`) and has a place in `client/walk/plan.js`. One an admin adds is a stop with words only. What is being raised for now is shown in gold light, as something not there yet: never show it as though it had been bought.
- **The pavilion terrace** (`client/terrace/`) takes its slabs from the database. The grid of buttons under it is the real control: the 3D follows it, and a tap on a slab in the picture only presses that slab's button. A slab is stone until it is paid for, or picked by the visitor to see how it would look. The pavilion follows John's photographs (`assets/3d/things.py`), and is described as an artist's impression.
- **Blender models** are scripts in `assets/3d/`, committed with the GLB they export: real sizes in metres, no maker's names. Blender itself is never part of the build.
- Budgets: first load on a phone under 250 KB before 3D and pictures, with three.js not in it, and under 400 KB of pictures before anyone scrolls. Models under 1.5 MB on the home page and 1 MB on the pavilion page, fetched as the section nears the screen. 30 frames a second on a mid-range phone, pixel ratio 2 at most, no drawing out of view. Lighthouse on mobile: 90 for performance and 95 for accessibility on the home page.
- With reduced motion, no WebGL, no script or data saving on: a still picture from the same scene, the final figures, and the film's poster with a play button.

## Phones first

Checked at **360, 375 and 390** wide, and at 768, 1024 and 1440, the admin included.

- No page scrolls sideways at any width from 320. Use `overflow-x: clip` on the wrapper, not `hidden` on the body. Long emails and addresses wrap.
- Everything tapped is at least 44 by 44 pixels, 8 pixels from its neighbour.
- One column on a phone: page tops, projects, funds, ways to help, honours, alumni, forms with labels above fields. Key figures and PE DEAL are two by two, and PE DEAL goes to one column at 360 if its words are tight. Instagram is two across. The footer is one column, or two from 375.
- The header is shield, name, Donate and Menu on one row. The menu is full width and one column, scrolls inside itself, and closes with Escape and on choosing a link.
- The home 3D is pinned at no more than half the screen, with at least 320 pixels left for words, and is not pinned on a screen under 480 high. A finger over 3D always scrolls the page.
- Below 600 wide an award table's rows become cards with their year labels, and the slab grid is five across with row labels.
- **An iPhone lays some things out its own way,** and `npm run check` is in Chrome. Styles are built for iOS 15 and later (`cssTarget`, `vite.config.js`). Cards packed in columns only fade in, with their gap inside them, and a new use of `overflow: clip` has `hidden` beside it. Look at anything new in how a page is set out in Safari's engine as well (`docs/HANDOVER.md` says how).
- Pictures are WebP with `srcset`, `sizes`, width and height, lazy below the first screen, and no wider than 960 on a phone.
- Body text and form fields are at least 16 pixels, nothing is under 14, and headings use `clamp()`. Everything works at 200 percent zoom.

## Security and privacy

- A strict Content-Security-Policy: this site only, a nonce for any inline style, no inline script, no style attributes, no frames.
- Every value is escaped. SQL always uses parameters. A web address typed in the admin must be `https`.
- No analytics service, advertising or outside fonts. Visitors get no cookies: only admins do, and the preview lock before launch.
- Logs never hold form contents, email addresses or tokens.
- Do not copy the arcade's permanent `noindex`: this site must be found after launch.
- The privacy page says exactly what the site does. The PSA approves its wording before launch.

## Working rules

- One branch for each piece of work, merged by pull request with these sections: What this is, Safety and privacy, Mobile, Checks.
- Before every push, run the arcade's `npm test` and `npm run check`, and this folder's own checks.
- You may merge your own pull request once GitHub's checks are green and the work has been compared with John's brief (John, 23 December 2026). Never merge with a failing or skipped check.
- **Stop and ask John before** anything that deletes data or a Railway resource, changes the arcade, adds a cost or a dependency, removes the preview password, or changes a domain.
- John is not a coder. Explain in plain English, and ask only when a decision is his.
- Keep `docs/HANDOVER.md` current.
