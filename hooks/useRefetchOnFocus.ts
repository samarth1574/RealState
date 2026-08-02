import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

/**
 * Refetches a query when its screen regains focus.
 *
 * Tab screens stay mounted in expo-router, so TanStack Query's mount-time
 * refetch never fires again after the first visit. This restores the old
 * `useFocusEffect(fetch)` behaviour without its cost: the first focus is
 * skipped (the query already fetched on mount), and `refetch` is cancelled
 * automatically by the query cache if the screen unmounts mid-flight.
 */
export function useRefetchOnFocus(
  refetch: () => unknown,
  enabled: boolean = true
) {
  const hasFocusedOnce = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;

      if (!hasFocusedOnce.current) {
        hasFocusedOnce.current = true;
        return;
      }

      refetch();
    }, [refetch, enabled])
  );
}
