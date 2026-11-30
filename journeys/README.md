# Journeys

Scripted runs of the main player journeys in the iOS Simulator, with
[Maestro](https://maestro.mobile.dev). Run them after a change that touches
any of these screens, and before a build goes to TestFlight.

| Flow | What it checks |
|---|---|
| `01-sign-up-and-onboarding` | A new Bocconi address, the emailed code, the three onboarding steps, Home |
| `02-post-a-game` | Posting a game from the Games tab, finding it in My games, cancelling it with a reason |
| `03-join-and-thread` | Joining somebody's game, writing in the thread, a phone number refused there, leaving |
| `04-waiting-list` | The waiting list of a full game, and the automatic seat when a player drops out |
| `05-after-the-game` | "Did this game happen?", then rating the other player |
| `06-delete-account` | Deleting the account from Me, and the database agreeing |

## Running them

1. In `../Deuce-repo`: `npm run db:start` and `npm run dev`.
2. Here: `npx expo start`, and open the app in Expo Go in a booted Simulator.
3. `npm run journeys`, or `npm run journeys -- 03 04` for some of them.

Every run makes new accounts, so it can be repeated, and deletes them at the
end. `JOURNEYS_KEEP=1 npm run journeys` leaves them, to look at the phone
after a failure. The runner refuses to run unless `.env.local` points at the
local stack.

Pia, on the phone, does everything through the app. Two more players, Hugo
(the host) and Fede, act through the website's `/api/mobile` with codes read
from the local mailbox, as their own phones would. No secret key is used. The
one thing done directly in the local database is moving the after-game
journey's game three hours into the past.

## Installing Maestro

Maestro needs Java 17 or newer. Without Homebrew, both can live in your home
folder, and the runner finds them there:

```bash
mkdir -p ~/.local/jdk && cd ~/.local/jdk && curl -L https://api.adoptium.net/v3/binary/latest/21/ga/mac/aarch64/jdk/hotspot/normal/eclipse | tar xz
mkdir -p ~/.maestro && cd ~/.maestro && curl -LO https://github.com/mobile-dev-inc/maestro/releases/latest/download/maestro.zip && unzip -q maestro.zip && cp -r maestro/* . && rm -r maestro maestro.zip
```

## When a flow fails

- Maestro prints the step and a folder under `~/.maestro/tests/` with its log.
- Text on screen is matched against what iOS reads out, which is not always
  what you see: a game card reads "Tennis at Il LOPE PADEL, Tomorrow 1 Dec at
  18:00, You are in", and a text box reads its label and placeholder together.
  `maestro -p ios hierarchy` shows it, started the way `run.mjs` starts
  Maestro (in the sandbox described below).
- Maestro's own `hideKeyboard` does not work in this app: the flows tap a
  heading instead.
- Maestro looks for Android devices on ports 5554 to 5585 before anything else,
  and hangs if another program listens there. The runner starts it in a macOS
  sandbox with those ports closed.
