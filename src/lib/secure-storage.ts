import * as SecureStore from "expo-secure-store";

/**
 * Where the session lives: the iOS Keychain, through expo-secure-store.
 *
 * Never AsyncStorage, which is a plain file anybody with a backup of the phone
 * can read. A refresh token there is a Deuce account in someone else's hands.
 *
 * SecureStore warns above about 2 KB per value, and a Supabase session can be
 * larger, so a long value is split into numbered pieces and joined on reading.
 * Keys may only use letters, digits, ".", "-" and "_", so Supabase's key is
 * cleaned first.
 */
const PIECE = 1800;

const safe = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, "_");

async function removeItem(key: string): Promise<void> {
  const k = safe(key);
  const count = Number((await SecureStore.getItemAsync(`${k}.n`)) ?? "0");
  for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(`${k}.${i}`);
  await SecureStore.deleteItemAsync(`${k}.n`);
}

async function getItem(key: string): Promise<string | null> {
  const k = safe(key);
  const count = await SecureStore.getItemAsync(`${k}.n`);
  if (count === null) return null;
  const pieces: string[] = [];
  for (let i = 0; i < Number(count); i++) {
    const piece = await SecureStore.getItemAsync(`${k}.${i}`);
    if (piece === null) return null; // half written: treat as signed out
    pieces.push(piece);
  }
  return pieces.join("");
}

async function setItem(key: string, value: string): Promise<void> {
  await removeItem(key);
  const k = safe(key);
  const count = Math.ceil(value.length / PIECE);
  for (let i = 0; i < count; i++) {
    await SecureStore.setItemAsync(`${k}.${i}`, value.slice(i * PIECE, (i + 1) * PIECE));
  }
  // Written last, so a value is only readable once every piece is in place.
  await SecureStore.setItemAsync(`${k}.n`, String(count));
}

export const secureStorage = { getItem, setItem, removeItem };
