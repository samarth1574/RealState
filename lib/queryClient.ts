import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { QueryClient } from "@tanstack/react-query";
import type { PersistedClient } from "@tanstack/react-query-persist-client";

/** Bump to invalidate every persisted cache after a shape change. */
const CACHE_VERSION = "v1";
export const PERSIST_KEY = `NESTARA_QUERY_CACHE_${CACHE_VERSION}`;

/** Persisted entries older than this are dropped instead of rehydrated. */
export const MAX_CACHE_AGE = 1000 * 60 * 60 * 24; // 24h

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Warm cache: a rehydrated or previously-fetched list renders instantly
      // and only refetches in the background once it goes stale.
      staleTime: 1000 * 60 * 2,
      gcTime: MAX_CACHE_AGE,
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 15_000),
      // React Native has no window focus event; `focusManager` is driven from
      // AppState in app/_layout.tsx, so this fires when the app returns to the
      // foreground. Leaving it false would make that wiring inert.
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});

export const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: PERSIST_KEY,
  throttleTime: 1000,
});

/**
 * Only queries whose data is safe to leave on disk get persisted.
 *
 * Anything scoped to a signed-in user (`saved`, `currentUser`) is deliberately
 * excluded: AsyncStorage is not encrypted, it survives sign-out, and on a
 * shared device the next person to sign in must not be able to rehydrate the
 * previous user's rows. Public property listings carry no such risk, so those
 * are what make the cache "warm" on cold start.
 */
const PERSISTABLE_PREFIXES = ["properties"];

/**
 * Search results are excluded even though they share the `properties` prefix.
 *
 * Their key embeds the whole filter object, so every combination a user tries
 * becomes its own cache entry — and with infinite scrolling each of those can
 * hold several pages of rows. Persisting them would grow AsyncStorage with
 * result sets nobody will ask for again. The home shelves are the only lists
 * worth having warm on cold start.
 */
export function shouldPersistQuery(queryKey: readonly unknown[]): boolean {
  const [prefix, kind] = queryKey;
  if (typeof prefix !== "string" || !PERSISTABLE_PREFIXES.includes(prefix)) {
    return false;
  }
  return kind !== "search";
}

export const persistOptions = {
  persister,
  maxAge: MAX_CACHE_AGE,
  buster: CACHE_VERSION,
  dehydrateOptions: {
    shouldDehydrateQuery: (query: { queryKey: readonly unknown[]; state: { status: string } }) =>
      query.state.status === "success" && shouldPersistQuery(query.queryKey),
  },
} as const;

/**
 * Wipe every trace of the outgoing user's data.
 *
 * Called on sign-out. `clear()` empties the in-memory cache and `removeItem`
 * deletes the on-disk snapshot — without the second step a persisted payload
 * would be rehydrated into the *next* session.
 */
export async function clearQueryCache() {
  await queryClient.cancelQueries();
  queryClient.clear();
  try {
    await persister.persistClient({
      clientState: { mutations: [], queries: [] },
      timestamp: Date.now(),
      buster: CACHE_VERSION,
    } as PersistedClient);
    await AsyncStorage.removeItem(PERSIST_KEY);
  } catch {
    // A failed disk wipe must not block sign-out; the in-memory cache is
    // already gone and the buster/maxAge guards still apply on rehydrate.
  }
}
