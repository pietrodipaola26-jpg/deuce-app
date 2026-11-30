# Deuce for iOS: roadmap

The goal: **the app does everything the website does**, except the landing page,
plus **push notifications**, plus **everything Apple requires** to publish. Once
the founder is satisfied with the app in the Simulator, the publishing phase
starts (bottom of this file).

This file is built for **several Claude Code sessions working at the same
time**. Each task is a brief a fresh session can pick up on its own.

---

## How to use this file in a session

1. **Pick a task** whose status is `todo` and whose `Needs` are all `done`.
   Tasks in the same **track** touch the same files: run only one task per
   track at a time. Different tracks can run in parallel.
2. **Mark it** `in progress (session name)` in this file, in your first commit.
3. **Read first:** `CLAUDE.md` and `API.md` here; `../Deuce-repo/CLAUDE.md`
   and `../Deuce-repo/PRODUCT_SPEC.md` for the rules. The website's code is the
   reference for every behaviour and every sentence a member reads.
4. **Branches:** one per task, named in the task (`app/…` here,
   `mobile/…` in `../Deuce-repo`). App branches start from `main`; website
   branches start from the branch named in the task, or from `main` once that
   branch is merged (see "Open pull requests").
5. **Done means:** `npm run check` passes here; in `../Deuce-repo`,
   `npm run check` and, if the database changed, `npm run test:schema`; the
   feature tried in the iOS Simulator against the local stack; a pull request
   open; this file updated to `done (PR link)`.
6. **Never** push a migration to production, merge a pull request, or touch
   another task's files. The founder merges and pushes migrations.

### Files more than one task touches

Keep these edits small and rebase on `main` before opening the pull request:

- `src/app/_layout.tsx`: each task adds only its own `Stack.Screen` lines.
- `src/app/(tabs)/_layout.tsx` (the tab bar) and `src/app/(tabs)/settings.tsx`
  (rows).
- `API.md`: each task adds only its own rows.
- `../Deuce-repo/src/lib/api/mobile.ts`: add helpers at the end, never reshape.

### Migration numbers are reserved

Two sessions must never write the same number. Use the one given in the task.

| Number | Task |
|---|---|
| 00052 | P1 push (written, on `mobile/push`) |
| 00053 | S1 blocking |
| 00054 | S2 message filter |
| 00055 | S3 rate limits in the database |
| 00056 | S4 reviewer account |
| 00057 to 00059 | spare: claim one here before using it |

### Models

- **Opus 5.5**: database rules, permissions, security, anything a migration touches.
- **Sonnet 5.5**: screens and endpoints that follow patterns already in the code.
- **Haiku 5.5**: small, mechanical tasks with a clear model to copy.

---

## Open pull requests (the founder merges these)

| Branch | Repository | What | Status |
|---|---|---|---|
| `mobile/api-endpoints` | deuce | Mobile API: sign-in, deletion, export, reports, feedback | [#52](https://github.com/pietrodipaola26-jpg/deuce/pull/52) merged into `main` |
| `mobile/game-endpoints` | deuce | Mobile API: games, seats, threads, profiles, clubs | [#53](https://github.com/pietrodipaola26-jpg/deuce/pull/53) merged into `mobile/api-endpoints`; on `main` through #54 |
| `mobile/push` | deuce | #53's endpoints, push tokens (00052), sender, privacy line | [#54](https://github.com/pietrodipaola26-jpg/deuce/pull/54) merged into `main` |
| `app/push` | deuce-app | Push in the app | [#1](https://github.com/pietrodipaola26-jpg/deuce-app/pull/1) merged into `main` |

---

## Founder actions

| Action | Unblocks | Status |
|---|---|---|
| Merge deuce #54 (brings #53's endpoints to `main`) | the app working against the live site | done |
| Approve the privacy wording in deuce #54, before merging it | P1 | done (merged with #54) |
| Create a free Expo account, share the project id | P1 real delivery, publishing | done ([app #13](https://github.com/pietrodipaola26-jpg/deuce-app/pull/13)) |
| Apple Developer account + EU trader declaration | L1, publishing | todo |
| Push each migration after its pull request is merged | P1, S1 to S4 | ongoing: 00052 and 00053 pushed; push secret and `private.push_config` set |

---

## Track P: push notifications

### P1. Push in the app — **Sonnet** — status: done ([app #1](https://github.com/pietrodipaola26-jpg/deuce-app/pull/1), [deuce #54](https://github.com/pietrodipaola26-jpg/deuce/pull/54))
- **Needs:** nothing to build; real delivery needs the Expo account.
- **Branches:** `app/push` here; open the PR for `mobile/push` in deuce.
- **Do:** `npx expo install expo-notifications expo-device`. After sign in,
  ask permission (once, with a sentence saying why), get the Expo push token,
  `POST /api/mobile/push-token`; on sign out and account deletion,
  `DELETE /api/mobile/push-token` before clearing the session. Show banners
  while the app is open. Set the icon's badge to the unread alert count.
  Tapping a notification opens `data.gameId`, or Alerts when there is none.
- **Test locally:** `private.push_config` is set in the local database and
  `PUSH_DISPATCH_SECRET` in `../Deuce-repo/.env.local`. Without an Expo
  account, prove the chain with a fake `ExponentPushToken[…]`: the database
  calls `/api/push/dispatch`, Expo answers, a dead token is deleted.
- **Done:** the above, plus the deuce PR body lists the three production steps
  (push 00052, set `PUSH_DISPATCH_SECRET` in Vercel, insert
  `private.push_config`).

---

## Track A: small gaps (endpoints already exist)

### A1. Feedback button — **Haiku** — status: done ([app #2](https://github.com/pietrodipaola26-jpg/deuce-app/pull/2))
- **Branch:** `app/feedback`. **Copy:** `../Deuce-repo/src/components/app/feedback-button.tsx`.
- **Do:** a "Send feedback" row in Settings and the button's place on the
  website; `POST /api/mobile/feedback` with the screen's path; the website's wording.

### A2. Host removes a player — **Haiku** — status: done ([app #3](https://github.com/pietrodipaola26-jpg/deuce-app/pull/3))
- **Branch:** `app/remove-player`. **Copy:** `RemovePlayerControl` in
  `../Deuce-repo/src/app/(app)/games/[id]/game-actions.tsx`.
- **Do:** on the game screen, for the host before the start, "Remove" next to
  each other player, asking for a reason; `POST /games/:id/remove`.

### A3. Club phone and booking link — **Haiku** — status: done ([app #4](https://github.com/pietrodipaola26-jpg/deuce-app/pull/4))
- **Branch:** `app/club-contact`. **Copy:** the club block at the end of
  `../Deuce-repo/src/app/(app)/games/[id]/page.tsx` (00050, 00051).
- **Do:** read `phone`, `booking_url`, `contact_source` with the venue; show
  them under "Where" as the website does (tap to call, open the site).

### A4. Add a club while posting — **Sonnet** — status: done ([app #6](https://github.com/pietrodipaola26-jpg/deuce-app/pull/6))
- **Branch:** `app/add-club`. **Copy:** `../Deuce-repo/src/components/game/venue-picker.tsx`.
- **Do:** "My club is not listed" in the posting form, the website's fields,
  `POST /api/mobile/venues`, then select the new club.

### A5. Share a game — **Haiku** — status: done ([app #5](https://github.com/pietrodipaola26-jpg/deuce-app/pull/5))
- **Branch:** `app/share`. **Do:** a Share button on the game screen opening
  the iOS share sheet with `https://deucematch.uk/games/<id>` and the
  website's share text (see `src/app/(site)/preview`).

---

## Track H: player pages like the website's

### H1. Home — **Sonnet** — status: done ([app #7](https://github.com/pietrodipaola26-jpg/deuce-app/pull/7))
- **Branch:** `app/home`. **Copy:** `../Deuce-repo/src/app/(app)/home/page.tsx`.
- **Do:** a Home screen as the first screen: next games, recent games marked
  "pending playing confirmation" or "pending rating", alerts and memberships.
  The feed moves to its own screen, reached as on the website. Consider tabs
  (Home, Games, My games, Alerts, Me) matching the website's navigation
  (`src/components/app/app-nav.tsx`).
- **Built:** tabs in `src/app/(tabs)`: Home (`index`), Games (the feed,
  `games`), My games, Alerts, Me (`settings`). A screen in a tab reads again on
  focus with `useScreenRefresh`.
- **Left for later:** Memberships rows do not open an organisation and "All
  organisations" is absent until O2 (which also adds the Events tab or link).
  The "did it happen?" and "rate" alerts are H5.

### H2. Feed filters — **Sonnet** — status: done ([app #10](https://github.com/pietrodipaola26-jpg/deuce-app/pull/10))
- **Needs:** H1. **Branch:** `app/feed-filters`.
- **Copy:** `../Deuce-repo/src/app/(app)/games/page.tsx` and `listUpcomingGames`.
- **Do:** day (the next 7 days), time of day, open games only, alongside sport and level.

### H3. Report page — **Sonnet** — status: done ([app #11](https://github.com/pietrodipaola26-jpg/deuce-app/pull/11))
- **Branch:** `app/report-page`. **Copy:** `../Deuce-repo/src/app/(app)/report/page.tsx`.
- **Do:** people you have played with (`listPeopleIHavePlayedWith`), each
  reportable; the reports you filed and their outcome (`listMyReports`).

### H4. Look and feel — **Sonnet** — status: done ([app #12](https://github.com/pietrodipaola26-jpg/deuce-app/pull/12))
- **Branch:** `app/design`. **Needs:** best after H1.
- **Do:** the website's fonts (Archivo for headings and numbers, Figtree for
  text, `expo-font`), its icons (`src/components/brand/icons.tsx`, as SVG),
  avatar tints (`profiles.tint`), the level meter, then every screen's wording
  checked against the website.

### H5. Game alerts on opening the app — **Sonnet** — status: done ([app #8](https://github.com/pietrodipaola26-jpg/deuce-app/pull/8), [deuce #55](https://github.com/pietrodipaola26-jpg/deuce/pull/55))
- **Branches:** `app/nudges` here, `mobile/nudges` in deuce.
- **Do:** `POST /api/mobile/notifications/collect` (`collect_game_nudges`, as
  the website's member layout does), called when the app opens or returns, then
  the alerts read again. Merge and deploy the deuce pull request first.

---

## Track O: events, organisations, organiser area

Organiser sign up is off on the website (`app_settings.organiser_signup_open`);
everything here stays invisible to real users until the founder opens it.

### O1. Server: events, memberships, organiser actions — **Opus** — status: done ([deuce #62](https://github.com/pietrodipaola26-jpg/deuce/pull/62))
- **Repository:** deuce. **Branch:** `mobile/organisers`, from `mobile/game-endpoints`.
- **Do:** an `/api/mobile/...` route for every action in
  `src/lib/actions/events.ts`, `memberships.ts`, `organiser.ts`, with the same
  schema, limit and database function, gated like `requireOrganiser()`. Add an
  `"organiser"` gate to `src/lib/api/mobile.ts`. Organiser onboarding too.
  Update `API.md` here. Test each one against the local stack as #53 did.

### O2. Player side: events and organisations — **Sonnet** — status: done ([app #20](https://github.com/pietrodipaola26-jpg/deuce-app/pull/20))
- **Needs:** O1. **Branch:** `app/events`.
- **Also:** make Home's Memberships rows open the organisation, with "All
  organisations" under them.
- **Copy:** `src/app/(app)/events`, `src/app/(app)/organisations`, `src/components/events`, `src/components/organiser/membership-button.tsx`.

### O3. Organiser area — **Sonnet** — status: done ([app #21](https://github.com/pietrodipaola26-jpg/deuce-app/pull/21))
- **Needs:** O1. **Branch:** `app/organiser`.
- **Copy:** all of `src/app/(organiser)` and `src/components/organiser`.
- **Do:** replace `not-here.tsx` for organisers with their own stack: home,
  events (create, add games), members, games, alerts, profile, settings with
  deletion. Organiser onboarding after sign in.

### O4. Permissions review — **Opus** — status: done ([deuce #63](https://github.com/pietrodipaola26-jpg/deuce/pull/63) with 00058, app `app/permissions-review`)
- **Found and fixed:** no limit on asking to join an organisation (each request is a push to the organiser); organisers could open player pages in the app, which the website does not allow; stale "organisers use the website" wording.
- **Held:** 27 of 27 cross-account checks (one organiser against another's events, games, threads and members; each account type kept to its own routes).
- **Needs:** O1 to O3. Read every new route and screen against the website and
  the database rules; fix or list differences before the founder merges.

---

## Track M: moderator tools and numbers

### M1. Server: moderation and numbers — **Opus** — status: done ([deuce #64](https://github.com/pietrodipaola26-jpg/deuce/pull/64))
- **Repository:** deuce. **Branch:** `mobile/moderation`, from `mobile/game-endpoints`.
- **Do:** routes for `src/lib/actions/moderation.ts` and the reads in
  `src/lib/data/moderation.ts` and `numbers.ts`, moderator only, checked in
  the database (`is_moderator()`), not only in the route.

### M2. App: moderator screens and numbers — **Sonnet** — status: done ([app #25](https://github.com/pietrodipaola26-jpg/deuce-app/pull/25))
- **Needs:** M1. **Branch:** `app/moderation`.
- **Copy:** `src/app/(app)/moderator`, `src/app/(app)/numbers`,
  `src/app/(app)/players/[id]/moderator-controls.tsx`.
- **Do:** shown only to the moderator: reports queue and decisions, suspend
  and ban, cancelling a game, removing a thread message, the numbers page.

---

## Track S: safety and legal (all required before submission)

### S1. Members blocking each other — **Opus** — status: done ([deuce #57](https://github.com/pietrodipaola26-jpg/deuce/pull/57), [app #14](https://github.com/pietrodipaola26-jpg/deuce-app/pull/14))
- **Decided:** full separation both ways (games, profiles, messages, joining); games already shared stay, with only messages and alerts hidden; silent; moderators unaffected.
- **Repository:** both. **Branches:** `mobile/blocking` (migration **00053**,
  tests, endpoints) and `app/blocking`. Also on the website: a Block button
  on a profile and a blocked list in settings.
- **Decide with the founder first:** what a block does (hide each other's
  games and messages? stop joining the other's games?) and whether the other
  person can tell.

### S2. Thread message filter — **Opus** — status: done ([deuce #58](https://github.com/pietrodipaola26-jpg/deuce/pull/58), 00054 pushed)
- **Built:** slurs, sexual insults and threats (English and Italian) refused in messages, game titles and notes, names and bio; phone numbers, emails, handles and messaging links refused in threads. Word list in `private.filter_words`, editable from the SQL editor.
- **Repository:** deuce. **Branch:** `mobile/message-filter`, migration **00054**.
- **Do:** refuse or hold obvious abuse and contact-scraping in thread messages,
  in the database so the website and the app share it; a clear sentence back.

### S3. Rate limits in the database — **Opus** — status: done ([deuce #59](https://github.com/pietrodipaola26-jpg/deuce/pull/59), 00055 pushed)
- **Built:** per-member counters checked by insert triggers on games, joins and waiting lists, messages, reports, feedback, blocks and clubs; budgets in `private.rate_budgets`, the same as Upstash.
- **Repository:** deuce. **Branch:** `mobile/db-limits`, migration **00055**.
- **Do:** make the limits on posting, joining, messaging and reporting hold
  even for a direct Supabase call (counts per account and window, checked in
  the functions and insert policies), keeping Upstash for sign in.

### S4. Reviewer account — **Opus** — status: done ([deuce #60](https://github.com/pietrodipaola26-jpg/deuce/pull/60), 00056 pushed)
- **Built:** a sealed "Deuce demo" community with sample players and games; communities sealed from each other; the reviewer signs in in the app as `app.review@deuce.invalid` with a code the founder sets.
- **Founder, at submission:** `select private.set_reviewer(true, '<8-10 digits>');` then put the address and code in App Store Connect's review notes. After approval: `select private.set_reviewer(false);`
- **Repository:** deuce. **Branch:** `mobile/reviewer`, migration **00056**.
- **Do:** a sign in Apple's reviewer can use without a Bocconi mailbox, limited
  to a sandbox community with sample games, unable to reach real members.
  Switched off by default; the founder turns it on for review only.

### S5. Legal wording — **Sonnet** — status: done ([deuce #61](https://github.com/pietrodipaola26-jpg/deuce/pull/61), with 00057)
- **Needs:** S1 to S4. Update `src/content/legal.ts` (privacy, community rules,
  terms) for blocking, filtering, push and the app; the founder approves.

---

## Track L: links into the app

### L1. Universal links — **Sonnet** — status: todo
- **Needs:** the Apple Team ID. **Branches:** `app/links`, `mobile/aasa` in deuce.
- **Do:** `deucematch.uk/games/<id>`, `/players/<id>` and event links open the
  app; `apple-app-site-association` served by the website; `associatedDomains`
  in `app.json`.

---

## Track V: the full check in the Simulator

### V1. Automated journeys — **Sonnet** — status: in review (`app/journeys`)
- **Needs:** tracks P, A, H done. **Branch:** `app/journeys`.
- **Do:** scripted runs of sign in, onboarding, posting, joining, the waiting
  list, the thread, after-game steps, deletion (Maestro or the Simulator tools).
- **Done:** six Maestro flows in `journeys/`, run with `npm run journeys`
  against the local stack; all six pass end to end. See `journeys/README.md`.

### V2. Parity review — **Opus** — status: todo
- **Needs:** every track above. Walk every website page for players,
  organisers and moderators against the app and list every difference.

### V3. Fixes from the founder's feedback — **Sonnet** — status: todo

---

## Publishing (after the founder signs off on V)

Not to start before then. Apple Developer account and trader declaration; EAS
project and builds; TestFlight with a few Bocconi students; App Store listing
(icon, screenshots, description, privacy labels, support contact); production
setup (merge the pull requests, push the migrations, set the push secret and
`private.push_config`); submit and answer Apple's review.

---

## Known issues to check on a real iPhone

- In the Simulator, the first tap after typing often does nothing.
- Whether thread messages arrive live or through the 20 second re-read.
