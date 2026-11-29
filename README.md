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
