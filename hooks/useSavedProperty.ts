import { useSavedIds, useToggleSaved } from "@/hooks/queries/useSavedProperties";
import { useCallback, useMemo } from "react";

/**
 * Per-property save state, backed by the shared `useSavedIds()` cache.
 *
 * The public shape is unchanged from the `useEffect` + `useState` version, but
 * there is no longer a fetch — or a `setState` racing an unmount — per card.
 *
 * There is also no `onUnsave` callback any more. The Saved screen used to pass
 * one down through `PropertyCard` purely so it could splice the removed row out
 * of its own `useState` list; the toggle mutation invalidates that query
 * directly, so the callback had nothing left to do.
 */
export function useSavedProperty(propertyId: string) {
  const { data: savedIds } = useSavedIds();
  const { mutate, isPending } = useToggleSaved();

  const isSaved = useMemo(
    () => (savedIds ?? []).includes(propertyId),
    [savedIds, propertyId]
  );

  const toggleSave = useCallback(() => {
    if (!propertyId || isPending) return;
    mutate({ propertyId, isSaved });
  }, [propertyId, isSaved, isPending, mutate]);

  return { isSaved, saveLoading: isPending, toggleSave };
}
