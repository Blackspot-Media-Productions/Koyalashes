/**
 * Keeps small, rarely changing store data (collections, categories) in the
 * browser between visits, so a returning visitor sees the site straight away.
 * The saved copy is shown first and refreshed from Shopify in the background.
 */

// Bump when the shape of saved data changes, so old copies are ignored.
const CACHE_VERSION = 1;
// Older copies are ignored and the visitor waits for fresh data instead.
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

type Saved<T> = { version: number; scope: string; savedAt: number; data: T };

type Storage = Pick<globalThis.Storage, "getItem" | "setItem" | "removeItem">;

function defaultStorage(): Storage | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    // Storage can be blocked, e.g. by privacy settings.
    return undefined;
  }
}

/**
 * The saved copy of `key`, or undefined when there is none, it is too old, or it
 * was saved for another store (`scope`) or an older version of the site.
 */
export function readPersisted<T>(
  key: string,
  scope: string,
  now = Date.now(),
  storage = defaultStorage(),
): { data: T; savedAt: number } | undefined {
  try {
    const raw = storage?.getItem(key);
    if (!raw) return undefined;
    const saved = JSON.parse(raw) as Saved<T>;
    if (saved.version !== CACHE_VERSION || saved.scope !== scope) return undefined;
    if (!(saved.savedAt <= now) || now - saved.savedAt > MAX_AGE_MS) return undefined;
    return { data: saved.data, savedAt: saved.savedAt };
  } catch {
    try {
      storage?.removeItem(key);
    } catch {
      // Storage is blocked; nothing to clean up.
    }
    return undefined;
  }
}

/** Saves `data` under `key`. Does nothing if storage is unavailable or full. */
export function writePersisted<T>(
  key: string,
  scope: string,
  data: T,
  now = Date.now(),
  storage = defaultStorage(),
) {
  try {
    const saved: Saved<T> = { version: CACHE_VERSION, scope, savedAt: now, data };
    storage?.setItem(key, JSON.stringify(saved));
  } catch {
    // Not saving only means the next visit loads from Shopify.
  }
}
