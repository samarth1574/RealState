import { setClerkTokenGetter } from "@/lib/supabase";
import { useAuth } from "@clerk/expo";
import { useEffect } from "react";

/**
 * Hands the singleton Supabase client the current session's `getToken`.
 *
 * Registered during render (not in an effect) so the token is available before
 * any child screen fires its first query — an effect would run after children
 * mount, and those first requests would go out unauthenticated and be rejected
 * by RLS. The assignment is idempotent, so a double render is harmless.
 *
 * The cleanup matters: on unmount, or when Clerk swaps in a new session, the
 * stale getter is dropped so a request in flight after sign-out cannot mint a
 * token for the previous user.
 */
export function ClerkSupabaseBridge({
  children,
}: {
  children: React.ReactNode;
}) {
  const { getToken, isSignedIn } = useAuth();

  setClerkTokenGetter(isSignedIn ? () => getToken() : null);

  useEffect(() => {
    return () => setClerkTokenGetter(null);
  }, []);

  return <>{children}</>;
}
