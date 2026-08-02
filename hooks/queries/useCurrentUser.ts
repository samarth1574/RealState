import { qk } from "@/lib/queryKeys";
import { supabaseAuthed } from "@/lib/supabase";
import type { AppUser } from "@/types";
import { useAuth, useUser } from "@clerk/expo";
import { useQuery } from "@tanstack/react-query";

interface ClerkProfile {
  id: string;
  email: string | undefined;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string;
}

/**
 * Reads the caller's row, creating it on first sign-in.
 *
 * Provisioning lives inside the query function rather than in an effect, so
 * there is no render-then-sync gap and no `setState` after unmount. Note what
 * is *not* sent: `is_admin` is never written from the client. The database is
 * the only place that grants it — see docs/AUTH.md.
 */
async function fetchOrCreateUser(profile: ClerkProfile): Promise<AppUser> {
  const { data, error } = await supabaseAuthed
    .from("users")
    .select("clerk_id, is_admin")
    .eq("clerk_id", profile.id)
    .maybeSingle();

  if (error) throw error;
  if (data) return { clerk_id: data.clerk_id, is_admin: data.is_admin ?? false };

  const { data: created, error: insertError } = await supabaseAuthed
    .from("users")
    .insert({
      clerk_id: profile.id,
      email: profile.email,
      first_name: profile.firstName,
      last_name: profile.lastName,
      avatar_url: profile.imageUrl,
    })
    .select("clerk_id, is_admin")
    .single();

  if (insertError) throw insertError;
  return {
    clerk_id: created.clerk_id,
    is_admin: created.is_admin ?? false,
  };
}

export function useCurrentUser() {
  const { user } = useUser();
  const { isSignedIn } = useAuth();

  return useQuery({
    queryKey: qk.currentUser(user?.id ?? "anonymous"),
    queryFn: () =>
      fetchOrCreateUser({
        id: user!.id,
        email: user!.emailAddresses[0]?.emailAddress,
        firstName: user!.firstName,
        lastName: user!.lastName,
        imageUrl: user!.imageUrl,
      }),
    enabled: !!user && !!isSignedIn,
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Admin flag, derived straight from the current user query.
 *
 * This deliberately replaces the old Zustand `userStore`: a module-level store
 * kept its `isAdmin: true` across a sign-out, so signing in as a regular user
 * on the same device still rendered the admin-only tab and delete controls.
 * Deriving it from a user-scoped query means it resets with the session.
 *
 * This gates UI only. Every privileged write is enforced by RLS server-side.
 */
export function useIsAdmin(): boolean {
  const { data } = useCurrentUser();
  return data?.is_admin ?? false;
}
