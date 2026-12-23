# Handover: the Wymondham College PSA sport website

A permanent public website for the Parent Staff Association of Wymondham College, celebrating what it has funded in College sport and leading people to give, join or volunteer. It is being built in this folder, beside the Winter Fayre arcade, as a service of its own. The rules are in `psa/CLAUDE.md`.

This file is in a public repository. Names, inboxes and the reasons behind some decisions are in John's own brief, not here.

## Where it stands

**Phase 0: protecting the arcade** (started 23 December 2026). The repository now has room for this site: its rules, its first tests and its own job in GitHub's checks. Nothing of the site itself is built yet. The arcade still has to come off `railway.toml`, which Railway stops reading on 1 January 2027: that is done in Railway's settings, by John, before the file is deleted.

| Phase | Work | State |
| --- | --- | --- |
| 0 | Protect the arcade | Repository side done. Railway side waiting on John |
| 1 | Service, database, preview lock, design system, header and footer, Home, About, Privacy | Next |
| 2 | All other pages, page switches and seed data | |
| 3 | Admin: signing in, roles, every list, photographs, the awards import, the log | |
| 4 | Forms, giving links and counts, Instagram, film | |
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

## Railway, in this order

1. The arcade's settings are copied into its own settings page, and its watch paths set to `**` and then `!/psa/**`.
2. If the arcade's settings show a Config File path, it is cleared.
3. `railway.toml` is deleted by pull request, and `/health` on the arcade is checked for `"kept":"file"`.
4. **Only then is this site's service created.** Railway reads a `railway.toml` at the top of a repository as well as at a service's own root, so a new service made while the arcade's file is still there could be given the arcade's settings.
5. This site's service: root directory `/psa`, watch path `/psa/**`, and the commands in `psa/CLAUDE.md`. Then Postgres, and a storage bucket in a European region, which cannot be changed later.
6. Railway turns on scheduled database backups by itself on its Pro and Enterprise plans only. On any other plan they are switched on by hand, in the database's Backups tab.

## Found while reading the brief against the design

To be dealt with as each page is built.

- **The monthly draw is mentioned on three pages that go live:** Events, News and Pave the Pavilion. While the draw is hidden those words are left out as well.
- **Tax wording appears on two pages that go live,** Give Monthly and Double Your Support: relief for higher rate taxpayers, and companies deducting donations. It has had no more checking than the hidden tax page, so those two lines wait for the same check. The plain Gift Aid facts can stay.
- **An answer on Double Your Support promises that a gift will be recorded against a chosen sport.** How named gifts are recorded is still to be settled by the PSA's treasurer, so the answer waits for that.
- **Two sentences send people to a code on the appeal poster,** on Give Monthly and News. The poster asks for something already bought, so they are left out.
- **The number of teams.** The awards page lists 67 against the 69 stated. Athletics is the one sport with teams and no number beside it, which may be the difference.

## Waiting on John

- The Railway steps above.
- Whether the repository should be made private before the hidden pages' words are committed. It is public today, so their words could be read by anyone from the day they are pushed, whatever the site itself shows.
- Whether the arcade's own appeal, which still names the box goals among the things being raised for, should be brought up to date.
- Everything in the brief's list for before launch.
