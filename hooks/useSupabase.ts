import { supabaseAuthed } from "@/lib/supabase";

/**
 * The authenticated Supabase client.
 *
 * Kept as a hook so existing call sites keep working, but it no longer builds a
 * client — it hands back the singleton from `lib/supabase.ts`. The Clerk token
 * is registered once by `<ClerkSupabaseBridge />` in the root layout.
 */
export function useSupabase() {
  return supabaseAuthed;
}
