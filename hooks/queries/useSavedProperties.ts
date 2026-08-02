import { qk } from "@/lib/queryKeys";
import { supabaseAuthed } from "@/lib/supabase";
import type { SavedPropertyRow } from "@/types";
import { useAuth } from "@clerk/expo";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

async function fetchSavedIds(
  userId: string,
  signal: AbortSignal
): Promise<string[]> {
  const { data, error } = await supabaseAuthed
    .from("saved_properties")
    .select("property_id")
    .eq("user_clerk_id", userId)
    .abortSignal(signal);

  if (error) throw error;
  return (data ?? []).map((row) => row.property_id as string);
}

async function fetchSavedList(
  userId: string,
  signal: AbortSignal
): Promise<SavedPropertyRow[]> {
  const { data, error } = await supabaseAuthed
    .from("saved_properties")
    .select("id, property_id, properties(*)")
    .eq("user_clerk_id", userId)
    .order("id", { ascending: false })
    .abortSignal(signal);

  if (error) throw error;
  return (data as unknown as SavedPropertyRow[]) ?? [];
}

/**
 * The ids this user has saved, as one query for the entire app.
 *
 * Previously each `PropertyCard` ran its own `.single()` round-trip to decide
 * whether to draw a filled heart — 40 cards meant 40 requests on every render
 * of the list. Every card now subscribes to this one cached array instead.
 */
export function useSavedIds() {
  const { userId, isSignedIn } = useAuth();

  return useQuery({
    queryKey: qk.saved.ids(userId ?? "anonymous"),
    queryFn: ({ signal }) => fetchSavedIds(userId!, signal),
    enabled: !!userId && !!isSignedIn,
    staleTime: 1000 * 30,
  });
}

/** Full saved rows joined with their property, for the Saved tab. */
export function useSavedList() {
  const { userId, isSignedIn } = useAuth();

  return useQuery({
    queryKey: qk.saved.list(userId ?? "anonymous"),
    queryFn: ({ signal }) => fetchSavedList(userId!, signal),
    enabled: !!userId && !!isSignedIn,
  });
}

/**
 * Save / unsave a property with an optimistic heart.
 *
 * The heart flips immediately, the write goes out, and on failure the previous
 * id list is rolled back. The saved *list* is invalidated rather than patched
 * because its rows carry server-generated ids.
 */
export function useToggleSaved() {
  const { userId } = useAuth();
  const queryClient = useQueryClient();
  const idsKey = qk.saved.ids(userId ?? "anonymous");

  return useMutation({
    mutationFn: async ({
      propertyId,
      isSaved,
    }: {
      propertyId: string;
      isSaved: boolean;
    }) => {
      if (!userId) throw new Error("Not signed in");

      if (isSaved) {
        const { error } = await supabaseAuthed
          .from("saved_properties")
          .delete()
          .eq("user_clerk_id", userId)
          .eq("property_id", propertyId);
        if (error) throw error;
      } else {
        const { error } = await supabaseAuthed
          .from("saved_properties")
          .insert({ user_clerk_id: userId, property_id: propertyId });
        if (error) throw error;
      }
    },

    onMutate: async ({ propertyId, isSaved }) => {
      await queryClient.cancelQueries({ queryKey: idsKey });
      const previous = queryClient.getQueryData<string[]>(idsKey) ?? [];

      queryClient.setQueryData<string[]>(idsKey, (ids = []) =>
        isSaved ? ids.filter((id) => id !== propertyId) : [...ids, propertyId]
      );

      return { previous };
    },

    onError: (_error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(idsKey, context.previous);
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: qk.saved.all });
    },
  });
}
