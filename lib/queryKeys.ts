import type { PropertyFilters } from "@/types";

/**
 * Single source of truth for cache keys.
 *
 * Every key starts with a coarse prefix so a whole slice can be invalidated
 * with one call (`queryClient.invalidateQueries({ queryKey: qk.properties.all })`).
 */
export const qk = {
  properties: {
    all: ["properties"] as const,
    featured: () => [...qk.properties.all, "featured"] as const,
    recommended: () => [...qk.properties.all, "recommended"] as const,
    /** Paged variants — kept distinct so a paged and unpaged cache never collide. */
    recommendedInfinite: () =>
      [...qk.properties.all, "recommended", "infinite"] as const,
    search: (filters: PropertyFilters) =>
      [...qk.properties.all, "search", filters] as const,
    searchInfinite: (filters: PropertyFilters) =>
      [...qk.properties.all, "search", "infinite", filters] as const,
    detail: (id: string) => [...qk.properties.all, "detail", id] as const,
  },
  saved: {
    all: ["saved"] as const,
    /** The set of property ids this user has saved — one query for the whole list. */
    ids: (userId: string) => [...qk.saved.all, "ids", userId] as const,
    /** Full saved rows joined with their property, for the Saved tab. */
    list: (userId: string) => [...qk.saved.all, "list", userId] as const,
  },
  currentUser: (clerkId: string) => ["currentUser", clerkId] as const,
} as const;
