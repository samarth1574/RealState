import { qk } from "@/lib/queryKeys";
import { supabase } from "@/lib/supabase";
import type { Property } from "@/types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

/** The featured carousel is a fixed-size shelf, not a browsable list. */
const FEATURED_LIMIT = 10;

async function fetchFeatured(signal: AbortSignal): Promise<Property[]> {
  const { data, error } = await supabase
    .from("properties")
    .select("*")
    .eq("is_featured", true)
    .order("created_at", { ascending: false })
    .limit(FEATURED_LIMIT)
    .abortSignal(signal);

  if (error) throw error;
  return data ?? [];
}

async function fetchProperty(
  id: string,
  signal: AbortSignal
): Promise<Property | null> {
  const { data, error } = await supabase
    .from("properties")
    .select("*")
    .eq("id", id)
    .abortSignal(signal)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export function useFeaturedProperties() {
  return useQuery({
    queryKey: qk.properties.featured(),
    queryFn: ({ signal }) => fetchFeatured(signal),
  });
}

export function usePropertyDetail(id: string) {
  return useQuery({
    queryKey: qk.properties.detail(id),
    queryFn: ({ signal }) => fetchProperty(id, signal),
    enabled: !!id,
  });
}

/**
 * Warms the detail cache before navigation.
 *
 * Called on card press, so by the time the detail screen mounts its query is
 * usually already resolved and it renders without a spinner.
 */
export function usePrefetchProperty() {
  const queryClient = useQueryClient();

  return useCallback(
    (id: string) => {
      if (!id) return;
      queryClient.prefetchQuery({
        queryKey: qk.properties.detail(id),
        queryFn: ({ signal }) => fetchProperty(id, signal),
      });
    },
    [queryClient]
  );
}

/**
 * Seeds the detail cache from a list row we already hold.
 *
 * The list `select("*")` returns the full row, so the detail screen can paint
 * immediately from list data while the authoritative fetch runs behind it.
 */
export function useSeedPropertyDetail() {
  const queryClient = useQueryClient();

  return useCallback(
    (property: Property) => {
      queryClient.setQueryData(
        qk.properties.detail(property.id),
        (prev) => prev ?? property
      );
    },
    [queryClient]
  );
}
