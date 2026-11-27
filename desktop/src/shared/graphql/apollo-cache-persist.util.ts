import type { InMemoryCache, NormalizedCacheObject } from "@apollo/client/core";

const CACHE_PREFIX = "civly_apollo_cache_v1:";
const CACHE_VERSION = 1;
const MAX_CACHE_CHARS = 512 * 1024;

interface PersistedCache {
  version: number;
  data: NormalizedCacheObject;
}

function storageKey(url: string): string {
  return `${CACHE_PREFIX}${url}`;
}

/**
 * Restore a previously persisted normalized cache for this endpoint.
 * Corrupt or oversized entries are ignored so the app always boots.
 */
export function restoreApolloCache(cache: InMemoryCache, url: string): void {
  if (typeof localStorage === "undefined") return;
  try {
    const raw = localStorage.getItem(storageKey(url));
    if (!raw) return;
    const parsed = JSON.parse(raw) as PersistedCache;
    if (parsed.version !== CACHE_VERSION || !parsed.data) return;
    cache.restore(parsed.data);
  } catch {
    // Ignore unreadable cache; network/local SQLite remain the source of truth.
  }
}

/** Persist the normalized cache for this endpoint, skipping huge payloads. */
export function persistApolloCache(cache: InMemoryCache, url: string): void {
  if (typeof localStorage === "undefined") return;
  try {
    const payload: PersistedCache = {
      version: CACHE_VERSION,
      data: cache.extract(),
    };
    const serialized = JSON.stringify(payload);
    if (serialized.length > MAX_CACHE_CHARS) return;
    localStorage.setItem(storageKey(url), serialized);
  } catch {
    // Quota errors and private-mode restrictions are non-fatal.
  }
}

/** @internal exposed for tests */
export const APOLLO_CACHE_LIMITS = {
  prefix: CACHE_PREFIX,
  maxChars: MAX_CACHE_CHARS,
};
