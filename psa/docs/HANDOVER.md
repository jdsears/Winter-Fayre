# Handover: the Wymondham College PSA sport website

A permanent public website for the Parent Staff Association of Wymondham College, celebrating what it has funded in College sport and leading people to give, join or volunteer. It is being built in this folder, beside the Winter Fayre arcade, as a service of its own. The rules are in `psa/CLAUDE.md`.

This file is in a public repository. Names, inboxes and the reasons behind some decisions are in John's own brief, not here.

## Where it stands

**Phases 1 and 2 are built** (23 December 2026): the service, its database, the lock, the design, the header and footer, all fifteen pages that are open at launch, six forms with their email, two calculators, the terrace, and a pass over the look of all of it, with pictures of the College's own fields and equipment. Since then the home page has gained its walk round the fields in 3D, Pave the Pavilion its terrace, whose slabs turn over to gold, and the site its admin, photographs and film included, and the PE Department's latest posts from Instagram (24 December 2026). The three pages that stay hidden at launch are written too, and are kept out of this repository while it is public: John has their code as a file, and they join the rest once he has made it private (see the end). **It is not on Railway yet.** Its service cannot be made until the arcade has come off `railway.toml`, which Railway stops reading on 1 January 2027. That is done in Railway's settings, by John, before the file is deleted: see "Railway, in this order" below.

| Phase | Work | State |
| --- | --- | --- |
| 0 | Protect the arcade | Repository side done. Railway side waiting on John |
| 1 | Service, database, preview lock, design system, header and footer, Home, About, Privacy | Built and merged (pull request 23). Waiting for its service on Railway |
| 2 | All other pages, page switches and seed data | Built: every list in the database and what it starts with, the other twelve open pages, and a pass over the look of the whole site (see decision 8 and "The look" below). The three hidden pages are written, and wait outside this repository until it is private (see the end) |
| 3 | Admin: signing in, roles, every list, photographs, the awards import, the log | Built: see "The admin" and "Photographs and film" below. On 24 December John asked for more of it (decisions 18 and 19), and all of that is built: a password for each person, a new look, changing a page on the page itself, and writing a story with buttons |
| 4 | Forms, giving links and counts, Instagram, film | Built: see "The latest posts from Instagram" below for that. The film is one an admin adds to a photograph |
| 5 | Blender models, the 3D story, the terrace, motion | The models are made and every picture on the site comes from them. The 3D story and the terrace are built: see "The walk round the fields" and "The terrace in 3D" below |
| 6 | Launch check | What can be done before the service exists is done. The rest is in "Before launch" below |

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

9. The £10,000 project is called "Football goals", as short as that, because the words under it say which goals they are.
10. The full-sized goals are white box goals held up from posts behind them, and the PSA paid for two 9-a-side goals on wheels as well. Both are shown.
11. Things are shown at their true size beside each other. A ball beside a full-sized goal looks small.
12. The balls and the hockey stick are to look real. They carry the PSA's shield and the College's name, and no maker's name.

Those four, and the lie of the land in the evening views, came from John as he saw the pictures being made. So did two more on 26 December 2026, each with a photograph to work from: the table tennis tables are shown in the College's own studio, and the rugby posts in the protectors the PSA paid for, as they really are. What must stay true of them all is in `assets/3d/README.md`.

On 24 December 2026, asked, he said yes to all of these:

13. The pavilion is drawn as it stands today, in timber with white railings.
14. The PSA's shield belongs on the football, the netball and the rugby ball.
15. The two photographs of the pavilion that he sent may be shown on the site. They are: see "The fields and the pavilion" below.
16. The arcade shows the box goals as already funded. That is done.
17. The repository is to be private. Only he can change that, on GitHub. The three hidden pages' words join the repository once it is.

And in his own words, the same day:

18. "Can we also build a password protected CMS that looks great, intuitive and easy to use?" A CMS is what the admin is, so it is the admin that has been made into that. Each person has a password of their own, where the brief had "no passwords to manage". The emailed link is still how someone comes in the first time, and when they have forgotten theirs.
19. It is for this site and not for the arcade.

## Railway, in this order

1. The arcade's settings are copied into its own settings page, and its watch paths set to `**` and then `!/psa/**`.
2. If the arcade's settings show a Config File path, it is cleared.
3. `railway.toml` is deleted by pull request, and `/health` on the arcade is checked for `"kept":"file"`.
4. **Only then is this site's service created.** Railway reads a `railway.toml` at the top of a repository as well as at a service's own root, so a new service made while the arcade's file is still there could be given the arcade's settings.
5. Postgres first, then this site's service: root directory `/psa`, watch path `/psa/**`, and the commands in `psa/CLAUDE.md`. For phase 1 it needs `NODE_ENV` (production), `DATABASE_URL` (by reference to Postgres), `SESSION_SECRET` (a long random value) and `PREVIEW_PASSWORD`. `SITE_ORIGIN` can wait until there is a domain: until then the site uses the address Railway gave it. For photographs and film it needs a storage bucket in the same environment, **in a European region, which cannot be changed later**, and the five `BUCKET_*` settings by reference to it: `BUCKET_NAME` is its `BUCKET`, `BUCKET_ENDPOINT` its `ENDPOINT`, `BUCKET_REGION` its `REGION`, `BUCKET_KEY_ID` its `ACCESS_KEY_ID` and `BUCKET_SECRET` its `SECRET_ACCESS_KEY`. Without them the site is whole and says in the admin that there is nowhere to keep photographs yet.
6. Railway turns on scheduled database backups by itself on its Pro and Enterprise plans only. On any other plan they are switched on by hand, in the database's Backups tab.

## What is built

**The service** (`server/`). Express, with every page drawn on the server.

- **One list of pages** (`server/pages.js`). The menu, the footer, the sitemap and every link ask it. A page is there only when it has been written (`server/render/index.js`) and its switch in the database is on, so the pages of phase 2 will appear in the menu and in the home page's buttons by themselves as each is written. Bands of the home page that lead to a page not yet there are left out until it is.
- **The database** (`migrations/`, `server/migrate.js`, `server/seed.js`). Numbered SQL files, each run once by `npm run migrate`, in turn if two copies start together. A file that has been run may not be changed: the next change is a new file. What the site starts with (`server/starting.js`) is added once and never put back or overwritten, so what an admin changes or deletes stays that way.
- **The lists** the admin looks after: projects, sports, alumni, awards, quotes, events, stories, committee, supporters, kinds of slab and the slabs themselves. Awards, quotes, committee, supporters and slabs start empty, and whatever would show them is left out until there is something to show.
- **What the PSA says on its pages, beside the lists,** is in one file (`server/texts.js`), in sixty-two parts, one for each part of a page. An owner can change any of them, and put back what it began with. A few things are fixed, so that they stay right: the privacy page, how Gift Aid and tax work, the charity's name and number, that funds raised remain PSA funds, what a form asks, sentences that are worked out from the lists, and what the buttons, links and labels say. The Director of Sport's welcome is one of the parts. A test holds it to the agreed words, and the admin asks for a tick to say that a change to it has been agreed.
- **What is about a hidden page goes with it.** An event or a story can be marked as being about a page, and is not shown while that page is hidden. An event with a date goes once the date has passed.
- **What an editor types** (`server/words.js`, `shared/prose.js`) is kept as plain words, a paragraph to a line, with a sign for a heading, a link and a photograph and nothing else. A link to a page of this site is drawn only while that page is open. Apostrophes and speech marks are set as a printer sets them on every page, however they were typed (`server/typeset.js`).
- **Award winners** (`server/awards.js`) are drawn as a table with the latest three years side by side, and earlier years folded away below. On a phone each row is a card.
- **If the database goes away** the last copy of the pages goes on being shown, and giving still works. A new copy of the site with no copy to show says so plainly.
- **The health check** says no until the new copy has reached a database that is up to date, so a bad deploy never replaces a good one. After that it always says yes, because Railway restarts a copy that keeps saying no, and a restart would lose the pages being shown. It says how the database is in words: `ok`, `behind` (run `npm run migrate`) or `away`.
- **The lock** (`server/preview.js`). One cookie, the same for everyone, for 30 days. Changing the password shuts everyone out again. Ten tries in ten minutes for one connection, two hundred for everyone.
- **Pages are sent squeezed** by the service itself (`server/small.js`), because Railway does not do it.
- **Giving.** `/give` and `/give/<fund>` count the tap and send the visitor to JustGiving, which is not told where they came from. What a browser fetches before it is asked for is not a tap, and two hundred in a minute is as many as are counted, whoever is pressing. Everyone is sent on, counted or not, and with the database away too.
- **The forms** (`server/forms.js`, `server/render/form.js`) are written down once each: what they ask, how long each answer may be, and what to say when something is missing. A form is sent to its own page's address and answered with the same page, so it works with no script. Whatever happens, the visitor is told in plain words, and unless it was sent everything they typed is still there.
    - **Sent once.** Someone who presses twice, refreshes, or goes back and presses again sends one email. If Resend takes an email and its answer is lost, trying again does not send a second.
    - **Turned away:** anything from another site; anything sent within three seconds of the form being drawn; anything with something in a box that people cannot see; more than twenty in ten minutes or forty in a day from one connection, or seventy in a day from everyone. A slip in a form is never counted. Someone turned away by mistake is told to press again, and it goes.
    - **No cookie.** Each form carries a stamp, signed by the site, which says when it was drawn.
- **Two calculators,** on Give monthly and Double your support. The sums are in one place (`shared/giving.js`), so what the server writes and what the script works out are always the same. They only do sums: nothing typed or ticked is sent anywhere, and an empty, negative or enormous figure reads sensibly. With no script each is an example, already worked out.
- **The terrace,** on Pave the Pavilion, is sixty slabs in the database, six rows of ten, none paid for. Pressing one shows how it would look in gold and is forgotten when the visitor leaves. One is gold for everyone only when it is marked as paid, and its name joins the roll of honour under it. The PSA can change how many there are.
- **Business supporters** are listed once they are marked as approved, by name and a link and nothing else. What the PSA notes about one is never on a page.
- **The email** (`server/mail.js`) goes through Resend. Until its three settings are there, no form is shown, the pages lead to the College website instead, and the service names the missing settings as it starts. Resend keeps a copy of an email for 30 days, in the United States, and the privacy page says so.

**The look** (`client/site.css`): golden hour on the College fields, with the finish of an honours board.

- **Four evening views** open the home page (the cricket square and the pavilion), Our Sporting Story (the rugby posts at sunset), Old Wymondhamians (the pavilion close to) and Pave the Pavilion (the pavilion straight on, with its terrace of bare slabs). Each is made twice, tall for a phone and wide. The lock opens on the first of them.
- **Every project stands on a base with a gold rim,** like a medal laid flat, wherever it is named: the goals, the tables, the posts, the cricket square, the covers, the awards, Sports Day, the Colours tie, the scoreboards, the dugouts and a round of the terrace with one slab in gold. Honours and awards opens on three gold cups, Events on tea and cakes under bunting, and the balls, bat and stick of the College's sports are on the home page.
- **They are illustrations,** made for this site in Blender, and the foot of every page says so. The scripts are in `assets/3d/`, with how to run them and what must stay true. A project or story that an admin adds has no picture, and its card closes up round its words.
- **A link to a page brings a card with it** when it is shared in a message or a post: the page's name in large letters over one of these pictures, with the PSA's shield and its charity number. Fourteen pages have one of their own, and the others have the home page's.
- **Figures are in gold leaf,** headings are larger, and pages fade from one to the next where a browser can and movement is welcome.
- Colours are set once at the top of the stylesheet and a test refuses one written anywhere else, and any style that no page uses. While the fonts load, one the phone already has is shown at the same width, so nothing jumps. The pages can be printed.

**The walk round the fields** (`client/walk/`): the 3D story John asked for, on the home page, just under its first screen. The cards of what the PSA has funded become a walk across the College fields on a summer evening. The fields stay in view, at the top of a phone or beside the words on a wide screen, and the camera goes to each thing as a visitor scrolls to its words: a ball struck into the full-sized goals, a rally in the table tennis studio, far off across the fields, a kick over the rugby posts, water on the cricket square with the sun behind it. It ends at what is being raised for now, the wicket covers, drawn in gold light on an empty strip, with the button to give to them.

- **It takes nothing over.** It moves only as the page is scrolled, and the words are the cards' own, from the database.
- **It is an addition.** Someone who has asked for less movement or is saving data, whose phone would draw it slowly, or whose screen is under 480 high sees the cards with their pictures. So does anyone if it stops working part of the way.
- **It is light.** 645 KB in all on a phone and 820 KB on a wide screen, of which the page fetches nothing until someone begins to scroll. The budget was 1.5 MB. A slow phone is given a softer picture, and then plainer grass, so that it keeps moving.
- **The tables are in the College's own table tennis studio, and the camera travels to it.** John asked for both on 26 December 2026: he sent a photograph of the studio to work from, and said that it is in a building "way to the far left of the pavilion" and that he would like the camera to go there quickly. So from the goals it swings round to the left and crosses the fields, past the row of poplars, to a long low building with its lights on, and in at a window (`client/walk/hall.js`). Indoors (`client/walk/studio.js`) are six blue tables in a row, a grey floor, the stone wall and the whiteboard at the far end, and a wall of windows with the evening coming in low across the floor. Then it comes back, close by the front of the pavilion, to the rugby posts. The way there takes about a second and a half after one flick of a finger, and the page has a little more room on either side of the tables' words, so that it can be seen.
- **The studio's building is ours from the outside,** but for what can be seen of it from within: the wall of windows, the white frames and posts, the path and the grass. Nobody has sent a photograph of it. If John or the Director of Sport has one, it can be matched (`assets/3d/hall.py`).
- **What John's photograph of the studio has in it that is not the room is left out:** a member of staff, the stacked desks, the boxes and the maker's name.
- **The rugby posts wear the College's own protectors,** drawn after John's photograph of them (26 December 2026): blue with a white head, the College's name and shield turned to read up them, and the PSA's shield over "Parent Staff Association funded" at the top. The maker's name is left off.
- **The sun is a little out.** It sets behind the pavilion here because that is the best light. Nobody has said where it does set.

**The terrace in 3D** (`client/terrace/`): on Pave the Pavilion, the same evening from in front of the pavilion, with every slab the page has laid before it in stone. Press one, in the picture or in the grid under it, and it is lifted, turned over and set down gold, with the lit windows shining in it, and the camera comes in to see. One that has been bought turns over by itself as the terrace is first seen, and says whose it is.

- **The grid of buttons is still the terrace.** It is what a keyboard or a screen reader uses, it is all there is where 3D would not be welcome or will not run, and the picture only ever presses its buttons.
- **It follows the database.** Any number of slabs, in any number of rows, is laid on the same piece of ground. While none is paid for, every one is stone.
- **It is light.** 417 KB, of a budget of 1 MB, and fetched as the walk is: nothing until someone begins to scroll. Someone who has been on the walk has most of it already.

**The admin** (`/admin`, `server/admin/`): how the PSA keeps the site up to date, made for volunteers with a phone in one hand. There is one thing to do on a screen, and it says what it is.

- **Signing in.** With an email address and a password, for seven days. The first owner comes from `OWNER_EMAIL`, and invites the rest. Someone new is sent a link, which opens a page with one button, and chooses a password there and then. Whoever forgets theirs asks for a link again and chooses another. If a password is changed, its owner is told by email. A browser that somebody has signed in with is known again for six months, by a second cookie that does not say whose it is. So however many links strangers ask for, or passwords they guess at, nobody is kept from their own.
- **A password** is twelve letters or more, and "three words that have nothing to do with each other" is what the site suggests. One that a stranger would try first, such as the College's name with a year after it, is turned down. The site keeps only what is needed to know the right one when it is typed, so nobody can look one up, John and the owners included.
- **The menu** is down the side of a computer and stays there. On a phone the few things that are wanted most are along the foot of the screen, and Menu opens the rest over it.
- **The site is changed on its own pages.** Press Pages and choose one, or press Edit this page at the foot of any page of the site while signed in. It is the page as visitors have it, with a gold pencil beside whatever can be changed. A pencil opens the form for that one thing: beside the page on a computer, where the page changes as it is typed, and over it on a phone, with a button to see how it would look. With a mouse the words themselves can be pressed as well. Once it is saved, the page is there again at what was changed, with a word to say so. An editor sees only the pencils for what they may change.
- **A story is written in a box that looks as the page will,** with a button for a heading, a link and a photograph. Nobody has to know a sign or type an address with care. What is pasted from Word or a website keeps its words, headings and links, and loses the rest. A photograph can be chosen from those that are here, or added there and then.
- **Two roles.** An editor has news, events, quotes, award winners and the committee. An owner has those and everything else: projects and funds, business supporters, sports, alumni, kinds of slab, the words of every page and the key figures, the terrace, which pages are on show, the people and the log. There is always at least one owner.
- **The first screen** greets whoever has signed in, over the evening view of the fields, with a button to add a news story and one to update a total. Under it is a tile for each thing with how it stands ("5 stories, 2 drafts", "Next: 14 March"), then what the site is waiting for: award winners, the committee, prices, a total that has grown old, a business to approve. The public pages never mention what is missing, so this is the only place that does. An owner also sees how each fund is doing, and how often the Donate button was pressed on each of the last 28 days.
- **Every list says how each thing in it stands.** A gold light means that it is on the site, and anything else is said in words: a draft, waiting for its day, its page hidden. Each starts with something to know it by, such as its photograph, its day or its drawing, and a long list has a box to find something in it.
- **Save stays at the foot of the screen,** and beside it on a computer is how the thing stands now.
- **Totals are all on one screen,** each with the day it was true, because they change most often.
- **"See how it looks first"** is beside every Save. It shows the site's own page as it would be, with a bar at the foot to save it or go back and change it.
- **It asks before anything that cannot be undone,** and about a name that looks whole: a winner's, or one in a quote, a headline, a story, an event or what a photograph shows. It may be right, so it can be saved all the same.
- **A button pressed twice does one thing,** as when a phone is slow and somebody presses Save again. A button on an older page, pressed after something has changed, does what it says once more. And what the site says it has done is looked at first: it never says that a photograph is off the site while it is on it.
- **A story's address comes from its headline,** and stays as it is once the story has been out, so that a link someone has shared goes on working. If a name has to come out of a headline, a tick beside it gives the story a new address as well, and the old one answers "not found".
- **The awards file** is read before anything is changed: how many winners are new, which are changed, and which names look whole, with a box to tick if those are right. Only then can they be added. A file of last year's leaves what is there alone. A year can also be filled in on one screen, with a box for each trophy.
- **The terrace** is the grid of slabs as visitors see it. Press one to say whose it is. It turns gold when it is marked as paid for, and not before.
- **Pages** has a picture of each, which leads to changing it, and for an owner a button to hide it or show it. Someone signed in can still look at a page that is hidden, and change it. The home page and the privacy page are always on show.
- **Someone signed in has a bar at the foot of the site's own pages,** which says so and leads to changing the page they are on. Visitors never have it. The Donate button is not counted when they press it.
- **The log** says who changed what and when for twelve months, and which parts of it. It never says what the words were: that may have been a name taken off because someone asked.
- **Nothing typed is lost** if something is wrong, or if someone else has changed the same thing meanwhile. Someone who has been signed out by the time they press Save keeps what they typed while they sign in again, and one press brings it back. Only a photograph or a film has to be chosen again.
- It works with no script, on every width the site is checked at. A pencil then opens its form on a screen of its own, and a story is written in a plain box with the signs explained over it. `npm run check` has a volunteer's whole visit in it, from the emailed link to signing out and in again with a password, and a second one that changes the site on its pages.
- **The guide for whoever looks after the site** is a screen of the admin, `/admin/guide`, led to from the first screen and from the menu. It prints on one side of A4, and the browser check measures that it fits: a browser prints what does not fit at two thirds of its size. Its words are in `server/render/admin/guide.js`, and a test holds the names it uses to the ones on the screens.

**Photographs and film** (`/admin/photos`, `server/media/`, `server/places.js`). A photograph goes beside a news story, a quote, someone on the committee or a project, between two paragraphs of a story, or in one of six places on the pages: the home page, the Director of Sport's welcome, the facilities, the top of Events, Pave the Pavilion and the Old Wymondhamians. The last two have a photograph of the pavilion from the start, which gives way to whatever the PSA puts there and comes back if that is taken off. The others read well with none, so nothing waits for photographs.

- **None is added without the College's consent behind it.** There is a box to tick to say that it covers everyone shown, and the site keeps who ticked it and when. It also asks what the photograph shows, for anyone who cannot see it.
- **What a phone hides in a photograph is taken out:** where it was taken, when, and on what. The photograph is drawn afresh in three sizes, and the one that was sent is not kept. A film is written out again with only its picture in it: no sound, no place, no day, and no notes among the pictures. A phone that cuts a film shorter leaves what it cut off inside the file, so one of those is not taken, and whoever sends it is told how to make one that will be.
- **A photograph belongs to nobody but those who may see it.** A visitor is given one only while it is on a page they can open. One on a draft, on a hidden page or not yet used answers "not found", however its address was come by. So does a film anywhere but where it plays.
- **Taking one down is one button, and an editor may press it.** It leaves every page at once, its address answers "not found", and its files are deleted from the storage, straight away or as soon as the storage answers. A browser that has been shown it may keep its own copy for an hour.
- **Which part stays in** is asked where a place would cut its edges off, and it can be looked at on the page before anyone else sees it.
- **The film** is up to 30 seconds and goes with a photograph, which is its still. It plays on the home page only, silently, while it is on the screen, with a button to stop it. Where movement is not wanted or data is being saved it waits to be pressed. It has to be in H.264, which every phone plays: an iPhone's own setting for that is said where it is asked for.
- **HEIC is not taken.** The library that reads photographs is made without it, for its patents. An iPhone turns one into a JPEG by itself when it is chosen from the photo library on a web page like this one. One chosen from Files stays as it is, and whoever sends it is told what to do.

**The admin was gone over by a reviewer** who had no part in making it, and was asked only to find what was wrong (24 December 2026). It found eighteen things, and every one is put right with a test that failed before. The gravest were that an editor could reach an owner's screens by spelling their address another way, that a photograph cut off half way through being sent could stop the whole site, and that a page left open could undo what someone else had saved since. It then looked a second time, at what had been put right and at the public forms, giving and the panel from Instagram. It found that sixteen of the eighteen had gone and two had only partly, and a few more things, the gravest being a file of winners made to be slow that would have held the whole site up for half a minute. Those are put right in the same way. Not gone over: a film on a real iPhone.

**The latest posts from Instagram** (`server/instagram.js`). The panel that leads to the PE Department's account, on Home and on News, shows its six latest posts once there is a feed of them. Behold, a company that does this for websites, reads the account and gives a list. The site asks for the list once an hour, fetches the pictures itself and shows them from its own address.

- **A visitor's browser asks Instagram for nothing,** and Instagram learns nothing of them unless they choose a post, which takes them to it.
- **A post that is taken down on Instagram goes from here too,** picture and all, once Behold has seen that it has gone: once a day on its free plan. Nothing is kept but the six being shown, and those only in the service's memory. If the list cannot be had for three days, the panel goes back to being the panel alone.
- **A caption is used only to say what a picture is,** for someone who cannot see it, and not if it may have anybody's whole name in it: then the post is called by its day. The panel shows no captions.
- **If the account's password is changed, Behold has to be allowed to read it again.** Until it is, its list stands still, and a post taken down would stay. If one ever has to go at once, take `BEHOLD_FEED_URL` out of the service's settings.

**The checks.** `tests/support/invented.js` can fill every list with invented entries, as long as real ones. The tests and `npm run check` use it to see each page both full and as it is when the site is first set up. On GitHub one of the arcade's own tests is skipped every time, because that job runs its tests before its build and the test is of what was built. It runs here before every push.

**Tried in Safari's own engine** (24 December 2026), the one in every iPhone and iPad, because `npm run check` uses Chrome. Every open page was measured against Chrome from 360 to 1440 wide, and so was every screen of the admin; the walk, the terrace, the menu, the slabs, both calculators and a form were used in it.

- **Put right:** Honours and awards and Old Wymondhamians were set out wrongly until their cards appeared, and then jumped up the screen; the labels on the smaller news cards were stretched right across; and lists to choose from were grey. All of the site's styles can now be read by a phone that stops at iOS 15. `tests/style.test.js` holds what was learned.
- **An iPad held upright never had the walk,** and nor did a very large monitor, in any browser: the first screen of the home page was shorter than theirs, and the walk begins only while all of it is below the screen. It now fills them, with the sports along its foot, and `npm run check` looks at whether both pictures in 3D begin on five such screens. (One over 1600 high, on a wide screen, still has the cards.)
- **The form beside the page and the box a story is written in** were tried in it too, on a computer's width and a phone's: fifty things that someone might do as they write, and a whole change from the pencil to the saved page. One thing was put right: Safari puts a page back where it was just after it has said that Back was pressed, so a page that had been saved jumped away from what was changed.
- **Not tried:** a real iPhone, which is on the list below, and the film, because the engine on this machine cannot read one.
- **To do it again,** on Ubuntu: install `webkit2gtk-driver`, `gir1.2-webkit2-4.1`, `python3-gi` and `xvfb`, for testing only. `WebKitWebDriver` then drives a window as any WebDriver does. Its own small browser will not go as narrow as a phone, so give it a bare window with a `WebKit2.WebView` in it, made with `is_controlled_by_automation`.

**Measured on 23 December 2026:** the home page is 164 KB on a phone (the budget is 250 before 3D and pictures), and the pictures on and near a page's first screen are at most 232 KB (the budget is 400). Nothing jumps as a page loads. Lighthouse on a phone, for Home, Pave the Pavilion, Double your support and Events: 98 to 100 for performance and 100 for accessibility. Again on 24 December with the 3D in place, for Home, Pave the Pavilion, Our Sporting Story, Honours and awards, PSA support and Future projects: 98 or more for performance, 100 for accessibility, best practice and search, and nothing moves as a page loads.

**What differs from the design, and why.** The top of the home page is an evening view of the fields in place of the old appeal poster, which is not to be used. The brief had the 3D story there. It is one band down instead, because the words it tells are the cards of what has been funded, and so that the first screen is there at once on any phone. The space for a film or photograph under "Sport is not an extra here" has the site's own picture until there is one. The Instagram pictures appear once there is a feed of them. On About, the committee is left out until there are names to show, and on Pave the Pavilion so are the kinds of slab until one has a price. The privacy page says exactly what the site does today, and grows with it.

On the pages of phase 2, as they are at first:

- **Our Sporting Story** has no portrait or photographs until some are added, and the quotes from players and parents appear once some are entered. "Join the story" offers only the pages that are open, so today that is giving.
- **Honours and awards** shows each sport's success and teams. The tables of winners appear once John loads the awards file in the admin.
- **Future projects** names no supplier. Its opening line is worked out from the entries, so it says "already funded" and not "already bought".
- **News** leaves out the draw. Its stories hold no sums, so that a figure changed in the admin cannot disagree with one typed in a story. The story about the pavilion waits for the pavilion's page.
- **Old Wymondhamians** says under its form that what is sent is used only to reply, "and to send alumni news if you ask for it", because the form offers that news.
- **Events** leaves out the draw and the note that dates and ticket links are to come. An event gains its date and its link when they are entered.
- **Give monthly** leaves out the sentence about a code on a poster. Its button says to choose monthly on JustGiving and enter the amount, because the choice cannot be carried over.
- **Double your support** leaves out the line on companies' tax and the one on higher rate relief, and the promise that a gift is recorded against a sport. It says to name the sport or project in the JustGiving message.
- **Business supporters** gives each project's price where there is one, and a form in place of an email address. A business may say its gift is for any project that is being raised for.
- **Become a member** shows the four subscriptions with no prices, and its form registers interest.
- **Pave the Pavilion** has no price, no sample gold slabs, no sample names and none of the committee's own checks. It is called an illustration, and says that how the terrace is laid and how many slabs it has will be settled before any are sold. While it is open, the home page, Future projects and News lead to it.

## Found while reading the brief against the design

Dealt with as each page was built.

- **The monthly draw is mentioned on three pages that go live:** Events, News and Pave the Pavilion. While the draw is hidden those words are left out as well. (Done. A test reads every page for them.)
- **Tax wording appears on two pages that go live,** Give Monthly and Double Your Support: relief for higher rate taxpayers, and companies deducting donations. It has had no more checking than the hidden tax page, so those two lines wait for the same check. (Left out. The plain Gift Aid facts are there.)
- **An answer on Double Your Support promises that a gift will be recorded against a chosen sport.** How named gifts are recorded is still to be settled by the PSA's treasurer, so the answer waits for that. (Left out.)
- **Two sentences send people to a code on the appeal poster,** on Give Monthly and News. The poster asks for something already bought, so they are left out. (Done.)
- **The number of teams is 70** (John, 24 December 2026), and no longer 69. It is what the lists of them on Honours and awards come to, now that the College's Director of Sport has said that athletics has four teams and that hockey has no under 13 B. A test holds the two together as the site begins. After that, whoever changes a sport's teams in the admin changes "How many competitive teams", under The key figures, as well. The Director of Sport's welcome, which has a number of its own, says 70 too, at John's word: nothing else in it has been changed.

## The fields and the pavilion, from John's photographs

John sent photographs on 23 December 2026: two of the cricket pavilion with no one in them, one of the fields from further out, one of the goals, and one each of a netball, a rugby ball, a hockey stick and a football. **The two of the pavilion are on the site,** because John has said that they may be (24 December 2026). The one that shows it in timber, as it is today, is on Pave the Pavilion, beside the words about a plaque there. The one that shows it in brick is on Old Wymondhamians, and says under it that it is from when its walls were brick. They were cut to their places and hold nothing but the picture (`assets/photographs/`). The others are to work from, and are not in this repository or on the site: the one of the fields has pupils in it, and those of the equipment have makers' marks. The same goes for the two he sent on 26 December, of the table tennis studio and of the rugby protectors: each has a member of staff and a maker's name in it. Any more reach the site through the admin and its bucket.

The lie of the land, looking across the cricket square at the pavilion: a great green tree stands behind the pavilion and a copper beech to its right; a line of tall poplars is far off to the left, and woodland to the right. In season there is a football pitch to the right of the cricket strip. The rugby pitches are far right, beyond the pavilion.

The pavilion itself, which the model in `assets/3d/things.py` follows and the terrace of phase 5 will stand on:

- One long, low building of a single storey, with a dark slate roof running its whole length.
- In the middle of the front, a small gable faced in timber boards, with a large round clock in it: white face, black rim.
- Along the front, from the left: a door, a door with a glass panel beside it, two windows of three lights each under the gable, a door with a glass panel beside it, a door. Doors, windows and frames are white, and the doors are glazed.
- A white post stands towards each end of the front, holding up the roof over a covered corner.
- A single strip of pale paving runs along the front, level with the mown grass, which comes right up to it. Tall trees stand close behind.
- The cricket square is out in front. Its stumps are dark blue.

**The two do not agree about the walls.** In one they are honey coloured timber boards, with white railings of turned spindles round the two covered corners. In the other they are brown brick, with no railings to be seen. Asked which is how it stands today, John said the timber one with its white railings (24 December 2026), which is how it is drawn. It is called an artist's impression all the same, because the new paving has not been laid. Each photograph has a few words under it, so that nobody takes the brick one for how it is now.

## Waiting on John

- The Railway steps above.
- **The site's email,** which can be done at any time after the service exists. In Resend: verify a domain (a part of one John already runs in Cloudflare will do until the PSA has its own, and Resend adds the records to Cloudflare by itself when asked), then make a key that may only send. In Railway: `RESEND_API_KEY`, `MAIL_FROM` (an address at that domain) and `FORMS_TO` (the PSA's inbox). A free Resend account sends 100 emails a day. The site keeps within that by itself: seventy at most from the forms, twenty for links asked for by browsers that nobody has signed in with, and the rest for whoever looks after the site (`A_DAY` in `server/mail.js`). If either share runs out, the log says so once.
- **The storage for photographs,** at the same time as the service or after it: a bucket in a European region, and its five settings (step 5 above).
- **The feed of the PE Department's posts,** at any time after the service exists. Make a free account at behold.so, press Add source and choose Basic source. The Instagram account has to be a Business or a Creator one, which is a switch in Instagram's own settings and can be switched back. It needs no Facebook page. Whoever in the PE Department can sign in to that account opens the link Behold shows there and allows it: they need no Behold account of their own. Then Add feed, JSON, Create feed. The address it gives, which begins `https://feeds.behold.so/`, goes in Railway as `BEHOLD_FEED_URL`. The free plan has six posts, brought up to date once a day, which is all the design asks for.
- **The first photographs,** once there is somewhere to keep them: the Director of Sport for beside the welcome, and a match day for the home page, each covered by the College's photo consent.
- **The awards file.** John loads it himself in the admin, under Award winners, once the service is up. The site finds none of its names to be a whole one, so there should be nothing to tick.
- **The people who will look after the site:** who is an owner, and who is an editor.
- **More photographs to work from,** which John has offered: the hockey pitch and the netball court, each from a corner, with a goal and a post straight on, and the ground close up. They would give two more of the pages an evening view of their own. A photograph of the real Colours tie would put its true stripes on the one in the picture, which are imagined.
- **Making the repository private,** which he has said yes to and only he can do: on GitHub, in the repository's Settings, at the foot of the General page, "Change visibility". It is public today, so the hidden pages' words could be read by anyone from the day they are pushed, whatever the site itself shows. The pages are written and tested, against the site as it was on 24 December 2026, and are one file of changes away from joining it.
- His part of the list below.

## Before launch

The list in John's brief, and where each thing stands on 24 December 2026.

For whoever is building:

| What | State |
| --- | --- |
| Every check green | Yes, on every pull request |
| Tried on a real iPhone and a real Android phone | Waits for the service on Railway. It has been tried in Safari's engine on a computer (above). Look above all at the walk round the fields, the terrace, adding a photograph from the phone, and writing a story on it |
| A database backup restored, into a separate database, to prove that it works | Waits for the service |
| `ASSETS.md`, `CLAUDE.md` and this file complete | Yes, and kept so |
| A one page guide for committee members | Yes: `/admin/guide` |

For John, with whoever is named:

| What | With |
| --- | --- |
| A test enquiry from every form, seen in the PSA's inbox and not in its spam folder | The PSA |
| What the table tennis tables and the post protectors cost. The arcade and this site say different sums, and one of the two is to be put right | The treasurer |
| Photographs, a portrait for beside the welcome, film of a match, the captains' words, and the original of the values banner | The Director of Sport, who is finding a portrait and having the pitch, the court and the tie photographed |
| A photograph of the table tennis studio's building from outside, with nobody in it, if there is one. The walk's is drawn from what can be seen from within | John, or the Director of Sport |
| Whether the partner rugby club may be named | The Director of Sport, who will settle it early in January 2027 |
| That the College agrees to three years of pupils' awards being on a public website. Its photo consent is about photographs, and this is names | The Director of Sport, who is asking |
| The Instagram account connected to Behold | The PE Department |
| The membership subscriptions, the names of the committee and the dates of events | The PSA |
| The wording of the privacy page | The PSA |
| How a gift for a named fund will be recorded and honoured | The treasurer |
| The domain, bought and pointed at the service. In Cloudflare, set its record to "DNS only": behind Cloudflare's proxy the site would see every visitor as one connection, and its limits on tries would be shared by all of them. Then set `SITE_ORIGIN` to it | John |
| The committee's agreement. Then John takes `PREVIEW_PASSWORD` out of the service's settings, and that is the launch | The PSA |
