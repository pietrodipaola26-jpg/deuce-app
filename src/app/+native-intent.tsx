import { rememberLink } from "@/lib/pending-link";

/**
 * Every link that opens the app passes through here first (Expo Router's
 * native intent), whether the app was closed or open. The path itself is used
 * as it is: deucematch.uk/games/<id> is the app's games/[id] already. It is
 * only remembered, so a visitor sent to sign in first still reaches it
 * (`src/lib/pending-link.ts`). Never throw here: it would crash the app.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    rememberLink(path);
  } catch {
    // A link we cannot read is opened as Expo Router would anyway.
  }
  return path;
}
