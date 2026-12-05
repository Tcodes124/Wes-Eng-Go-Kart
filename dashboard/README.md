# Git wall

A live team dashboard for this repo, made for the TV at team meetings. It shows:

- every branch as a lane against `main`: commits only on the branch (solid dots), commits on `main` the branch is missing (hollow ticks), and the next step for whoever owns it
- open pull requests, whether they are waiting for Teddy, approved, blocked by conflicts or failed checks, or need changes
- the latest commits on `main`, open issues (or the Projects board when a token is set), and whether `main` is protected
- the six steps to ship a change, with the git command for each

It reads GitHub's API from the browser and updates live: a webhook on this repo sends every push, pull request, review and check to a small relay (a Supabase Edge Function called `git-wall` in the free `wes-eng-git-wall` project), which tells every open wall to re-read GitHub within a few seconds. If the relay is down, the wall falls back to checking every 5 minutes. The relay's code is in `dashboard/relay/index.ts`.

## Open it

- Online: https://tcodes124.github.io/Wes-Eng-Go-Kart/dashboard/ (GitHub Pages serves `main` as it is: Settings > Pages > Deploy from a branch > `main`, `/ (root)`. The empty `.nojekyll` file at the repo root stops GitHub from running Jekyll over the KiCad and notes files.)
- Offline copy: double-click `dashboard/index.html` (one self-contained file, the team logo is built in)

On the TV: press `f` for full screen. `r` refreshes now, `s` opens settings. The mouse pointer hides itself after a few seconds.

## Live updates and GitHub's limits

The green **Live** chip in the top right means the wall is connected to the relay. Each GitHub event makes the wall re-read only what changed. Without a token it does that at most every 20 seconds and stops reacting to events when fewer than 15 of GitHub's hourly requests are left, so a burst of events (or someone spamming the relay) can't use up the limit.

Without a token GitHub allows 60 requests an hour for the whole network (everyone at school shares it). Give the relay a read-only token once and every wall reads through it instead, with 5,000 an hour and the Projects board: in Supabase, open the `wes-eng-git-wall` project > Edge Functions > Secrets and add `GITHUB_TOKEN`: a fine-grained token with access to only this repository and read-only Contents, Issues and Pull requests. No token ever sits on the TV. If that token expires or is removed, the wall quietly goes back to reading GitHub directly. A Projects board owned by a personal account needs a classic token with only `read:project` instead, because fine-grained tokens can't read those.

The relay only answers browsers on `tcodes124.github.io` (and the page opened as a file), only passes through the handful of read-only GitHub requests the wall makes, and stops at 120 GitHub calls a minute, so the token can't be used for anything else.

Optional hardening: add the same random phrase as `GITHUB_WEBHOOK_SECRET` in those Supabase secrets and as the webhook's Secret in GitHub (repo Settings > Webhooks); the relay then rejects anything GitHub didn't sign.

## Settings

Repository, base branch and the reviewer (default `Tcodes124`, shown as Teddy) can be changed in settings, or with URL parameters: `?repo=owner/name&base=main&revLogin=Tcodes124&revName=Teddy`. The relay address can only be changed in settings, and only to a Supabase function, so a link can't point the wall at someone else's server.
