/**
 * A link that opened the app before the person could see its page.
 *
 * A link to deucematch.uk/games/<id> opens the app (L1), and Expo Router turns
 * its path into the same screen here. But a signed out visitor, or one still
 * onboarding, is sent to sign in first (Stack.Protected in the root layout),
 * and the link would be lost. So every incoming link to one thing's page is
 * remembered, and the root layout opens it once the person is a member. A link
 * that opened its page straight away is forgotten as soon as it is on screen.
 *
 * The same four pages the website's apple-app-site-association lists.
 */
const PAGE =
  /\/(games|players|events|organisations)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?(?:[?#].*)?$/i;

/** Long enough to type in the emailed code and onboard; not long enough to surprise anybody. */
const KEEP_MS = 30 * 60 * 1000;

let pending: { path: string; at: number } | null = null;

/** `url` is a full address (https, deuce:// or Expo Go's exp://) or a path. */
export function rememberLink(url: string) {
  const match = PAGE.exec(url);
  pending = match ? { path: `/${match[1].toLowerCase()}/${match[2].toLowerCase()}`, at: Date.now() } : null;
}

/** The remembered page, once; null when there is none or it is too old. */
export function takeLink(): string | null {
  const link = pending && Date.now() - pending.at < KEEP_MS ? pending.path : null;
  pending = null;
  return link;
}

/** Called with every path shown: a link whose page is on screen needs nothing more. */
export function linkShown(pathname: string) {
  if (pending && pending.path === pathname.toLowerCase()) pending = null;
}
