# Deuce for iOS

The iPhone app for Deuce: tennis and padel for Bocconi students in Milan.
Expo (React Native) with Expo Router and TypeScript. Read `AGENTS.md` too:
Expo changes with every SDK, so check its versioned docs before using an API.

## How the app fits with the website

The website and its database live in `../Deuce-repo`, and **that repository
owns every rule.** This app has no backend of its own.

- **Reads** go to Supabase directly (`src/lib/supabase.ts`), with the member's
  own session, so Row Level Security decides what they see. Copy the queries
  from `../Deuce-repo/src/lib/data/`.
- **Every change** goes through the website's `/api/mobile` endpoints
  (`src/lib/api.ts`), where the same checks and rate limits run as on the
  website. Never insert, update or call a write function through the Supabase
  client: the database would allow it and the limits would be skipped.
- **A missing endpoint** is added in `../Deuce-repo` first, as its own pull
  request, then used here. Update `API.md` in the same piece of work.
- **Never** a migration, a database rule or the Supabase secret key in this
  repository.

## Keeping in step with the website

- `npm run db:types` copies `database.types.ts` from `../Deuce-repo` after a
  migration changes it.
- Colours live in `src/constants/theme.ts` and are the app's own (the
  Floodlight redesign, ROADMAP track R); they no longer copy the website's.
- Wording the member reads (levels, rules, legal text) follows
  `../Deuce-repo/PRODUCT_SPEC.md` and `../Deuce-repo/src/content/legal.ts`.
- What the product is and the rules it keeps: `../Deuce-repo/PRODUCT_SPEC.md`.

## Rules for this app

- Players and organisers. An organiser sets up its organisation first, then gets
  its own tabs under `src/app/organiser/` (O3); every organiser change goes
  through `/api/mobile/organiser/*`.
- The session lives in the iOS Keychain (`src/lib/secure-storage.ts`), never in
  AsyncStorage.
- `startsAt` is Milan wall-clock time, as on the website, never UTC.
- Show the server's `error` sentence as written; it is written for members.
- Bocconi addresses only: `@studbocconi.it` is a player. The server enforces it.
- Before calling anything done: `npm run check` (lint and types). After a change
  to sign in, onboarding, posting, joining, the thread, the after-game steps or
  deletion, also `npm run journeys` (`journeys/README.md`).

## Order of work

**The live plan is `ROADMAP.md`:** tracks, tasks, branches, reserved migration
numbers and status, built so several sessions can work at once. The list below
is the history.

1. ~~Sign in with the emailed code, then onboarding.~~ Done.
2. ~~The games feed and a single game, with join, leave and the waiting list.~~ Done.
3. ~~Posting and editing a game, my games, the thread.~~ Done.
4. ~~Alerts, profiles, settings with account deletion and data export, reporting.~~ Done.
   ~~After the game: did it happen, ratings, who turned up.~~ Done.
5. Push notifications and game links that open the app (needs new server work).
6. App Store: icon, screenshots, privacy declarations, a reviewer account.

## Running it

```bash
npm install
cp .env.example .env.local      # fill in the publishable key from `supabase status`
npx expo start                  # press i for the iOS Simulator
```

The website's local stack must be running for the app to connect: in
`../Deuce-repo`, `npm run db:start` and `npm run dev`.
