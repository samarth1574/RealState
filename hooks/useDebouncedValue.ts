import { useEffect, useState } from "react";

/**
 * Debounces a rapidly-changing value.
 *
 * The search screen used to fire a Supabase request on every keystroke. With a
 * query cache that is worse than it sounds: each keystroke also mints a new
 * cache entry that lingers until `gcTime` expires, so typing a 20-character
 * city name left 20 result sets in memory. Debouncing the value that feeds the
 * query key keeps both the requests and the cache entries down.
 *
 * The timeout is always cleared on change or unmount — an uncleared timer keeps
 * its closure, and therefore the component's state, alive.
 */
export function useDebouncedValue<T>(value: T, delayMs: number = 350): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
