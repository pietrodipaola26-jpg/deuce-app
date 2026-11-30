# Deuce for iOS

The iPhone app for [Deuce](https://deucematch.uk): tennis and padel for Bocconi
students in Milan. Expo (React Native), Expo Router, TypeScript, Supabase.

The rules, the database and the API live in the website's repository; this app
reads through Supabase and changes things through the website's `/api/mobile`
endpoints, described in [API.md](API.md). How to work on it:
[CLAUDE.md](CLAUDE.md).

```bash
npm install
cp .env.example .env.local
npx expo start
```

## Building for the App Store

Builds run on Expo's servers with EAS (`eas.json`); nothing is built on this
Mac. The project is already linked (`extra.eas.projectId` in `app.json`).

1. **Production values, once.** The app reads three `EXPO_PUBLIC_` values at
   build time. They are public by design (the publishable key, not the secret
   key), but they live in Expo's environment variables rather than in this
   repository:

   ```bash
   npx eas-cli env:set --name EXPO_PUBLIC_SUPABASE_URL --value https://<project-ref>.supabase.co --environment production --visibility plaintext
   npx eas-cli env:set --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value sb_publishable_... --environment production --visibility plaintext
   npx eas-cli env:set --name EXPO_PUBLIC_API_URL --value https://deucematch.uk --environment production --visibility plaintext
   ```

   Do the same with `--environment preview` for the `preview` and `simulator`
   profiles.

2. **Profiles.**
   - `simulator`: a real build of the app for the iOS Simulator. No Apple
     account needed.
   - `preview`: for registered test iPhones (internal distribution).
   - `production`: for TestFlight and the App Store. The build number goes up
     by itself (`appVersionSource: remote`); raise `version` in `app.json` for
     each release.

   ```bash
   npx eas-cli build --platform ios --profile production
   npx eas-cli submit --platform ios --profile production
   ```

   The first production build asks to sign in to the Apple Developer account
   and creates the certificates. The first submit asks which App Store Connect
   app to use. Afterwards add it to `eas.json` so later submits ask nothing:
   `"submit": { "production": { "ios": { "ascAppId": "<the app's Apple ID>" } } }`.

3. **Before submitting**, `npm run check` and `npm run journeys` pass.

The icon and launch mark are made from `../brand/deuce_02_mark_court-green-tile_acid_1080x1080.png`:
the tile colour fills the square and iOS rounds the corners. `app.json`
repeats, under `ios.privacyManifests`, the reasons Expo's modules give for the
system APIs they use; check a new module's `PrivacyInfo.xcprivacy` when adding
one.
