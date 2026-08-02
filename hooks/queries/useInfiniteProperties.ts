import { qk } from "@/lib/queryKeys";
import { supabase } from "@/lib/supabase";
import type { Property, PropertyFilters } from "@/types";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

export const PAGE_SIZE = 10;

export interface PropertyPage {
  items: Property[];
  /** Total matching rows, from the first page's exact count. */
  total: number;
  /** Zero-based index of this page. */
  page: number;
}

/** PostgREST treats `%`, `,` and `.` as syntax inside an `or(...)` filter. */
function escapeForIlike(term: string) {
  return term.replace(/[%_,.()\\]/g, "\\$&");
}

interface FetchArgs {
  page: number;
  signal: AbortSignal;
  filters?: PropertyFilters;
  featured?: boolean;
}

async function fetchPropertyPage({
  page,
  signal,
  filters,
  featured,
}: FetchArgs): Promise<PropertyPage> {
  const from = page * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  // `count: "exact"` rides along with the same request, so the header can show
  // a real total without a second round-trip.
  let query = supabase.from("properties").select("*", { count: "exact" });

  if (featured !== undefined) {
    query = query.eq("is_featured", featured);
  }

  if (filters) {
    const term = filters.search.trim();
    if (term) {
      const safe = escapeForIlike(term);
      query = query.or(`title.ilike.%${safe}%,city.ilike.%${safe}%`);
    }
    if (filters.type) query = query.eq("type", filters.type);
    if (filters.bedrooms) query = query.eq("bedrooms", filters.bedrooms);
    if (filters.minPrice) query = query.gte("price", filters.minPrice);
    if (filters.maxPrice) query = query.lte("price", filters.maxPrice);
  }

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    // A stable tiebreaker. Ordering by `created_at` alone lets Postgres return
    // rows sharing a timestamp in a different order per request, which makes a
    // row appear on two pages — or on none.
    .order("id", { ascending: false })
    .range(from, to)
    .abortSignal(signal);

  if (error) throw error;

  return { items: data ?? [], total: count ?? 0, page };
}

function nextPageParam(lastPage: PropertyPage) {
  // A short page is the last page — no extra request to discover the end.
  if (lastPage.items.length < PAGE_SIZE) return undefined;
  return lastPage.page + 1;
}

/**
 * Recommended listings, one page at a time.
 *
 * Replaces the unbounded `select("*")` that pulled every non-featured row into
 * memory on mount. Pages are appended as the user scrolls, so the first render
 * costs one request of `PAGE_SIZE` rows regardless of table size.
 */
export function useInfiniteRecommended() {
  const query = useInfiniteQuery({
    queryKey: qk.properties.recommendedInfinite(),
    queryFn: ({ pageParam, signal }) =>
      fetchPropertyPage({ page: pageParam, signal, featured: false }),
    initialPageParam: 0,
    getNextPageParam: nextPageParam,
  });

  return useFlattenedPages(query);
}

export function useInfinitePropertySearch(filters: PropertyFilters) {
  const query = useInfiniteQuery({
    queryKey: qk.properties.searchInfinite(filters),
    queryFn: ({ pageParam, signal }) =>
      fetchPropertyPage({ page: pageParam, signal, filters }),
    initialPageParam: 0,
    getNextPageParam: nextPageParam,
  });

  return useFlattenedPages(query);
}

type InfinitePropertyQuery = ReturnType<
  typeof useInfiniteQuery<PropertyPage, Error, { pages: PropertyPage[] }, any, number>
>;

/**
 * Flattens pages into one list and adds a guarded `loadMore`.
 *
 * `onEndReached` fires repeatedly while a FlatList settles, so the guard is
 * what stops three identical page requests going out for one scroll.
 */
function useFlattenedPages(query: InfinitePropertyQuery) {
  const items = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data]
  );

  const total = query.data?.pages[0]?.total ?? 0;

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;

  // Stable identity so the memoised list footer isn't invalidated every render.
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return { ...query, items, total, loadMore };
}
