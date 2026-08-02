import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_KEY in .env"
  );
}

/**
 * Auth is owned entirely by Clerk, so Supabase's own GoTrue client must stay
 * dormant. Without this it starts a token-refresh `setInterval` and writes a
 * phantom session into AsyncStorage — an interval that is never cleared for the
 * lifetime of the process.
 */
const dormantAuth = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
} as const;

/** Plain anon client — public reads only (property listings, detail pages). */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: dormantAuth,
});

/**
 * The Clerk `getToken` of the currently mounted session.
 *
 * Kept in module scope rather than in a React ref so the single authenticated
 * client below can outlive any particular component tree. It is registered by
 * `<ClerkSupabaseBridge />` in the root layout and cleared on sign-out.
 */
let clerkTokenGetter: (() => Promise<string | null>) | null = null;

export function setClerkTokenGetter(
  getToken: (() => Promise<string | null>) | null
) {
  clerkTokenGetter = getToken;
}

/**
 * Authenticated client — attaches the Clerk JWT to every request so Postgres
 * RLS can identify the caller.
 *
 * This is a module-level singleton on purpose. It used to be built inside
 * `useSupabase()` with `useMemo`, which meant every component calling that hook
 * constructed its own `SupabaseClient` — and `useSavedProperty` calls it from
 * every `PropertyCard`. A 40-row list produced 40 clients, each carrying its
 * own `RealtimeClient`, Postgrest client and fetch stack, all retained until
 * the list unmounted. One client, one token getter.
 */
export const supabaseAuthed: SupabaseClient = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    auth: dormantAuth,
    async accessToken() {
      return clerkTokenGetter ? clerkTokenGetter() : null;
    },
  }
);
