# Deuce mobile API

The app's contract with the website. **The source of truth is the code** in
`../Deuce-repo/src/app/api/mobile/`; when an endpoint changes there, this file
changes in the same piece of work.

Base URL: `EXPO_PUBLIC_API_URL` + `/api/mobile`. JSON in, JSON out.

## Authentication

Every endpoint except the two `auth/*` ones needs
`Authorization: Bearer <Supabase access token>`. `src/lib/api.ts` adds it.

A refusal has this shape, and `error` is always a sentence to show as written:

```json
{ "error": "Finish setting up your profile first.", "reason": "onboarding",
  "fields": { "startsAt": "That time has already passed." }, "retryAfterSeconds": 40 }
```

| Status | Meaning |
|---|---|
| 400 | Bad input, or a database rule said no (`error` says which) |
| 401 | Not signed in, or the token expired: `reason: "signed_out"` |
| 403 | Signed in but not allowed: `reason` is `onboarding`, `closed`, `organiser`, `not_organiser`, `not_moderator` or `no_profile` |
| 404 | The id is not a game |
| 409 | Sign up with an address that already has an account (`exists: true`), or `DELETE /account` from an organiser (use `DELETE /organiser`) |
| 429 | Rate limited; wait `retryAfterSeconds` (also the `Retry-After` header) |

Gates: **user** = any signed in account; **member** = an onboarded player, not
banned, suspended or closed; **either** = a member, or an organiser with its
organisation set up; **organiser** = an organiser account with its
organisation set up, not closed (O1); **moderator** = a member with
`is_moderator`, not closed (M1).

## Endpoints

| Method and path | Gate | Body | Answers |
|---|---|---|---|
| `POST /auth/code` | none | `{ email, mode: "signup"\|"login" }` | `{ sent, email }` |
| `POST /auth/verify` | none | `{ email, code }` | `{ accessToken, refreshToken, expiresAt, userId, onboarded, accountType }` |
| `POST /onboarding` | user | profile fields + `{ confirmedAge: true, acceptedTerms: true }` | `{ ok }` |
| `PATCH /profile` | member | profile fields | `{ ok }` |
| `DELETE /account` | user | none | `{ deleted }` |
| `GET /export` | user | none | the member's data as a JSON file |
| `POST /games` | member | a game | `{ id }` (201) |
| `PATCH /games/:id` | member | the whole game | `{ ok }` |
| `POST /games/:id/seat` | member | none | `{ seated }`, with `message` when waitlisted instead |
| `DELETE /games/:id/seat` | member | `{ safety?: boolean }` | `{ ok }` |
| `POST /games/:id/waitlist` | member | none | `{ ok, message }` |
| `DELETE /games/:id/waitlist` | member | none | `{ ok }` |
| `POST /games/:id/cancel` | member | `{ reason? }` | `{ ok }` |
| `POST /games/:id/remove` | member | `{ playerId, reason }` | `{ ok }` |
| `POST /games/:id/attendance` | member | `{ playerId, state: "unknown"\|"played"\|"no_show" }` | `{ ok }` |
| `POST /games/:id/answer` | member | `{ happened: boolean }` | `{ ok }` |
| `POST /games/:id/ratings` | member | `{ rateeId, stars: 1-5, signal?: "too_low"\|"about_right"\|"too_high" }` | `{ ok, message }` |
| `POST /games/:id/messages` | member | `{ body }` | `{ id, createdAt }` (201) |
| `POST /games/:id/view` | member | none | `{ ok }` |
| `POST /venues` | either | `{ name, area, address?, travel?, surface, roof: "indoor"\|"winter"\|"open" }` | `{ id, message }` (201) |
| `POST /notifications/read` | member | none | `{ ok }` |
| `POST /notifications/collect` | member | none | `{ ok, written }`: writes the "did it happen?" and rating alerts that are due |
| `POST /reports` | either | `{ subjectId, gameId?, reason, detail? }` | `{ ok, message }` |
| `POST /feedback` | member | `{ page, body }` | `{ ok }` |
| `GET /blocks` | member | none | `{ blocked: [{ player_id, first_name, last_name, blocked_at }] }` |
| `POST /blocks` | member | `{ playerId }`: block them (silent; full separation, 00053) | `{ ok }` |
| `DELETE /blocks` | member | `{ playerId }`: unblock them | `{ ok }` |
| `POST /push-token` | user | `{ token }` (an Expo push token): this phone gets my alerts | `{ ok }` |
| `DELETE /push-token` | user | `{ token }`: it no longer does | `{ ok }` |

**Profile fields:** `firstName`, `lastName`, `tennisLevel` and `padelLevel`
(1 to 5, or `null` for "I do not play this"; at least one), `languages`
(up to 6 strings), `programme?`, `studyYear?`, `bio?`.

**A game:** `venueId`, `sport` (`tennis`\|`padel`), `surface`
(`clay`\|`hard`\|`grass`\|`padel`), `indoor` (boolean), `startsAt` as **Milan
wall-clock time** `"YYYY-MM-DDTHH:mm"` (not UTC), `minutes` (30 to 240),
`levelMin` and `levelMax` (1 to 5), `spots` (2 or 4; padel is always 4),
`priceEuros` (each player, a string like `"12.50"`), `courtBooked` (boolean),
`title?`, `note?`, `provides` (array of strings).

## Organisations and events (O1)

Organiser sign up is switched off on the live site until the founder opens it
(`app_settings.organiser_signup_open`); onboarding refuses with a sentence
until then.

| Method and path | Gate | Body | Answers |
|---|---|---|---|
| `POST /organisations/:id/membership` | member | none: ask to join | `{ ok }` |
| `DELETE /organisations/:id/membership` | member | none: withdraw the request, or leave | `{ ok }` |
| `POST /organiser/onboarding` | user | `{ name, acronym, bio?, acceptedTerms: true }` | `{ ok, termsVersion }` |
| `PATCH /organiser` | organiser | `{ name, acronym, bio? }` | `{ ok, message }` |
| `DELETE /organiser` | organiser | none: deletes the organiser account (00049); games to come cancelled, players told, address blocked | `{ deleted }` |
| `POST /organiser/notifications/read` | organiser | none | `{ ok }` |
| `POST /organiser/members/:playerId` | organiser | `{ accept: boolean }` | `{ ok }` |
| `DELETE /organiser/members/:playerId` | organiser | none: they may ask again | `{ ok }` |
| `POST /organiser/events` | organiser | `{ title?, description, rules?, visibility: "open"\|"members", games: [event game, 1 to 15] }` | `{ id }` (201) |
| `PATCH /organiser/events/:id` | organiser | `{ title?, description, rules? }` | `{ ok }` |
| `DELETE /organiser/events/:id` | organiser | `{ reason? }`: cancels every game to come | `{ ok }` |
| `POST /organiser/events/:id/games` | organiser | `{ games: [event game, …], alreadyThere? }` | `{ ok }` (201) |
| `DELETE /organiser/events/:id/players/:playerId` | organiser | `{ reason? }`: out of every game of the event, now and later | `{ ok }` |
| `PATCH /organiser/games/:id` | organiser | an event game | `{ ok }` |
| `DELETE /organiser/games/:id` | organiser | `{ reason? }`: cancels it | `{ ok }` |
| `DELETE /organiser/games/:id/players/:playerId` | organiser | `{ reason? }`: out of that game; cannot rejoin it | `{ ok }` |

**An event game:** `venueId`, `sport`, `surface`, `indoor`, `startsAt` (Milan
wall clock `"YYYY-MM-DDTHH:mm"`), `minutes` (30 to 240), `levelMin`,
`levelMax`, `spots`, `priceEuros` (`"8"` or `"7.50"`), `courtBooked`, `note`
(up to 400, may be `""`), `provides` (up to 6 strings). A bad game is refused as
`"Game 2: …"`, numbered from `alreadyThere + 1` when adding.

Reads (events, organisations, members, requests) come from Supabase, as for
players: copy `src/lib/data/events.ts` and `src/lib/data/organisers.ts`.

## Moderation (M1)

Only a moderator. Each route calls a database function that checks
`is_moderator()` itself, so the gate is not the only check.

| Method and path | Body | Answers |
|---|---|---|
| `POST /moderator/reports/seen` | none: clears the queue badge | `{ ok }` |
| `POST /moderator/reports/:id` | `{ outcome: "warning"\|"ban"\|"dismissed", note }` | `{ ok, message }` |
| `POST /moderator/games/:id/cancel` | `{ reason }`: everyone told, without the moderator's name | `{ ok, message }` |
| `POST /moderator/members/:id/suspend` | `{ reason }`: hosted games cancelled, seats freed | `{ ok, message }` |
| `POST /moderator/members/:id/restore` | `{ reason }` | `{ ok, message }` |
| `DELETE /moderator/messages/:id` | `{ reason }`: only in a reported game; the original stays in the log | `{ ok, message }` |
| `POST /moderator/feedback/:id/read` | none | `{ ok }` |

Reads come from Supabase, limited to moderators by the database: the queue
(`reports`, as `src/lib/data/moderation.ts` selects it), `feedback`, and the
numbers (`deuce_numbers`, `deuce_hosts`, `deuce_courts`, `deuce_weekly`,
`deuce_errors`, `deuce_funnel`, `deuce_new_pairings`, as
`src/lib/data/numbers.ts` calls them).

## Reads

There are no read endpoints. The app reads feeds, a game, its players,
threads, alerts and profiles through Supabase directly (`src/lib/supabase.ts`),
where Row Level Security decides what each member sees, and listens to
Realtime for new messages. Read the website's `src/lib/data/*.ts` for the
exact queries to copy.
