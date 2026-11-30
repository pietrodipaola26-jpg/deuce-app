#!/usr/bin/env node
/**
 * V1: the player journeys, run in the iOS Simulator with Maestro.
 *
 *   npm run journeys                 every journey, in order
 *   npm run journeys -- 03 04        only the flows whose names start with these
 *
 * WHAT IT NEEDS, all on this Mac:
 *   - The website's local stack (in ../Deuce-repo: npm run db:start, npm run dev)
 *     and Metro (npx expo start) with Expo Go open in a booted Simulator.
 *   - Maestro, and Java 17 or newer: found on PATH, in ~/.maestro/bin, and
 *     through JAVA_HOME or ~/.local/jdk.
 *
 * LOCAL ONLY. It refuses to run unless the app points at 127.0.0.1 or
 * localhost: it creates throwaway accounts and moves a game into the past.
 *
 * Three players take part. Pia is the one on the phone: she signs up through
 * the app, and every journey is hers. Hugo hosts the games she joins and Fede
 * fills a seat; they act through the website's /api/mobile, exactly as the app
 * would, signed in with codes read from the local mailbox (Mailpit). No secret
 * key is used. One thing the API rightly cannot do is make a game be over, so
 * the after-game journey's game is moved three hours into the past directly in
 * the local database.
 *
 * Every run uses new addresses, and deletes the accounts it made at the end
 * (JOURNEYS_KEEP=1 keeps them, to look at the phone after a failure).
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

// ── Where things are ────────────────────────────────────────────────────────

const env = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8")
    .split("\n")
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
const API = `${env.EXPO_PUBLIC_API_URL}/api/mobile`;
const SUPABASE = env.EXPO_PUBLIC_SUPABASE_URL;
const MAIL = process.env.JOURNEYS_MAILPIT ?? "http://127.0.0.1:55324";
const DB = process.env.JOURNEYS_DB_CONTAINER ?? "supabase_db_deuce";
const METRO = process.env.JOURNEYS_METRO ?? "exp://127.0.0.1:8081";

const local = (u) => /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(u ?? "");
if (!local(API) || !local(SUPABASE)) {
  fail(`The journeys run against the local stack only, and .env.local points at ${API} and ${SUPABASE}.`);
}

function fail(message) {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

function findJava() {
  if (process.env.JAVA_HOME && existsSync(join(process.env.JAVA_HOME, "bin/java"))) return process.env.JAVA_HOME;
  const jdks = join(homedir(), ".local/jdk");
  if (existsSync(jdks)) {
    for (const d of readdirSync(jdks).sort().reverse()) {
      const home = join(jdks, d, "Contents/Home");
      if (existsSync(join(home, "bin/java"))) return home;
    }
  }
  return null;
}

function findMaestro() {
  const onPath = spawnSync("which", ["maestro"], { encoding: "utf8" }).stdout.trim();
  if (onPath) return onPath;
  const home = join(homedir(), ".maestro/bin/maestro");
  return existsSync(home) ? home : null;
}

function bootedIphone() {
  if (process.env.JOURNEYS_DEVICE) return process.env.JOURNEYS_DEVICE;
  const list = JSON.parse(execFileSync("xcrun", ["simctl", "list", "devices", "booted", "--json"], { encoding: "utf8" }));
  const booted = Object.values(list.devices).flat().filter((d) => d.state === "Booted");
  // An ordinary iPhone first: the flows assume its screen size.
  const pick = booted.find((d) => /^iPhone \d/.test(d.name)) ?? booted[0];
  return pick?.udid ?? null;
}

// ── The website's API, as the app calls it ──────────────────────────────────

/**
 * fetch, tried again when the connection drops. Node keeps connections open
 * between requests, and while a flow runs the website closes the idle ones, so
 * the next request can land on a dead socket.
 */
async function request(url, init) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(url, init);
    } catch (e) {
      if (attempt === 3) throw e;
      await new Promise((r) => setTimeout(r, 300));
    }
  }
}

async function call(method, path, token, body) {
  const r = await request(API + path, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${json?.error ?? ""}`);
  return json;
}

/** The newest sign-in code sent to this address, from the local mailbox. */
async function latestCode(email, after) {
  for (let i = 0; i < 30; i++) {
    const list = await (await request(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    const fresh = (list.messages ?? []).filter((m) => new Date(m.Created).getTime() >= after);
    if (fresh.length) {
      const msg = await (await request(`${MAIL}/api/v1/message/${fresh[0].ID}`)).json();
      const code = /\b(\d{6,10})\b/.exec(`${msg.Subject} ${msg.Text}`)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No sign-in code reached ${email}.`);
}

async function signIn(email) {
  const after = Date.now() - 2000;
  await call("POST", "/auth/code", null, { email, mode: "login" });
  const v = await call("POST", "/auth/verify", null, { email, code: await latestCode(email, after) });
  return { token: v.accessToken, id: v.userId };
}

const profile = (firstName) => ({
  firstName,
  lastName: "Journey",
  tennisLevel: 3,
  padelLevel: null,
  languages: ["English"],
  confirmedAge: true,
  acceptedTerms: true,
});

/** Milan wall-clock time, days from now, as the API takes it. */
function milan(daysAhead, hour) {
  const day = new Date(Date.now() + daysAhead * 864e5).toLocaleDateString("en-CA", { timeZone: "Europe/Rome" });
  return `${day}T${String(hour).padStart(2, "0")}:00`;
}

function sql(query) {
  return execFileSync("docker", ["exec", "-i", DB, "psql", "-U", "postgres", "-d", "postgres", "-tA", "-v", "ON_ERROR_STOP=1"], {
    input: query,
    encoding: "utf8",
  }).trim();
}

/**
 * Maestro always looks for Android devices first, by knocking on the emulator
 * ports 5554 to 5585, and waits for ever if something else listens there and
 * never answers (any local web app on 5555 will do it). The journeys are iOS
 * only, so Maestro runs in a macOS sandbox where those ports are closed, and
 * with Java on IPv4 so the sandbox sees its connections.
 */
function sandboxProfile() {
  const file = join(mkdtempSync(join(tmpdir(), "journeys-")), "no-android.sb");
  const ports = Array.from({ length: 32 }, (_, i) => 5554 + i);
  writeFileSync(
    file,
    ["(version 1)", "(allow default)", ...ports.map((p) => `(deny network-outbound (remote ip "localhost:${p}"))`)].join("\n"),
  );
  return file;
}

// ── The run ─────────────────────────────────────────────────────────────────

const java = findJava();
const maestro = findMaestro();
if (!java) fail("Java 17 or newer is needed for Maestro. Set JAVA_HOME, or unpack a JDK into ~/.local/jdk.");
if (!maestro) fail("Maestro is not installed. See journeys/README.md.");
const device = bootedIphone();
if (!device) fail("No Simulator is booted. Open one with Expo Go, and start Metro with npx expo start.");
for (const [what, url] of [["the website", `${env.EXPO_PUBLIC_API_URL}/`], ["the local mailbox", `${MAIL}/`]]) {
  await fetch(url).catch(() => fail(`Cannot reach ${what} at ${url}. Is the local stack running?`));
}

const only = process.argv.slice(2);
const profileFile = sandboxProfile();
const run = Date.now().toString(36);
const email = (who) => `${who}.v1${run}@studbocconi.it`;
const people = { pia: email("pia"), hugo: email("hugo"), fede: email("fede") };
const made = [];

console.log(`Journeys ${run} on ${device}`);

try {
  // Hugo hosts and Fede plays. Pia only exists once the first flow signs her up.
  const hugo = await signIn(people.hugo);
  const fede = await signIn(people.fede);
  made.push(hugo, fede);
  await call("POST", "/onboarding", hugo.token, profile("Hugo"));
  await call("POST", "/onboarding", fede.token, profile("Fede"));

  // A confirmed club with a hard court, so every game below is valid.
  const [venue, venueName] = sql(
    `select id || '|' || name from public.venues where is_active and is_verified and 'hard' = any(surfaces) order by name limit 1;`,
  ).split("|");
  if (!venue) fail("The local database has no confirmed club with a hard court. Run npm run db:reset in ../Deuce-repo.");
  const game = (over) => ({
    venueId: venue,
    sport: "tennis",
    surface: "hard",
    indoor: false,
    minutes: 90,
    levelMin: 2,
    levelMax: 4,
    priceEuros: "8",
    courtBooked: true,
    provides: ["Balls"],
    ...over,
  });

  // On different days, so a seat left behind by one failed flow cannot clash
  // with the next flow's game ("You are already playing another game").
  const open = (await call("POST", "/games", hugo.token, game({ startsAt: milan(3, 18), spots: 4, title: "Doubles to join" }))).id;
  const full = (await call("POST", "/games", hugo.token, game({ startsAt: milan(4, 19), spots: 2, title: "Singles, full" }))).id;
  await call("POST", `/games/${full}/seat`, fede.token);
  const past = (await call("POST", "/games", hugo.token, game({ startsAt: milan(2, 20), spots: 2, title: "Singles, played" }))).id;

  const vars = {
    EMAIL: people.pia,
    MAIL,
    API,
    METRO,
    VENUE_NAME: venueName,
    OPEN_GAME: `${METRO}/--/games/${open}`,
    FULL_GAME: `${METRO}/--/games/${full}`,
    FULL_GAME_ID: full,
    PAST_GAME: `${METRO}/--/games/${past}`,
    FEDE_TOKEN: fede.token,
  };

  const flows = readdirSync(join(here, "flows"))
    .filter((f) => f.endsWith(".yaml"))
    .sort()
    .filter((f) => only.length === 0 || only.some((o) => f.startsWith(o)));

  let pia = null;
  const failed = [];
  for (const flow of flows) {
    // Before the after-game journey Pia takes a seat in the game that will be
    // over, through the API (it is the database's rule that she must), and the
    // game is moved three hours into the past.
    if (flow.startsWith("05")) {
      pia ??= await signIn(people.pia);
      await call("POST", `/games/${past}/seat`, pia.token);
      sql(`update public.games set starts_at = now() - interval '3 hours' where id = '${past}';`);
    }
    console.log(`\n▶ ${flow}`);
    const args = ["-p", "ios", "--device", device, "test", join(here, "flows", flow)];
    for (const [k, v] of Object.entries(vars)) args.push("-e", `${k}=${v}`);
    const r = spawnSync("sandbox-exec", ["-f", profileFile, maestro, ...args], {
      stdio: "inherit",
      env: {
        ...process.env,
        JAVA_HOME: java,
        PATH: `${join(java, "bin")}:${process.env.PATH}`,
        MAESTRO_OPTS: `${process.env.MAESTRO_OPTS ?? ""} -Djava.net.preferIPv4Stack=true`.trim(),
        MAESTRO_CLI_NO_ANALYTICS: "1",
        MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED: "true",
      },
    });
    if (r.status !== 0) {
      failed.push(flow);
      // Pia has to exist for anything after the first flow.
      if (flow.startsWith("01")) break;
    }
  }

  // The deletion journey is only done when the database agrees. Otherwise,
  // if Pia exists, she is deleted with the others below.
  const piaLeft = sql(`select count(*) from public.profiles p join auth.users u on u.id = p.id where u.email = '${people.pia}';`);
  if (flows.some((f) => f.startsWith("06")) && !failed.some((f) => f.startsWith("06")) && piaLeft !== "0") {
    failed.push("06 (her profile is still in the database)");
  }
  if (piaLeft !== "0") made.push(pia ?? (await signIn(people.pia).catch(() => null)));

  console.log(failed.length ? `\n✗ Failed: ${failed.join(", ")}` : `\n✓ All ${flows.length} journeys passed.`);
  process.exitCode = failed.length ? 1 : 0;
} finally {
  // Tidy up: Hugo, Fede, and Pia if a flow stopped before she deleted herself.
  // JOURNEYS_KEEP=1 leaves them, to look at the phone after a failure.
  if (process.env.JOURNEYS_KEEP) made.length = 0;
  for (const p of made.filter(Boolean)) await call("DELETE", "/account", p.token).catch(() => {});
}
