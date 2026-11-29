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
| 403 | Signed in but not allowed: `reason` is `onboarding`, `closed`, `organiser` or `no_profile` |
| 404 | The id is not a game |
| 409 | Sign up with an address that already has an account (`exists: true`) |
| 429 | Rate limited; wait `retryAfterSeconds` (also the `Retry-After` header) |

Gates: **user** = any signed in account; **member** = an onboarded player, not
banned, suspended or closed; **either** = a member, or an organiser with its
organisation set up.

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

## Reads

There are no read endpoints. The app reads feeds, a game, its players,
threads, alerts and profiles through Supabase directly (`src/lib/supabase.ts`),
where Row Level Security decides what each member sees, and listens to
Realtime for new messages. Read the website's `src/lib/data/*.ts` for the
exact queries to copy.
