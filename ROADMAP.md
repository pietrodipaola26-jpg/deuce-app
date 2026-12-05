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
| 00057 | S5 rate counts expire |
| 00058 | O4 membership request limit |
| 00059 | the demo sealed from organisations and events ([deuce #66](https://github.com/pietrodipaola26-jpg/deuce/pull/66)) |
| 00060 | the rating alert names nobody ([deuce #68](https://github.com/pietrodipaola26-jpg/deuce/pull/68)) |
| 00061 onwards | spare: claim one here before using it |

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
| Apple Developer account + EU trader declaration | L1, publishing | done: enrolled 4 December 2026 (Team ID 32JLX9SZSC), declared a non-trader |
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

### L1. Universal links — **Sonnet** — status: done ([app #32](https://github.com/pietrodipaola26-jpg/deuce-app/pull/32), [deuce #67](https://github.com/pietrodipaola26-jpg/deuce/pull/67)); two checks wait for TestFlight
- **Needs:** the Apple Team ID. **Branches:** `app/links`, `mobile/aasa` in deuce.
- **Do:** `deucematch.uk/games/<id>`, `/players/<id>` and event links open the
  app; `apple-app-site-association` served by the website; `associatedDomains`
  in `app.json`.
- **Done:** the website serves `/.well-known/apple-app-site-association` for
  `32JLX9SZSC.uk.deucematch.app`: one game, player, event and organisation open
  the app; posting and editing a game, sign in, the legal pages and
  `/auth/callback` stay on the website. `app.json` has
  `applinks:deucematch.uk`. A link opened signed out, or before onboarding, is
  remembered (`src/app/+native-intent.tsx`, `src/lib/pending-link.ts`) and
  opened after sign in, over the tabs. Seen in Expo Go: game and player links
  with the app open, signed in and signed out. **Not seen yet:** a real
  https link (Associated Domains need the app's own build, not Expo Go), and
  a link that starts a closed app (in Expo Go it opened Home, without the app
  ever seeing the link). Check both on the first TestFlight build: tap a
  deucematch.uk game link in Notes or Messages with the app closed.

---

## Track V: the full check in the Simulator

### V1. Automated journeys — **Sonnet** — status: done ([app #26](https://github.com/pietrodipaola26-jpg/deuce-app/pull/26))
- **Needs:** tracks P, A, H done. **Branch:** `app/journeys`.
- **Do:** scripted runs of sign in, onboarding, posting, joining, the waiting
  list, the thread, after-game steps, deletion (Maestro or the Simulator tools).
- **Done:** six Maestro flows in `journeys/`, run with `npm run journeys`
  against the local stack; all six pass end to end. See `journeys/README.md`.

### V2. Parity review — **Opus** — status: done ([app #27](https://github.com/pietrodipaola26-jpg/deuce-app/pull/27))
- **Needs:** every track above. Walk every website page for players,
  organisers and moderators against the app and list every difference.
- **Done:** all 34 website pages (the two landing pages left out) compared with
  the app, from the code: every sentence and label the website shows was
  checked for in the app, then each page's sections, states and actions were
  read side by side. Wording that says the same thing differently is not
  listed. The legal pages are the website's own, opened inside the app, so
  they match. The differences:

**A. Before submission: a promise or a rule the app does not keep yet**
1. **The thread of an event game.** The website says "The organiser of this
   event can read this chat. Otherwise only the players in this game can."
   The app says only the players can read it. The privacy page promises the
   thread says so at the top.
2. **A closed or suspended account.** The website shows the date, the
   moderator's reason, that the decision is final, and offers to download the
   data and delete the account. The app shows a short sentence and sends them
   to the website, so they cannot delete their account in the app, which
   Apple asks for.
3. **An organiser's data.** The website's organiser settings has "Download my
   data"; the app's does not. The privacy page says it is in Settings.

**B. Missing information or actions players will notice**
4. **Event games.** The game page shows nothing of the event: no "Organised
   by" with a link to the organisation, no "Part of <event>, for members
   only", and it says "From the host", "Host brings" and "as the host set it"
   where the website says organiser. Game cards lack the "members only" tag.
   The app's game query has no organiser or event fields.
5. **A cancelled game.** The website says who cancelled it (the host, the
   organiser or a moderator), the reason, and that it cannot be reopened. The
   app shows "Cancelled: <reason>".
6. **A game that is over or under way.** The website shows a status line at
   the top (Playing now, N spots left, Did not fill, Not confirmed) and, in
   place of the buttons, "This game has been played. See what is on this
   week", "This game is not happening. Find another" and the like. The app
   shows neither on the game page (its cards do have the status).
7. **A full game.** The website offers "Post a game like this", with "A game
   at this hour on this court clearly fills." The app does not.
8. **A player's page.** The website lists the organisations they are a member
   of ("Member of"). The app does not.
9. **Posting a game.**
   - The website only offers a sport the player has a level for ("You have
     only set a tennis level. Add the other on your profile if you want to
     host both."). The app offers both.
   - The website's club picker has a search box, groups clubs within 3 km of
     campus and further out, and marks clubs not yet confirmed. The app shows
     every club as a chip.
   - Once a club is chosen the website shows its details: distance and time
     from campus, by car, its surfaces, whether it is indoor at that time of
     year, and a warning if a player added it. The app shows the travel line
     only.
10. **Settings.** The website shows "Signed in as <address>", "Member since",
    and "What you agreed to": the dates you confirmed your age and accepted
    the rules and terms. The app shows none of it.
11. **Organiser event form.** The website has "Duplicate game", which saves
    typing the same game ten times. The app does not.

**C. Smaller: explanations the website gives and the app leaves out**
12. Sign in: "Still nothing after two tries? Write to <address>" under the
    code.
13. Onboarding: "You are signed in as <address>" and "You will appear as
    <name>".
14. Report: a line under each reason ("They had a seat and never came.") and,
    after sending, "What happens now".
15. Ratings: "You have rated everybody in this game. Thank you." once done.
16. On a game: as host, "N more people can join" or "It is full, so the
    thread is the place to sort out the details"; as a player, "Turn up.
    Afterwards everyone in it says who did, and it goes on your record";
    editing, "N people have already joined. They are told what you change."
17. Who is playing, after the game: "turned up" or "did not turn up" next to
    each name once attendance is settled.
18. Posting: the hints under the note ("This is the part that fills the
    game…") and under what the host brings.
19. The numbers: the eight-week chart of games posted, and the short note
    under each section.

**Only in the app, and right to be:** the blocked list and feedback as their
own screens, the report screen's player picker, the thread as its own screen.
**Only on the website, and right to be:** the landing pages, the signed-out
game preview (L1 covers links), the cookies page, and the separate sign-up
page (the app's one sign-in screen does both).

### V3. Fixes from the founder's feedback — **Sonnet** — status: done ([app #28](https://github.com/pietrodipaola26-jpg/deuce-app/pull/28))
- **Do:** the items the founder picks from V2's list (A1 to A3 at least, as
  they are needed for submission), plus what the founder finds trying the app
  in the Simulator. A1 and B4 need the game's organiser and event, which the
  app's game query does not read yet: copy them from
  `../Deuce-repo/src/lib/data/games.ts`.
- **Done (the founder chose A and B, all 11):** every item fixed and seen on
  the Simulator: the event thread's notice on the game page and at the top of
  the thread (A1); the closed or suspended screen with the date, the reason,
  the download and the in-app deletion, which a suspended account used
  successfully (A2); the organiser's "Download my data" (A3); the organiser and
  event on a game and its card (B4); who cancelled (B5); the status chip and
  the end-of-game line (B6); "Post a game like this" (B7); "Member of" (B8);
  the post form's sports, club search and groups, club details, surface and
  roof lines, with clubs now sorted nearest first as the hint already said
  (B9); "Signed in as" and "What you agreed to" (B10); "Duplicate" in the
  event form (B11). All six journeys pass. Group C is left for later.

---

## Track R: the Floodlight redesign

The look from the design canvas (chalk ground, night cards, acid green, clay for
what is urgent), built in six pull requests. The app's colours now differ from
the website's on purpose; the fonts stay the same. Dropped from the canvas: the
map button, a "Featured" event (the next event shows instead), the "Usually
plays…" line, the numbers funnel, deltas and period switch, and the booking
link. Others still see only a player's rating, games played and games hosted
(00037). The walking time stays, worked out from the distance in km.

### R1. Foundations — **Opus** — status: done ([app #35](https://github.com/pietrodipaola26-jpg/deuce-app/pull/35))
- **Do:** the colours in `src/constants/theme.ts` (same names, new values, a few
  new ones), the hardcoded greys and reds swapped for them, the shared pieces
  (`ui.tsx`, `rows.tsx`, `status-chip.tsx`), the floating tab bar
  (`src/components/dock.tsx`) for players and organisers, and the headers.

### R2. Getting in — **Opus** — status: done ([app #36](https://github.com/pietrodipaola26-jpg/deuce-app/pull/36))
- **Do:** the animated landing before sign-in, then sign-in, the code, onboarding,
  "no connection" and "closed".
- **Kept from before:** the closed page has no appeal (the canvas's "Write to
  the moderators" is left out), and "no connection" promises no automatic retry.
  The organiser's first-run setup moves with R6.

### R3. Playing — **Opus** — status: done ([app #37](https://github.com/pietrodipaola26-jpg/deuce-app/pull/37))
- **Do:** Home, the games feed, a game, posting, the thread. Keeps the walking time.
- **How the walk is worked out:** "about N min on foot" only within 3 km of
  campus (km × 1.3 for the streets, at 5 km/h); further away it says the km, as
  the website does. Home's "Leave campus by" is the start, less the walk and
  three minutes, rounded down to five.
- **Kept from before:** every label the journeys read ("Join this game",
  "Hello, Pia.", the thread's spoken label), the thread's privacy notice word
  for word (00047), and the booking site under the club, which predates the
  canvas. Post a game sits beside the sport switch, not in the header, where
  Expo Go's own button would cover it during the journeys.
- **New, with no server change:** the member's avatar colour (`tint`) is read
  with their profile, and a game's club comes with its coordinates.

### R4. Discover and you — **Sonnet** — status: done ([app #38](https://github.com/pietrodipaola26-jpg/deuce-app/pull/38))
- **Do:** events, organisations, my games, alerts, Me, a player's page (rating,
  games played and games hosted only, for others).
- **How events read without a date:** an event has no date of its own, so the
  first event in the list is the spotlight (no "Featured"), and an event's page
  says "N games · from <its first game>". Events can be narrowed to "My
  organisations".
- **Dropped from the canvas:** the map button, "Usually plays…", the numbers
  funnel and the booking link on an event.
- **My games:** Coming up as a timeline by day, Past, and Hosting (the games
  you posted). Rows still to confirm or rate are marked one by one. A row reads
  out like a feed card ("Tennis at <club>, <day> at <time>, You are in"),
  which journey 02 looks for.
- **Kept from before:** every label the journeys read ("Delete my account",
  "Me, tab"), Me's consent record and data export, the block and report wording.
- **New, with no server change:** `usePlayer` reads a profile and its stats in
  one place (player page, Me, My games); settings rows can carry an icon and a
  count.
- **Found, not caused here:** on iOS 27.2, iOS's own text prompt (`Alert.prompt`)
  drops taps on a long button title, so "Delete my account for good" did
  nothing and journey 06 failed. Fixed in `app/fix-delete-prompt`: deleting a
  player's or an organiser's account now uses the app's own sheet
  (`components/confirm-delete.tsx`), same words and labels, and 06 passes.
  The other prompts (cancel a game, remove a player, moderator reasons) keep
  `Alert.prompt`: their titles are short, and cancelling a game passes in
  journey 02.

### R5. After the game and safety — **Sonnet** — status: done ([app #40](https://github.com/pietrodipaola26-jpg/deuce-app/pull/40))
- **Do:** the after-game steps, reporting, blocking, the moderator screens and numbers.
- **Done:** the after-game panel (a 1 to 5 scale instead of stars, still read out
  as stars; a tally bar of answers; Played and Missed it chips), the report
  sheet (reasons as radio cards), the reports and blocked lists, the moderator
  queue (Open, Feedback and Decided tabs; each report a card with its reason),
  the numbers (what is broken on night first; tiles), and the moderator
  controls. Same data, labels and steps; no funnel, deltas or period switch.

### R6. Organiser screens — **Sonnet** — status: done ([app #41](https://github.com/pietrodipaola26-jpg/deuce-app/pull/41))
- **Do:** the organiser's home, events, members and settings.
- **Done:** Home leads with the next event on night (the day and time of its
  next game still to come, places taken, Manage event), then the join requests,
  answerable there, a Members tile and a Create event tile, the events coming
  up and past, and the latest alerts. My events has Active and Past and
  cancelled tabs and a + in the header; each event is a card with a date block
  and a places bar. Members has the requests first with a count, then the
  members. Settings opens on night with the organisation as players see it
  (mark, name, bio, members, events and games hosted) and an Edit button.
  The new-event game cards, the event page and a game's page take the card
  look through the shared pieces; the organiser's first-run setup and profile
  form were already built from the shared fields and buttons.
- **Dropped from the canvas:** the "Player view" chip (an organiser has no
  player view).
- **Fixed on the way:** a cancelled event no longer reads "No games · 1 game"
  (the count includes its cancelled games, which have no date).

### R7. The "Why?" sheet — **Sonnet** — status: in review (`app/reason-sheet`)
- **Why:** on iOS 27 the system text prompt spends the first tap on its button
  closing the keyboard, so "Cancel the game" seemed to do nothing (the same
  fault #39 fixed for deleting an account). Journey 02 still passed, because
  its check for "cancelled" matched the prompt's own wording.
- **Done:** every reason prompt is now the app's own sheet
  (`components/reason-sheet.tsx`, shown by one host in the root layout): a host
  cancelling a game or removing a player, an organiser cancelling or taking a
  player out, and a moderator's actions. No `Alert.prompt` is left. Journey 02
  now checks the game page's banner, "This game was cancelled by the host".

## Publishing (after the founder signs off on V)

Not to start before then. Apple Developer account and trader declaration; EAS
project and builds; TestFlight with a few Bocconi students; App Store listing
(icon, screenshots, description, privacy labels, support contact); production
setup (merge the pull requests, push the migrations, set the push secret and
`private.push_config`); submit and answer Apple's review.

**Prepared ahead (`app/publishing-prep`), nothing submitted:**
- `eas.json` with `simulator`, `preview` and `production` profiles, remote
  build numbers, and the production values read from Expo's environment
  variables (README, "Building for the App Store").
- The app icon and launch mark from the brand's court-green mark; the Expo
  template's icon removed.
- `ios.privacyManifests` in `app.json`: no tracking, and the required-reason
  APIs Expo's modules use.
- Outside the repositories, in `~/Deuce/app-store/`: the listing, age rating
  and review notes (LISTING.md), and the App Privacy answers
  (PRIVACY-LABELS.md).

**Done on 1 December:** the website's help page `/support`, the App Store's
support URL ([deuce #65](https://github.com/pietrodipaola26-jpg/deuce/pull/65));
five 6.9-inch screenshots from the demo community in `~/Deuce/app-store/screenshots/`.

**Found while taking them, fixed in [deuce #66](https://github.com/pietrodipaola26-jpg/deuce/pull/66) (00059):** the demo community was
not sealed from organisations and events. 00056 hides them with restrictive
policies on `organisers` and `org_events`, but the app and the website read
them through security-definer functions that skip those policies
(`list_organisers`, `list_events`, `get_event`, `organiser_profile`,
`player_organisations`), and `request_membership` lets a demo account ask to
join a real organisation. A migration should make each of them answer nothing
to, or refuse, a sandbox account. Also: the demo seeding put a hard-court game
at a clay-only club.

**Started 5 December, after track R** (`app/publishing`): the reviewer
notes in `~/Deuce/app-store/LISTING.md` follow the redesigned app (Log in,
Email me a code, the Me tab, the + for posting, an empty Events tab in the
demo, and the tab icons named); six screenshots retaken in the Floodlight look
(JPEG, no transparency); Expo's packages brought to the SDK's patch versions
(`expo-doctor` clean but for CocoaPods, which only a local native build needs;
none was made, so the production build on EAS is the first Release build); two
card fixes found on the way (a game card's day and time stay on one line, and
the club card gives one walking time, not two); the founder's step-by-step list in `~/Deuce/app-store/PUBLISHING.md` (first build,
TestFlight, the checks on a real iPhone, the App Store page, the reviewer,
submission). All 59 migrations are on production.

**Still open (the founder's steps in PUBLISHING.md):** the first production
build and its Apple credentials and push key, TestFlight (with L1's two
checks and the real-iPhone list), the App Store page, then submission. Once
App Store Connect has the app, its Apple ID goes into `eas.json` as
`ascAppId`. (Done since: deuce #66 merged and 00059 pushed;
`APP_CONTACT_EMAIL` set in production; L1 merged and the link file live; the
Apple account, declared a non-trader; the three `EXPO_PUBLIC_` values set on
expo.dev for `production` and `preview`, on 4 December 2026.)

**TestFlight walkthrough, 5 December** (build 1.0.0 (3), run on the Mac;
`app/testflight-fixes` and deuce #68): the rating alert said who rated you,
against the privacy policy, so it now names nobody (00060, which also clears
the old alerts); Post a game, Your profile and Create event had no way to
close, so each has Cancel; the posting preview split the clock and showed
"€ each" with no amount, so it now shows the day, the clock on one line and
"No price yet"; "100%" broke onto two lines on a player's record; a played
game said "Court: Not yet"; Me had two Edit buttons and no way to the
notification switch, so it has one Edit and a Notifications row; the rating
card says so once everyone is rated; Hosting offers posting first; Games
said it was empty twice; "Saturday afternoons fill fastest" was a claim with
nothing behind it, so it is gone. Still for a real iPhone: push, the two L1
link checks, the live thread, the first tap after typing, sign-in. Open for
the founder: hide the average rating until a player has a few ratings, since
with one it is that person's rating.

---

## Known issues to check on a real iPhone

- In the Simulator, the first tap after typing often does nothing.
- Whether thread messages arrive live or through the 20 second re-read.
